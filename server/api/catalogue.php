<?php
// Programme (CE1, CE2, CM1, CM2) : cours (un par module, commun à tous les enfants) et examens (10 questions, par enfant).
// Les cours et les examens sont rédigés par Claude, puis vérifiés ici avant d'être enregistrés.
declare(strict_types=1);

require_once __DIR__ . '/programme.php';

const EXAM_QUESTIONS = 10;
const DIFFICULTIES = ['facile', 'moyen', 'difficile'];

// ---------------------------------------------------------------------------
// Schémas JSON imposés à Claude
// ---------------------------------------------------------------------------

function illustration_schema(): array
{
    $str = ['type' => 'string'];
    $int = ['type' => 'integer'];
    return ['anyOf' => [
        obj(['type' => ['const' => 'aucune']]),
        obj(['type' => ['const' => 'blocs'], 'centaines' => $int, 'dizaines' => $int, 'unites' => $int, 'legende' => $str]),
        obj(['type' => ['const' => 'droite'], 'debut' => $int, 'fin' => $int, 'pas' => $int, 'marques' => ['type' => 'array', 'items' => $int], 'legende' => $str]),
        obj(['type' => ['const' => 'tableau'], 'entetes' => str_list(), 'lignes' => ['type' => 'array', 'items' => str_list()], 'legende' => $str]),
        obj(['type' => ['const' => 'etiquettes'], 'mots' => str_list(), 'legende' => $str]),
        obj(['type' => ['const' => 'horloge'], 'heures' => $int, 'minutes' => $int, 'legende' => $str]),
        obj(['type' => ['const' => 'formes'], 'formes' => ['type' => 'array', 'items' => ['enum' => ['carre', 'rectangle', 'triangle', 'cercle', 'losange']]], 'legende' => $str]),
        obj(['type' => ['const' => 'objets'], 'groupes' => ['type' => 'array', 'items' => obj(['emoji' => $str, 'nombre' => $int])], 'legende' => $str]),
    ]];
}

function course_schema(): array
{
    $str = ['type' => 'string'];
    return obj([
        'introduction' => $str,
        'parties' => ['type' => 'array', 'items' => obj([
            'titre' => $str,
            'texte' => $str,
            'exemples' => str_list(),
            'illustration' => illustration_schema(),
        ])],
        'aRetenir' => str_list(),
        'astuce' => $str,
    ]);
}

function exam_schema(): array
{
    // Un seul type de question « à plat » : le schéma reste assez petit pour l'API.
    $str = ['type' => 'string'];
    $int = ['type' => 'integer'];
    return obj([
        'questions' => ['type' => 'array', 'items' => obj([
            'type' => ['enum' => ['choix', 'courte', 'dictee']],
            'enonce' => $str,
            'illustration' => illustration_schema(),
            'choix' => str_list(),
            'bonneReponse' => $int,
            'reponsesAcceptees' => str_list(),
            'texte' => $str,
            'explication' => $str,
            'partie' => $int,
        ])],
    ]);
}

