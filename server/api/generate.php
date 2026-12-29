<?php
// Création d'une semaine à partir des photos des fiches de classe, avec Claude.
declare(strict_types=1);

use Anthropic\Beta\Messages\BetaRawContentBlockDeltaEvent;
use Anthropic\Beta\Messages\BetaRawContentBlockStartEvent;
use Anthropic\Beta\Messages\BetaRawMessageDeltaEvent;
use Anthropic\Beta\Messages\BetaTextDelta;
use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\BadRequestException;
use Anthropic\Core\Exceptions\OverloadedException;
use Anthropic\Core\Exceptions\RateLimitException;

const WEEK_MODEL = 'claude-opus-5-5';
const MAX_PHOTOS = 20;
const MAX_PHOTO_BYTES = 5_000_000;

const SUBJECTS = ['fr', 'maths', 'monde', 'anglais', 'autre'];
const GENERATORS = [
    'number_blocks' => 'Lire un nombre représenté en centaines/dizaines/unités (plaques, barres, cubes). max = plus grand nombre.',
    'digit_value' => 'Trouver le chiffre des centaines, dizaines ou unités. max = plus grand nombre.',
    'number_to_words' => 'Choisir l’écriture en lettres d’un nombre. max = plus grand nombre.',
    'words_to_number' => 'Écrire en chiffres un nombre donné en lettres. max = plus grand nombre.',
    'compare_numbers' => 'Comparer deux nombres avec <, >, =. max = plus grand nombre.',
    'order_numbers' => 'Ranger 4 nombres dans l’ordre croissant ou décroissant. max = plus grand nombre.',
    'add_9_19_29' => 'Ajouter 9, 19 ou 29 (stratégie +10/+20/+30 puis −1). max ignoré.',
    'add_sub_hundreds' => 'Ajouter ou enlever un nombre entier de centaines (409 + 300). max ignoré.',
    'complements' => 'Compléments à 10 et à la dizaine supérieure (42 + ? = 50). max ignoré.',
    'near_doubles' => 'Presque doubles (6 + 7 = double de 6 + 1). max = plus grand nombre de départ.',
    'add_two_numbers' => 'Addition de deux nombres. max = plus grand résultat.',
    'sub_two_numbers' => 'Soustraction de deux nombres. max = plus grand nombre de départ.',
    'doubles_halves' => 'Doubles et moitiés. max = plus grand nombre.',
    'times_tables' => 'Tables de multiplication. tables = les tables travaillées (ex. [2, 5, 10]).',
];

// En plus au CE2.
const GENERATORS_CE2 = [
    'ce2_times_10_100' => 'Multiplier un entier par 10 ou 100. max ignoré.',
    'ce2_times_tens' => 'Multiplier par un nombre entier de dizaines (7 × 60). max ignoré.',
    'ce2_times_split' => 'Multiplier un nombre à deux chiffres par un nombre à un chiffre (23 × 4). max ignoré.',
    'ce2_share_remainder' => 'Partager en parts égales : la part de chacun ou ce qui reste. max ignoré.',
    'ce2_equal_fractions' => 'Reconnaître deux fractions égales (5/10 = 1/2). max ignoré.',
    'ce2_compare_fractions' => 'Trouver la plus grande ou la plus petite fraction (même dénominateur ou même numérateur). max ignoré.',
    'ce2_add_fractions' => 'Additionner ou soustraire deux fractions de même dénominateur. max ignoré.',
    'ce2_convert_units' => 'Relations entre unités de longueur, de masse et de contenance (3 m = ? cm). max ignoré.',
    'ce2_perimeter' => 'Le périmètre d’un carré, d’un rectangle ou d’un triangle. max ignoré.',
    'ce2_money' => 'Additionner deux prix à virgule ou rendre la monnaie. max ignoré.',
    'ce2_durations' => 'La durée entre deux heures, en minutes. max ignoré.',
];

