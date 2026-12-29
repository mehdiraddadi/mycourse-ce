<?php
declare(strict_types=1);

const SESSION_DAYS = 180;      // la tablette reste connectée 6 mois
const MAX_FAILED_LOGINS = 20;  // par adresse IP et par quart d'heure
const MAX_CHILDREN = 10;
const MAX_PROGRESS_BYTES = 500000;
const DEFAULT_TRIAL_DAYS = 7;  // durée de l'essai gratuit d'un nouveau compte parent (réglable dans l'admin)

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
        ensure_access_column($db);
        ensure_resets_table($db);
        ensure_usage_table($db);
        ensure_programme_table($db);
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
    ensure_access_column($db);
    ensure_resets_table($db);
    ensure_usage_table($db);
    ensure_programme_table($db);
}

// Fin d'accès de chaque parent : NULL = sans limite. Les comptes qui existaient avant
// l'ajout de la colonne restent donc sans limite ; les nouveaux reçoivent l'essai gratuit.
function ensure_access_column(PDO $db): void
{
    if ($db->query("SHOW COLUMNS FROM pe_parents LIKE 'access_until'")->fetch()) return;
    $db->exec("ALTER TABLE pe_parents ADD COLUMN access_until DATETIME NULL DEFAULT NULL AFTER password_hash");
}