const ILLUSTRATIONS_HELP = <<<TXT
Illustrations possibles (« aucune » si elle n'apporte rien) :
- blocs : un nombre en plaques (centaines), barres (dizaines) et cubes (unités), chacun entre 0 et 9.
- droite : une droite graduée de « debut » à « fin » avec un « pas » (au plus 20 graduations), « marques » = nombres mis en évidence.
- tableau : un petit tableau (entêtes + lignes de même longueur, au plus 6 lignes).
- etiquettes : des mots ou syllabes que l'enfant touche pour les entendre (au plus 12).
- horloge : une horloge à aiguilles (heures 0-23, minutes 0-59, de 5 en 5).
- formes : des figures géométriques (carre, rectangle, triangle, cercle, losange).
- objets : des groupes d'objets à compter (un emoji, un nombre de 1 à 20 par groupe, au plus 5 groupes).
« legende » : une phrase courte sous l'illustration (peut être vide).
TXT;

// Ce qui change dans les consignes à partir du CE2 (rien pour le CE1).
function class_exam_rules(string $class): string
{
    if ($class === 'ce2') return <<<TXT

- Les énoncés font 1 à 3 phrases courtes.
- Respecte les limites du programme de CE2 : nombres entiers jusqu'à 10 000, fractions inférieures ou égales à 1 et de dénominateur 12 au plus,
  virgule seulement pour les prix. Ni COD, ni COI, ni complément circonstanciel, ni verbes du 2e groupe, ni division posée, ni aire. Pas de notion de CM1.
- Écris une fraction avec une barre oblique (3/4), un prix avec une virgule (3,50 €).
- Réponse avec une unité : dis dans l'énoncé dans quelle unité répondre, et accepte le nombre seul et le nombre avec l'unité.
- Pour comparer avec <, > ou =, utilise « choix ».
- Problème : « explication » montre le raisonnement étape par étape, avec les calculs.
- « droite » ne montre que des nombres entiers : pour des fractions ou des prix, utilise un tableau ou rien.
TXT;
    if (!is_cm($class)) return '';
    $limits = $class === 'cm1'
        ? "nombres entiers jusqu'à 999 999, décimaux jusqu'aux centièmes, fractions de dénominateur\n  20 au plus (ou 100). Pas de notion de CM2."
        : "nombres entiers jusqu'à 999 999 999, décimaux jusqu'aux millièmes, fractions de dénominateur\n  60 au plus (ou 100, ou 1000 écrit sans espace). Pas de notion de 6e.";
    $name = CLASSES[$class]['name'];
    return <<<TXT

- L'élève lit seul : les énoncés peuvent faire 2 à 4 phrases, le vocabulaire des leçons est attendu (COD, dénominateur…).
- Respecte les limites du programme de $name : $limits
- Écris une fraction avec une barre oblique (3/4), un décimal avec une virgule (4,17), un grand nombre avec une espace (34 605).
- Réponse décimale ou fraction en « courte » : liste toutes les écritures justes (« 2,5 » et « 2,50 »). Si l'unité compte, dis dans
  l'énoncé dans quelle unité répondre et accepte le nombre seul et le nombre avec l'unité.
- Pour comparer avec <, > ou =, utilise « choix ».
- Problème : « explication » montre le raisonnement étape par étape, avec les calculs.
- « droite » ne montre que des nombres entiers : pour des fractions ou des décimaux, utilise un tableau ou rien.
TXT;
}

// À partir du CE2 : consignes propres à la matière, ajoutées à la demande (rien pour le CE1, le français et les maths).
function subject_rules(array $mod): string
{
    if ($mod['class'] === 'ce1') return '';
    $facts = "Seulement des faits établis et des chiffres sûrs (arrondis si besoin) ; pas de citation ni de personnage inventés.\n"
        . "L'enfant ne voit ni carte, ni photo, ni schéma : n'écris jamais « regarde la carte » ou « observe le document ». Décris, ou utilise un tableau.\n"
        . "Écris les dates en toutes lettres (« 14 juillet 1789 »), jamais avec des barres obliques.\n";
    $rules = match ($mod['subject']) {
        'histoire' => $facts . "Une frise peut être un tableau (date, évènement). Sujets graves (guerre, esclavage, génocide) : ton sobre et respectueux, "
            . "sans détail violent, sans mise en scène ni question où l'enfant se met à la place d'un bourreau ou d'une victime.\n"
            . "Réponse « courte » : une date, un nom ou un mot du cours, avec toutes ses écritures (« Louis XIV », « Louis 14 »).\n",
        'geographie' => $facts . "Parle des habitants avec respect, sans cliché. Un pays n'est pas un continent.\n",
        'monde' => $facts . "Une frise peut être un tableau (date, évènement). Les expériences proposées sont sans danger et faisables à la maison avec un adulte, "
            . "jamais avec une prise électrique. Parle des habitants d'ailleurs et d'autrefois avec respect, sans cliché.\n",
        'sciences' => $facts . "Les expériences proposées sont sans danger et faisables à la maison avec un adulte. Corps humain : vocabulaire scientifique, "
            . "ton rassurant, jamais de remarque sur l'apparence ou le poids.\n",
        'emc' => $facts . "Reste neutre : aucune opinion politique ou religieuse, aucun parti ni élu actuel cité. Pars de situations de la vie d'un élève.\n",
        'anglais' => "Énoncés et explications en français ; mots et phrases à apprendre en anglais britannique, courts, de niveau A1, avec leur sens en français.\n"
            . "Réponse « courte » : un à trois mots anglais ; accepte les formes courtes et longues (« I'm », « I am ») et l'orthographe américaine.\n",
        'arabe' => "Énoncés et explications en français ; mots arabes en arabe standard, toujours avec leurs voyelles, leur prononciation et leur sens.\n"
            . "L'enfant n'a pas de clavier arabe : si la réponse est en arabe, utilise « choix ». Une réponse « courte » est en français ou en chiffres.\n",
        default => '',
    };
    return $rules === '' ? '' : "Consignes pour cette matière :\n$rules";
}

function course_system_prompt(string $class = 'ce1'): string
{
    ['name' => $name, 'age' => $age] = CLASSES[$class];
    $help = ILLUSTRATIONS_HELP;
    $reading = is_cm($class)
        ? 'L\'enfant lit seul. Ton simple et direct, jamais bébé ; chaque partie peut aussi être lue à voix haute.'
        : 'L\'enfant lit encore lentement : chaque partie peut être lue à voix haute par la synthèse vocale du navigateur.';
    $more = is_cm($class) ? <<<TXT


Pour le $name : emploie le vocabulaire exact de la leçon et explique-le la première fois. Donne la méthode étape par étape, avec un exemple
entièrement traité, et montre l'erreur la plus fréquente. Reste dans les limites indiquées dans « Contenu à couvrir ».
Écris une fraction avec une barre oblique (3/4), un décimal avec une virgule (4,17), un grand nombre avec une espace (34 605).
« droite » ne montre que des nombres entiers : pour des fractions ou des décimaux, utilise un tableau ou rien.
TXT : '';
    if ($class === 'ce2') $more = <<<TXT


Pour le CE2 : explique chaque mot nouveau la première fois. Donne la méthode étape par étape, avec un exemple entièrement traité, et montre
l'erreur la plus fréquente. Reste dans les limites indiquées dans « Contenu à couvrir ».
Écris une fraction avec une barre oblique (3/4), un prix avec une virgule (3,50 €).
« droite » ne montre que des nombres entiers : pour des fractions ou des prix, utilise un tableau ou rien.
TXT;
    return <<<PROMPT
Tu écris un cours pour un élève de $name ($age) dans l'appli « Piou », du nom de sa mascotte, un petit oiseau qui accompagne l'enfant.
$reading

Écris en français, avec des phrases courtes et des mots simples, en tutoyant l'enfant. Conforme au programme officiel de $name.

- « introduction » : 2 ou 3 phrases chaleureuses qui donnent envie (une situation de la vie de tous les jours).
- « parties » : 3 à 5 parties, dans un ordre logique. Pour chacune :
  - « titre » court ;
  - « texte » : 2 à 5 phrases qui expliquent la notion. Paragraphes séparés par une ligne vide. Mets les mots importants en **gras**.
  - « exemples » : 2 à 4 exemples concrets, courts.
  - « illustration » : quand elle aide vraiment à comprendre.
- « aRetenir » : 3 à 5 phrases-clés, très courtes.
- « astuce » : un moyen simple de ne pas se tromper (1 ou 2 phrases).

Pas de symboles phonétiques comme [ã] : écris « le son an ». Pour l'arabe et l'anglais, donne aussi la prononciation ou le sens en français.$more

$help
PROMPT;
}

function exam_system_prompt(string $class = 'ce1'): string
{
    ['name' => $name, 'age' => $age] = CLASSES[$class];
    $rules = class_exam_rules($class);
    $help = ILLUSTRATIONS_HELP;
    return <<<PROMPT
Tu prépares un examen pour un élève de $name ($age) dans l'appli « Piou », sur un module du programme et son cours.
L'enfant répond sur une tablette : il touche une réponse ou tape un mot ou un nombre court. Les énoncés peuvent être lus à voix haute.

Règles :
- Exactement le nombre de questions demandé, toutes différentes, sur toutes les parties du cours.
- « partie » = le numéro (à partir de 1) de la partie du cours concernée, 0 si aucune.
- « choix » (QCM) : 2 à 4 propositions courtes, une seule bonne ; « bonneReponse » = son indice à partir de 0. Varie la place de la bonne réponse.
- « courte » : la réponse est un nombre ou un à trois mots. « reponsesAcceptees » liste toutes les écritures correctes
  (ex. « 25 », « vingt-cinq » ; « elle » ; « chantons »). Pas de question dont la réponse est une phrase.
- « dictee » : uniquement pour les modules de dictée. « texte » = ce que l'enfant doit écrire (lu à voix haute par l'appli).
- Les champs qui ne servent pas au type de la question restent vides ([] , "" ou 0) ; « illustration » = « aucune » si inutile.
- « explication » : une phrase simple qui explique la bonne réponse, comme un maître bienveillant.
- Énoncés courts, sans ambiguïté, au niveau $name. Pour la lecture, mets le petit texte dans l'énoncé de chaque question qui en a besoin.
- Difficulté : « facile » = questions directes ; « moyen » = un peu de réflexion ; « difficile » = pièges classiques, deux étapes.
- Vérifie chaque bonne réponse avant de répondre.$rules

$help
PROMPT;
}

