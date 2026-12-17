<?php
declare(strict_types=1);

const SESSION_DAYS = 180;      // la tablette reste connectée 6 mois
const MAX_FAILED_LOGINS = 20;  // par adresse IP et par quart d'heure
const MAX_CHILDREN = 10;
const MAX_PROGRESS_BYTES = 500000;

function config(): array
{
    static $config = null;
    return $config ??= require __DIR__ . '/config.php';
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config();
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['db_host'], $c['db_port'] ?? 3306, $c['db_name']);
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function ensure_schema(PDO $db): void
{
    // pe_settings est la dernière table ajoutée : si elle existe, tout est installé
    // (il reste au plus la colonne du niveau à ajouter, voir ensure_level_column).
    if ($db->query("SHOW TABLES LIKE 'pe_settings'")->fetch()) {
        ensure_level_column($db);
        return;
    }
    $db->exec("CREATE TABLE IF NOT EXISTS pe_parents (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(190) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pe_children (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        parent_id INT UNSIGNED NOT NULL,
        first_name VARCHAR(60) NOT NULL,
        username VARCHAR(40) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        settings TEXT NULL,
        progress MEDIUMTEXT NULL,
        progress_updated_at BIGINT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (parent_id) REFERENCES pe_parents(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pe_attempts (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        ip VARCHAR(45) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (ip, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pe_sessions (
        token_hash CHAR(64) PRIMARY KEY,
        role ENUM('parent','child') NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        expires_at DATETIME NOT NULL,
        INDEX (role, user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pe_weeks (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        child_id INT UNSIGNED NOT NULL,
        evaluation_date DATE NOT NULL,
        data MEDIUMTEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (child_id, evaluation_date),
        FOREIGN KEY (child_id) REFERENCES pe_children(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // Programme de CE1 : un cours par module (commun), des examens par enfant.
    $db->exec("CREATE TABLE IF NOT EXISTS pe_courses (
        module_id VARCHAR(80) PRIMARY KEY,
        data MEDIUMTEXT NOT NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pe_exams (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        child_id INT UNSIGNED NOT NULL,
        module_id VARCHAR(80) NOT NULL,
        difficulty VARCHAR(12) NOT NULL,
        status ENUM('draft','ready','done') NOT NULL DEFAULT 'ready',
        questions MEDIUMTEXT NOT NULL,
        answers TEXT NULL,
        results MEDIUMTEXT NULL,
        score DECIMAL(3,1) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        finished_at DATETIME NULL,
        INDEX (child_id, module_id),
        FOREIGN KEY (child_id) REFERENCES pe_children(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // Évaluations sur un thème (texte libre ou photos des fiches) : leurs examens ont module_id = « theme-<id> ».
    $db->exec("CREATE TABLE IF NOT EXISTS pe_themes (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        child_id INT UNSIGNED NOT NULL,
        title VARCHAR(120) NOT NULL,
        emoji VARCHAR(16) NOT NULL,
        subject VARCHAR(12) NOT NULL,
        source ENUM('theme','photos') NOT NULL,
        request TEXT NOT NULL,
        content MEDIUMTEXT NULL,
        evaluation_date DATE NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (child_id),
        FOREIGN KEY (child_id) REFERENCES pe_children(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // Base créée avant les thèmes : un examen peut maintenant être un brouillon (relu par le parent avant l'enfant).
    $db->exec("ALTER TABLE pe_exams MODIFY status ENUM('draft','ready','done') NOT NULL DEFAULT 'ready'");
    // Plusieurs parents (père et mère) peuvent suivre les mêmes enfants.
    // pe_children.parent_id reste le parent « principal » ; les droits passent par cette table.
    $db->exec("CREATE TABLE IF NOT EXISTS pe_parent_children (
        parent_id INT UNSIGNED NOT NULL,
        child_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (parent_id, child_id),
        INDEX (child_id),
        FOREIGN KEY (parent_id) REFERENCES pe_parents(id) ON DELETE CASCADE,
        FOREIGN KEY (child_id) REFERENCES pe_children(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("INSERT IGNORE INTO pe_parent_children (parent_id, child_id) SELECT parent_id, id FROM pe_children");
    $db->exec("ALTER TABLE pe_sessions MODIFY role ENUM('parent','child','admin') NOT NULL");
    // Réglages modifiables depuis l'espace admin (ex. : inscriptions ouvertes).
    $db->exec("CREATE TABLE IF NOT EXISTS pe_settings (
        name VARCHAR(60) PRIMARY KEY,
        value TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    ensure_level_column($db);
}

// Niveau de chaque enfant : « ce1 » (le parcours d'origine) ou « gs » (grande section, non-lecteur).
const LEVELS = ['ce1', 'gs'];

function ensure_level_column(PDO $db): void
{
    if ($db->query("SHOW COLUMNS FROM pe_children LIKE 'level'")->fetch()) return;
    $db->exec("ALTER TABLE pe_children ADD COLUMN level VARCHAR(8) NOT NULL DEFAULT 'ce1' AFTER first_name");
}

function valid_level(mixed $level): string
{
    if (!is_string($level) || !in_array($level, LEVELS, true)) fail(400, 'Choisis la classe de ton enfant.');
    return $level;
}

// ---------- Réglages ----------

function setting(PDO $db, string $name): ?string
{
    $q = $db->prepare("SELECT value FROM pe_settings WHERE name = ?");
    $q->execute([$name]);
    $v = $q->fetchColumn();
    return $v === false ? null : (string) $v;
}

function set_setting(PDO $db, string $name, string $value): void
{
    $db->prepare("INSERT INTO pe_settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)")
        ->execute([$name, $value]);
}

// Tant que l'admin n'a rien choisi, c'est la configuration (SIGNUP_OPEN) qui décide.
function signup_open(PDO $db): bool
{
    $v = setting($db, 'signup_open');
    return $v === null ? (bool) (config()['signup_open'] ?? false) : $v === '1';
}

function respond(array $data): void
{
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(int $status, string $message): void
{
    http_response_code($status);
    respond(['error' => $message]);
}

function str_param(array $body, string $key, int $max = 200): string
{
    $value = $body[$key] ?? '';
    if (!is_string($value)) fail(400, 'Vérifie les informations saisies.');
    $value = trim($value);
    if (mb_strlen($value) > $max) fail(400, 'Vérifie les informations saisies.');
    return $value;
}

// ---------- Connexion ----------

function client_ip(): string
{
    return substr($_SERVER['REMOTE_ADDR'] ?? 'unknown', 0, 45);
}

function check_rate_limit(PDO $db): void
{
    $db->exec("DELETE FROM pe_attempts WHERE created_at < NOW() - INTERVAL 1 DAY");
    $q = $db->prepare("SELECT COUNT(*) FROM pe_attempts WHERE ip = ? AND created_at > NOW() - INTERVAL 15 MINUTE");
    $q->execute([client_ip()]);
    if ((int) $q->fetchColumn() >= MAX_FAILED_LOGINS) {
        fail(429, 'Trop d’essais. Attends un quart d’heure avant de réessayer.');
    }
}

function record_failed_login(PDO $db): void
{
    $db->prepare("INSERT INTO pe_attempts (ip) VALUES (?)")->execute([client_ip()]);
}

function create_session(PDO $db, string $role, int $userId): string
{
    $token = bin2hex(random_bytes(32));
    $db->prepare("INSERT INTO pe_sessions (token_hash, role, user_id, expires_at) VALUES (?, ?, ?, NOW() + INTERVAL " . SESSION_DAYS . " DAY)")
        ->execute([hash('sha256', $token), $role, $userId]);
    $db->exec("DELETE FROM pe_sessions WHERE expires_at < NOW()");
    return $token;
}

function current_session(PDO $db, array $body): ?array
{
    $token = $body['token'] ?? null;
    if (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/', $token)) return null;
    $q = $db->prepare("SELECT role, user_id FROM pe_sessions WHERE token_hash = ? AND expires_at > NOW()");
    $q->execute([hash('sha256', $token)]);
    return $q->fetch() ?: null;
}

function require_role(?array $session, string $role): int
{
    if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
    if ($session['role'] !== $role) fail(403, 'Action non autorisée.');
    return (int) $session['user_id'];
}

// ---------- Enfants ----------

function valid_child_password(string $password): void
{
    if (mb_strlen($password) < 6) fail(400, 'Mot de passe trop court : au moins 6 caractères.');
}

function make_username(PDO $db, string $firstName): string
{
    $base = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $firstName) ?: '';
    $base = substr(preg_replace('/[^a-z]/', '', strtolower($base)) ?: 'eleve', 0, 10);
    $q = $db->prepare("SELECT 1 FROM pe_children WHERE username = ?");
    for ($i = 0; $i < 50; $i++) {
        $candidate = $base . random_int(10, 99);
        $q->execute([$candidate]);
        if (!$q->fetch()) return $candidate;
    }
    return $base . random_int(1000, 9999);
}

function valid_parent_email(string $email): string
{
    $email = strtolower($email);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(400, 'Adresse e-mail invalide.');
    return $email;
}

function valid_parent_password(string $password): void
{
    if (mb_strlen($password) < 8 || !preg_match('/[a-z]/i', $password) || !preg_match('/\d/', $password)) {
        fail(400, 'Mot de passe trop simple : au moins 8 caractères, des lettres et un chiffre.');
    }
}

function parent_has_child(PDO $db, int $parentId, int $childId): bool
{
    $q = $db->prepare("SELECT 1 FROM pe_parent_children WHERE parent_id = ? AND child_id = ?");
    $q->execute([$parentId, $childId]);
    return (bool) $q->fetch();
}

function child_of_parent(PDO $db, int $parentId, mixed $childId): array
{
    $q = $db->prepare("SELECT c.* FROM pe_children c JOIN pe_parent_children pc ON pc.child_id = c.id WHERE c.id = ? AND pc.parent_id = ?");
    $q->execute([(int) $childId, $parentId]);
    $child = $q->fetch();
    if (!$child) fail(404, 'Enfant introuvable.');
    return $child;
}

// ---------- Semaines ----------

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function date_label(string $date): string
{
    $t = strtotime($date);
    return DAYS[(int) date('w', $t)] . ' ' . (int) date('j', $t) . ' ' . MONTHS[(int) date('n', $t) - 1];
}

function valid_date(mixed $date): string
{
    if (!is_string($date) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !strtotime($date)) fail(400, 'Choisis la date de l’évaluation.');
    return $date;
}

function public_week(array $w, bool $withData = true): array
{
    $data = json_decode($w['data'], true);
    // La semaine commence le lundi qui précède l'évaluation.
    $monday = date('Y-m-d', strtotime('monday this week', strtotime($w['evaluation_date'])));
    $out = [
        'id' => 'w' . $w['id'],
        'dbId' => (int) $w['id'],
        'title' => 'Semaine du ' . (int) date('j', strtotime($monday)) . ' ' . MONTHS[(int) date('n', strtotime($monday)) - 1],
        'evaluationDate' => $w['evaluation_date'],
        'evaluationLabel' => date_label($w['evaluation_date']),
        'createdAt' => $w['created_at'],
    ];
    if ($withData) $out['data'] = $data;
    else $out['summary'] = $data['summary'] ?? '';
    return $out;
}

function week_of_parent(PDO $db, int $parentId, mixed $weekId): array
{
    $q = $db->prepare("SELECT w.* FROM pe_weeks w JOIN pe_parent_children pc ON pc.child_id = w.child_id WHERE w.id = ? AND pc.parent_id = ?");
    $q->execute([(int) $weekId, $parentId]);
    $week = $q->fetch();
    if (!$week) fail(404, 'Semaine introuvable.');
    return $week;
}

// La semaine en cours : la prochaine évaluation, sinon la dernière passée.
function current_week(PDO $db, int $childId): ?array
{
    $q = $db->prepare("SELECT * FROM pe_weeks WHERE child_id = ? AND evaluation_date >= CURDATE() ORDER BY evaluation_date, id DESC LIMIT 1");
    $q->execute([$childId]);
    $w = $q->fetch();
    if (!$w) {
        $q = $db->prepare("SELECT * FROM pe_weeks WHERE child_id = ? ORDER BY evaluation_date DESC, id DESC LIMIT 1");
        $q->execute([$childId]);
        $w = $q->fetch();
    }
    return $w ? public_week($w) : null;
}

function child_weeks(PDO $db, int $childId): array
{
    $q = $db->prepare("SELECT * FROM pe_weeks WHERE child_id = ? ORDER BY evaluation_date DESC, id DESC");
    $q->execute([$childId]);
    return array_map(fn ($w) => public_week($w), $q->fetchAll());
}

function public_child(array $c, bool $withProgress = false): array
{
    $out = [
        'id' => (int) $c['id'],
        'firstName' => $c['first_name'],
        'level' => $c['level'] ?? 'ce1',
        'username' => $c['username'],
        'settings' => json_decode($c['settings'] ?? 'null', true) ?? new stdClass(),
        'progressUpdatedAt' => $c['progress_updated_at'] === null ? null : (int) $c['progress_updated_at'],
    ];
    if ($withProgress) $out['progress'] = json_decode($c['progress'] ?? 'null', true);
    return $out;
}