// En plus au CM1.
const GENERATORS_CM = [
    'big_digit_value' => 'Trouver un chiffre (jusqu’aux centaines de mille) dans un grand nombre. max = plus grand nombre, jusqu’à 999999.',
    'big_words_to_number' => 'Écrire en chiffres un grand nombre donné en lettres. max = plus grand nombre, jusqu’à 999999.',
    'big_compare' => 'Comparer deux grands nombres avec <, >, =. max = plus grand nombre, jusqu’à 999999.',
    'big_order' => 'Ranger 4 grands nombres. max = plus grand nombre, jusqu’à 999999.',
    'add_near_tens' => 'Ajouter ou soustraire 8, 9, 18, 19, 28, 29, 38 ou 39. max ignoré.',
    'times_10_100_1000' => 'Multiplier un entier par 10, 100 ou 1 000. max ignoré.',
    'times_tens' => 'Multiplier par un nombre entier de dizaines ou de centaines (7 × 60). max ignoré.',
    'times_4_5_8' => 'Multiplier de tête par 4, 5 ou 8. max ignoré.',
    'divide_tables' => 'Divisions exactes des tables (42 ÷ 7). tables = les tables travaillées.',
    'division_remainder' => 'Trouver le quotient ou le reste d’une division par un nombre à un chiffre. max ignoré.',
    'fraction_of_quantity' => 'Un demi, un tiers, un quart, un cinquième ou un dixième d’une quantité. max ignoré.',
    'fraction_between' => 'Encadrer une fraction entre deux entiers qui se suivent. max ignoré.',
    'decimal_fraction' => 'Écrire une fraction décimale (sur 10 ou 100) avec une virgule. max ignoré.',
    'decimal_compare' => 'Comparer deux décimaux jusqu’aux centièmes. max ignoré.',
];

// En plus au CM2.
const GENERATORS_CM2 = [
    'cm2_quantity_fraction' => 'Une fraction d’une quantité, comme trois quarts de 100 mètres. max ignoré.',
    'cm2_equal_fractions' => 'Reconnaître deux fractions égales (2/3 = 8/12). max ignoré.',
    'cm2_add_fractions' => 'Additionner ou soustraire deux fractions, un dénominateur étant multiple de l’autre. max ignoré.',
    'cm2_usual_fractions' => 'L’écriture à virgule des fractions usuelles (1/4 = 0,25). max ignoré.',
    'cm2_thousandths' => 'Écrire une fraction décimale sur 1000 avec une virgule. max ignoré.',
    'cm2_compare_decimals' => 'Comparer deux décimaux jusqu’aux millièmes. max ignoré.',
    'cm2_decimal_times_10' => 'Multiplier ou diviser un décimal par 10, 100 ou 1 000. max ignoré.',
    'cm2_add_decimals' => 'Additionner de tête deux décimaux inférieurs à 10. max ignoré.',
    'cm2_tens_times_tens' => 'Multiplier des dizaines, centaines ou milliers entre eux (30 × 400). max ignoré.',
    'cm2_divide_4_8' => 'Diviser de tête par 4 ou par 8. max ignoré.',
    'cm2_divisors' => 'Reconnaître un diviseur d’un nombre. max ignoré.',
    'cm2_area' => 'L’aire d’un carré ou d’un rectangle, en cm². max ignoré.',
    'cm2_durations' => 'Convertir des minutes et secondes, ou des heures et minutes. max ignoré.',
];

const MAX_CE2 = 10000;
const MAX_CM1 = 999999;
const MAX_CM2 = 999999999;

// Les générateurs proposés à l'IA : au CE2, ceux du CE1, quelques-uns du CM1 (nombres jusqu'à 10 000) et les siens ; au CM, ceux du CE1 qui servent encore, et les nouveaux.
function generators_for(string $class): array
{
    if ($class === 'ce2') {
        $shared = array_intersect_key(GENERATORS_CM, array_flip(['big_digit_value', 'big_words_to_number', 'big_compare', 'big_order', 'add_near_tens', 'times_4_5_8', 'divide_tables']));
        return GENERATORS + str_replace(['centaines de mille)', '999999.'], ['unités de mille)', MAX_CE2 . '.'], $shared) + GENERATORS_CE2;
    }
    if (!is_cm($class)) return GENERATORS;
    $list = array_intersect_key(GENERATORS, array_flip(['add_two_numbers', 'sub_two_numbers', 'doubles_halves', 'times_tables'])) + GENERATORS_CM;
    if ($class === 'cm1') return $list;
    // Au CM2, les grands nombres vont jusqu'aux centaines de millions.
    $list = str_replace(['centaines de mille)', '999999.'], ['centaines de millions)', MAX_CM2 . '.'], $list);
    return $list + GENERATORS_CM2;
}

// ---------------------------------------------------------------------------
// Schéma JSON imposé à la réponse de Claude
// ---------------------------------------------------------------------------

function obj(array $properties): array
{
    return ['type' => 'object', 'properties' => $properties, 'required' => array_keys($properties), 'additionalProperties' => false];
}

function str_list(): array
{
    return ['type' => 'array', 'items' => ['type' => 'string']];
}