// ---------------------------------------------------------------------------
// Vérification de ce que Claude renvoie
// ---------------------------------------------------------------------------

function clamp_int(mixed $v, int $min, int $max): int
{
    return max($min, min($max, is_int($v) ? $v : (int) $v));
}

function clean_illustration(mixed $ill): ?array
{
    if (!is_array($ill)) return null;
    $legende = s($ill['legende'] ?? '', 200);
    switch ($ill['type'] ?? '') {
        case 'blocs':
            $c = clamp_int($ill['centaines'] ?? 0, 0, 9);
            $d = clamp_int($ill['dizaines'] ?? 0, 0, 9);
            $u = clamp_int($ill['unites'] ?? 0, 0, 9);
            return $c + $d + $u ? ['type' => 'blocs', 'centaines' => $c, 'dizaines' => $d, 'unites' => $u, 'legende' => $legende] : null;
        case 'droite':
            $debut = (int) ($ill['debut'] ?? 0);
            $pas = max(1, (int) ($ill['pas'] ?? 1));
            $fin = (int) ($ill['fin'] ?? 0);
            if ($fin <= $debut || ($fin - $debut) / $pas > 20) return null;
            $marques = array_values(array_filter(array_map('intval', is_array($ill['marques'] ?? null) ? $ill['marques'] : []), fn ($x) => $x >= $debut && $x <= $fin));
            return ['type' => 'droite', 'debut' => $debut, 'fin' => $fin, 'pas' => $pas, 'marques' => array_slice($marques, 0, 10), 'legende' => $legende];
        case 'tableau':
            $head = str_array($ill['entetes'] ?? [], 6);
            $rows = [];
            foreach (array_slice(is_array($ill['lignes'] ?? null) ? $ill['lignes'] : [], 0, 8) as $row) {
                $cells = array_map(fn ($x) => s($x, 80), array_slice(is_array($row) ? $row : [], 0, 6));
                if ($cells) $rows[] = $cells;
            }
            return $rows ? ['type' => 'tableau', 'entetes' => $head, 'lignes' => $rows, 'legende' => $legende] : null;
        case 'etiquettes':
            $mots = str_array($ill['mots'] ?? [], 12);
            return $mots ? ['type' => 'etiquettes', 'mots' => $mots, 'legende' => $legende] : null;
        case 'horloge':
            return ['type' => 'horloge', 'heures' => clamp_int($ill['heures'] ?? 0, 0, 23), 'minutes' => clamp_int($ill['minutes'] ?? 0, 0, 59), 'legende' => $legende];
        case 'formes':
            $formes = array_values(array_intersect(is_array($ill['formes'] ?? null) ? $ill['formes'] : [], ['carre', 'rectangle', 'triangle', 'cercle', 'losange']));
            return $formes ? ['type' => 'formes', 'formes' => array_slice($formes, 0, 6), 'legende' => $legende] : null;
        case 'objets':
            $groupes = [];
            foreach (array_slice(is_array($ill['groupes'] ?? null) ? $ill['groupes'] : [], 0, 5) as $g) {
                $emoji = s($g['emoji'] ?? '', 16);
                if ($emoji !== '') $groupes[] = ['emoji' => $emoji, 'nombre' => clamp_int($g['nombre'] ?? 1, 1, 20)];
            }
            return $groupes ? ['type' => 'objets', 'groupes' => $groupes, 'legende' => $legende] : null;
        default:
            return null;
    }
}

