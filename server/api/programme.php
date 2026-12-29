<?php
// Les programmes par classe : matières > rubriques > modules. Ici le CE1 ; les autres classes sont dans programme_ce2.php, programme_cm1.php et programme_cm2.php.
// Chaque module a un cours et des examens rédigés par Claude (catalogue.php).
// « description » dit à l'IA ce que le module doit couvrir, au niveau de la classe.
// format : classique (QCM et réponses courtes) ou dictee (mots / phrases à écrire).
declare(strict_types=1);

function m(string $id, string $group, string $title, string $emoji, string $description, string $format = 'classique'): array
{
    return compact('id', 'group', 'title', 'emoji', 'description', 'format');
}

require_once __DIR__ . '/programme_ce2.php';
require_once __DIR__ . '/programme_cm1.php';
require_once __DIR__ . '/programme_cm2.php';
require_once __DIR__ . '/programme_admin.php';

// Les classes avec cours, examens et semaines préparés par l'IA. « monde » : le nom de cette matière dans la classe.
const CLASSES = [
    'ce1' => ['name' => 'CE1', 'age' => '7 ans', 'monde' => 'Questionner le monde'],
    'ce2' => ['name' => 'CE2', 'age' => '8 ans', 'monde' => 'Questionner le monde'],
    'cm1' => ['name' => 'CM1', 'age' => '9 ans', 'monde' => 'Histoire, géographie et sciences'],
    'cm2' => ['name' => 'CM2', 'age' => '10 ans', 'monde' => 'Histoire, géographie et sciences'],
];

// Cours moyen : l'enfant lit seul, les consignes données à l'IA sont complétées.
function is_cm(string $class): bool
{
    return $class === 'cm1' || $class === 'cm2';
}

// Grande section et CP n'ont pas ces cours (l'espace parent montre leurs jeux) : le CE1 sert de valeur par défaut.
function course_class(?string $level): string
{
    return isset(CLASSES[$level ?? '']) ? $level : 'ce1';
}

// Le programme avec les changements de l'admin, y compris ce qui est masqué (voir visible_programme).
function programme(string $class = 'ce1'): array
{
    static $cache = [];
    static $for = null;
    $changes = programme_changes();
    if ($changes !== $for) { // l'admin vient de changer quelque chose
        $cache = [];
        $for = $changes;
    }
    return $cache[$class] ??= apply_programme_changes(programme_original($class), $class);
}

function programme_original(string $class): array
{
    static $cache = [];
    if (isset($cache[$class])) return $cache[$class];
    $subjects = match ($class) {
        'ce2' => programme_ce2(),
        'cm1' => programme_cm1(),
        'cm2' => programme_cm2(),
        default => programme_ce1(),
    };
    foreach ($subjects as &$s) {
        foreach ($s['modules'] as &$mod) $mod += ['subject' => $s['id'], 'class' => $class];
        unset($mod);
    }
    unset($s);
    return $cache[$class] = $subjects;
}

function find_module(string $id): ?array
{
    foreach (array_keys(CLASSES) as $class) {
        foreach (programme($class) as $s) {
            foreach ($s['modules'] as $mod) {
                if ($mod['id'] === $id) return ['hidden' => $mod['hidden'] || $s['hidden'], 'subjectTitle' => $s['title'], 'color' => $s['color']] + $mod;
            }
        }
    }
    return null;
}