function week_schema(string $class = 'ce1'): array
{
    $str = ['type' => 'string'];
    $int = ['type' => 'integer'];
    $speakable = obj(['text' => $str, 'say' => $str]);

    $block = ['anyOf' => [
        obj(['t' => ['const' => 'say'], 'text' => $str, 'speech' => $str]),
        obj(['t' => ['const' => 'big'], 'text' => $str]),
        obj(['t' => ['const' => 'chips'], 'items' => ['type' => 'array', 'items' => $speakable], 'tone' => ['enum' => ['normal', 'warn']]]),
        obj(['t' => ['const' => 'table'], 'head' => str_list(), 'rows' => ['type' => 'array', 'items' => str_list()]]),
        obj(['t' => ['const' => 'blocks'], 'c' => $int, 'd' => $int, 'u' => $int, 'caption' => $str]),
        obj(['t' => ['const' => 'jump'], 'start' => $int, 'steps' => ['type' => 'array', 'items' => $int]]),
        obj(['t' => ['const' => 'story'], 'title' => $str, 'sentences' => str_list()]),
    ]];

    $item = ['anyOf' => [
        obj(['type' => ['const' => 'choice'], 'prompt' => $str, 'listen' => $str, 'show' => $str, 'useStory' => ['type' => 'boolean'], 'options' => str_list(), 'answer' => $str, 'explain' => $str]),
        obj(['type' => ['const' => 'fill'], 'word' => $str, 'before' => $str, 'after' => $str, 'options' => str_list(), 'answer' => $str, 'explain' => $str]),
        obj(['type' => ['const' => 'dictee'], 'text' => $str, 'sentence' => ['type' => 'boolean']]),
        obj(['type' => ['const' => 'sort'], 'prompt' => $str, 'columns' => ['type' => 'array', 'items' => obj(['id' => $str, 'label' => $str])], 'chips' => ['type' => 'array', 'items' => obj(['text' => $str, 'col' => $str])]]),
        obj(['type' => ['const' => 'number'], 'prompt' => $str, 'show' => $str, 'answer' => $int, 'explain' => $str]),
    ]];

    $skill = ['anyOf' => [
        obj(['id' => $str, 'chapterId' => $str, 'subject' => ['enum' => SUBJECTS], 'label' => $str, 'source' => ['const' => 'bank'], 'items' => ['type' => 'array', 'items' => $item]]),
        obj(['id' => $str, 'chapterId' => $str, 'subject' => ['enum' => SUBJECTS], 'label' => $str, 'source' => ['const' => 'generator'],
            'generator' => obj(['name' => ['enum' => array_keys(generators_for($class))], 'max' => $int, 'tables' => ['type' => 'array', 'items' => $int]])]),
    ]];

    return obj([
        'summary' => $str,
        'chapters' => ['type' => 'array', 'items' => obj([
            'id' => $str,
            'subject' => ['enum' => SUBJECTS],
            'emoji' => $str,
            'title' => $str,
            'pages' => ['type' => 'array', 'items' => ['type' => 'array', 'items' => $block]],
        ])],
        'skills' => ['type' => 'array', 'items' => $skill],
    ]);
}