function clean_course(array $c): array
{
    $parties = [];
    foreach (array_slice(is_array($c['parties'] ?? null) ? $c['parties'] : [], 0, 8) as $p) {
        if (!is_array($p)) continue;
        $titre = s($p['titre'] ?? '', 120);
        $texte = s($p['texte'] ?? '', 2500);
        if ($titre === '' || $texte === '') continue;
        $parties[] = [
            'titre' => $titre,
            'texte' => $texte,
            'exemples' => str_array($p['exemples'] ?? [], 6),
            'illustration' => clean_illustration($p['illustration'] ?? null),
        ];
    }
    if (!$parties) fail(502, 'Le cours préparé par l’IA est vide. Réessaie.');
    return [
        'introduction' => s($c['introduction'] ?? '', 1200),
        'parties' => $parties,
        'aRetenir' => str_array($c['aRetenir'] ?? [], 8),
        'astuce' => s($c['astuce'] ?? '', 600),
    ];
}

// $format : classique (QCM et réponses courtes), dictee (que des dictées) ou mixte (les trois, pour les thèmes).
function clean_exam_questions(array $data, string $format, int $partsCount, int $max = EXAM_QUESTIONS): array
{
    $out = [];
    foreach (is_array($data['questions'] ?? null) ? $data['questions'] : [] as $q) {
        if (!is_array($q)) continue;
        $partie = clamp_int($q['partie'] ?? 0, 0, $partsCount);
        $explication = s($q['explication'] ?? '', 800);
        $type = $q['type'] ?? '';
        if ($format === 'dictee' || ($format === 'mixte' && $type === 'dictee')) {
            if ($type !== 'dictee') continue;
            $texte = s($q['texte'] ?? '', 200);
            if ($texte === '') continue;
            $out[] = ['type' => 'dictee', 'texte' => $texte, 'explication' => $explication, 'partie' => $partie];
            continue;
        }
        $enonce = s($q['enonce'] ?? '', 1500);
        if ($enonce === '') continue;
        $base = ['enonce' => $enonce, 'illustration' => clean_illustration($q['illustration'] ?? null), 'explication' => $explication, 'partie' => $partie];
        if ($type === 'choix') {
            $choix = array_map(fn ($x) => s($x, 200), array_slice(is_array($q['choix'] ?? null) ? $q['choix'] : [], 0, 4));
            $good = $q['bonneReponse'] ?? -1;
            if (count($choix) < 2 || in_array('', $choix, true) || !is_int($good) || $good < 0 || $good >= count($choix)) continue;
            if (count(array_unique(array_map('normalize_answer', $choix))) !== count($choix)) continue;
            $out[] = ['type' => 'choix'] + $base + ['choix' => $choix, 'bonneReponse' => $good];
        } elseif ($type === 'courte') {
            $ok = array_values(array_filter(str_array($q['reponsesAcceptees'] ?? [], 10), fn ($x) => mb_strlen($x) <= 60));
            if (!$ok) continue;
            $out[] = ['type' => 'courte'] + $base + ['reponsesAcceptees' => $ok];
        }
    }
    $out = array_slice($out, 0, $max);
    if (count($out) < max(3, intdiv($max + 1, 2))) fail(502, 'L’examen préparé par l’IA est incomplet. Réessaie.');
    foreach ($out as $i => &$q) $q = ['numero' => $i + 1] + $q;
    return $out;
}

// ---------------------------------------------------------------------------
// Correction
// ---------------------------------------------------------------------------

function normalize_answer(mixed $v): string
{
    $t = mb_strtolower(trim((string) $v));
    $t = str_replace(['’', '‘', '`', ' ', ' '], ["'", "'", "'", ' ', ' '], $t);
    $t = preg_replace('/\s+/u', ' ', $t);
    $t = preg_replace('/[.!?;:]+$/u', '', $t);
    $t = trim($t);
    // Nombres : « 1 000 » = « 1000 », « 2,5 » = « 2.5 ».
    if (preg_match('/^[\d\s.,]+$/u', $t)) {
        $t = str_replace([' ', ','], ['', '.'], $t);
    }
    // Fractions : « 3 / 4 » = « 3/4 ».
    $t = preg_replace('~(?<=\d) ?/ ?(?=\d)~', '/', $t);
    return $t;
}

