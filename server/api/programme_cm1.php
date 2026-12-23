<?php
// Le programme de CM1. Français et maths : programmes du cycle 3 (BO n° 16 du 17 avril 2025).
// Les autres matières ne suivent pas les mêmes textes en CM1 et en CM2 : voir la référence en tête de chacune.
// Même format que le CE1 (voir programme.php). Les identifiants commencent par « cm1- » : ils servent
// de clé pour les cours et les examens enregistrés, il ne faut pas les renommer.
declare(strict_types=1);

function programme_cm1(): array
{
    return [
        [
            'id' => 'francais', 'title' => 'Français', 'emoji' => '📚', 'color' => 'orange',
            'groups' => ['Grammaire', 'Conjugaison', 'Orthographe', 'Vocabulaire', 'Dictée', 'Lecture'],
            'modules' => [
                m('cm1-francais-types-phrases', 'Grammaire', 'Types et formes de phrases', '❓', 'Les trois types de phrases (déclarative, interrogative, impérative ou injonctive) et les formes négative et exclamative. Transformer une phrase d’un type ou d’une forme à l’autre. Les trois façons de poser une question : intonation, « est-ce que », inversion du sujet.'),
                m('cm1-francais-verbe-sujet', 'Grammaire', 'Le verbe et le groupe sujet', '🎯', 'Trouver le verbe conjugué et son infinitif, puis le groupe sujet (« c’est… qui »). Les sortes de sujets : pronom personnel, groupe nominal, plusieurs noms. Le nom noyau du groupe sujet. Sujet éloigné du verbe dans des cas simples.'),
                m('cm1-francais-cod-coi', 'Grammaire', 'Le complément d’objet : COD et COI', '🧲', 'Le complément d’objet ne peut être ni supprimé ni déplacé. Différencier COD (sans préposition) et COI (avec à, de…) dans des phrases simples et sans ambiguïté. Pas encore d’attribut du sujet.'),
                m('cm1-francais-complements-circonstanciels', 'Grammaire', 'Les compléments circonstanciels', '📍', 'Repérer un complément circonstanciel : il peut être déplacé et supprimé. Le distinguer du complément d’objet. Ne pas demander de classer lieu, temps ou cause : c’est au programme de CM2.'),
                m('cm1-francais-nature-fonction', 'Grammaire', 'Nature et fonction', '🏷️', 'La nature (classe) d’un mot : nom, verbe, déterminant, adjectif, pronom personnel, adverbe, conjonction de coordination. La fonction : le rôle dans la phrase (sujet, complément d’objet, complément circonstanciel). Ne pas les confondre.'),
                m('cm1-francais-determinants', 'Grammaire', 'Les déterminants', '👉', 'Articles définis (le, la, l’, les) et indéfinis (un, une, des), déterminants possessifs (mon, ta, leurs…) et démonstratifs (ce, cet, cette, ces). Les reconnaître, les nommer, choisir le bon.'),
                m('cm1-francais-groupe-nominal', 'Grammaire', 'Le groupe nominal et l’épithète', '🧩', 'Déterminant + nom, avec un adjectif avant ou après. Trouver le nom noyau. L’adjectif du groupe nominal est épithète.'),
                m('cm1-francais-pronoms', 'Grammaire', 'Pronoms sujets et pronoms compléments', '🙋', 'Pronoms personnels sujets (je, tu, il…) et compléments (le, la, les, l’, lui, leur, me, te…). Remplacer un groupe nominal sujet ou objet par le bon pronom, savoir qui le pronom remplace.'),
                m('cm1-francais-adverbes-conjonctions', 'Grammaire', 'Adverbes et conjonctions de coordination', '🔗', 'Les adverbes fréquents (souvent, vite, hier, très, lentement…), toujours invariables. Les conjonctions de coordination : mais, ou, et, donc, or, ni, car.'),

                m('cm1-francais-present', 'Conjugaison', 'Le présent', '⏱️', 'Présent de l’indicatif des verbes être et avoir, des 1er et 2e groupes (finir, choisir…), et de faire, aller, dire, venir, pouvoir, voir, vouloir, prendre.'),
                m('cm1-francais-present-particuliers', 'Conjugaison', 'Les verbes en -cer, -ger, -yer, -eler, -eter', '🎭', 'Verbes du 1er groupe dont le radical change au présent : nous lançons, nous mangeons, j’essuie, j’appelle, je jette, j’achète, je lève, je préfère.'),
                m('cm1-francais-imparfait', 'Conjugaison', 'L’imparfait', '🕰️', 'Imparfait de être, avoir, des 1er et 2e groupes et de faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. La marque de temps (-ai-, -i-) et la marque de personne. Nous mangions / je mangeais, je lançais.'),
                m('cm1-francais-futur', 'Conjugaison', 'Le futur', '🚀', 'Futur de être, avoir, des 1er et 2e groupes et de faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. La marque de temps (-r-) et la marque de personne. Ne pas oublier le e : je jouerai, je crierai.'),
                m('cm1-francais-passe-compose', 'Conjugaison', 'Le passé composé', '⏪', 'Auxiliaire être ou avoir au présent + participe passé (mêmes verbes que les autres temps). Retrouver l’infinitif. La forme négative : il n’a pas mangé. Accord du participe passé avec le sujet quand l’auxiliaire est être.'),
                m('cm1-francais-choisir-temps', 'Conjugaison', 'Choisir le bon temps', '🧭', 'Présent, imparfait, futur, passé composé : reconnaître le temps d’un verbe grâce à ses marques, choisir le temps qui convient (hier, demain, autrefois…), transposer une phrase d’un temps à un autre.'),

                m('cm1-francais-accord-gn', 'Orthographe', 'Les accords dans le groupe nominal', '🤝', 'Le nom noyau commande l’accord du déterminant et de l’adjectif en genre et en nombre. Pluriels et féminins réguliers, et les plus fréquents en -al/-aux, -eau/-eaux, -eux/-euse, -er/-ère, -if/-ive.'),
                m('cm1-francais-accord-sujet-verbe', 'Orthographe', 'L’accord du verbe avec son sujet', '🔁', 'Accorder le verbe avec le nom noyau du sujet, avec plusieurs noms, avec un pronom. Ne pas confondre les marques du verbe et du nom : les élèves / elles élèvent.'),
                m('cm1-francais-accord-participe-etre', 'Orthographe', 'Le participe passé avec être', '✅', 'Avec l’auxiliaire être, le participe passé s’accorde avec le sujet : elle est partie, ils sont tombés, elles sont venues. Pas de question sur l’accord avec avoir.'),
                m('cm1-francais-homophones', 'Orthographe', 'Les homophones grammaticaux', '🔀', 'a / à, et / est, on / ont, son / sont, ou / où, ce / se, ces / ses, la / là / l’a, leur / leurs, m’a / ma. Une astuce de remplacement pour chacun.'),
                m('cm1-francais-e-er', 'Orthographe', 'é, er ou ez à la fin du verbe', '✏️', 'Choisir entre l’infinitif (-er), le participe passé (-é, -ée, -és, -ées) et le présent avec vous (-ez), en remplaçant par un verbe du 3e groupe (vendre, vendu).'),

                m('cm1-francais-formation-mots', 'Vocabulaire', 'Préfixes, suffixes et familles de mots', '🌳', 'Radical, préfixe et suffixe. Trouver le sens d’un mot grâce à sa formation (relire, impossible, maisonnette). Familles de mots, et leur aide pour l’orthographe (lait, laitier).'),
                m('cm1-francais-synonymes-antonymes', 'Vocabulaire', 'Synonymes et antonymes', '↔️', 'Synonymes et antonymes de la même classe de mots, avec préfixe ou non (heureux / malheureux). Choisir le mot le plus précis dans une phrase, éviter une répétition.'),
                m('cm1-francais-polysemie', 'Vocabulaire', 'Les mots qui ont plusieurs sens', '🎲', 'Un même mot peut avoir plusieurs sens (feuille, glace, pièce, sommet). Trouver le bon sens grâce au contexte, choisir la bonne définition.'),

                m('cm1-francais-dictee-mots', 'Dictée', 'Dictée de mots', '🖊️', 'Mots invariables et mots fréquents à savoir écrire en CM1 (aujourd’hui, longtemps, cependant, plusieurs, ailleurs, parfois, autrefois…), et mots dont la lettre finale se trouve grâce à la famille.', 'dictee'),
                m('cm1-francais-dictee-phrases', 'Dictée', 'Dictée de phrases', '🗒️', 'Phrases de 8 à 14 mots avec des accords dans le groupe nominal, l’accord sujet-verbe, des homophones grammaticaux et des verbes au présent, à l’imparfait, au futur ou au passé composé.', 'dictee'),

                m('cm1-francais-lecture-recit', 'Lecture', 'Comprendre un récit', '📗', 'Lire un texte narratif de 8 à 12 lignes (dans l’énoncé) et répondre : informations écrites dans le texte, informations à deviner grâce à des indices, qui parle, qui est « il » ou « elle », ordre des évènements.'),
                m('cm1-francais-lecture-documentaire', 'Lecture', 'Comprendre un document', '🗞️', 'Lire un court texte documentaire (dans l’énoncé), avec si besoin un tableau, en histoire, géographie ou sciences. Trouver une information, dire de quel genre de document il s’agit (article, affiche, recette, lettre) et quel est son but.'),
            ],
        ],
        [
            'id' => 'maths', 'title' => 'Maths', 'emoji' => '🔢', 'color' => 'violet',
            'groups' => ['Nombres', 'Calcul', 'Problèmes', 'Grandeurs et mesures', 'Géométrie', 'Données et hasard'],
            'modules' => [
                m('cm1-maths-grands-nombres', 'Nombres', 'Les nombres jusqu’à 999 999', '🔢', 'Lire, écrire en chiffres et en lettres les nombres jusqu’à 999 999. Classes des unités et des mille. Valeur d’un chiffre, décompositions (34 605 = 30 000 + 4 000 + 600 + 5), nombre de dizaines ou de centaines dans un nombre.'),
                m('cm1-maths-comparer', 'Nombres', 'Comparer, encadrer et ranger', '⚖️', 'Comparer avec <, > et =, ranger, encadrer et intercaler des nombres jusqu’à 999 999. Placer un nombre sur une demi-droite graduée de 1 000 en 1 000 ou de 10 000 en 10 000.'),
                m('cm1-maths-multiples', 'Nombres', 'Multiples et diviseurs', '✳️', 'Reconnaître les multiples de 2, de 5 et de 10 à leur dernier chiffre. Dire si un nombre est multiple ou diviseur d’un autre (nombres inférieurs ou égaux à 10) grâce aux tables. Pas de critère de divisibilité par 3 ou par 9.'),
                m('cm1-maths-fractions', 'Nombres', 'Les fractions', '🍕', 'Lire, écrire et représenter une fraction (dénominateur au plus 20), y compris plus grande que 1. 7/4 = 1 + 3/4. Encadrer une fraction entre deux entiers qui se suivent.'),
                m('cm1-maths-fractions-comparer-calculer', 'Nombres', 'Comparer et additionner des fractions', '🍰', 'Fractions égales simples (1/2 = 2/4). Comparer deux fractions de même dénominateur, de même numérateur, ou quand un dénominateur est multiple de l’autre. Additionner et soustraire des fractions de même dénominateur, puis avec un dénominateur multiple de l’autre (1/2 + 1/4).'),
                m('cm1-maths-fraction-quantite', 'Nombres', 'La fraction d’une quantité', '🥚', 'Prendre un demi, un tiers, un quart, un cinquième ou un dixième d’une quantité ou d’une grandeur (1/3 de 12 œufs, 1/4 de 100 m). Le numérateur est toujours 1.'),
                m('cm1-maths-fractions-decimales', 'Nombres', 'Dixièmes et centièmes', '🔟', 'Fractions décimales sur 10 et sur 100. 1 = 10/10 = 100/100, 1/10 = 10/100. Décomposer 417/100 = 4 + 1/10 + 7/100, comparer et ranger des fractions décimales.'),
                m('cm1-maths-decimaux', 'Nombres', 'Les nombres décimaux', '🪙', 'Écriture à virgule jusqu’aux centièmes : 4 + 1/10 + 7/100 = 4,17. Partie entière, chiffre des dixièmes, des centièmes, 2,6 = 2,60, arrondi à l’entier. Passer de la fraction décimale à l’écriture à virgule.'),
                m('cm1-maths-comparer-decimaux', 'Nombres', 'Comparer des nombres décimaux', '📏', 'Comparer, encadrer, intercaler et ranger des décimaux jusqu’aux centièmes. Le piège classique : 4,7 > 4,52. Trouver un nombre entre 1,9 et 2.'),

                m('cm1-maths-calcul-mental', 'Calcul', 'Calculer vite de tête', '⚡', 'Ajouter ou soustraire 8, 9, 18, 19, 28, 29, 38, 39. Multiplier par 4, 5 ou 8. Multiplier par un nombre entier de dizaines ou de centaines (7 × 60). Doubles, moitiés, multiples de 25, décompositions de 60.'),
                m('cm1-maths-multiplier-10-100', 'Calcul', 'Multiplier et diviser par 10, 100, 1 000', '🎚️', 'Multiplier un entier par 10, 100 ou 1 000. Multiplier et diviser un décimal par 10 (jusqu’aux centièmes) : chaque chiffre change de rang. Ne pas dire « on ajoute un zéro » ni « on déplace la virgule ».'),
                m('cm1-maths-addition-soustraction', 'Calcul', 'Additionner et soustraire des décimaux', '➕', 'Poser et calculer des additions et des soustractions d’entiers et de décimaux jusqu’aux centièmes, virgule sous virgule. Estimer d’abord le résultat.'),
                m('cm1-maths-multiplication', 'Calcul', 'La multiplication posée', '✖️', 'Multiplier deux entiers (par un nombre à un ou deux chiffres), et un décimal par un entier inférieur à 10. Estimer le résultat. 21 × 35 = 20 × 35 + 35.'),
                m('cm1-maths-division', 'Calcul', 'La division', '➗', 'Division euclidienne avec un diviseur à un chiffre : quotient et reste, 141 = 7 × 20 + 1. Le reste est plus petit que le diviseur. Combien de parts ? Combien dans chaque part ? Pas de quotient décimal.'),
                m('cm1-maths-parentheses-inconnu', 'Calcul', 'Parenthèses et nombres inconnus', '🕵️', 'Calculer une expression avec des parenthèses. Trouver le nombre manquant dans une égalité (178 − … = 6 × 8), trouver la valeur d’un symbole, exécuter un programme de calcul, continuer une suite de nombres.'),

                m('cm1-maths-problemes-une-etape', 'Problèmes', 'Problèmes en une étape', '💭', 'Problèmes d’addition et de soustraction (parties et tout, comparaison), de multiplication et de division (parts égales), et de comparaison « fois plus », « fois moins ». Certains mots trompent : « plus » n’annonce pas toujours une addition.'),
                m('cm1-maths-problemes-etapes', 'Problèmes', 'Problèmes à étapes', '🪜', 'Problèmes en deux ou trois étapes qui mélangent les opérations, avec des entiers, des prix à virgule, des longueurs ou des masses. Trouver d’abord ce qu’il faut calculer en premier.'),
                m('cm1-maths-proportionnalite', 'Problèmes', 'La proportionnalité', '🥐', 'Reconnaître une situation de proportionnalité et raisonner : 4 pains coûtent 7 €, 12 pains, c’est 3 fois plus, donc 21 €. Ne pas utiliser de tableau de proportionnalité ni de produit en croix. Montrer aussi une situation qui n’est pas proportionnelle (l’âge et la taille).'),

                m('cm1-maths-longueurs-perimetre', 'Grandeurs et mesures', 'Longueurs et périmètre', '📐', 'Unités du millimètre au kilomètre et leurs relations. Choisir la bonne unité, comparer, convertir en s’appuyant sur les relations (1 m = 100 cm), sans tableau de conversion. Le périmètre d’un polygone : la somme des longueurs de ses côtés.'),
                m('cm1-maths-masses-contenances', 'Grandeurs et mesures', 'Masses et contenances', '🧪', 'Masses : mg, g, kg, t. Contenances : mL, cL, dL, L, hL. Relations entre unités, choix de l’unité, comparaisons, ordres de grandeur. Convertir sans tableau de conversion.'),
                m('cm1-maths-aires', 'Grandeurs et mesures', 'Les aires', '🟦', 'Comparer l’aire de figures, mesurer une aire en comptant des carreaux ou des demi-carreaux, le centimètre carré (cm²). Ne pas confondre aire et périmètre. Aucune formule d’aire.'),
                m('cm1-maths-durees', 'Grandeurs et mesures', 'L’heure et les durées', '🕒', 'Lire l’heure en heures et minutes, calculer une durée entre deux instants, trouver une heure de début ou de fin. 1 h = 60 min. Problèmes en une ou deux étapes.'),

                m('cm1-maths-angles-droites', 'Géométrie', 'Angles, perpendiculaires et parallèles', '📎', 'Angle droit, aigu, obtus : comparer des angles. Droites perpendiculaires (elles forment un angle droit) et parallèles. Équerre et vocabulaire : droite, segment, point, milieu. Pas de mesure en degrés.'),
                m('cm1-maths-figures', 'Géométrie', 'Triangles, quadrilatères et cercle', '🔷', 'Triangle rectangle, isocèle, équilatéral ; carré, rectangle, losange : côtés égaux, côtés parallèles, angles droits. Cercle et disque : centre, rayon, diamètre.'),
                m('cm1-maths-symetrie', 'Géométrie', 'La symétrie', '🦋', 'Reconnaître si une figure a un ou plusieurs axes de symétrie (lettres, figures usuelles, objets). Deux points symétriques sont à la même distance de l’axe.'),
                m('cm1-maths-solides', 'Géométrie', 'Les solides', '🧊', 'Cube, pavé, pyramide, prisme droit, cylindre, cône, boule. Nombre et forme des faces, arêtes, sommets. Reconnaître le patron d’un cube.'),

                m('cm1-maths-donnees', 'Données et hasard', 'Tableaux et graphiques', '📊', 'Lire un tableau à double entrée ou les données d’un diagramme en barres (présentées en tableau), et résoudre des problèmes avec ces données.'),
                m('cm1-maths-probabilites', 'Données et hasard', 'Le hasard', '🎰', 'Impossible, possible, certain, peu probable, probable, une chance sur deux. Trouver toutes les issues d’une expérience (dé, pièce, urne) et comparer leurs chances. Deux issues possibles ne veulent pas toujours dire une chance sur deux.'),
            ],
        ],
        [
            // Programme de 2026 (BO n° 22 du 28 mai 2026), en vigueur en CM1 depuis la rentrée 2026.
            'id' => 'histoire', 'title' => 'Histoire', 'emoji' => '🏰', 'color' => 'brique',
            'groups' => ['Vivre au Moyen Âge', 'Rois de France', 'Explorer et conquérir', '1789'],
            'modules' => [
                m('cm1-histoire-frise', 'Vivre au Moyen Âge', 'Siècles et frise du temps', '⏳', 'Lire une frise chronologique, trouver le siècle d’une date (1515 : XVIe siècle), lire les chiffres romains des siècles. Le Moyen Âge va de 476 à 1492 ; situer la période du XIe au XIIIe siècle.'),
                m('cm1-histoire-seigneurie', 'Vivre au Moyen Âge', 'Le seigneur et son château', '🏰', 'La seigneurie : un seigneur domine un territoire et ceux qui y vivent. Les fonctions du château : protéger, loger le seigneur, montrer sa puissance. Le mode de vie des seigneurs.'),
                m('cm1-histoire-paysans', 'Vivre au Moyen Âge', 'La vie des paysans', '🌾', 'La vie quotidienne des paysannes et des paysans du XIe au XIIIe siècle : les travaux au fil des saisons, le village, les obligations envers le seigneur (la corvée) et envers l’Église (la dime).'),
                m('cm1-histoire-villes', 'Vivre au Moyen Âge', 'Les villes au Moyen Âge', '🛒', 'Les activités des villes du XIe au XIIIe siècle : marchés et foires, marchands, artisans et leurs métiers. À quoi ressemble la ville et comment vivent ses habitants.'),
                m('cm1-histoire-eglise', 'Vivre au Moyen Âge', 'L’Église, les abbayes et les cathédrales', '⛪', 'La paroisse encadre la vie de la naissance à la mort. Le rôle social de l’Église : aider les pauvres et les malades, enseigner. Le clergé, l’abbaye (Cluny), la cathédrale (Notre-Dame de Paris). Différencier l’art roman (murs épais, arcs arrondis) et l’art gothique (arcs brisés, grands vitraux).'),

                m('cm1-histoire-francois-ier', 'Rois de France', 'François Ier et la Renaissance', '🎨', 'François Ier, roi de 1515 à 1547, mécène : il protège les artistes. Léonard de Vinci vit en France jusqu’à sa mort en 1519. Le rôle du roi dans la diffusion de la Renaissance, les châteaux de la Loire (Chambord).'),
                m('cm1-histoire-henri-iv', 'Rois de France', 'Henri IV et la paix', '🕊️', 'Les guerres de religion entre catholiques et protestants. Henri IV, roi de 1589 à 1610, pacifie le royaume : l’édit de Nantes en 1598 permet aux protestants de pratiquer leur religion sous conditions.'),
                m('cm1-histoire-louis-xiv', 'Rois de France', 'Louis XIV et Versailles', '☀️', 'Louis XIV, roi de 1643 à 1715, le Roi-Soleil : la monarchie absolue. Comment le château de Versailles montre le pouvoir du roi. La vie à la Cour et le rôle des femmes à la Cour.'),
                m('cm1-histoire-trois-ordres', 'Rois de France', 'Les trois ordres', '⚖️', 'La société d’Ancien Régime : clergé, noblesse et tiers état. Qui en fait partie, qui a des privilèges, qui paie les impôts. Le tiers état est de loin le plus nombreux, surtout des paysans.'),

                m('cm1-histoire-explorations', 'Explorer et conquérir', 'Les grandes explorations', '⛵', 'Pourquoi les Européens partent explorer. Les progrès de la navigation : boussole, caravelle, cartes. 1492 : Christophe Colomb débarque en Amérique. 1519-1522 : l’expédition de Magellan fait le tour du monde ; il meurt en route et Elcano la termine.'),
                m('cm1-histoire-empires', 'Explorer et conquérir', 'Les premiers empires coloniaux', '🗺️', 'Les premiers empires coloniaux en Amérique (Espagne, Portugal, puis France et Angleterre). Les conséquences pour les peuples amérindiens : guerres, maladies, travail forcé. Les produits venus d’Amérique ou de ses plantations : tomate, chocolat, haricot, pomme de terre, sucre de canne.'),
                m('cm1-histoire-esclavage', 'Explorer et conquérir', 'La traite et l’esclavage', '⛓️', 'La traite des esclaves entre l’Afrique et l’Amérique, le commerce triangulaire, la vie des personnes esclaves dans les plantations. 1685 : l’édit royal de Louis XIV appelé « Code noir ».'),

                m('cm1-histoire-lumieres', '1789', 'Le royaume avant la Révolution', '💡', 'Le royaume en 1789 : une société inégale, de mauvaises récoltes, un État endetté. Les idées des Lumières : liberté, égalité, partage des connaissances (l’Encyclopédie, Voltaire, Rousseau, Diderot).'),
                m('cm1-histoire-1789', '1789', 'L’année 1789', '🇫🇷', 'Les évènements de 1789 dans l’ordre : cahiers de doléances et États généraux au printemps, prise de la Bastille le 14 juillet, abolition des privilèges dans la nuit du 4 aout, Déclaration des droits de l’homme et du citoyen le 26 aout, marche des femmes à Versailles les 5 et 6 octobre.'),
                m('cm1-histoire-droits', '1789', 'De nouveaux principes', '📜', 'La fin de la monarchie absolue et de l’Ancien Régime. Les principaux droits de la Déclaration de 1789 : liberté, égalité devant la loi, propriété, liberté d’opinion. La souveraineté appartient à la nation. Les femmes agissent en 1789, mais n’obtiennent pas les mêmes droits politiques.'),
            ],
        ],
        [
            // Programme de 2026 (BO n° 22 du 28 mai 2026), en vigueur en CM1 depuis la rentrée 2026.
            'id' => 'geographie', 'title' => 'Géographie', 'emoji' => '🌍', 'color' => 'turquoise',
            'groups' => ['Se repérer', 'Se nourrir', 'Les inégalités', 'Se déplacer', 'Internet'],
            'modules' => [
                m('cm1-geographie-planisphere', 'Se repérer', 'Continents et régions du monde', '🧭', 'Les continents, les océans, l’équateur et les points cardinaux. Les grandes régions du monde : Afrique subsaharienne, Maghreb, Amérique du Nord, Amérique du Sud, Asie du Sud-Est, Asie de l’Est, Europe, Océanie. Y placer quelques pays connus.'),
                m('cm1-geographie-manger', 'Se nourrir', 'Manger dans le monde', '🍚', 'La diversité des pratiques alimentaires : aliments de base (riz, blé, maïs, manioc), habitudes différentes selon les pays. Comparer un pays riche et un pays en développement. La sous-nutrition (pas assez) et la malnutrition (mal équilibré).'),
                m('cm1-geographie-provenance', 'Se nourrir', 'D’où viennent nos aliments ?', '🍌', 'La provenance des aliments que l’on mange : produits près de chez soi ou venus de loin (banane, cacao, café, riz). Lire une étiquette d’origine. Comment les aliments voyagent.'),
                m('cm1-geographie-production', 'Se nourrir', 'Du champ à l’assiette', '🥛', 'Différencier produit agricole (lait, blé, pomme) et produit transformé (yaourt, pain, compote). Les étapes de la chaine de production d’un aliment : production, transport, transformation, emballage, vente.'),
                m('cm1-geographie-eau', 'Les inégalités', 'L’accès à l’eau', '🚰', 'Tout le monde n’a pas l’eau potable au robinet. Où l’accès est facile, où il est difficile, et les conséquences sur la vie quotidienne : temps passé à chercher l’eau, maladies, école manquée.'),
                m('cm1-geographie-inegalites', 'Les inégalités', 'Vivre avec plus ou moins', '⚖️', 'Les inégalités de niveau de vie dans le monde : accès aux soins et à l’école. Il existe des riches et des pauvres dans tous les pays. Décrire les inégalités avec respect, sans cliché sur un continent.'),
                m('cm1-geographie-deplacements', 'Se déplacer', 'Mes déplacements', '🚶', 'Les déplacements d’une journée, d’une semaine, d’une année et le moyen choisi selon la distance, y compris la marche. Mesurer un déplacement en kilomètres ou en temps, et comparer des trajets.'),
                m('cm1-geographie-transports', 'Se déplacer', 'Les transports dans le monde', '✈️', 'Les modes de transport et leurs infrastructures : avion et aéroport, bateau et port, train et gare, voiture et route, métro et station, vélo et voie cyclable. Avantages et limites de chacun.'),
                m('cm1-geographie-internet', 'Internet', 'Comment fonctionne Internet ?', '🌐', 'Les usages d’Internet. Un réseau de câbles, sur terre et au fond des mers, et de satellites relie les régions du monde. Une grande partie des échanges passe par les câbles sous-marins.'),
                m('cm1-geographie-internet-inegal', 'Internet', 'Internet pour tous ?', '📶', 'L’accès à Internet est inégal : entre les pays du monde, et en France entre les grandes villes et certaines campagnes ou montagnes. Régions très bien reliées et régions peu reliées. Ce que cela change dans la vie de tous les jours.'),
            ],
        ],
        [
            // Programme de 2026 (BO n° 24 du 11 juin 2026), en vigueur en CM1 depuis la rentrée 2026.
            'id' => 'sciences', 'title' => 'Sciences', 'emoji' => '🔬', 'color' => 'vert',
            'groups' => ['Matière, mouvement, lumière', 'Le vivant et la Terre', 'Le corps', 'Les objets techniques'],
            'modules' => [
                m('cm1-sciences-masse', 'Matière, mouvement, lumière', 'Mesurer une masse', '⚖️', 'Comparer des masses avec une balance, mesurer la masse d’un solide ou d’un liquide. La tare : enlever la masse du récipient (balance électronique, ou différence entre plein et vide).'),
                m('cm1-sciences-melanges', 'Matière, mouvement, lumière', 'Mélanges et séparations', '🥣', 'Mélange homogène (on ne distingue plus les constituants) ou hétérogène. Séparer les constituants : tamisage, décantation, filtration, et choisir la bonne technique.'),
                m('cm1-sciences-dissolution', 'Matière, mouvement, lumière', 'Dissoudre dans l’eau', '🧂', 'Certains solides se dissolvent dans l’eau (sel, sucre), d’autres non (sable). Dissoudre n’est pas fondre. On ne récupère pas un solide dissous avec un filtre. La saturation : à partir d’une certaine quantité, le solide ne se dissout plus.'),
                m('cm1-sciences-mouvement', 'Matière, mouvement, lumière', 'Distance et durée', '⏱️', 'Mesurer la distance parcourue par un objet (point de départ, point d’arrivée, mètre) et la durée de son déplacement, comme intervalle entre deux instants (chronomètre). Recommencer la mesure pour vérifier. Pas de calcul de vitesse.'),
                m('cm1-sciences-ombres', 'Matière, mouvement, lumière', 'Lumière et ombres', '🔦', 'Matériaux transparents, translucides et opaques. Une ombre se forme quand un objet opaque arrête la lumière : source, objet, écran. Ombre propre et ombre portée. La position et la taille de l’ombre changent avec la position de la source et de l’objet.'),
                m('cm1-sciences-lune', 'Matière, mouvement, lumière', 'Les phases de la Lune', '🌙', 'La Lune ne produit pas de lumière, elle est éclairée par le Soleil. Nommer les phases dans l’ordre : nouvelle lune, premier croissant, premier quartier, pleine lune, dernier quartier, dernier croissant. Le cycle dure environ 29 jours et demi.'),

                m('cm1-sciences-classer', 'Le vivant et la Terre', 'Classer les êtres vivants', '🦋', 'Une espèce : des individus qui peuvent se reproduire entre eux et dont les petits peuvent se reproduire. Classer en groupes emboités selon ce que les êtres vivants ont (plumes, poils, squelette, six pattes), et en déduire qui est plus proche de qui. Utiliser une clé de détermination.'),
                m('cm1-sciences-naissance', 'Le vivant et la Terre', 'De la fécondation à la naissance', '🐣', 'Les étapes du développement d’un animal : fécondation, embryon, éclosion ou naissance de la larve ou du jeune. Animaux ovipares (œufs) et vivipares (dans le ventre de la femelle). Fécondation externe (beaucoup de poissons, la grenouille) ou interne. Exemples animaux seulement.'),
                m('cm1-sciences-ecosysteme', 'Le vivant et la Terre', 'Les écosystèmes', '🌳', 'Un écosystème : des êtres vivants, leur milieu de vie et leurs relations. Décrire un milieu (température, humidité, lumière, altitude) et expliquer quels êtres vivants on y trouve. Relations entre espèces : prédation et coopération.'),
                m('cm1-sciences-reseaux', 'Le vivant et la Terre', 'Les réseaux alimentaires', '🦊', 'Les animaux grandissent en se nourrissant d’autres êtres vivants. Représenter un réseau alimentaire avec des flèches qui vont du mangé vers le mangeur. Prévoir l’effet d’une action humaine : surpêche, espèce invasive.'),
                m('cm1-sciences-plantes', 'Le vivant et la Terre', 'Les besoins des plantes', '🌱', 'Les végétaux ont besoin d’eau, de lumière, de sels minéraux et d’air pour produire leur propre matière. Faire une expérience : une hypothèse, un témoin, un seul paramètre qui change à la fois, une conclusion.'),
                m('cm1-sciences-meteo', 'Le vivant et la Terre', 'Mesurer la météo', '🌦️', 'Les instruments : thermomètre (°C), pluviomètre (mm), anémomètre (km/h), girouette (direction du vent). Lire des relevés dans un tableau et décrire comment le temps change selon la journée, le mois, la saison.'),

                m('cm1-sciences-cerveau', 'Le corps', 'Le cerveau', '🧠', 'Le cerveau est dans la tête, protégé par le crâne. Il sert à percevoir avec les sens, commander les mouvements, parler, apprendre, mémoriser, ressentir des émotions, rêver. Des illusions montrent que ce que l’on perçoit peut être différent de la réalité.'),
                m('cm1-sciences-memoire', 'Le corps', 'Attention et mémoire', '🎯', 'Mémoire à court terme et mémoire à long terme. Ce qui aide à se concentrer (une seule chose à la fois, peu de distractions) et à retenir : comprendre, se tester, revoir plusieurs jours de suite, dormir.'),
                m('cm1-sciences-puberte', 'Le corps', 'Grandir : la puberté', '🌿', 'Les changements du corps à la puberté : on grandit vite, les poils poussent, les seins se développent, les hanches s’élargissent, la voix peut changer. Elle arrive à des âges différents et ces changements sont normaux. Ton simple, scientifique et rassurant ; seulement les changements visibles du corps.'),

                m('cm1-sciences-objets-evolution', 'Les objets techniques', 'Les objets évoluent', '🚂', 'Un objet technique répond à un besoin. Comment un objet change selon l’époque (le train, de la vapeur à l’électricité ; les vêtements) ou selon la situation (boire : verre, gourde, poche à eau).'),
                m('cm1-sciences-objets-fonctions', 'Les objets techniques', 'Comment c’est fait ?', '🚲', 'Associer chaque partie d’un objet à sa fonction : stylo à bille (tube, bille, bouchon), casque de vélo (coque, mousse, sangle), vélo (freins, pédales, chaine). Pourquoi ce matériau, pourquoi cette forme.'),
                m('cm1-sciences-programmation', 'Les objets techniques', 'Programmer un robot', '🤖', 'Un programme est une suite d’instructions exécutées dans l’ordre. Traduire en français un petit programme (avancer, tourner à droite, répéter 3 fois), prévoir où arrive le robot, trouver l’erreur, choisir le programme le plus court.'),
            ],
        ],
        [
            // Programme de 2026 (BO n° 12 du 19 mars 2026), en vigueur en CM1 depuis la rentrée 2026. Niveau visé : A1.
            'id' => 'anglais', 'title' => 'Anglais', 'emoji' => '💂', 'color' => 'bleu',
            'groups' => ['Communiquer', 'Grammaire', 'Vocabulaire', 'Culture'],
            'modules' => [
                m('cm1-anglais-se-presenter', 'Communiquer', 'Me présenter, présenter un ami', '👋', 'What’s your name? How old are you? Where are you from? Where do you live? Répondre pour soi (I’m…, I live in…), puis présenter quelqu’un avec he ou she (This is my friend. He’s ten. She lives in…).'),
                m('cm1-anglais-politesse', 'Communiquer', 'Politesse et émotions', '😊', 'Please, thank you, you’re welcome, sorry, excuse me. How are you? I’m happy, sad, tired, angry, scared, surprised. Demander de répéter : Can you repeat, please? I don’t understand.'),
                m('cm1-anglais-gouts', 'Communiquer', 'Dire ce que j’aime', '❤️', 'I love, I like, I don’t like, I hate. Do you like…? Yes, I do. No, I don’t. Avec les activités, les sports et la nourriture. He likes, she likes : le s de la troisième personne.'),
                m('cm1-anglais-consignes', 'Communiquer', 'Consignes et règles du jeu', '🎲', 'Comprendre des ordres simples : open, close, listen, write, draw, cut, throw the dice, it’s your turn. L’interdiction avec Don’t (Don’t run!). Les étapes d’une recette simple : mix, add, cut.'),
                m('cm1-anglais-can', 'Grammaire', 'I can, I can’t', '🏊', 'Dire ce que l’on sait faire ou non : I can swim, I can’t fly. Poser la question : Can you…? Yes, I can. No, I can’t. Can ne change pas avec he et she.'),
                m('cm1-anglais-be-have', 'Grammaire', 'To be et have got', '🧩', 'I am, you are, he is, she is, it is, we are, they are, et les formes courtes. I’ve got, he’s got, she’s got. Décrire quelqu’un : She’s got brown hair. Ne pas confondre : I’m ten (et non I have ten).'),
                m('cm1-anglais-questions', 'Grammaire', 'Les mots pour questionner', '❓', 'Who, what, where, when, how, how old, how many : le sens de chacun, choisir le bon mot et associer la question à sa réponse.'),
                m('cm1-anglais-pluriel', 'Grammaire', 'Un ou plusieurs, a ou an', '🍎', 'Le pluriel en s (a cat, two cats), quelques pluriels à connaitre (children, feet, mice). A devant une consonne, an devant un son voyelle. L’adjectif se place avant le nom et ne prend jamais de s : two red cars.'),
                m('cm1-anglais-nombres-date', 'Vocabulaire', 'Nombres jusqu’à 100 et date', '🔢', 'Les nombres de 1 à 100, sans confondre thirteen et thirty. Les jours, les mois, les saisons. What’s the date today? When is your birthday? It’s in May.'),
                m('cm1-anglais-journee', 'Vocabulaire', 'Ma journée', '⏰', 'In the morning, in the afternoon, in the evening, at night. I get up, I have breakfast, I go to school, I do my homework, I go to bed. L’heure pile : It’s seven o’clock.'),
                m('cm1-anglais-maison', 'Vocabulaire', 'La maison, où est… ?', '🏠', 'Kitchen, bedroom, bathroom, living room, garden, bed, table, door, window. Situer avec in, on, under, next to, behind, in front of. Where is the cat? It’s under the table. There is, there are.'),
                m('cm1-anglais-nourriture', 'Vocabulaire', 'À table !', '🥪', 'Bread, butter, cheese, egg, chicken, fish, vegetables, carrot, potato, fruit, strawberry, juice, tea. Breakfast, lunch, dinner. I’d like some…, please. I’m hungry, I’m thirsty.'),
                m('cm1-anglais-corps-vetements', 'Vocabulaire', 'Corps, vêtements, couleurs', '🧥', 'Réviser le corps, les vêtements et les couleurs pour décrire une personne ou un monstre : long, short, big, small, tall. He’s wearing a green hat.'),
                m('cm1-anglais-culture', 'Culture', 'Le Royaume-Uni', '🇬🇧', 'Les quatre nations du Royaume-Uni et leurs capitales (Angleterre, Écosse, pays de Galles, Irlande du Nord), le drapeau, Londres et ses monuments (Big Ben, Tower Bridge, Buckingham Palace), la livre sterling, des fêtes (Halloween, Bonfire Night, Christmas).'),
            ],
        ],
        [
            // Programme de 2024 (BO n° 24 du 13 juin 2024) : « Faire société ».
            'id' => 'emc', 'title' => 'EMC', 'emoji' => '🤝', 'color' => 'rose',
            'groups' => ['Civisme et citoyenneté', 'L’égalité et la dignité', 'Faire société'],
            'modules' => [
                m('cm1-emc-civisme', 'Civisme et citoyenneté', 'Être civique', '🙌', 'Le civisme : agir pour le bien de tous en respectant les règles, en classe, dans la rue, envers l’environnement. Politesse et règles de civilité. Ce qu’est une incivilité et pourquoi elle nuit à tout le monde.'),
                m('cm1-emc-numerique', 'Civisme et citoyenneté', 'Le civisme en ligne', '💻', 'Se conduire en ligne comme dans la vie : respecter les autres, protéger ses informations personnelles, se demander d’où vient une information (la source). Limiter le temps d’écran, le droit à la déconnexion, le numérique consomme de l’énergie.'),
                m('cm1-emc-democratie', 'Civisme et citoyenneté', 'La démocratie et le vote', '🗳️', 'Démocratie : le pouvoir appartient au peuple. Les citoyens votent à partir de 18 ans. Le suffrage direct : on vote soi-même pour la personne ou l’idée choisie. Voter dans la classe, le conseil d’élèves, le vote secret, la majorité.'),
                m('cm1-emc-egalite', 'L’égalité et la dignité', 'Égaux en droits', '⚖️', 'L’égalité en droit : la loi est la même pour tous, même si nous sommes différents. La dignité de chaque personne. Reconnaitre une discrimination dans une situation simple (origine, religion, handicap, fille ou garçon).'),
                m('cm1-emc-harcelement', 'L’égalité et la dignité', 'Refuser le harcèlement', '🛑', 'Harcèlement : des moqueries ou des violences qui se répètent, à l’école ou en ligne. C’est interdit par la loi. Que faire si on est victime ou témoin : ne pas rester seul, en parler à un adulte de confiance, appeler le 3018.'),
                m('cm1-emc-fraternite', 'Faire société', 'Fraternité et empathie', '💛', 'La fraternité dans la devise de la République : s’entraider, ne laisser personne de côté. L’empathie : comprendre ce que ressent l’autre. Égoïsme et altruisme. Débattre : écouter, donner son avis sans blesser.'),
            ],
        ],
        [
            // Hors programme de l'école : suite des modules de CE1, avec un rappel pour l'enfant qui débute.
            'id' => 'arabe', 'title' => 'Arabe', 'emoji' => '🌙', 'color' => 'jaune',
            'groups' => ['Les bases', 'Lire et écrire', 'Communiquer', 'Vocabulaire'],
            'modules' => [
                m('cm1-arabe-alphabet', 'Les bases', 'L’alphabet en entier', '🔤', 'Rappel des 28 lettres dans l’ordre, leur nom et leur son. Distinguer les lettres qui se ressemblent grâce aux points : ب ت ث ; ج ح خ ; س ش ; ص ض ; ع غ.'),
                m('cm1-arabe-formes', 'Les bases', 'Les lettres dans le mot', '🔗', 'Les formes d’une lettre au début, au milieu et à la fin du mot (ع : عين). Les six lettres qui ne s’attachent pas à la suivante : ا د ذ ر ز و. Reconnaitre les lettres d’un mot.'),
                m('cm1-arabe-voyelles', 'Les bases', 'Voyelles courtes et longues', '🎵', 'Fatha (a), kasra (i), damma (ou), soukoun (pas de voyelle). Voyelles longues avec ا و ي. Comparer بَ et بَا, بُ et بُو, بِ et بِي.'),
                m('cm1-arabe-signes', 'Lire et écrire', 'Chadda et tanwine', '✨', 'La chadda double la consonne (مُعَلِّم). Le tanwine ajoute le son n à la fin du mot : un, in, an (بَيْتٌ، بَيْتٍ، بَيْتًا). Les lire dans des mots simples.'),
                m('cm1-arabe-article', 'Lire et écrire', 'L’article al', '🌞', 'L’article ال : بَيْت (maison), البَيْت (la maison). Lettres lunaires : on entend le l (القَمَر). Lettres solaires : on ne l’entend pas et on double la lettre suivante (الشَّمْس).'),
                m('cm1-arabe-ta-marbouta', 'Lire et écrire', 'Masculin et féminin : ة', '👧', 'La lettre ة (tâ’ marbouta) termine beaucoup de noms féminins : مَدْرَسَة، سَيَّارَة. Passer du masculin au féminin : مُعَلِّم، مُعَلِّمَة ; كَبِير، كَبِيرَة.'),
                m('cm1-arabe-phrases', 'Lire et écrire', 'Mes premières phrases', '📖', 'Lire et comprendre des phrases très courtes avec هَذَا (masculin) et هَذِهِ (féminin) : هَذَا كِتَابٌ (c’est un livre), هَذِهِ سَيَّارَةٌ (c’est une voiture).'),
                m('cm1-arabe-saluer', 'Communiquer', 'Saluer et être poli', '🙏', 'صَبَاحُ الخَيْرِ ; مَسَاءُ الخَيْرِ ; أَهْلًا وَسَهْلًا ; مِنْ فَضْلِكَ ; شُكْرًا ; عَفْوًا ; مَعَ السَّلَامَةِ : le sens, et quand on les utilise.'),
                m('cm1-arabe-se-presenter', 'Communiquer', 'Parler de moi', '👋', 'مَا اسْمُكَ؟ اِسْمِي… ; كَمْ عُمْرُكَ؟ ; مِنْ أَيْنَ أَنْتَ؟ أَنَا مِنْ فَرَنْسَا ; أَسْكُنُ فِي… : poser la question et répondre.'),
                m('cm1-arabe-nombres', 'Vocabulaire', 'Les nombres et leurs chiffres', '🔢', 'Les nombres de 1 à 10 en arabe (وَاحِد … عَشَرَة) et zéro (صِفْر). Lire et écrire des nombres à deux chiffres avec ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩, qui se lisent de gauche à droite.'),
                m('cm1-arabe-corps', 'Vocabulaire', 'Le corps', '🖐️', 'رَأْس (tête)، عَيْن (œil)، أُذُن (oreille)، أَنْف (nez)، فَم (bouche)، يَد (main)، رِجْل (jambe)، شَعْر (cheveux).'),
                m('cm1-arabe-nourriture', 'Vocabulaire', 'La nourriture', '🍞', 'خُبْز (pain)، مَاء (eau)، حَلِيب (lait)، جُبْن (fromage)، بَيْض (œufs)، تُفَّاح (pommes)، بُرْتُقَال (oranges)، دَجَاج (poulet). أُحِبُّ (j’aime) et لَا أُحِبُّ (je n’aime pas).'),
                m('cm1-arabe-jours', 'Vocabulaire', 'Les jours de la semaine', '📅', 'الأَحَد (dimanche)، الِاثْنَيْن (lundi)، الثُّلَاثَاء (mardi)، الأَرْبِعَاء (mercredi)، الخَمِيس (jeudi)، الجُمُعَة (vendredi)، السَّبْت (samedi). اليَوْم (aujourd’hui) et غَدًا (demain).'),
                m('cm1-arabe-classe', 'Vocabulaire', 'La classe', '🎒', 'مَدْرَسَة (école)، قِسْم (classe)، مُعَلِّم (maitre)، مُعَلِّمَة (maitresse)، تِلْمِيذ (élève)، كِتَاب (livre)، دَفْتَر (cahier)، قَلَم (stylo)، حَقِيبَة (cartable).'),
            ],
        ],
    ];
}