function week_system_prompt(string $class = 'ce1'): string
{
    ['name' => $name, 'age' => $age] = CLASSES[$class];
    $list = generators_for($class);
    $generators = implode("\n", array_map(fn ($k, $v) => "- $k : $v", array_keys($list), $list));
    $reading = is_cm($class)
        ? 'L’enfant lit seul. Il peut aussi faire lire les textes à voix haute par la synthèse vocale du navigateur, en français.'
        : 'L’enfant lit encore lentement : tout est lu à voix haute par la synthèse vocale du navigateur, en français.';
    $tables = $class !== 'ce1' ? 'times_tables et divide_tables' : 'times_tables';
    $top = $class === 'cm2' ? '999 999 999' : '999 999';
    $rules = !is_cm($class) ? '' : <<<TXT

- Au $name, les leçons donnent la règle, la méthode étape par étape et un exemple traité, avec le vocabulaire de la classe (COD, dénominateur…).
  « monde » regroupe l’histoire, la géographie et les sciences.
- number : la réponse est un entier jusqu’à $top. Si la réponse est un décimal, une fraction ou un signe, utilise choice.
- Écris une fraction avec une barre oblique (3/4), un décimal avec une virgule (4,17), un grand nombre avec une espace (34 605).
- Pour un problème, « explain » donne les étapes du raisonnement.
TXT;
    if ($class === 'ce2') {
        $rules = <<<TXT

- Au CE2, les leçons donnent la règle, un exemple traité et une astuce. Grammaire : sujet, verbe et compléments, sans distinguer COD, COI
  et compléments circonstanciels, sauf si la fiche le fait.
- number : la réponse est un entier jusqu’à 10 000. Si la réponse est un prix à virgule, une fraction ou un signe, utilise choice.
- Écris une fraction avec une barre oblique (3/4) et un prix avec une virgule (3,50 €).
- number_blocks, digit_value, number_to_words, words_to_number, compare_numbers et order_numbers s’arrêtent à 999 : au-delà, prends big_….
- Pour un problème, « explain » donne les étapes du raisonnement.
TXT;
    }
    return <<<PROMPT
Tu prépares la semaine de révision d’un élève de $name ($age) dans l’appli « Piou ».
Le parent t’envoie les photos des fiches de la semaine (leçons, mémos de mots, dictées, fiches de maths).
Chaque fin de semaine, l’élève a une évaluation en classe : l’appli doit l’y préparer.

$reading

Ce que tu produis :

1. « summary » : 2 à 4 phrases pour le parent. Ce que tu as trouvé sur les fiches, et les photos illisibles s’il y en a.

2. « chapters » : une leçon par fiche ou notion importante (en général 3 à 6). Chaque leçon a 2 à 5 pages courtes.
   Une page = quelques blocs :
   - say : une phrase d’explication courte (« text » affiché). « speech » = la même phrase écrite pour être bien prononcée
     par la voix (pas de symboles comme [b], <, →, « », pas d’abréviations ; écris « le son b », « plus grand que »).
   - big : un mot, un nombre ou un calcul affiché en grand (ex. « 246 », « 17 + 9 = 26 »).
   - chips : des étiquettes que l’enfant touche pour les entendre (mots de la dictée, syllabes, exemples).
     « say » = prononciation si elle diffère du texte (ex. syllabe « be » → « beu »), sinon le même texte. tone « warn » pour un piège.
   - table : un petit tableau (mémo des mots : colonnes et mots de la fiche).
   - blocks : un nombre en plaques (c centaines), barres (d dizaines) et cubes (u unités), c ≤ 9, d ≤ 9, u ≤ 9.
   - jump : une droite avec des sauts, ex. start 36, steps [20, -1] pour 36 + 19.
   - story : le texte de la dictée ou de lecture, une phrase par élément, recopié exactement.
   Les « id » sont courts, en minuscules avec des tirets, et uniques.

3. « skills » : les compétences à entraîner (8 à 14), chacune reliée à une leçon (« chapterId »).
   - source « bank » : 6 à 10 questions variées et différentes. Types :
     · choice : 3 propositions (« options »), une seule juste (« answer » = exactement une des options).
       « listen » = mot à faire écouter (ex. « Écoute le mot. Touche le mot bien écrit. »), sinon "".
       « show » = nombre ou mot à afficher en grand, sinon "". « useStory » = true pour une question de compréhension
       sur le texte (story) de la même leçon.
     · fill : mot à compléter : « before » + réponse + « after » = « word ». 2 ou 3 « options » courtes (lettres, sons).
     · dictee : un mot (avec son déterminant s’il en a un sur la fiche) ou une phrase courte (« sentence » = true),
       pris sur la fiche, avec l’orthographe exacte.
     · sort : 2 ou 3 colonnes et 6 étiquettes à ranger, chaque « col » = un « id » de colonne.
     · number : petit problème ou question à réponse entière (« answer »), « show » = calcul ou nombre affiché ("" sinon).
     « explain » : une phrase pour expliquer la bonne réponse après une erreur ("" si inutile).
   - source « generator » : pour le calcul et la numération, l’appli fabrique des questions toujours nouvelles.
     Utilise un générateur dès que la notion correspond :
$generators
     « tables » vaut [] sauf pour $tables.

Règles importantes :
- Reste fidèle aux fiches : mêmes mots, même texte de dictée, mêmes méthodes de calcul, même vocabulaire que la maîtresse.
  N’invente pas de notions qui ne sont pas sur les fiches (tu peux ajouter des révisions proches si une fiche y fait référence).
- Prévois toujours au moins une compétence « écrire les mots de la dictée » (dictee) si une dictée est sur les fiches,
  et une compétence avec les phrases du texte (dictee, sentence = true).
- Les distracteurs sont plausibles pour un $name (erreurs de son, de lettre muette, de doublement), jamais absurdes.
- Phrases courtes, vocabulaire simple, tutoiement, ton encourageant.
- Vérifie chaque réponse : elle doit être juste et unique.$rules
PROMPT;
}

// ---------------------------------------------------------------------------
// Appel à Claude
// ---------------------------------------------------------------------------

/**
 * @param list<array{mediaType: string, data: string}> $photos
 * @param string $theme Sans photo : le thème choisi par le parent (ex. « Maths : les tables de 3 et 4 »).
 */