function dictation_words(string $text): array
{
    $t = str_replace(['’', '‘'], "'", $text);
    $t = preg_replace("/[^\\p{L}\\p{N}'\\- ]+/u", ' ', $t);
    return array_values(array_filter(preg_split('/\s+/u', trim($t)) ?: [], fn ($w) => $w !== ''));
}

// Compare mot à mot (plus longue sous-suite commune) : mots justes, faux, oubliés ou en trop.
function dictation_diff(string $expected, string $written): array
{
    $a = dictation_words($expected);
    $b = dictation_words($written);
    $eq = fn ($x, $y) => mb_strtolower($x) === mb_strtolower($y);
    $n = count($a);
    $m = count($b);
    $L = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
    for ($i = $n - 1; $i >= 0; $i--) {
        for ($j = $m - 1; $j >= 0; $j--) {
            $L[$i][$j] = $eq($a[$i], $b[$j]) ? $L[$i + 1][$j + 1] + 1 : max($L[$i + 1][$j], $L[$i][$j + 1]);
        }
    }
    $diff = [];
    $i = $j = 0;
    while ($i < $n || $j < $m) {
        if ($i < $n && $j < $m && $eq($a[$i], $b[$j])) {
            $diff[] = ['ecrit' => $b[$j], 'attendu' => $a[$i], 'ok' => true];
            $i++;
            $j++;
        } elseif ($i < $n && $j < $m && $L[$i + 1][$j + 1] === $L[$i][$j]) {
            // Mot mal écrit à la place du mot attendu.
            $diff[] = ['ecrit' => $b[$j], 'attendu' => $a[$i], 'ok' => false];
            $i++;
            $j++;
        } elseif ($j < $m && ($i >= $n || $L[$i][$j + 1] >= $L[$i + 1][$j])) {
            $diff[] = ['ecrit' => $b[$j], 'attendu' => '', 'ok' => false];
            $j++;
        } else {
            $diff[] = ['ecrit' => '', 'attendu' => $a[$i], 'ok' => false];
            $i++;
        }
    }
    return $diff;
}

function grade_exam(array $questions, array $answers): array
{
    $results = [];
    $total = 0.0;
    foreach ($questions as $i => $q) {
        $answer = $answers[$i] ?? null;
        $r = ['numero' => $q['numero'], 'correct' => false, 'points' => 0];
        if ($q['type'] === 'choix') {
            $r['correct'] = is_int($answer) && $answer === $q['bonneReponse'];
            $r['points'] = $r['correct'] ? 1 : 0;
        } elseif ($q['type'] === 'courte') {
            $given = normalize_answer($answer ?? '');
            $r['correct'] = $given !== '' && in_array($given, array_map('normalize_answer', $q['reponsesAcceptees']), true);
            $r['points'] = $r['correct'] ? 1 : 0;
        } elseif ($q['type'] === 'dictee') {
            $diff = dictation_diff($q['texte'], is_string($answer) ? $answer : '');
            $fautes = count(array_filter($diff, fn ($d) => !$d['ok']));
            $r['diff'] = $diff;
            $r['fautes'] = $fautes;
            $r['correct'] = $fautes === 0;
            $r['points'] = $fautes === 0 ? 1 : ($fautes === 1 ? 0.5 : 0);
        }
        $total += $r['points'];
        $results[] = $r;
    }
    $score = round($total * 10 / max(1, count($questions)) * 2) / 2;
    return [$results, $score];
}

// ---------------------------------------------------------------------------
// Statistiques
// ---------------------------------------------------------------------------

function stars_for(float $score): int
{
    return $score >= 9 ? 3 : ($score >= 7 ? 2 : ($score >= 5 ? 1 : 0));
}

function module_stats(array $scores): ?array
{
    if (!$scores) return null;
    $best = max($scores);
    return [
        'count' => count($scores),
        'average' => round(array_sum($scores) / count($scores), 1),
        'best' => $best,
        'last' => end($scores),
        'scores' => array_slice($scores, -10),
        'stars' => stars_for($best),
        'mastered' => count(array_filter($scores, fn ($x) => $x >= 8)) >= 2,
    ];
}

// Notes des examens terminés, par module, dans l'ordre.
function scores_by_module(PDO $db, int $childId): array
{
    $q = $db->prepare("SELECT module_id, score FROM pe_exams WHERE child_id = ? AND status = 'done' ORDER BY finished_at, id");
    $q->execute([$childId]);
    $out = [];
    foreach ($q->fetchAll() as $row) $out[$row['module_id']][] = (float) $row['score'];
    return $out;
}

function level_for(int $xp): array
{
    $level = 1;
    $need = 100;
    while ($xp >= $need) {
        $xp -= $need;
        $level++;
        $need = 100 + 50 * ($level - 1);
    }
    return ['level' => $level, 'levelXp' => $xp, 'levelNeed' => $need];
}

function child_progress(array $byModule): array
{
    $all = array_merge(...array_values($byModule ?: [[]]));
    $xp = (int) array_sum(array_map(fn ($s) => (int) round($s * 10), $all));
    $mastered = count(array_filter($byModule, fn ($scores) => module_stats($scores)['mastered'] ?? false));
    return ['examsCount' => count($all), 'average' => $all ? round(array_sum($all) / count($all), 1) : null, 'mastered' => $mastered, 'xp' => $xp] + level_for($xp);
}

