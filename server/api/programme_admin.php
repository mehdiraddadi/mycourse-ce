<?php
// Le programme (CE1, CE2, CM1, CM2) modifiable depuis l'espace admin. La base du programme reste dans programme*.php ;
// la table pe_programme_changes garde seulement les changements : titre, emoji, consigne pour l'IA, masqué, ordre.
// L'identifiant d'une matière ou d'un module ne change jamais : c'est lui qui relie les cours, les examens et les notes.
declare(strict_types=1);

const TITLE_MAX = 80;
const PROMPT_MIN = 20;
const PROMPT_MAX = 1500;

function ensure_programme_table(PDO $db): void
{
    if ($db->query("SHOW TABLES LIKE 'pe_programme_changes'")->fetch()) return;
    // NULL = comme l'original. content_at : dernier changement du titre ou de la consigne (le cours est-il à refaire ?).
    $db->exec("CREATE TABLE IF NOT EXISTS pe_programme_changes (
        class VARCHAR(8) NOT NULL,
        kind ENUM('subject','module') NOT NULL,
        item_id VARCHAR(80) NOT NULL,
        title VARCHAR(120) NULL,
        emoji VARCHAR(16) NULL,
        description TEXT NULL,
        hidden TINYINT(1) NOT NULL DEFAULT 0,
        position INT NULL,
        content_at DATETIME NULL,
        PRIMARY KEY (class, kind, item_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

// [classe][subject|module][identifiant] => ligne. $fresh : relire après un changement.
function programme_changes(bool $fresh = false): array
{
    static $changes = null;
    if ($changes === null || $fresh) {
        $changes = [];
        foreach (db()->query("SELECT * FROM pe_programme_changes")->fetchAll() as $row) {
            $changes[$row['class']][$row['kind']][$row['item_id']] = $row;
        }
    }
    return $changes;
}

function apply_change(array $item, ?array $change): array
{
    foreach (['title', 'emoji', 'description'] as $field) {
        if (isset($change[$field], $item[$field])) $item[$field] = $change[$field];
    }
    return $item + ['hidden' => (bool) ($change['hidden'] ?? false)];
}

// L'ordre choisi par l'admin ; un module ajouté plus tard dans le code se place à la fin.
function sort_by_position(array $items, array $changes): array
{
    $position = fn ($item) => (int) ($changes[$item['id']]['position'] ?? PHP_INT_MAX);
    usort($items, fn ($a, $b) => $position($a) <=> $position($b));
    return $items;
}

// Le programme d'origine avec les changements de l'admin ; chaque matière et module a « hidden ».
function apply_programme_changes(array $subjects, string $class): array
{
    $changes = programme_changes()[$class] ?? [];
    $ofModules = $changes['module'] ?? [];
    $ofSubjects = $changes['subject'] ?? [];
    $subjects = array_map(function ($s) use ($ofModules, $ofSubjects) {
        $s['modules'] = sort_by_position(array_map(fn ($m) => apply_change($m, $ofModules[$m['id']] ?? null), $s['modules']), $ofModules);
        return apply_change($s, $ofSubjects[$s['id']] ?? null);
    }, $subjects);
    return sort_by_position($subjects, $ofSubjects);
}

// Ce que voient les familles : sans ce qui est masqué, ni les matières devenues vides.
function visible_programme(string $class): array
{
    $subjects = [];
    foreach (programme($class) as $s) {
        $s['modules'] = array_values(array_filter($s['modules'], fn ($m) => !$m['hidden']));
        if (!$s['hidden'] && $s['modules']) $subjects[] = $s;
    }
    return $subjects;
}

// ---------------------------------------------------------------------------
// Actions de l'admin
// ---------------------------------------------------------------------------

function admin_class(array $body): string
{
    $class = $body['class'] ?? null;
    if (!is_string($class) || !isset(CLASSES[$class])) fail(400, 'Classe inconnue.');
    return $class;
}

// La matière ou le module visé, tel qu'il est dans le code : [genre, élément].
function admin_item(array $body, string $class): array
{
    $kind = $body['kind'] ?? null;
    foreach (programme_original($class) as $s) {
        if ($kind === 'subject' && $s['id'] === ($body['id'] ?? null)) return [$kind, $s];
        if ($kind !== 'module') continue;
        foreach ($s['modules'] as $m) if ($m['id'] === ($body['id'] ?? null)) return [$kind, $m];
    }
    fail(404, 'Matière ou module introuvable.');
}

function save_change(PDO $db, string $class, string $kind, string $id, array $values): void
{
    $columns = array_keys($values);
    $db->prepare("INSERT INTO pe_programme_changes (class, kind, item_id, " . implode(', ', $columns) . ")
        VALUES (?, ?, ?" . str_repeat(', ?', count($columns)) . ")
        ON DUPLICATE KEY UPDATE " . implode(', ', array_map(fn ($c) => "$c = VALUES($c)", $columns)))
        ->execute([$class, $kind, $id, ...array_values($values)]);
}

// Enregistre titre, emoji et consigne (null = original). Si le titre ou la consigne change, le cours déjà écrit est signalé.
function save_content(PDO $db, string $class, string $kind, array $original, array $values): void
{
    $before = programme_changes()[$class][$kind][$original['id']] ?? [];
    foreach (['title', 'description'] as $field) {
        if (array_key_exists($field, $values) && $values[$field] !== ($before[$field] ?? null)) {
            $values['content_at'] = $db->query("SELECT NOW()")->fetchColumn();
        }
    }
    save_change($db, $class, $kind, $original['id'], $values);
}

function admin_programme(PDO $db, string $class): array
{
    programme_changes(true);
    $changes = programme_changes()[$class] ?? [];
    $courses = $db->query("SELECT module_id, updated_at FROM pe_courses")->fetchAll(PDO::FETCH_KEY_PAIR);
    $exams = $db->query("SELECT module_id, COUNT(*) FROM pe_exams GROUP BY module_id")->fetchAll(PDO::FETCH_KEY_PAIR);
    $originals = [];
    foreach (programme_original($class) as $s) {
        $originals['subject'][$s['id']] = $s;
        foreach ($s['modules'] as $m) $originals['module'][$m['id']] = $m;
    }
    $common = function (string $kind, array $item) use ($changes, $originals) {
        $o = $originals[$kind][$item['id']];
        $fields = $kind === 'module' ? ['title', 'emoji', 'description'] : ['title', 'emoji'];
        $out = ['id' => $item['id'], 'hidden' => $item['hidden'], 'edited' => false];
        foreach ($fields as $f) {
            $out[$f] = $item[$f];
            $out['original'][$f] = $o[$f];
            if ($item[$f] !== $o[$f]) $out['edited'] = true;
        }
        return $out;
    };
    $moved = fn (string $kind, array $items) => (bool) array_filter($items, fn ($i) => isset($changes[$kind][$i['id']]['position']));
    $subjects = programme($class);
    return [
        'class' => $class,
        'className' => CLASSES[$class]['name'],
        'classes' => array_map(fn ($id) => ['id' => $id, 'name' => CLASSES[$id]['name']], array_keys(CLASSES)),
        'moved' => $moved('subject', $subjects),
        'subjects' => array_map(fn ($s) => $common('subject', $s) + [
            'color' => $s['color'],
            'groups' => $s['groups'],
            'moved' => $moved('module', $s['modules']),
            'modules' => array_map(function ($m) use ($common, $changes, $courses, $exams) {
                $written = $courses[$m['id']] ?? null;
                $changedAt = $changes['module'][$m['id']]['content_at'] ?? null;
                return $common('module', $m) + [
                    'group' => $m['group'],
                    'course' => $written === null ? 'none' : ($changedAt !== null && $changedAt >= $written ? 'outdated' : 'ready'),
                    'exams' => (int) ($exams[$m['id']] ?? 0),
                ];
            }, $s['modules']),
        ], $subjects),
    ];
}

// Monte ou descend d'une place : une matière dans la classe, un module dans sa rubrique.
function move_item(PDO $db, string $class, string $kind, string $id, int $step): void
{
    $items = programme($class);
    if ($kind === 'module') {
        foreach ($items as $s) {
            $found = array_filter($s['modules'], fn ($m) => $m['id'] === $id);
            if (!$found) continue;
            $group = reset($found)['group'];
            $items = array_values(array_filter($s['modules'], fn ($m) => $m['group'] === $group));
            break;
        }
    }
    $ids = array_column($items, 'id');
    $from = array_search($id, $ids, true);
    $to = $from + $step;
    if (!isset($ids[$to])) return;
    [$ids[$from], $ids[$to]] = [$ids[$to], $ids[$from]];
    $db->beginTransaction();
    foreach ($ids as $position => $one) save_change($db, $class, $kind, $one, ['position' => $position]);
    $db->commit();
}

function handle_admin_programme(PDO $db, string $action, array $body): void
{
    $class = admin_class($body);
    switch ($action) {
        case 'admin_programme':
            break;

        case 'admin_programme_save': {
            [$kind, $original] = admin_item($body, $class);
            $values = ['title' => str_param($body, 'title', TITLE_MAX), 'emoji' => str_param($body, 'emoji', 12)];
            if ($values['title'] === '') fail(400, 'Écris un titre.');
            if ($values['emoji'] === '' || preg_match('/[\p{L}<>]/u', $values['emoji'])) fail(400, 'Choisis un emoji.');
            if ($kind === 'module') {
                $values['description'] = str_param($body, 'description', PROMPT_MAX);
                if (mb_strlen($values['description']) < PROMPT_MIN) fail(400, 'Écris une consigne plus précise pour l’IA (' . PROMPT_MIN . ' caractères au moins).');
            }
            foreach ($values as $field => $value) if ($value === $original[$field]) $values[$field] = null;
            save_content($db, $class, $kind, $original, $values);
            break;
        }

        case 'admin_programme_hide': {
            [$kind, $original] = admin_item($body, $class);
            if (!is_bool($body['hidden'] ?? null)) fail(400, 'Réglage invalide.');
            save_change($db, $class, $kind, $original['id'], ['hidden' => $body['hidden'] ? 1 : 0]);
            break;
        }

        case 'admin_programme_move': {
            [$kind, $original] = admin_item($body, $class);
            $step = $body['step'] ?? null;
            if ($step !== 1 && $step !== -1) fail(400, 'Déplacement invalide.');
            move_item($db, $class, $kind, $original['id'], $step);
            break;
        }

        // Titre, emoji et consigne d'origine (le reste, masqué ou ordre, ne change pas).
        case 'admin_programme_restore': {
            [$kind, $original] = admin_item($body, $class);
            save_content($db, $class, $kind, $original, ['title' => null, 'emoji' => null, 'description' => null]);
            break;
        }

        // Ordre d'origine : des matières de la classe, ou des modules d'une matière (subjectId).
        case 'admin_programme_order': {
            $subjectId = $body['subjectId'] ?? null;
            if ($subjectId === null) {
                $kind = 'subject';
                $ids = array_column(programme_original($class), 'id');
            } else {
                $kind = 'module';
                $ids = array_column(admin_item(['kind' => 'subject', 'id' => $subjectId], $class)[1]['modules'], 'id');
            }
            $db->prepare("UPDATE pe_programme_changes SET position = NULL WHERE class = ? AND kind = ? AND item_id IN (" . implode(',', array_fill(0, count($ids), '?')) . ")")
                ->execute([$class, $kind, ...$ids]);
            break;
        }

        // L'ancien cours reste en place tant que le nouveau n'est pas prêt.
        case 'admin_course_redo': {
            [$kind, $original] = admin_item($body, $class);
            if ($kind !== 'module') fail(400, 'Choisis un module.');
            ensure_course($db, find_module($original['id']), true);
            break;
        }

        default:
            fail(400, 'Action inconnue.');
    }
    respond(admin_programme($db, $class));
}