function generate_week(array $photos, string $evaluationLabel, string $notes, string $theme = '', string $class = 'ce1'): array
{
    $apiKey = config()['anthropic_api_key'] ?? '';
    if ($apiKey === '') fail(503, 'La création par IA n’est pas encore configurée (clé API manquante).');

    $content = [];
    foreach ($photos as $i => $photo) {
        $content[] = ['type' => 'text', 'text' => 'Photo ' . ($i + 1) . ' :'];
        $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'mediaType' => $photo['mediaType'], 'data' => $photo['data']]];
    }
    $request = $photos
        ? "Voici les fiches de la semaine. L’évaluation est prévue le $evaluationLabel."
        : "Il n’y a pas de fiche cette fois : le parent a choisi un thème de révision. L’évaluation est prévue le $evaluationLabel.\n"
            . "Thème : $theme\n"
            . "Prépare les leçons et les exercices de ce thème, conformes au programme officiel de " . CLASSES[$class]['name'] . ", avec les méthodes "
            . "et le vocabulaire habituels en classe. Pas de dictée ni de texte de lecture, sauf si le thème en parle. "
            . "« summary » dit au parent ce que tu as prévu.";
    if ($notes !== '') $request .= "\nPrécisions du parent : $notes";
    $content[] = ['type' => 'text', 'text' => $request . ($photos ? "\nPrépare la semaine." : "\nPrépare les révisions.")];

    // Le schéma de la semaine est trop gros pour la sortie structurée de l'API (« compiled grammar is too large »,
    // même entièrement à plat) : il est donné dans le prompt, et clean_week revérifie toute la réponse.
    $week = claude_json(week_system_prompt($class), $content, week_schema($class), 'high', strict: false, errors: $photos ? [
        'bad_request' => 'Les photos n’ont pas pu être lues. Essaie avec moins de photos, bien nettes.',
        'refusal' => 'L’IA n’a pas pu traiter ces photos. Essaie avec d’autres photos.',
        'max_tokens' => 'Trop de fiches d’un coup : essaie avec moins de photos.',
    ] : [
        'refusal' => 'L’IA n’a pas pu préparer ce thème. Essaie de le formuler autrement.',
        'max_tokens' => 'Ce thème est trop vaste : essaie un thème plus précis.',
    ]);
    // Au CE2, les nombres s'arrêtent à 10 000, au CM1 à 999 999, même si l'IA en demande plus (ou ne dit rien).
    if ($class !== 'cm2') {
        $top = $class === 'ce2' ? MAX_CE2 : MAX_CM1;
        foreach (is_array($week['skills'] ?? null) ? $week['skills'] : [] as $i => $sk) {
            if (isset($sk['generator']['max'])) $week['skills'][$i]['generator']['max'] = min((int) $sk['generator']['max'] ?: $top, $top);
        }
    }
    return clean_week($week);
}

/** Photos envoyées par la tablette du parent (déjà réduites par photos.js) : on vérifie que ce sont des images. */
function clean_photos(mixed $photos): array
{
    if (!is_array($photos) || !$photos) fail(400, 'Ajoute au moins une photo des fiches.');
    if (count($photos) > MAX_PHOTOS) fail(400, 'Pas plus de ' . MAX_PHOTOS . ' photos à la fois.');
    $clean = [];
    foreach ($photos as $p) {
        $type = $p['mediaType'] ?? '';
        $data = $p['data'] ?? '';
        if (!in_array($type, ['image/jpeg', 'image/png', 'image/webp'], true) || !is_string($data)
            || strlen($data) > MAX_PHOTO_BYTES * 4 / 3 || base64_decode($data, true) === false) {
            fail(400, 'Une des photos n’est pas une image valide.');
        }
        $clean[] = ['mediaType' => $type, 'data' => $data];
    }
    return $clean;
}

// ---------------------------------------------------------------------------
// Appel à Claude avec une réponse JSON imposée (semaines, cours, examens).
// ---------------------------------------------------------------------------