function next_difficulty(array $scores): string
{
    if (!$scores) return 'facile';
    $last = end($scores);
    if ($last < 5) return 'facile';
    if ($last >= 8 && count($scores) >= 2 && $scores[count($scores) - 2] >= 7) return 'difficile';
    return $last >= 8 ? 'moyen' : ($last >= 6 ? 'moyen' : 'facile');
}

// ---------------------------------------------------------------------------
// Cours et examens
// ---------------------------------------------------------------------------

// Un module masqué par l'admin (ou dans une matière masquée) n'est plus proposé ; ses examens passés restent lisibles.
function module_or_404(mixed $id): array
{
    $mod = is_string($id) ? find_module($id) : null;
    if (!$mod) fail(404, 'Module introuvable.');
    if ($mod['hidden']) fail(404, 'Ce module n’est plus proposé.');
    return $mod;
}

function public_module(array $mod): array
{
    return [
        'id' => $mod['id'], 'subject' => $mod['subject'], 'group' => $mod['group'], 'title' => $mod['title'],
        'emoji' => $mod['emoji'], 'description' => $mod['description'], 'format' => $mod['format'],
    ];
}

function stored_course(PDO $db, string $moduleId): ?array
{
    $q = $db->prepare("SELECT data FROM pe_courses WHERE module_id = ?");
    $q->execute([$moduleId]);
    $row = $q->fetch();
    return $row ? json_decode($row['data'], true) : null;
}

// Le cours est rédigé une seule fois, puis gardé pour tous les enfants. $redo : l'admin demande un nouveau cours.
function ensure_course(PDO $db, array $mod, bool $redo = false): array
{
    $course = $redo ? null : stored_course($db, $mod['id']);
    if ($course) return $course;
    set_time_limit(900);
    $lock = 'pe_course_' . $mod['id'];
    $db->query("SELECT GET_LOCK(" . $db->quote($lock) . ", 600)");
    try {
        $course = $redo ? null : stored_course($db, $mod['id']); // un autre appareil vient peut-être de le rédiger
        if ($course) return $course;
        $request = "Matière : {$mod['subjectTitle']}\nModule : {$mod['title']}\nContenu à couvrir : {$mod['description']}\n";
        $request .= subject_rules($mod);
        if ($mod['format'] === 'dictee') $request .= "Ce module prépare à la dictée : le cours présente les mots ou les règles à connaître.\n";
        $course = clean_course(claude_json(course_system_prompt($mod['class']), [['type' => 'text', 'text' => $request . "Écris le cours."]], course_schema(), 'high'));
        $db->prepare("INSERT INTO pe_courses (module_id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = NOW()")
            ->execute([$mod['id'], json_encode($course, JSON_UNESCAPED_UNICODE)]);
        return $course;
    } finally {
        $db->query("SELECT RELEASE_LOCK(" . $db->quote($lock) . ")");
    }
}

function create_exam(PDO $db, int $childId, array $mod): int
{
    $course = ensure_course($db, $mod);
    $scores = scores_by_module($db, $childId)[$mod['id']] ?? [];
    $difficulty = next_difficulty($scores);

    // Les questions des derniers examens, pour ne pas les reposer.
    $q = $db->prepare("SELECT questions FROM pe_exams WHERE child_id = ? AND module_id = ? ORDER BY id DESC LIMIT 3");
    $q->execute([$childId, $mod['id']]);
    $previous = [];
    foreach ($q->fetchAll() as $row) {
        foreach (json_decode($row['questions'], true) ?: [] as $old) $previous[] = $old['enonce'] ?? $old['texte'] ?? '';
    }

    $count = str_ends_with($mod['id'], 'francais-dictee-phrases') ? 6 : EXAM_QUESTIONS;
    $parts = [];
    foreach ($course['parties'] as $i => $p) {
        $parts[] = 'Partie ' . ($i + 1) . " : {$p['titre']}\n{$p['texte']}\nExemples : " . implode(' / ', $p['exemples']);
    }
    $request = "Matière : {$mod['subjectTitle']}\nModule : {$mod['title']}\nContenu : {$mod['description']}\n"
        . ($mod['format'] === 'dictee'
            ? "Format : dictée — toutes les questions sont de type « dictee ».\n"
            : "Format : questions « choix » et « courte » (mélange les deux, pas de « dictee »).\n")
        . subject_rules($mod)
        . "Difficulté : $difficulty\nNombre de questions : $count\n\nLe cours :\n" . implode("\n\n", $parts);
    if ($previous) $request .= "\n\nQuestions déjà posées (ne les répète pas) :\n- " . implode("\n- ", array_slice(array_filter($previous), 0, 30));

    set_time_limit(900);
    $data = claude_json(exam_system_prompt($mod['class']), [['type' => 'text', 'text' => $request . "\n\nPrépare l'examen."]], exam_schema(), 'medium');
    $questions = clean_exam_questions($data, $mod['format'], count($course['parties']));
    $db->prepare("INSERT INTO pe_exams (child_id, module_id, difficulty, status, questions) VALUES (?, ?, ?, 'ready', ?)")
        ->execute([$childId, $mod['id'], $difficulty, json_encode($questions, JSON_UNESCAPED_UNICODE)]);
    return (int) $db->lastInsertId();
}

