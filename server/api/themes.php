<?php
// Évaluations sur un thème : le parent écrit un thème (« les tables de 3 et 4 ») ou photographie des fiches.
// Claude prépare l'évaluation (et, si demandé, des leçons et des exercices au format « semaine »).
// L'évaluation est un brouillon (status « draft ») jusqu'à ce que le parent l'ait relue et validée.
// Ses examens sont des pe_exams ordinaires avec module_id = « theme-<id> » : correction, notes et XP sont communes.
declare(strict_types=1);

const THEME_SUBJECTS = [
    'francais' => 'Français', 'maths' => 'Maths', 'monde' => 'Questionner le monde',
    'anglais' => 'Anglais', 'emc' => 'EMC', 'arabe' => 'Arabe', 'autre' => 'Autre',
];
const THEME_EMOJIS = ['francais' => '📚', 'maths' => '🔢', 'monde' => '🔬', 'anglais' => '💂', 'emc' => '🤝', 'arabe' => '🌙', 'autre' => '📝'];
const THEME_COUNTS = [5, 10, 15];

function theme_module_id(int $themeId): string
{
    return 'theme-' . $themeId;
}

function theme_id_of_module(string $moduleId): ?int
{
    return preg_match('/^theme-(\d+)$/', $moduleId, $m) ? (int) $m[1] : null;
}

function theme_row(int $themeId): ?array
{
    static $cache = [];
    if (!array_key_exists($themeId, $cache)) {
        $q = db()->prepare("SELECT * FROM pe_themes WHERE id = ?");
        $q->execute([$themeId]);
        $cache[$themeId] = $q->fetch() ?: null;
    }
    return $cache[$themeId];
}

// ---------------------------------------------------------------------------
// Ce que Claude doit produire
// ---------------------------------------------------------------------------

function theme_exam_schema(): array
{
    $schema = exam_schema();
    $schema['properties'] = ['titre' => ['type' => 'string'], 'emoji' => ['type' => 'string']] + $schema['properties'];
    $schema['required'] = array_keys($schema['properties']);
    return $schema;
}

function theme_subject_title(string $subject, string $class): string
{
    return $subject === 'monde' ? CLASSES[$class]['monde'] : THEME_SUBJECTS[$subject] ?? 'Autre';
}

// La classe de l'enfant à qui appartient le thème.
function theme_class(array $row): string
{
    static $cache = [];
    $id = (int) $row['child_id'];
    if (!isset($cache[$id])) {
        $q = db()->prepare("SELECT level FROM pe_children WHERE id = ?");
        $q->execute([$id]);
        $cache[$id] = course_class($q->fetchColumn() ?: null);
    }
    return $cache[$id];
}

function theme_exam_system_prompt(string $class = 'ce1'): string
{
    ['name' => $name, 'age' => $age] = CLASSES[$class];
    $rules = class_exam_rules($class);
    $help = ILLUSTRATIONS_HELP;
    return <<<PROMPT
Tu prépares une évaluation pour un élève de $name ($age) dans l'appli « Piou ».
Le parent a choisi ce qu'elle doit vérifier : un thème décrit en quelques mots, les photos des fiches de la classe,
ou les leçons et exercices déjà préparés à partir de ces fiches.
L'enfant répond sur une tablette : il touche une réponse, tape un mot ou un nombre court, ou écrit une dictée.
Les énoncés peuvent être lus à voix haute.

Règles :
- « titre » : le thème en quelques mots, comme sur un cahier (ex. « Les tables de 3 et 4 », « Le son [o] : o, au, eau »
  écrit sans crochets : « Le son o : o, au, eau »). « emoji » : un seul emoji qui illustre le thème.
- Exactement le nombre de questions demandé, toutes différentes, qui couvrent tout le thème.
- Reste fidèle au thème et aux fiches : mêmes mots, mêmes méthodes, même vocabulaire que la maîtresse.
  N'interroge pas sur des notions qui n'y sont pas.
- « partie » vaut toujours 0.
- « choix » (QCM) : 2 à 4 propositions courtes, une seule bonne ; « bonneReponse » = son indice à partir de 0. Varie la place de la bonne réponse.
- « courte » : la réponse est un nombre ou un à trois mots. « reponsesAcceptees » liste toutes les écritures correctes
  (ex. « 25 », « vingt-cinq »). Pas de question dont la réponse est une phrase.
- « dictee » : seulement si le thème porte sur l'orthographe, des mots à savoir écrire ou une dictée.
  « texte » = le mot (avec son déterminant) ou la phrase courte que l'enfant doit écrire, lu à voix haute par l'appli.
  Prends les mots et les phrases sur les fiches quand il y en a.
- Les champs qui ne servent pas au type de la question restent vides ([] , "" ou 0) ; « illustration » = « aucune » si inutile.
- « explication » : une phrase simple qui explique la bonne réponse, comme un maître bienveillant.
- Énoncés courts, sans ambiguïté, au niveau $name. Pour la lecture, mets le petit texte dans l'énoncé de chaque question qui en a besoin.
- Difficulté : « facile » = questions directes ; « moyen » = un peu de réflexion ; « difficile » = pièges classiques, deux étapes.
- Vérifie chaque bonne réponse avant de répondre.$rules

$help
PROMPT;
}