// Codes « mot de passe oublié » : seule leur empreinte est gardée.
function ensure_resets_table(PDO $db): void
{
    if ($db->query("SHOW TABLES LIKE 'pe_password_resets'")->fetch()) return;
    $db->exec("CREATE TABLE IF NOT EXISTS pe_password_resets (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        parent_id INT UNSIGNED NOT NULL,
        code_hash VARCHAR(255) NOT NULL,
        attempts INT UNSIGNED NOT NULL DEFAULT 0,
        used TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (parent_id, created_at),
        FOREIGN KEY (parent_id) REFERENCES pe_parents(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

// Niveau de chaque enfant : « ce1 » (le parcours d'origine), « ce2 », « cm1 » et « cm2 » (mêmes écrans), « cp » ou « gs » (grande section, non-lecteur).
const LEVELS = ['gs', 'cp', 'ce1', 'ce2', 'cm1', 'cm2'];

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

function trial_days(PDO $db): int
{
    $v = setting($db, 'trial_days');
    return $v === null ? DEFAULT_TRIAL_DAYS : max(1, (int) $v);
}

// ---------- Accès (essai gratuit, plus tard abonnement) ----------

// Crée un compte parent avec l'essai gratuit en cours.
function insert_parent(PDO $db, string $email, string $password): int
{
    $db->prepare("INSERT INTO pe_parents (email, password_hash, access_until) VALUES (?, ?, NOW() + INTERVAL ? DAY)")
        ->execute([$email, password_hash($password, PASSWORD_DEFAULT), trial_days($db)]);
    return (int) $db->lastInsertId();
}

// Colonnes à lire dans pe_parents pour public_access(). La comparaison se fait dans la base
// (son horloge et son fuseau), et l'appli reçoit un nombre de secondes, sans souci de fuseau.
const ACCESS_COLUMNS = "access_until, (access_until IS NOT NULL AND access_until <= NOW()) AS access_expired, TIMESTAMPDIFF(SECOND, NOW(), access_until) AS access_seconds";

// État d'accès d'un parent, tel que l'appli l'affiche.
function public_access(array $row): array
{
    if ($row['access_until'] === null) return ['unlimited' => true, 'expired' => false, 'secondsLeft' => null];
    return ['unlimited' => false, 'expired' => (bool) $row['access_expired'], 'secondsLeft' => max(0, (int) $row['access_seconds'])];
}

function parent_access(PDO $db, int $parentId): array
{
    $q = $db->prepare("SELECT " . ACCESS_COLUMNS . " FROM pe_parents WHERE id = ?");
    $q->execute([$parentId]);
    $row = $q->fetch();
    return $row ? public_access($row) : public_access(['access_until' => null]);
}

// Un enfant garde l'accès tant qu'au moins un de ses parents l'a.
function child_has_access(PDO $db, int $childId): bool
{
    $q = $db->prepare("SELECT 1 FROM pe_parent_children pc JOIN pe_parents p ON p.id = pc.parent_id
        WHERE pc.child_id = ? AND (p.access_until IS NULL OR p.access_until > NOW()) LIMIT 1");
    $q->execute([$childId]);
    return (bool) $q->fetch();
}

const ACCESS_ENDED_PARENT = 'Votre période d’essai est terminée. Contactez-nous pour continuer à utiliser Piou : les comptes et la progression de vos enfants sont gardés.';
const ACCESS_ENDED_CHILD = 'Ton accès à Piou est en pause. Demande à tes parents.';

// Bloque toute action d'un compte dont l'accès est terminé (code 402).
// Le parent garde « me » (pour voir l'écran de fin d'essai) et la déconnexion.
function require_access(PDO $db, ?array $session, string $action): void
{
    if (!$session || $action === 'logout') return;
    $id = (int) $session['user_id'];
    if ($session['role'] === 'parent' && $action !== 'me' && parent_access($db, $id)['expired']) fail(402, ACCESS_ENDED_PARENT);
    if ($session['role'] === 'child' && !child_has_access($db, $id)) fail(402, ACCESS_ENDED_CHILD);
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

// ---------- Mot de passe oublié ----------

const RESET_MINUTES = 15;      // durée de validité d'un code
const RESET_MAX_ATTEMPTS = 5;  // essais par code
const RESET_MAX_PER_HOUR = 3;  // e-mails par compte et par heure

// Envoie un nouveau code. Renvoie false seulement si l'e-mail n'est pas parti.
function send_reset_code(PDO $db, int $parentId, string $email): bool
{
    $db->exec("DELETE FROM pe_password_resets WHERE created_at < NOW() - INTERVAL 1 DAY");
    $q = $db->prepare("SELECT COUNT(*) FROM pe_password_resets WHERE parent_id = ? AND created_at > NOW() - INTERVAL 1 HOUR");
    $q->execute([$parentId]);
    // Limite atteinte : on n'envoie rien, sans le dire (la réponse révélerait que le compte existe).
    if ((int) $q->fetchColumn() >= RESET_MAX_PER_HOUR) return true;
    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $db->prepare("INSERT INTO pe_password_resets (parent_id, code_hash) VALUES (?, ?)")
        ->execute([$parentId, password_hash($code, PASSWORD_DEFAULT)]);
    $id = (int) $db->lastInsertId();
    $text = "Bonjour,\n\nVoici votre code pour choisir un nouveau mot de passe sur Piou :\n\n    $code\n\n"
        . "Il est valable " . RESET_MINUTES . " minutes.\n\n"
        . "Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.\n\nPiou";
    if (send_mail($email, 'Votre code Piou', $text)) return true;
    $db->prepare("DELETE FROM pe_password_resets WHERE id = ?")->execute([$id]);
    return false;
}

// Vérifie le dernier code envoyé ; il ne sert qu'une fois.
function use_reset_code(PDO $db, int $parentId, string $code): bool
{
    $q = $db->prepare("SELECT id, code_hash FROM pe_password_resets WHERE parent_id = ? ORDER BY id DESC LIMIT 1");
    $q->execute([$parentId]);
    $row = $q->fetch();
    if (!$row) return false;
    // L'essai est compté avant la vérification : des requêtes simultanées ne dépassent pas la limite.
    $try = $db->prepare("UPDATE pe_password_resets SET attempts = attempts + 1
        WHERE id = ? AND used = 0 AND attempts < " . RESET_MAX_ATTEMPTS . " AND created_at > NOW() - INTERVAL " . RESET_MINUTES . " MINUTE");
    $try->execute([$row['id']]);
    if ($try->rowCount() !== 1 || !password_verify($code, $row['code_hash'])) return false;
    $use = $db->prepare("UPDATE pe_password_resets SET used = 1 WHERE id = ? AND used = 0");
    $use->execute([$row['id']]);
    return $use->rowCount() === 1;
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