// Ce que voit l'enfant : sans les réponses tant que l'examen n'est pas rendu.
// Titre, emoji, matière et format d'un examen : ceux de son module du programme, ou de son thème.
function exam_meta(string $moduleId): array
{
    $themeId = theme_id_of_module($moduleId);
    if ($themeId !== null) {
        $theme = theme_row($themeId);
        return ['title' => $theme['title'] ?? 'Évaluation', 'emoji' => $theme['emoji'] ?? '📝', 'subject' => $theme['subject'] ?? '',
            'format' => 'mixte', 'themeId' => $themeId];
    }
    $mod = find_module($moduleId);
    return ['title' => $mod['title'] ?? $moduleId, 'emoji' => $mod['emoji'] ?? '📝', 'subject' => $mod['subject'] ?? '',
        'format' => $mod['format'] ?? 'classique', 'themeId' => null];
}

function public_exam(array $row, bool $withAnswers): array
{
    $meta = exam_meta($row['module_id']);
    $mod = $meta['themeId'] === null ? find_module($row['module_id']) : null;
    $questions = json_decode($row['questions'], true) ?: [];
    $done = $row['status'] === 'done';
    if (!$done && !$withAnswers) {
        $questions = array_map(function ($q) {
            if ($q['type'] === 'dictee') return ['numero' => $q['numero'], 'type' => 'dictee', 'audio' => $q['texte']];
            unset($q['bonneReponse'], $q['reponsesAcceptees'], $q['explication']);
            return $q;
        }, $questions);
    }
    $course = $mod ? course_of_exam(db(), $row) : null;
    return [
        'id' => (int) $row['id'],
        'moduleId' => $row['module_id'],
        'themeId' => $meta['themeId'],
        'moduleTitle' => $meta['title'],
        'moduleEmoji' => $meta['emoji'],
        'subject' => $meta['subject'],
        'format' => $meta['format'],
        'difficulty' => $row['difficulty'],
        'status' => $row['status'],
        'questions' => $questions,
        'answers' => $done ? json_decode($row['answers'] ?? 'null', true) : null,
        'results' => $done ? json_decode($row['results'] ?? 'null', true) : null,
        'score' => $row['score'] === null ? null : (float) $row['score'],
        'createdAt' => $row['created_at'],
        'finishedAt' => $row['finished_at'],
        'courseParts' => $course ? array_column($course['parties'], 'titre') : [],
    ];
}

// Le cours d'un examen, sauf s'il a été refait depuis : les numéros de parties des questions ne correspondraient plus.
function course_of_exam(PDO $db, array $row): ?array
{
    $q = $db->prepare("SELECT data FROM pe_courses WHERE module_id = ? AND updated_at <= ?");
    $q->execute([$row['module_id'], $row['created_at']]);
    $data = $q->fetchColumn();
    return $data === false ? null : json_decode($data, true);
}

function exam_summary(array $row): array
{
    $meta = exam_meta($row['module_id']);
    return [
        'id' => (int) $row['id'], 'moduleId' => $row['module_id'], 'themeId' => $meta['themeId'],
        'moduleTitle' => $meta['title'], 'moduleEmoji' => $meta['emoji'],
        'difficulty' => $row['difficulty'], 'status' => $row['status'],
        'score' => $row['score'] === null ? null : (float) $row['score'],
        'createdAt' => $row['created_at'], 'finishedAt' => $row['finished_at'],
    ];
}

// ---------------------------------------------------------------------------
// Actions de l'API
// ---------------------------------------------------------------------------

// L'enfant concerné : l'enfant connecté, ou l'enfant choisi par le parent (facultatif).
function catalogue_child(PDO $db, ?array $session, mixed $childId): ?array
{
    if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
    if ($session['role'] === 'child') {
        $q = $db->prepare("SELECT * FROM pe_children WHERE id = ?");
        $q->execute([(int) $session['user_id']]);
        return $q->fetch() ?: fail(401, 'Ce compte n’existe plus.');
    }
    if ($childId === null || $childId === '' || $childId === 0) return null;
    return child_of_parent($db, (int) $session['user_id'], $childId);
}

function exam_for_session(PDO $db, ?array $session, mixed $examId): array
{
    if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
    $q = $db->prepare("SELECT e.*, c.parent_id FROM pe_exams e JOIN pe_children c ON c.id = e.child_id WHERE e.id = ?");
    $q->execute([(int) $examId]);
    $row = $q->fetch();
    // Un brouillon (évaluation sur un thème pas encore validée par le parent) reste invisible pour l'enfant.
    $mine = $row && ($session['role'] === 'child'
        ? (int) $row['child_id'] === (int) $session['user_id'] && $row['status'] !== 'draft'
        : $session['role'] === 'parent' && parent_has_child($db, (int) $session['user_id'], (int) $row['child_id']));
    if (!$mine) fail(404, 'Examen introuvable.');
    return $row;
}