/** Les leçons et exercices déjà préparés, en texte : la source de l'évaluation (et de ses nouvelles versions). */
function week_content_text(array $content): string
{
    $lines = [];
    foreach ($content['chapters'] ?? [] as $ch) {
        $lines[] = "## {$ch['emoji']} {$ch['title']}";
        foreach ($ch['pages'] as $page) {
            foreach ($page as $b) {
                $lines[] = match ($b['t']) {
                    'say' => $b['text'],
                    'big' => $b['text'],
                    'chips' => 'Mots : ' . implode(', ', array_column($b['items'], 'text')),
                    'table' => implode(' | ', $b['head']) . "\n" . implode("\n", array_map(fn ($r) => implode(' | ', $r), $b['rows'])),
                    'blocks' => "{$b['c']} centaines, {$b['d']} dizaines, {$b['u']} unités" . ($b['caption'] ? " : {$b['caption']}" : ''),
                    'jump' => "Sur la droite : {$b['start']} " . implode(' ', array_map(fn ($s) => ($s > 0 ? '+' : '') . $s, $b['steps'])),
                    'story' => "Texte « {$b['title']} » : " . implode(' ', $b['sentences']),
                    default => '',
                };
            }
        }
    }
    foreach ($content['skills'] ?? [] as $sk) {
        $lines[] = "Compétence : {$sk['label']}";
        $dictee = array_column(array_filter($sk['items'] ?? [], fn ($it) => $it['type'] === 'dictee'), 'text');
        if ($dictee) $lines[] = 'À savoir écrire : ' . implode(' / ', $dictee);
    }
    return implode("\n", array_filter($lines, fn ($l) => $l !== ''));
}

/**
 * Prépare les questions d'une évaluation de thème.
 * Source : les leçons déjà préparées ($content), sinon les photos, sinon le thème seul.
 */