function programme_ce1(): array
{
    return [
        [
            'id' => 'francais', 'title' => 'Français', 'emoji' => '📚', 'color' => 'orange',
            'groups' => ['Les sons', 'Orthographe', 'Grammaire', 'Conjugaison', 'Vocabulaire', 'Dictée', 'Lecture'],
            'modules' => [
                m('francais-sons-voyelles', 'Les sons', 'Les sons ou, on, an, in, oi', '🔤', 'Reconnaître et écrire les sons complexes : ou, on/om, an/en/am/em, in/ain/ein/im, oi, eu/œu, au/eau, ai/ei, gn, ill. Trouver le son dans un mot, choisir la bonne écriture.'),
                m('francais-sons-c-g', 'Les sons', 'Le c et le g : ca, ce, ga, ge', '🐱', 'c dur / c doux (ca, co, cu / ce, ci, ç), g dur / g doux (ga, go, gu, gue, gui / ge, gi, gea, geo). Choisir c, ç, g, ge ou gu dans un mot.'),
                m('francais-sons-s-z', 'Les sons', 'Le son [s] et le son [z]', '🐍', 's entre deux voyelles fait [z] (rose), ss fait [s] (tasse), c devant e/i et ç font [s], z fait [z]. Choisir s ou ss, c ou ç.'),
                m('francais-lettres-muettes', 'Les sons', 'Les lettres muettes', '🤫', 'Lettre muette en fin de mot (chat, lit, grand, galop), trouvée grâce à un mot de la même famille (chatte, literie, grande, galoper). Le h muet en début de mot.'),
                m('francais-m-b-p', 'Orthographe', 'm devant m, b, p', '🅼', 'On écrit m au lieu de n devant m, b, p : jambe, tomber, important, emmener. Choisir n ou m dans des mots.'),
                m('francais-accents', 'Orthographe', 'Les accents é, è, ê', '✏️', 'L\'accent aigu (é : école), grave (è : mère, à, où), circonflexe (ê : fête, forêt). Le son [è] écrit è, ê, ai, ei, et. Choisir le bon accent.'),
                m('francais-pluriel', 'Orthographe', 'Le pluriel des noms', '👥', 'Singulier et pluriel. Le pluriel des noms et des adjectifs prend souvent un s (des chats), parfois un x (des jeux, des chevaux). Les déterminants le, la, un, une / les, des. Accord dans le groupe nominal.'),
                m('francais-feminin', 'Orthographe', 'Masculin et féminin', '👫', 'Noms et adjectifs au masculin et au féminin : un ami / une amie, grand / grande, un chat / une chatte, un boulanger / une boulangère. Choisir le bon déterminant (un/une, le/la).'),
                m('francais-homophones', 'Orthographe', 'a / à, et / est, on / ont, son / sont', '🔀', 'Homophones grammaticaux du CE1 : a (verbe avoir, on peut dire « avait ») / à ; et (on peut dire « et puis ») / est (verbe être, « était ») ; on / ont ; son / sont. Choisir le bon mot dans une phrase.'),
                m('francais-phrase', 'Grammaire', 'La phrase', '📝', 'Une phrase commence par une majuscule et finit par un point (. ? !). Elle a du sens. Remettre des mots dans l\'ordre, reconnaître une phrase, compter les phrases d\'un texte.'),
                m('francais-types-phrases', 'Grammaire', 'Phrases affirmatives, négatives, interrogatives', '❓', 'Phrase affirmative et phrase négative (ne… pas, ne… jamais, n\'… plus). Phrase interrogative (point d\'interrogation), exclamative (point d\'exclamation). Transformer une phrase.'),
                m('francais-classes-mots', 'Grammaire', 'Le nom, le déterminant, l\'adjectif', '🏷️', 'Reconnaître le nom commun et le nom propre (majuscule), le déterminant (le, la, les, un, une, des, mon, ta…), l\'adjectif qui décrit le nom. Le groupe nominal.'),
                m('francais-verbe-sujet', 'Grammaire', 'Le verbe et son sujet', '🎯', 'Trouver le verbe d\'une phrase (il change avec le temps : hier, aujourd\'hui, demain) et son infinitif. Trouver le sujet (« Qui est-ce qui… ? »). Remplacer le sujet par un pronom.'),
                m('francais-pronoms', 'Grammaire', 'Les pronoms personnels', '🙋', 'Les pronoms je, tu, il, elle, on, nous, vous, ils, elles. Remplacer un groupe nominal sujet par le bon pronom (Léa → elle, Tom et Max → ils).'),
                m('francais-passe-present-futur', 'Conjugaison', 'Passé, présent, futur', '⏳', 'Situer une phrase dans le temps : hier (passé), aujourd\'hui (présent), demain (futur). Repérer les mots qui indiquent le temps.'),
                m('francais-present-er', 'Conjugaison', 'Le présent des verbes en -er', '🏃', 'Conjugaison au présent des verbes du 1er groupe (chanter, jouer, manger…) : terminaisons e, es, e, ons, ez, ent. Choisir la bonne terminaison selon le sujet.'),
                m('francais-etre-avoir', 'Conjugaison', 'Être et avoir au présent', '⭐', 'Conjugaison de être (je suis, tu es, il est, nous sommes, vous êtes, ils sont) et avoir (j\'ai, tu as, il a, nous avons, vous avez, ils ont) au présent.'),
                m('francais-aller-faire', 'Conjugaison', 'Aller, faire, dire, venir au présent', '🚶', 'Conjugaison au présent des verbes aller, faire, dire, venir, pouvoir, voir, vouloir, prendre (verbes irréguliers fréquents du CE1).'),
                m('francais-futur', 'Conjugaison', 'Le futur', '🚀', 'Le futur simple des verbes en -er, d\'être et d\'avoir (je chanterai, tu seras, il aura…). Terminaisons rai, ras, ra, rons, rez, ront. Le futur proche (je vais manger).'),
                m('francais-imparfait', 'Conjugaison', 'L\'imparfait', '🕰️', 'L\'imparfait des verbes en -er, d\'être et d\'avoir (je jouais, tu étais, il avait…). Terminaisons ais, ais, ait, ions, iez, aient.'),
                m('francais-passe-compose', 'Conjugaison', 'Le passé composé', '⏪', 'Le passé composé des verbes en -er avec l\'auxiliaire avoir (j\'ai chanté), et d\'être et avoir (j\'ai été, j\'ai eu). Reconnaître l\'auxiliaire et le participe passé.'),
                m('francais-ordre-alphabetique', 'Vocabulaire', 'L\'ordre alphabétique', '🔠', 'Connaître l\'alphabet, ranger des mots dans l\'ordre alphabétique (première lettre, puis deuxième lettre), lettre avant / après.'),
                m('francais-dictionnaire', 'Vocabulaire', 'Chercher dans le dictionnaire', '📖', 'Utiliser l\'ordre alphabétique pour trouver un mot dans le dictionnaire, comprendre un article (définition, nature, exemple), les mots repères.'),
                m('francais-familles-mots', 'Vocabulaire', 'Les familles de mots', '🌳', 'Mots de la même famille (dent, dentiste, dentifrice), le radical. Préfixes simples (dé-, re-, in-) et suffixes (-eur, -ette, -ier).'),
                m('francais-synonymes-contraires', 'Vocabulaire', 'Synonymes et contraires', '↔️', 'Synonymes (mots de sens proche : content / joyeux) et contraires (grand / petit, ouvrir / fermer, heureux / malheureux).'),
                m('francais-mots-generiques', 'Vocabulaire', 'Les mots qui regroupent', '🧺', 'Mots génériques et mots particuliers : fruits (pomme, poire), animaux, vêtements, meubles, outils. Trouver l\'intrus, classer des mots.'),
                m('francais-dictee-mots', 'Dictée', 'Dictée de mots', '✏️', 'Mots outils et mots fréquents du CE1 (avec, dans, aussi, beaucoup, toujours, maintenant, souvent, parce que, très, puis, mais, alors, aujourd\'hui), mots avec sons complexes, accents et lettres muettes. Chaque item à dicter est un mot ou un groupe de 2 ou 3 mots.', 'dictee'),
                m('francais-dictee-phrases', 'Dictée', 'Dictée de phrases', '🗒️', 'Phrases courtes (5 à 9 mots) avec des mots fréquents du CE1, l\'accord sujet-verbe au présent et le pluriel des noms. Majuscule et point.', 'dictee'),
                m('francais-lecture', 'Lecture', 'Lire et comprendre une histoire', '📗', 'Lire un court texte (4 à 6 phrases, dans l\'énoncé) et répondre à des questions de compréhension : qui, où, quand, pourquoi, que se passe-t-il ? Retrouver une information, comprendre un mot.'),
            ],
        ],
        [
            'id' => 'maths', 'title' => 'Maths', 'emoji' => '🔢', 'color' => 'violet',
            'groups' => ['Nombres', 'Calcul', 'Problèmes', 'Grandeurs et mesures', 'Géométrie'],
            'modules' => [
                m('maths-nombres-100', 'Nombres', 'Les nombres jusqu\'à 100', '💯', 'Lire, écrire en chiffres et en lettres les nombres jusqu\'à 100 (soixante-dix, quatre-vingts…), dizaines et unités, nombre avant / après, compter de 2 en 2, de 5 en 5, de 10 en 10.'),
                m('maths-nombres-1000', 'Nombres', 'Les nombres jusqu\'à 1 000', '🔢', 'Lire et écrire les nombres jusqu\'à 1 000 en chiffres et en lettres, centaines, dizaines, unités, décompositions (345 = 300 + 40 + 5).'),
                m('maths-cdu', 'Nombres', 'Unités, dizaines, centaines', '🧱', 'Valeur d\'un chiffre selon sa position. 10 unités = 1 dizaine, 10 dizaines = 1 centaine. Plaques, barres et cubes. Nombre de dizaines dans un nombre.'),
                m('maths-comparer', 'Nombres', 'Comparer et ranger les nombres', '⚖️', 'Comparer deux nombres avec <, > ou =, ranger dans l\'ordre croissant et décroissant, encadrer un nombre entre deux dizaines ou deux centaines.'),
                m('maths-droite-graduee', 'Nombres', 'La droite graduée', '📏', 'Placer et lire des nombres sur une droite graduée de 1 en 1, de 10 en 10, de 100 en 100. Trouver le nombre manquant.'),
                m('maths-doubles-moities', 'Nombres', 'Pairs, impairs, doubles et moitiés', '✌️', 'Nombres pairs et impairs, doubles (jusqu\'à 2 × 50) et moitiés des nombres pairs jusqu\'à 100.'),
                m('maths-addition', 'Calcul', 'L\'addition', '➕', 'Additionner en ligne et en colonnes (addition posée avec et sans retenue), nombres jusqu\'à 1 000. Calculer la somme.'),
                m('maths-soustraction', 'Calcul', 'La soustraction', '➖', 'Soustraire en ligne et en colonnes (soustraction posée avec et sans retenue), calculer un écart, compléments.'),
                m('maths-calcul-mental', 'Calcul', 'Le calcul mental', '🧠', 'Compléments à 10 et à 100, ajouter ou retirer 10, 9, 11, 100, presque doubles, ajouter des dizaines entières, astuces de calcul.'),
                m('maths-multiplication', 'Calcul', 'Découvrir la multiplication', '🔁', 'Sens de la multiplication : addition répétée (3 + 3 + 3 + 3 = 4 × 3), quadrillages et groupes d\'objets, le signe ×, multiplier par 10.'),
                m('maths-tables', 'Calcul', 'Les tables de 2, 3, 4, 5 et 10', '✖️', 'Tables de multiplication de 2, 3, 4, 5 et 10 : résultats, produits manquants (4 × ? = 20).'),
                m('maths-partage', 'Calcul', 'Partager en parts égales', '🍬', 'Partager une quantité en parts égales (12 bonbons pour 3 enfants), faire des groupes, notion de reste, moitié et quart d\'une quantité.'),
                m('maths-problemes', 'Problèmes', 'Résoudre des problèmes', '🧩', 'Problèmes d\'addition, de soustraction, de multiplication et de partage à une ou deux étapes, avec la question et la phrase réponse. Contextes de la vie de tous les jours.'),
                m('maths-tableaux', 'Problèmes', 'Lire un tableau ou un graphique', '📊', 'Lire et compléter un tableau simple à double entrée, un diagramme en bâtons, répondre à des questions.'),
                m('maths-monnaie', 'Grandeurs et mesures', 'La monnaie', '💶', 'Pièces et billets en euros, faire une somme, comparer des prix, rendre la monnaie, 1 € = 100 centimes.'),
                m('maths-longueurs', 'Grandeurs et mesures', 'Mesurer des longueurs', '📐', 'Mesurer avec une règle en cm, comparer des longueurs, unités m et cm (1 m = 100 cm), choisir l\'unité adaptée, le km.'),
                m('maths-masses', 'Grandeurs et mesures', 'Les masses', '🏋️', 'Comparer des masses, la balance, les unités g et kg (1 kg = 1 000 g), choisir l\'unité adaptée.'),
                m('maths-contenances', 'Grandeurs et mesures', 'Les contenances', '🥛', 'Comparer des contenances, le litre (L), demi-litre, verres et bouteilles.'),
                m('maths-heure', 'Grandeurs et mesures', 'Lire l\'heure', '🕒', 'Lire l\'heure sur une horloge à aiguilles et sur un affichage digital : heures pile, et demie, et quart, moins le quart, minutes de 5 en 5. Matin et après-midi.'),
                m('maths-calendrier', 'Grandeurs et mesures', 'Le calendrier', '📅', 'Jours de la semaine, mois de l\'année, lire une date, la veille, le lendemain, durées en jours et semaines, 1 h = 60 min.'),
                m('maths-figures', 'Géométrie', 'Carré, rectangle, triangle, cercle', '🔷', 'Reconnaître et décrire carré, rectangle, triangle, cercle : nombre de côtés, sommets, côtés de même longueur, angles droits.'),
                m('maths-solides', 'Géométrie', 'Les solides', '🧊', 'Reconnaître cube, pavé, boule, cylindre, cône, pyramide. Faces, arêtes, sommets du cube et du pavé.'),
                m('maths-angle-droit', 'Géométrie', 'L\'angle droit et les tracés', '📏', 'Repérer un angle droit avec l\'équerre, tracer à la règle, aligner des points, segments.'),
                m('maths-symetrie', 'Géométrie', 'La symétrie', '🦋', 'Reconnaître une figure symétrique, l\'axe de symétrie, compléter une figure par symétrie sur quadrillage.'),
                m('maths-quadrillage', 'Géométrie', 'Se repérer sur un quadrillage', '🗺️', 'Repérer une case ou un nœud sur un quadrillage (lettre et chiffre, ex. B3), coder et suivre un déplacement (flèches haut, bas, gauche, droite).'),
            ],
        ],
        [
            'id' => 'monde', 'title' => 'Questionner le monde', 'emoji' => '🔬', 'color' => 'vert',
            'groups' => ['Le vivant', 'Le corps et la santé', 'La matière et les objets', 'Le temps', 'L\'espace'],
            'modules' => [
                m('monde-vivant', 'Le vivant', 'Vivant ou non vivant ?', '🌱', 'Un être vivant naît, se nourrit, grandit, se reproduit et meurt. Distinguer vivant, non vivant, et ce qui a été vivant (bois, coquille).'),
                m('monde-animaux', 'Le vivant', 'La vie des animaux', '🐾', 'Comment les animaux se déplacent (marcher, voler, nager, ramper), se nourrissent (herbivore, carnivore, omnivore), naissent (œuf ou ventre), grandissent (têtard → grenouille, chenille → papillon).'),
                m('monde-plantes', 'Le vivant', 'La vie des plantes', '🌻', 'Parties d\'une plante (racine, tige, feuille, fleur, fruit, graine), besoins (eau, lumière, chaleur), de la graine à la plante : germination.'),
                m('monde-chaines-alimentaires', 'Le vivant', 'Qui mange qui ?', '🦊', 'Régimes alimentaires et chaînes alimentaires simples (herbe → lapin → renard), les milieux de vie (forêt, mare, jardin).'),
                m('monde-corps', 'Le corps et la santé', 'Le corps humain et les 5 sens', '👀', 'Les parties du corps, le squelette et les articulations, les muscles, les 5 sens (vue, ouïe, toucher, goût, odorat) et leurs organes.'),
                m('monde-sante', 'Le corps et la santé', 'Hygiène et santé', '🪥', 'Se laver les mains et les dents, les dents de lait, le sommeil, l\'activité physique, une alimentation équilibrée (familles d\'aliments, petit-déjeuner).'),
                m('monde-eau', 'La matière et les objets', 'L\'eau dans tous ses états', '💧', 'L\'eau liquide, la glace (solide), la vapeur d\'eau. Fusion et solidification (0 °C), le thermomètre, l\'évaporation, la pluie.'),
                m('monde-air', 'La matière et les objets', 'L\'air', '🌬️', 'L\'air existe même si on ne le voit pas : il fait bouger les objets (vent, moulin, voile), on peut l\'enfermer (ballon, sac).'),
                m('monde-electricite', 'La matière et les objets', 'Les objets électriques', '💡', 'Objets qui fonctionnent avec des piles ou sur secteur, le circuit simple (pile, fils, ampoule, interrupteur), les dangers de l\'électricité.'),
                m('monde-materiaux', 'La matière et les objets', 'Les matériaux', '🪵', 'Bois, métal, plastique, verre, papier, tissu : reconnaître le matériau d\'un objet et ses propriétés (dur, souple, transparent, flotte, attiré par l\'aimant). Le tri des déchets.'),
                m('monde-jour-semaine-mois', 'Le temps', 'Les jours, les mois, les saisons', '🍂', 'Le jour et la nuit, les jours de la semaine, les mois, les 4 saisons et leurs caractéristiques, le temps qu\'il fait.'),
                m('monde-frise', 'Le temps', 'La frise du temps', '⏳', 'Ordonner des événements, avant / après, lire une frise chronologique simple, les générations dans la famille (parents, grands-parents), l\'arbre généalogique.'),
                m('monde-autrefois', 'Le temps', 'Autrefois et aujourd\'hui', '🕯️', 'Comparer la vie d\'autrefois et d\'aujourd\'hui : l\'école, l\'éclairage, les transports, la maison, les jeux, les moyens de communication.'),
                m('monde-plan', 'L\'espace', 'Lire un plan', '🗺️', 'Se repérer dans la classe, l\'école, le quartier, lire un plan simple avec une légende, gauche / droite, devant / derrière.'),
                m('monde-paysages', 'L\'espace', 'Les paysages', '🏞️', 'Paysages de ville, de campagne, de montagne, de bord de mer. Ce qu\'on y trouve, comment on y vit.'),
                m('monde-terre', 'L\'espace', 'La Terre, la France et le monde', '🌍', 'Le globe et la carte, les continents et les océans, la France sur la carte, sa capitale Paris, quelques pays.'),
            ],
        ],
        [
            'id' => 'anglais', 'title' => 'Anglais', 'emoji' => '💂', 'color' => 'bleu',
            'groups' => ['Communiquer', 'Vocabulaire'],
            'modules' => [
                m('anglais-saluer', 'Communiquer', 'Saluer et se présenter', '👋', 'Hello, Hi, Goodbye, Good morning. What\'s your name? My name is… How old are you? I\'m seven. Questions en français avec les mots anglais.'),
                m('anglais-emotions', 'Communiquer', 'How are you?', '😊', 'How are you? I\'m fine, happy, sad, tired, hungry, angry. Please, thank you, yes, no.'),
                m('anglais-consignes', 'Communiquer', 'Les consignes de la classe', '🙋', 'Stand up, sit down, listen, look, be quiet, open your book, close the door.'),
                m('anglais-nombres', 'Vocabulaire', 'Les nombres de 1 à 20', '🔢', 'One à twenty : lire, écouter, associer le nombre en chiffres et le mot anglais.'),
                m('anglais-couleurs', 'Vocabulaire', 'Les couleurs', '🎨', 'Red, blue, green, yellow, orange, pink, purple, black, white, brown, grey. What colour is it?'),
                m('anglais-animaux', 'Vocabulaire', 'Les animaux', '🐶', 'Dog, cat, bird, fish, rabbit, horse, cow, pig, lion, elephant, mouse, duck.'),
                m('anglais-famille', 'Vocabulaire', 'La famille', '👪', 'Mother/mum, father/dad, sister, brother, grandmother, grandfather, baby. This is my…'),
                m('anglais-corps', 'Vocabulaire', 'Le corps', '🖐️', 'Head, eyes, ears, nose, mouth, hair, arms, hands, legs, feet.'),
                m('anglais-jours', 'Vocabulaire', 'Les jours et la météo', '📅', 'Monday à Sunday, It\'s sunny, rainy, windy, snowy, cold, hot.'),
                m('anglais-nourriture', 'Vocabulaire', 'La nourriture', '🍎', 'Apple, banana, orange, bread, cake, milk, water, cheese, chicken, ice cream. I like… I don\'t like…'),
                m('anglais-ecole', 'Vocabulaire', 'L\'école', '✏️', 'Pen, pencil, book, bag, ruler, rubber, scissors, glue, desk, chair.'),
                m('anglais-vetements', 'Vocabulaire', 'Les vêtements', '👕', 'T-shirt, trousers, skirt, dress, shoes, hat, coat, socks, jumper.'),
            ],
        ],
        [
            'id' => 'emc', 'title' => 'EMC', 'emoji' => '🤝', 'color' => 'rose',
            'groups' => ['Vivre ensemble', 'La République', 'Prendre soin'],
            'modules' => [
                m('emc-regles', 'Vivre ensemble', 'Les règles de la classe', '📏', 'Pourquoi des règles à l\'école et à la maison, droits et devoirs de l\'élève, lever le doigt, écouter les autres, les sanctions.'),
                m('emc-emotions', 'Vivre ensemble', 'Les émotions', '💛', 'Reconnaître et nommer la joie, la tristesse, la colère, la peur, la surprise. Exprimer ce qu\'on ressent, se calmer.'),
                m('emc-respect', 'Vivre ensemble', 'Respecter les autres', '🤝', 'La politesse, l\'entraide, accepter les différences, refuser les moqueries et le harcèlement, régler un conflit en parlant.'),
                m('emc-symboles', 'La République', 'Les symboles de la France', '🇫🇷', 'Le drapeau bleu, blanc, rouge, la Marseillaise, Marianne, la devise « Liberté, Égalité, Fraternité », le 14 juillet.'),
                m('emc-securite', 'Prendre soin', 'La sécurité', '🚸', 'Traverser la rue (passage piéton, feu), la ceinture en voiture, les dangers à la maison, les numéros d\'urgence (15, 17, 18, 112).'),
                m('emc-planete', 'Prendre soin', 'Prendre soin de la planète', '♻️', 'Trier les déchets, économiser l\'eau et l\'électricité, protéger les animaux et la nature.'),
            ],
        ],
        [
            'id' => 'arabe', 'title' => 'Arabe', 'emoji' => '🌙', 'color' => 'jaune',
            'groups' => ['L\'alphabet', 'Lire et écrire', 'Vocabulaire'],
            'modules' => [
                m('arabe-decouvrir', 'L\'alphabet', 'Découvrir l\'arabe', '✨', 'L\'arabe s\'écrit et se lit de droite à gauche, 28 lettres, les lettres changent de forme selon leur place dans le mot. Saluer : as-salâmou ‘alaykoum, marhaban.'),
                m('arabe-lettres-1', 'L\'alphabet', 'Les lettres ا ب ت ث', '🔤', 'Les lettres alif, bâ\', tâ\', thâ\' : forme, son, points. Les reconnaître dans des mots simples.'),
                m('arabe-lettres-2', 'L\'alphabet', 'Les lettres ج ح خ د ذ', '🔤', 'Les lettres jîm, hâ\', khâ\', dâl, dhâl : forme, son, points.'),
                m('arabe-lettres-3', 'L\'alphabet', 'Les lettres ر ز س ش', '🔤', 'Les lettres râ\', zây, sîn, chîn : forme, son, points.'),
                m('arabe-lettres-4', 'L\'alphabet', 'Les lettres ص ض ط ظ ع غ', '🔤', 'Les lettres sâd, dâd, tâ\', zâ\', ‘ayn, ghayn : forme, son, points.'),
                m('arabe-lettres-5', 'L\'alphabet', 'Les lettres ف ق ك ل م ن ه و ي', '🔤', 'Les lettres fâ\', qâf, kâf, lâm, mîm, noûn, hâ\', wâw, yâ\' : forme, son.'),
                m('arabe-voyelles', 'Lire et écrire', 'Les voyelles courtes', '🎵', 'Fatha (a), kasra (i), damma (ou), soukoun. Lire des syllabes : بَ بِ بُ.'),
                m('arabe-voyelles-longues', 'Lire et écrire', 'Les voyelles longues', '🎶', 'ا (â), و (oû), ي (î) : lire des syllabes longues : بَا بُو بِي.'),
                m('arabe-lire-mots', 'Lire et écrire', 'Lire des mots', '📖', 'Lire des mots simples de 2 ou 3 lettres avec voyelles (بَابٌ, قَلَمٌ, بَيْتٌ) et les associer à leur sens.'),
                m('arabe-se-presenter', 'Vocabulaire', 'Se présenter', '👋', 'مَا اسْمُكَ ؟ اسْمِي … ; كَيْفَ حَالُكَ ؟ ; شُكْرًا ; مَعَ السَّلَامَة.'),
                m('arabe-nombres', 'Vocabulaire', 'Les nombres de 1 à 10', '🔢', 'Les nombres de 1 à 10 en arabe (وَاحِد، اِثْنَان…), leurs chiffres (١ ٢ ٣…).'),
                m('arabe-couleurs', 'Vocabulaire', 'Les couleurs', '🎨', 'أَحْمَر، أَزْرَق، أَخْضَر، أَصْفَر، أَبْيَض، أَسْوَد.'),
                m('arabe-famille', 'Vocabulaire', 'La famille', '👪', 'أُمّ، أَب، أَخ، أُخْت، جَدّ، جَدَّة.'),
                m('arabe-animaux', 'Vocabulaire', 'Les animaux', '🐪', 'قِطّ، كَلْب، أَسَد، جَمَل، حِصَان، عُصْفُور، سَمَكَة.'),
                m('arabe-ecole-maison', 'Vocabulaire', 'L\'école et la maison', '🏠', 'مَدْرَسَة، قَلَم، كِتَاب، بَاب، بَيْت، كُرْسِيّ.'),
            ],
        ],
    ];
}