function handle_catalogue(PDO $db, ?array $session, string $action, array $body): void
{
    switch ($action) {
        case 'home': {
            $child = catalogue_child($db, $session, $body['childId'] ?? null);
            $class = course_class($child['level'] ?? null);
            $byModule = $child ? scores_by_module($db, (int) $child['id']) : [];
            $subjects = array_map(function ($s) use ($byModule) {
                $s['modules'] = array_map(fn ($mod) => public_module($mod) + ['stats' => module_stats($byModule[$mod['id']] ?? [])], $s['modules']);
                return $s;
            }, visible_programme($class));
            $out = ['className' => CLASSES[$class]['name'], 'subjects' => $subjects, 'child' => $child ? ['id' => (int) $child['id'], 'firstName' => $child['first_name']] : null];
            if ($child) {
                $q = $db->prepare("SELECT * FROM pe_exams WHERE child_id = ? AND status = 'ready' ORDER BY id DESC LIMIT 20");
                $q->execute([$child['id']]);
                // Les examens prêts d'un module masqué attendent qu'il soit réaffiché.
                $out['pending'] = array_map('exam_summary', array_values(array_filter($q->fetchAll(), fn ($r) => !(find_module($r['module_id'])['hidden'] ?? false))));
                $q = $db->prepare("SELECT * FROM pe_exams WHERE child_id = ? AND status = 'done' ORDER BY finished_at DESC LIMIT 5");
                $q->execute([$child['id']]);
                $out['recent'] = array_map('exam_summary', $q->fetchAll());
                $out['progress'] = child_progress($byModule);
                $out['themes'] = child_themes($db, (int) $child['id'], false);
            }
            respond($out);
        }

        case 'module_get': {
            $mod = module_or_404($body['moduleId'] ?? null);
            $child = catalogue_child($db, $session, $body['childId'] ?? null);
            $out = ['module' => public_module($mod), 'stats' => null, 'exams' => [], 'pending' => [], 'courseReady' => stored_course($db, $mod['id']) !== null];
            if ($child) {
                $q = $db->prepare("SELECT * FROM pe_exams WHERE child_id = ? AND module_id = ? ORDER BY id DESC");
                $q->execute([$child['id'], $mod['id']]);
                $rows = $q->fetchAll();
                $out['exams'] = array_map('exam_summary', array_values(array_filter($rows, fn ($r) => $r['status'] === 'done')));
                $out['pending'] = array_map('exam_summary', array_values(array_filter($rows, fn ($r) => $r['status'] === 'ready')));
                $out['stats'] = module_stats(scores_by_module($db, (int) $child['id'])[$mod['id']] ?? []);
            }
            respond($out);
        }

        case 'course_get': {
            if (!$session) fail(401, 'Tu n’es plus connecté. Reconnecte-toi.');
            $mod = module_or_404($body['moduleId'] ?? null);
            respond(['module' => public_module($mod), 'course' => ensure_course($db, $mod)]);
        }

        case 'exam_create': {
            $childId = require_role($session, 'child');
            $mod = module_or_404($body['moduleId'] ?? null);
            // Un examen déjà prêt pour ce module ? On le reprend plutôt que d'en créer un autre.
            $q = $db->prepare("SELECT id FROM pe_exams WHERE child_id = ? AND module_id = ? AND status = 'ready' ORDER BY id DESC LIMIT 1");
            $q->execute([$childId, $mod['id']]);
            $existing = $q->fetchColumn();
            if ($existing) respond(['id' => (int) $existing]);
            ai_reserve_child($db, $childId, ['exam']);
            $id = create_exam($db, $childId, $mod);
            ai_keep();
            respond(['id' => $id]);
        }

        case 'exam_get': {
            $row = exam_for_session($db, $session, $body['examId'] ?? 0);
            respond(['exam' => public_exam($row, $session['role'] === 'parent')]);
        }

        case 'exam_submit': {
            $childId = require_role($session, 'child');
            $row = exam_for_session($db, $session, $body['examId'] ?? 0);
            if ($row['status'] === 'done') respond(['exam' => public_exam($row, false), 'already' => true]);
            $questions = json_decode($row['questions'], true) ?: [];
            $raw = is_array($body['answers'] ?? null) ? array_values($body['answers']) : [];
            $answers = [];
            foreach ($questions as $i => $qq) {
                $a = $raw[$i] ?? null;
                $answers[] = $qq['type'] === 'choix' ? (is_int($a) ? $a : null) : (is_string($a) ? mb_substr($a, 0, 300) : null);
            }
            $before = module_stats(scores_by_module($db, $childId)[$row['module_id']] ?? []);
            [$results, $score] = grade_exam($questions, $answers);
            $db->prepare("UPDATE pe_exams SET status = 'done', answers = ?, results = ?, score = ?, finished_at = NOW() WHERE id = ? AND status = 'ready'")
                ->execute([json_encode($answers, JSON_UNESCAPED_UNICODE), json_encode($results, JSON_UNESCAPED_UNICODE), $score, $row['id']]);
            $after = module_stats(scores_by_module($db, $childId)[$row['module_id']] ?? []);
            $q = $db->prepare("SELECT e.*, c.parent_id FROM pe_exams e JOIN pe_children c ON c.id = e.child_id WHERE e.id = ?");
            $q->execute([$row['id']]);
            respond([
                'exam' => public_exam($q->fetch(), false),
                'masteredNow' => ($after['mastered'] ?? false) && !($before['mastered'] ?? false),
                'xpGained' => (int) round($score * 10),
            ]);
        }

        default:
            fail(400, 'Action inconnue.');
    }
}