// $strict = false : pas de grammaire imposée (schéma trop gros pour l'API), le schéma est décrit dans le prompt
// et la réponse est un JSON libre, à revérifier entièrement par l'appelant.
function claude_json(string $system, array $content, array $schema, string $effort = 'high', array $errors = [], bool $strict = true): array
{
    $apiKey = config()['anthropic_api_key'] ?? '';
    if ($apiKey === '') fail(503, 'La création par IA n’est pas encore configurée (clé API manquante).');

    // anthropic_base_url ne sert qu'aux tests (faux serveur) ; laisser vide en temps normal.
    $client = new Client(apiKey: $apiKey, baseUrl: (config()['anthropic_base_url'] ?? '') ?: null);
    $text = '';
    $stopReason = null;
    $outputConfig = ['effort' => $effort];
    if ($strict) {
        $outputConfig['format'] = ['type' => 'json_schema', 'schema' => $schema];
    } else {
        $system .= "\n\nFormat de la réponse : uniquement un objet JSON (sans texte autour, sans bloc de code), conforme à ce schéma JSON :\n"
            . json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    try {
        $stream = $client->beta->messages->createStream(
            model: WEEK_MODEL,
            maxTokens: 64000,
            system: $system,
            messages: [['role' => 'user', 'content' => $content]],
            thinking: ['type' => 'adaptive'],
            outputConfig: $outputConfig,
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            requestOptions: ['timeout' => 600.0],
        );
        foreach ($stream as $event) {
            if ($event instanceof BetaRawContentBlockStartEvent && $event->contentBlock->type === 'fallback') {
                $text = ''; // un autre modèle reprend la réponse depuis le début
            } elseif ($event instanceof BetaRawContentBlockDeltaEvent && $event->delta instanceof BetaTextDelta) {
                $text .= $event->delta->text;
            } elseif ($event instanceof BetaRawMessageDeltaEvent && $event->delta->stopReason !== null) {
                $stopReason = $event->delta->stopReason;
            }
        }
    } catch (AuthenticationException) {
        fail(503, 'La clé API Claude est refusée. Vérifie-la dans la configuration.');
    } catch (RateLimitException | OverloadedException) {
        fail(503, 'Le service d’IA est très demandé. Réessaie dans quelques minutes.');
    } catch (BadRequestException $e) {
        error_log('[premier-envol] requête refusée : ' . $e->getMessage());
        fail(400, $errors['bad_request'] ?? 'Le service d’IA a refusé la demande. Réessaie.');
    } catch (APIStatusException $e) {
        error_log('[premier-envol] erreur API : ' . $e->getMessage());
        fail(502, 'Le service d’IA a eu un problème. Réessaie dans un moment.');
    } catch (APIConnectionException) {
        fail(502, 'Impossible de joindre le service d’IA. Vérifie la connexion internet de l’ordinateur.');
    }

    if ($stopReason === 'refusal') fail(422, $errors['refusal'] ?? 'L’IA n’a pas pu préparer ce contenu. Réessaie.');
    if ($stopReason === 'max_tokens') fail(422, $errors['max_tokens'] ?? 'La réponse de l’IA est trop longue. Réessaie.');
    $data = json_decode($strict ? $text : extract_json($text), true);
    if (!is_array($data)) {
        error_log('[premier-envol] réponse illisible (' . $stopReason . ')');
        fail(502, 'La réponse de l’IA est incomplète. Réessaie.');
    }
    return $data;
}

/** Sans grammaire imposée, la réponse peut être entourée d'un bloc de code ou d'une phrase : on garde l'objet JSON. */
function extract_json(string $text): string
{
    $start = strpos($text, '{');
    $end = strrpos($text, '}');
    return $start === false || $end === false || $end < $start ? $text : substr($text, $start, $end - $start + 1);
}

// ---------------------------------------------------------------------------
// Vérification : on ne garde que des leçons et des questions utilisables.
// ---------------------------------------------------------------------------

function s(mixed $v, int $max = 400): string
{
    return is_string($v) ? mb_substr(trim($v), 0, $max) : '';
}

function str_array(mixed $v, int $maxItems = 40): array
{
    if (!is_array($v)) return [];
    return array_values(array_filter(array_map(fn ($x) => s($x), array_slice($v, 0, $maxItems)), fn ($x) => $x !== ''));
}

function slug(mixed $v, string $fallback): string
{
    $id = preg_replace('/[^a-z0-9-]+/', '-', strtolower(s($v, 60)));
    $id = trim((string) $id, '-');
    return $id !== '' ? $id : $fallback;
}

function clean_block(mixed $b): ?array
{
    if (!is_array($b)) return null;
    switch ($b['t'] ?? '') {
        case 'say':
            $text = s($b['text'] ?? '');
            return $text === '' ? null : ['t' => 'say', 'text' => $text, 'speech' => s($b['speech'] ?? '') ?: $text];
        case 'big':
            $text = s($b['text'] ?? '', 60);
            return $text === '' ? null : ['t' => 'big', 'text' => $text];
        case 'chips':
            $items = [];
            foreach (array_slice(is_array($b['items'] ?? null) ? $b['items'] : [], 0, 30) as $it) {
                $text = s($it['text'] ?? '', 80);
                if ($text !== '') $items[] = ['text' => $text, 'say' => s($it['say'] ?? '', 80) ?: $text];
            }
            return $items ? ['t' => 'chips', 'items' => $items, 'tone' => ($b['tone'] ?? '') === 'warn' ? 'warn' : 'normal'] : null;
        case 'table':
            $head = str_array($b['head'] ?? [], 6);
            $rows = [];
            foreach (array_slice(is_array($b['rows'] ?? null) ? $b['rows'] : [], 0, 20) as $row) {
                if (!is_array($row)) continue;
                $cells = array_map(fn ($c) => s($c, 80), array_slice($row, 0, count($head)));
                if (count($cells) === count($head) && implode('', $cells) !== '') $rows[] = $cells;
            }
            return $head && $rows ? ['t' => 'table', 'head' => $head, 'rows' => $rows] : null;
        case 'blocks':
            $c = (int) ($b['c'] ?? 0); $d = (int) ($b['d'] ?? 0); $u = (int) ($b['u'] ?? 0);
            if ($c < 0 || $c > 9 || $d < 0 || $d > 20 || $u < 0 || $u > 20 || $c + $d + $u === 0) return null;
            return ['t' => 'blocks', 'c' => $c, 'd' => $d, 'u' => $u, 'caption' => s($b['caption'] ?? '')];
        case 'jump':
            $steps = array_values(array_filter(array_map('intval', is_array($b['steps'] ?? null) ? array_slice($b['steps'], 0, 4) : []), fn ($x) => $x !== 0));
            return $steps ? ['t' => 'jump', 'start' => (int) ($b['start'] ?? 0), 'steps' => $steps] : null;
        case 'story':
            $sentences = str_array($b['sentences'] ?? [], 30);
            return $sentences ? ['t' => 'story', 'title' => s($b['title'] ?? '', 80), 'sentences' => $sentences] : null;
    }
    return null;
}

function clean_item(mixed $it): ?array
{
    if (!is_array($it)) return null;
    switch ($it['type'] ?? '') {
        case 'choice':
            $options = array_values(array_unique(str_array($it['options'] ?? [], 4)));
            $answer = s($it['answer'] ?? '');
            if (count($options) < 2 || !in_array($answer, $options, true) || s($it['prompt'] ?? '') === '') return null;
            return ['type' => 'choice', 'prompt' => s($it['prompt']), 'listen' => s($it['listen'] ?? '', 120), 'show' => s($it['show'] ?? '', 120),
                'useStory' => (bool) ($it['useStory'] ?? false), 'options' => $options, 'answer' => $answer, 'explain' => s($it['explain'] ?? '')];
        case 'fill':
            $options = array_values(array_unique(str_array($it['options'] ?? [], 4)));
            $answer = s($it['answer'] ?? '', 20);
            $word = s($it['word'] ?? '', 80);
            $before = is_string($it['before'] ?? null) ? $it['before'] : '';
            $after = is_string($it['after'] ?? null) ? $it['after'] : '';
            if (count($options) < 2 || !in_array($answer, $options, true) || $word === '' || trim($before . $answer . $after) !== $word) return null;
            return ['type' => 'fill', 'word' => $word, 'before' => $before, 'after' => $after, 'options' => $options, 'answer' => $answer, 'explain' => s($it['explain'] ?? '')];
        case 'dictee':
            $text = s($it['text'] ?? '', 160);
            return $text === '' ? null : ['type' => 'dictee', 'text' => $text, 'sentence' => (bool) ($it['sentence'] ?? false)];
        case 'sort':
            $columns = [];
            foreach (array_slice(is_array($it['columns'] ?? null) ? $it['columns'] : [], 0, 3) as $col) {
                $id = slug($col['id'] ?? '', 'col' . count($columns));
                $label = s($col['label'] ?? '', 40);
                if ($label !== '' && !isset($columns[$id])) $columns[$id] = ['id' => $id, 'label' => $label];
            }
            $chips = [];
            $seen = [];
            foreach (array_slice(is_array($it['chips'] ?? null) ? $it['chips'] : [], 0, 9) as $chip) {
                $text = s($chip['text'] ?? '', 60);
                $col = slug($chip['col'] ?? '', '');
                if ($text !== '' && isset($columns[$col]) && !isset($seen[$text])) {
                    $chips[] = ['text' => $text, 'col' => $col];
                    $seen[$text] = true;
                }
            }
            if (count($columns) < 2 || count($chips) < 4) return null;
            return ['type' => 'sort', 'prompt' => s($it['prompt'] ?? '') ?: 'Range chaque mot dans la bonne colonne.', 'columns' => array_values($columns), 'chips' => $chips];
        case 'number':
            $raw = $it['answer'] ?? null; // sans grammaire imposée, la réponse peut arriver en texte (« 26 »)
            $answer = is_int($raw) ? $raw : (is_string($raw) && preg_match('/^\d{1,9}$/', $raw = preg_replace('/[\s\x{00A0}\x{202F}]/u', '', $raw)) ? (int) $raw : null);
            if ($answer === null || $answer < 0 || $answer > MAX_CM2 || s($it['prompt'] ?? '') === '') return null;
            return ['type' => 'number', 'prompt' => s($it['prompt']), 'show' => s($it['show'] ?? '', 60), 'answer' => $answer, 'explain' => s($it['explain'] ?? '')];
    }
    return null;
}

function clean_week(array $week): array
{
    $chapters = [];
    foreach (array_slice(is_array($week['chapters'] ?? null) ? $week['chapters'] : [], 0, 8) as $i => $ch) {
        if (!is_array($ch)) continue;
        $pages = [];
        foreach (array_slice(is_array($ch['pages'] ?? null) ? $ch['pages'] : [], 0, 8) as $page) {
            $blocks = array_values(array_filter(array_map('clean_block', is_array($page) ? array_slice($page, 0, 8) : [])));
            if ($blocks) $pages[] = $blocks;
        }
        $title = s($ch['title'] ?? '', 80);
        if (!$pages || $title === '') continue;
        $id = slug($ch['id'] ?? '', 'lecon-' . ($i + 1));
        if (isset($chapters[$id])) $id .= '-' . ($i + 1);
        $chapters[$id] = [
            'id' => $id,
            'subject' => in_array($ch['subject'] ?? '', SUBJECTS, true) ? $ch['subject'] : 'autre',
            'emoji' => s($ch['emoji'] ?? '', 8) ?: '📘',
            'title' => $title,
            'pages' => $pages,
        ];
    }

    $skills = [];
    foreach (array_slice(is_array($week['skills'] ?? null) ? $week['skills'] : [], 0, 20) as $i => $sk) {
        if (!is_array($sk)) continue;
        $id = slug($sk['id'] ?? '', 'competence-' . ($i + 1));
        if (isset($skills[$id])) $id .= '-' . ($i + 1);
        $label = s($sk['label'] ?? '', 120);
        $chapterId = slug($sk['chapterId'] ?? '', '');
        $base = [
            'id' => $id,
            'chapterId' => isset($chapters[$chapterId]) ? $chapterId : '',
            'subject' => in_array($sk['subject'] ?? '', SUBJECTS, true) ? $sk['subject'] : 'autre',
            'label' => $label,
        ];
        if ($label === '') continue;
        if (($sk['source'] ?? '') === 'generator') {
            $name = $sk['generator']['name'] ?? '';
            $big = isset(GENERATORS_CM[$name]) || isset(GENERATORS_CM2[$name]);
            if (!$big && !isset(GENERATORS[$name]) && !isset(GENERATORS_CE2[$name])) continue;
            $max = (int) ($sk['generator']['max'] ?? 0);
            $tables = array_values(array_filter(array_map('intval', is_array($sk['generator']['tables'] ?? null) ? $sk['generator']['tables'] : []), fn ($t) => $t >= 1 && $t <= 10));
            $skills[$id] = $base + ['source' => 'generator', 'generator' => ['name' => $name, 'max' => max(10, min($max ?: ($big ? MAX_CM1 : 999), $big ? MAX_CM2 : 999)), 'tables' => $tables]];
        } else {
            $items = array_values(array_filter(array_map('clean_item', is_array($sk['items'] ?? null) ? array_slice($sk['items'], 0, 12) : [])));
            // Une question de compréhension n'a de sens que si la leçon contient un texte.
            $hasStory = $base['chapterId'] !== '' && in_array('story', array_merge(...array_map(fn ($p) => array_column($p, 't'), $chapters[$base['chapterId']]['pages'])), true);
            $items = array_values(array_filter($items, fn ($it) => !($it['useStory'] ?? false) || $hasStory));
            if (count($items) < 3) continue;
            $skills[$id] = $base + ['source' => 'bank', 'items' => $items];
        }
    }

    if (!$chapters || count($skills) < 3) {
        fail(422, 'L’IA n’a pas trouvé assez de contenu sur ces photos. Vérifie qu’elles sont nettes et bien éclairées.');
    }
    return ['summary' => s($week['summary'] ?? '', 1000), 'chapters' => array_values($chapters), 'skills' => array_values($skills)];
}