function generate_theme_exam(array $request, ?array $content, array $photos, string $difficulty, array $previous, string $class = 'ce1'): array
{
    $subject = theme_subject_title($request['subject'], $class);
    $text = "Matière : $subject\n";
    if ($request['theme'] !== '') $text .= "Thème choisi par le parent : {$request['theme']}\n";
    if ($request['notes'] !== '') $text .= "Précisions du parent : {$request['notes']}\n";
    $text .= "Difficulté : $difficulty\nNombre de questions : {$request['count']}\n";

    $blocks = [];
    if ($content) {
        $text .= "\nLes leçons et exercices préparés à partir des fiches (l'évaluation porte sur ce contenu) :\n" . week_content_text($content);
    } elseif ($photos) {
        foreach ($photos as $i => $photo) {
            $blocks[] = ['type' => 'text', 'text' => 'Fiche ' . ($i + 1) . ' :'];
            $blocks[] = ['type' => 'image', 'source' => ['type' => 'base64', 'mediaType' => $photo['mediaType'], 'data' => $photo['data']]];
        }
        $text .= "\nL'évaluation porte sur les fiches ci-dessus.";
    } else {
        $text .= "\nPas de fiche : l'évaluation suit le programme officiel de " . CLASSES[$class]['name'] . " pour ce thème.";
    }
    if ($previous) $text .= "\n\nQuestions déjà posées (ne les répète pas) :\n- " . implode("\n- ", array_slice($previous, 0, 40));
    $blocks[] = ['type' => 'text', 'text' => $text . "\n\nPrépare l'évaluation."];

    $data = claude_json(theme_exam_system_prompt($class), $blocks, theme_exam_schema(), 'medium', [
        'bad_request' => $photos ? 'Les photos n’ont pas pu être lues. Essaie avec moins de photos, bien nettes.' : 'Le service d’IA a refusé la demande. Réessaie.',
        'refusal' => 'L’IA n’a pas pu préparer cette évaluation. Essaie de formuler le thème autrement.',
    ]);
    return [
        'questions' => clean_exam_questions($data, 'mixte', 0, $request['count']),
        'title' => s($data['titre'] ?? '', 120),
        'emoji' => s($data['emoji'] ?? '', 16),
    ];
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------

function theme_request(array $row): array
{
    return (json_decode($row['request'], true) ?: []) + ['subject' => $row['subject'], 'theme' => '', 'notes' => '', 'count' => EXAM_QUESTIONS, 'difficulty' => 'auto'];
}

function theme_scores(PDO $db, int $themeId): array
{
    $q = $db->prepare("SELECT score FROM pe_exams WHERE module_id = ? AND status = 'done' ORDER BY finished_at, id");
    $q->execute([theme_module_id($themeId)]);
    return array_map('floatval', $q->fetchAll(PDO::FETCH_COLUMN));
}

function theme_exam_rows(PDO $db, int $themeId): array
{
    $q = $db->prepare("SELECT * FROM pe_exams WHERE module_id = ? ORDER BY id DESC");
    $q->execute([theme_module_id($themeId)]);
    return $q->fetchAll();
}

function public_theme(PDO $db, array $row, bool $forParent, bool $withContent = false): array
{
    $content = $row['content'] ? json_decode($row['content'], true) : null;
    $exams = theme_exam_rows($db, (int) $row['id']);
    $byStatus = fn ($status) => array_values(array_filter($exams, fn ($e) => $e['status'] === $status));
    $request = theme_request($row);
    $out = [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'emoji' => $row['emoji'],
        'subject' => $row['subject'],
        'subjectTitle' => theme_subject_title($row['subject'], theme_class($row)),
        'source' => $row['source'],
        'count' => (int) $request['count'],
        'evaluationDate' => $row['evaluation_date'],
        'evaluationLabel' => date_label($row['evaluation_date']),
        'hasExercises' => !empty($content['skills']),
        'stats' => module_stats(theme_scores($db, (int) $row['id'])),
        'pending' => array_map('exam_summary', $byStatus('ready')),
        'exams' => array_map('exam_summary', $byStatus('done')),
        'createdAt' => $row['created_at'],
    ];
    if ($forParent) {
        $out['drafts'] = array_map('exam_summary', $byStatus('draft'));
        $out['theme'] = $request['theme'];
        $out['notes'] = $request['notes'];
        $out['difficulty'] = $request['difficulty'];
        $out['summary'] = $content['summary'] ?? '';
    }
    if ($withContent && $content) {
        // Au format d'une semaine : l'appli enfant réutilise leçons, entraînements et évaluation blanche.
        $out['record'] = ['id' => 't' . $row['id'], 'title' => $row['title'], 'evaluationDate' => $row['evaluation_date'],
            'evaluationLabel' => date_label($row['evaluation_date']), 'data' => $content];
    }
    return $out;
}

/** Les thèmes d'un enfant. Côté enfant : seulement ceux dont une évaluation a été validée par le parent. */
function child_themes(PDO $db, int $childId, bool $forParent): array
{
    $q = $db->prepare("SELECT * FROM pe_themes WHERE child_id = ? ORDER BY evaluation_date DESC, id DESC");
    $q->execute([$childId]);
    $themes = array_map(fn ($row) => public_theme($db, $row, $forParent), $q->fetchAll());
    if (!$forParent) $themes = array_values(array_filter($themes, fn ($t) => $t['pending'] || $t['exams']));
    return $themes;
}

function theme_for_session(PDO $db, ?array $session, mixed $themeId): array
{
    if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
    $q = $db->prepare("SELECT t.*, c.parent_id FROM pe_themes t JOIN pe_children c ON c.id = t.child_id WHERE t.id = ?");
    $q->execute([(int) $themeId]);
    $row = $q->fetch();
    $mine = $row && ($session['role'] === 'child'
        ? (int) $row['child_id'] === (int) $session['user_id']
        : $session['role'] === 'parent' && parent_has_child($db, (int) $session['user_id'], (int) $row['child_id']));
    if (!$mine) fail(404, 'Évaluation introuvable.');
    return $row;
}

// ---------------------------------------------------------------------------
// Création d'une nouvelle évaluation pour un thème existant
// ---------------------------------------------------------------------------

function create_theme_exam(PDO $db, array $theme, string $status): int
{
    $request = theme_request($theme);
    $content = $theme['content'] ? json_decode($theme['content'], true) : null;
    $difficulty = in_array($request['difficulty'], DIFFICULTIES, true)
        ? $request['difficulty']
        : next_difficulty(theme_scores($db, (int) $theme['id']));
    $previous = [];
    foreach (array_slice(theme_exam_rows($db, (int) $theme['id']), 0, 3) as $row) {
        foreach (json_decode($row['questions'], true) ?: [] as $old) $previous[] = $old['enonce'] ?? $old['texte'] ?? '';
    }
    set_time_limit(900);
    $exam = generate_theme_exam($request, $content, [], $difficulty, array_values(array_filter($previous)), theme_class($theme));
    $db->prepare("INSERT INTO pe_exams (child_id, module_id, difficulty, status, questions) VALUES (?, ?, ?, ?, ?)")
        ->execute([$theme['child_id'], theme_module_id((int) $theme['id']), $difficulty, $status, json_encode($exam['questions'], JSON_UNESCAPED_UNICODE)]);
    return (int) $db->lastInsertId();
}

function parent_exam(PDO $db, int $parentId, mixed $examId): array
{
    $q = $db->prepare("SELECT e.* FROM pe_exams e JOIN pe_parent_children pc ON pc.child_id = e.child_id WHERE e.id = ? AND pc.parent_id = ?");
    $q->execute([(int) $examId, $parentId]);
    $row = $q->fetch();
    if (!$row) fail(404, 'Examen introuvable.');
    return $row;
}

// ---------------------------------------------------------------------------
// Actions de l'API
// ---------------------------------------------------------------------------

function handle_themes(PDO $db, ?array $session, string $action, array $body): void
{
    switch ($action) {
        case 'theme_create': {
            // Le parent : un thème écrit, ou des photos des fiches. L'évaluation est créée en brouillon.
            $parentId = require_role($session, 'parent');
            $child = child_of_parent($db, $parentId, $body['childId'] ?? 0);
            $source = ($body['source'] ?? '') === 'photos' ? 'photos' : 'theme';
            $subject = is_string($body['subject'] ?? null) && isset(THEME_SUBJECTS[$body['subject']]) ? $body['subject'] : 'autre';
            $theme = str_param($body, 'theme', 300);
            $notes = str_param($body, 'notes', 1000);
            $count = in_array($body['count'] ?? null, THEME_COUNTS, true) ? $body['count'] : EXAM_QUESTIONS;
            $difficulty = in_array($body['difficulty'] ?? null, DIFFICULTIES, true) ? $body['difficulty'] : 'auto';
            $date = valid_date($body['evaluationDate'] ?? null);
            $photos = $source === 'photos' ? clean_photos($body['photos'] ?? null) : [];
            if ($source === 'theme' && mb_strlen($theme) < 3) fail(400, 'Écris le thème de l’évaluation.');
            // Avec des photos, les leçons sont toujours préparées : elles gardent le contenu des fiches
            // pour les prochaines versions de l'évaluation (les photos, elles, ne sont pas gardées).
            $withExercises = $source === 'photos' || !empty($body['withExercises']);
            $request = ['subject' => $subject, 'theme' => $theme, 'notes' => $notes, 'count' => $count, 'difficulty' => $difficulty];

            $class = course_class($child['level'] ?? null);
            $subjectTitle = theme_subject_title($subject, $class);

            // Les leçons et exercices coûtent autant qu'une semaine de révision : ils comptent comme une semaine.
            ai_reserve($db, [$parentId], $withExercises ? ['week', 'exam'] : ['exam']);
            set_time_limit(900);
            $content = null;
            if ($withExercises) {
                $about = $subjectTitle . ($theme !== '' ? " : $theme" : '');
                $content = generate_week($photos, date_label($date), $source === 'photos' ? trim($about . "\n" . $notes) : $notes, $about, $class);
            }
            $level = $difficulty === 'auto' ? 'facile' : $difficulty;
            $exam = generate_theme_exam($request, $content, $content ? [] : $photos, $level, [], $class);
            $title = $exam['title'] ?: ($theme !== '' ? mb_substr($theme, 0, 120) : 'Évaluation de ' . $subjectTitle);
            $emoji = $exam['emoji'] ?: THEME_EMOJIS[$subject];

            $db->beginTransaction();
            $db->prepare("INSERT INTO pe_themes (child_id, title, emoji, subject, source, request, content, evaluation_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
                ->execute([$child['id'], $title, $emoji, $subject, $source, json_encode($request, JSON_UNESCAPED_UNICODE),
                    $content ? json_encode($content, JSON_UNESCAPED_UNICODE) : null, $date]);
            $themeId = (int) $db->lastInsertId();
            $db->prepare("INSERT INTO pe_exams (child_id, module_id, difficulty, status, questions) VALUES (?, ?, ?, 'draft', ?)")
                ->execute([$child['id'], theme_module_id($themeId), $level, json_encode($exam['questions'], JSON_UNESCAPED_UNICODE)]);
            $examId = (int) $db->lastInsertId();
            $db->commit();
            ai_keep();
            respond(['themeId' => $themeId, 'examId' => $examId]);
        }

        case 'theme_get': {
            $row = theme_for_session($db, $session, $body['themeId'] ?? 0);
            respond(['theme' => public_theme($db, $row, $session['role'] === 'parent', true)]);
        }

        case 'theme_delete': {
            $parentId = require_role($session, 'parent');
            $row = theme_for_session($db, $session, $body['themeId'] ?? 0);
            $db->prepare("DELETE FROM pe_exams WHERE module_id = ? AND child_id = ?")->execute([theme_module_id((int) $row['id']), $row['child_id']]);
            $db->prepare("DELETE FROM pe_themes WHERE id = ?")->execute([$row['id']]);
            respond(['ok' => true]);
        }

        case 'theme_exam_create': {
            // L'enfant refait l'évaluation : une nouvelle version, sans reposer les mêmes questions.
            // Le parent a déjà validé une première évaluation de ce thème : la nouvelle est prête tout de suite.
            $childId = require_role($session, 'child');
            $row = theme_for_session($db, $session, $body['themeId'] ?? 0);
            $exams = theme_exam_rows($db, (int) $row['id']);
            foreach ($exams as $e) {
                if ($e['status'] === 'ready') respond(['id' => (int) $e['id']]);
            }
            if (!array_filter($exams, fn ($e) => $e['status'] === 'done')) fail(404, 'Évaluation introuvable.');
            ai_reserve_child($db, $childId, ['exam']);
            $id = create_theme_exam($db, $row, 'ready');
            ai_keep();
            respond(['id' => $id]);
        }

        case 'exam_publish': {
            // Le parent a relu le brouillon : il a pu retirer des questions.
            $parentId = require_role($session, 'parent');
            $row = parent_exam($db, $parentId, $body['examId'] ?? 0);
            if ($row['status'] !== 'draft') fail(400, 'Cette évaluation est déjà validée.');
            $remove = array_map('intval', is_array($body['remove'] ?? null) ? $body['remove'] : []);
            $questions = array_values(array_filter(json_decode($row['questions'], true) ?: [], fn ($q) => !in_array($q['numero'], $remove, true)));
            if (count($questions) < 3) fail(400, 'Garde au moins 3 questions.');
            foreach ($questions as $i => &$q) $q['numero'] = $i + 1;
            unset($q);
            $db->prepare("UPDATE pe_exams SET status = 'ready', questions = ? WHERE id = ?")
                ->execute([json_encode($questions, JSON_UNESCAPED_UNICODE), $row['id']]);
            respond(['ok' => true]);
        }

        case 'exam_regenerate': {
            // Brouillon qui ne convient pas : on en prépare un autre, sans reposer les mêmes questions.
            $parentId = require_role($session, 'parent');
            $row = parent_exam($db, $parentId, $body['examId'] ?? 0);
            $themeId = theme_id_of_module($row['module_id']);
            if ($row['status'] !== 'draft' || $themeId === null) fail(400, 'Seul un brouillon peut être préparé à nouveau.');
            ai_reserve($db, [$parentId], ['exam']);
            $id = create_theme_exam($db, theme_row($themeId), 'draft');
            ai_keep();
            $db->prepare("DELETE FROM pe_exams WHERE id = ?")->execute([$row['id']]);
            respond(['id' => $id]);
        }

        case 'exam_delete': {
            $parentId = require_role($session, 'parent');
            $row = parent_exam($db, $parentId, $body['examId'] ?? 0);
            if ($row['status'] === 'done') fail(400, 'Un examen déjà passé ne peut pas être supprimé.');
            $db->prepare("DELETE FROM pe_exams WHERE id = ?")->execute([$row['id']]);
            respond(['ok' => true]);
        }

        default:
            fail(400, 'Action inconnue.');
    }
}
