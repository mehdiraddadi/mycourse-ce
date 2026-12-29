<?php
// Le programme de CE2. Français et maths : programmes du cycle 2 (BO n° 41 du 31 octobre 2024).
// Même format que le CE1 (voir programme.php). Les identifiants commencent par « ce2- » : ils servent
// de clé pour les cours et les examens enregistrés, il ne faut pas les renommer.
declare(strict_types=1);

function programme_ce2(): array
{
    return [
        [
            'id' => 'francais', 'title' => 'Français', 'emoji' => '📚', 'color' => 'orange',
            'groups' => ['Grammaire', 'Conjugaison', 'Orthographe', 'Vocabulaire', 'Dictée', 'Lecture'],
            'modules' => [
                m('ce2-francais-phrase', 'Grammaire', 'La phrase et ses constituants', '🧱', 'La phrase simple : le groupe sujet, le verbe et les compléments. Les repérer et les nommer. Ne pas distinguer les sortes de compléments (ni COD, ni COI, ni complément circonstanciel) : c’est au programme de CM1.'),
                m('ce2-francais-types-phrases', 'Grammaire', 'Raconter, demander, ordonner', '❓', 'Les trois types de phrases : déclarative, interrogative, impérative. Les trois façons de poser une question : intonation, « est-ce que », inversion du sujet (Viens-tu ?). Passer d’un type à l’autre.'),
                m('ce2-francais-formes-phrases', 'Grammaire', 'Formes négative et exclamative', '🚫', 'La forme négative : ne… pas, ne… plus, ne… jamais, ne… rien, et n’ devant une voyelle. La forme exclamative (Comme il fait beau !). Transformer une phrase, y compris impérative : Ferme la porte. / Ne ferme pas la porte.'),
                m('ce2-francais-classes-mots', 'Grammaire', 'Les classes de mots', '🏷️', 'Nom commun, nom propre, déterminant, adjectif, verbe, pronom personnel sujet, adverbe. Reconnaître et nommer la classe d’un mot dans une phrase simple.'),
                m('ce2-francais-verbe', 'Grammaire', 'Le verbe et son infinitif', '🎯', 'Trouver le verbe conjugué (il change avec le temps et la personne, on peut l’encadrer par ne… pas). Trouver son infinitif, même quand le radical change : nous irons / aller, ils font / faire. Séparer le radical et la terminaison.'),
                m('ce2-francais-sujet', 'Grammaire', 'Le sujet du verbe', '🔎', 'Trouver le groupe sujet avec « c’est… qui ». Le sujet est un groupe nominal, un nom propre ou un pronom personnel. Remplacer un groupe nominal sujet par il, elle, ils ou elles, et le contraire.'),
                m('ce2-francais-adverbe', 'Grammaire', 'L’adverbe', '🐢', 'L’adverbe est invariable et précise le sens : très, bien, assez, souvent, hier, demain, ici, vite. Les adverbes en -ment formés sur un adjectif : lent, lente, lentement.'),
                m('ce2-francais-ponctuation', 'Grammaire', 'La ponctuation et le dialogue', '💬', 'Point, point d’interrogation, point d’exclamation, virgule dans une énumération. Les guillemets et le tiret du dialogue : savoir qui parle.'),

                m('ce2-francais-present', 'Conjugaison', 'Le présent des verbes en -er', '⏱️', 'Présent des verbes du 1er groupe : -e, -es, -e, -ons, -ez, -ent. Les verbes en -ger et -cer avec nous : nous mangeons, nous lançons. Pas de verbes du 2e groupe.'),
                m('ce2-francais-present-irreguliers', 'Conjugaison', 'Être, avoir et les verbes irréguliers au présent', '🎭', 'Présent de être, avoir, faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. Les pièges : vous faites, vous dites, je peux, je veux, ils prennent, ils viennent.'),
                m('ce2-francais-futur', 'Conjugaison', 'Le futur', '🚀', 'Futur de être, avoir, des verbes du 1er groupe et de faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. Terminaisons : -rai, -ras, -ra, -rons, -rez, -ront. Ne pas oublier le e : je jouerai.'),
                m('ce2-francais-imparfait', 'Conjugaison', 'L’imparfait', '🕰️', 'Imparfait de être, avoir, des verbes du 1er groupe et de faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. Terminaisons : -ais, -ais, -ait, -ions, -iez, -aient. Je mangeais, je lançais.'),
                m('ce2-francais-passe-compose', 'Conjugaison', 'Le passé composé', '⏪', 'Auxiliaire être ou avoir au présent + participe passé, pour être, avoir, les verbes du 1er groupe et faire, aller, dire, venir, pouvoir, voir, vouloir, prendre. Participes à connaître : été, eu, fait, allé, dit, venu, pu, vu, voulu, pris. Choisir le bon auxiliaire.'),
                m('ce2-francais-choisir-temps', 'Conjugaison', 'Passé, présent ou futur ?', '🧭', 'Reconnaître le temps d’un verbe (présent, imparfait, futur, passé composé) et le relier à hier, maintenant, demain, autrefois. Changer une phrase de temps ou de personne.'),

                m('ce2-francais-accord-gn', 'Orthographe', 'Les accords dans le groupe nominal', '🤝', 'Le déterminant, le nom et l’adjectif s’accordent en genre et en nombre : les petites souris grises. Trouver tous les mots qui changent quand le nom change.'),
                m('ce2-francais-pluriel', 'Orthographe', 'Le pluriel des noms et des adjectifs', '👥', 'Le pluriel en -s, en -x (bateaux, jeux) et -al / -aux (cheval, chevaux). Les noms déjà terminés par s, x ou z ne changent pas.'),
                m('ce2-francais-feminin', 'Orthographe', 'Le féminin des noms et des adjectifs', '👫', 'Le féminin en -e et les féminins qui s’entendent : lecteur / lectrice, joyeux / joyeuse, boulanger / boulangère, sportif / sportive, gentil / gentille.'),
                m('ce2-francais-accord-sujet-verbe', 'Orthographe', 'L’accord du verbe avec son sujet', '🔁', 'Dans des phrases simples, accorder le verbe avec son sujet : le chat joue, les chats jouent. Ne pas mettre de s au verbe avec ils ou elles : -ent.'),
                m('ce2-francais-homophones', 'Orthographe', 'Les homophones', '🔀', 'a / à, et / est, on / ont, son / sont, ou / où, ces / ses, la / là. Une astuce de remplacement pour chacun (avait, et puis, était, ou bien…). Choisir le bon mot dans une phrase.'),
                m('ce2-francais-lettres', 'Orthographe', 'c, g, s : les bonnes lettres', '🔤', 'c ou ç, g, ge ou gu, s ou ss, m devant m, b, p. La lettre muette de la fin d’un mot, trouvée grâce à un mot de la même famille (grand, grande). Les accents é, è, ê.'),

                m('ce2-francais-familles-mots', 'Vocabulaire', 'Familles, préfixes et suffixes', '🌳', 'Radical, préfixe (re-, dé-, in-, im-) et suffixe (-eur, -ette, -age, -ment). Trouver le sens d’un mot grâce à ses morceaux. Trier et former des mots de la même famille : terre, terrain, enterrer.'),
                m('ce2-francais-synonymes-antonymes', 'Vocabulaire', 'Synonymes et contraires', '↔️', 'Mots de sens proche et mots de sens contraire, de la même classe. Remplacer un mot trop répété par un mot plus précis (dire : murmurer, crier, répondre).'),
                m('ce2-francais-sens-propre-figure', 'Vocabulaire', 'Sens propre et sens figuré', '🎭', 'Un même mot peut avoir plusieurs sens (une feuille, une glace). Le sens propre et le sens figuré dans des expressions courantes : avoir un chat dans la gorge, dévorer un livre. Trouver le bon sens grâce à la phrase.'),
                m('ce2-francais-niveaux-langue', 'Vocabulaire', 'Familier, courant, soutenu', '🎩', 'Les niveaux de langue : une bagnole, une voiture, une automobile. Reconnaître le niveau et choisir le mot qui convient selon la personne à qui on parle. Exemples familiers toujours polis.'),
                m('ce2-francais-dictionnaire', 'Vocabulaire', 'Le dictionnaire et les mots étiquettes', '📖', 'Ranger des mots dans l’ordre alphabétique jusqu’à la 3e lettre, lire un article (classe du mot, définitions, exemple), choisir la bonne définition. Les mots génériques : meuble, outil, fruit.'),

                m('ce2-francais-dictee-mots', 'Dictée', 'Dictée de mots', '🖊️', 'Mots fréquents et mots invariables à savoir écrire en CE2 (toujours, jamais, beaucoup, longtemps, pendant, aujourd’hui, maintenant, ensuite, dehors, plusieurs…), adverbes en -ment simples, mots avec accents et lettres muettes.', 'dictee'),
                m('ce2-francais-dictee-phrases', 'Dictée', 'Dictée de phrases', '🗒️', 'Phrases de 6 à 11 mots avec des accords dans le groupe nominal, l’accord sujet-verbe et des verbes du programme de CE2 au présent, à l’imparfait, au futur ou au passé composé. Majuscule et ponctuation.', 'dictee'),

                m('ce2-francais-lecture-recit', 'Lecture', 'Comprendre une histoire', '📗', 'Lire un récit de 6 à 9 lignes (dans l’énoncé) et répondre : qui, où, quand, pourquoi. Savoir qui est « il », « elle » ou « ce petit animal ». Deviner ce qui n’est pas écrit grâce à des indices.'),
                m('ce2-francais-lecture-documentaire', 'Lecture', 'Raconter, informer, donner des consignes', '🗞️', 'Lire un court texte (dans l’énoncé) et dire à quoi il sert : raconter une histoire, informer (documentaire), dire quoi faire (recette, règle du jeu). Y retrouver une information.'),
            ],
        ],
        [
            'id' => 'maths', 'title' => 'Maths', 'emoji' => '🔢', 'color' => 'violet',
            'groups' => ['Nombres', 'Calcul', 'Problèmes', 'Grandeurs et mesures', 'Géométrie', 'Données'],
            'modules' => [
                m('ce2-maths-nombres-1000', 'Nombres', 'Les nombres jusqu’à 1 000', '💯', 'Bien maîtriser les nombres jusqu’à 1 000 : lire, écrire en chiffres et en lettres, décomposer en centaines, dizaines et unités, nombre d’avant et d’après.'),
                m('ce2-maths-nombres-10000', 'Nombres', 'Les nombres jusqu’à 10 000', '🔢', 'Lire, écrire en chiffres et en lettres les nombres jusqu’à 10 000. Milliers, centaines, dizaines, unités : 10 centaines = 1 millier. Valeur d’un chiffre, décomposition (3 407 = 3 000 + 400 + 7), nombre de dizaines ou de centaines.'),
                m('ce2-maths-comparer', 'Nombres', 'Comparer, ranger, encadrer', '⚖️', 'Comparer avec <, > et =, ranger dans l’ordre croissant ou décroissant, encadrer et intercaler des nombres jusqu’à 10 000. Les expressions supérieur à, inférieur à, compris entre.'),
                m('ce2-maths-droite', 'Nombres', 'La demi-droite graduée', '📏', 'Placer et lire des nombres jusqu’à 10 000 sur une demi-droite graduée de 10 en 10, de 100 en 100 ou de 1 000 en 1 000.'),
                m('ce2-maths-fractions', 'Nombres', 'Les fractions', '🍕', 'Partager un tout en parts égales : un demi, un tiers, un quart, trois cinquièmes… Lire, écrire et représenter une fraction. Dénominateur au plus 12, fractions inférieures ou égales à 1. Fractions égales simples : 5/10 = 1/2, 2/4 = 1/2.'),
                m('ce2-maths-fractions-calculer', 'Nombres', 'Comparer et additionner des fractions', '🍰', 'Comparer deux fractions plus petites que 1, de même dénominateur (3/8 et 5/8) ou de même numérateur (1/3 et 1/5). Additionner et soustraire des fractions de même dénominateur (2/8 + 3/8), résultat inférieur ou égal à 1. Dénominateur au plus 12.'),

                m('ce2-maths-addition', 'Calcul', 'L’addition posée', '➕', 'Poser et calculer des additions en colonnes avec retenues, à deux ou trois nombres, résultat jusqu’à 10 000. Les mots terme et somme. Estimer d’abord le résultat.'),
                m('ce2-maths-soustraction', 'Calcul', 'La soustraction posée', '➖', 'Poser et calculer des soustractions en colonnes avec retenues, nombres jusqu’à 10 000. Le mot différence. Vérifier avec une addition.'),
                m('ce2-maths-tables', 'Calcul', 'Les tables de multiplication', '✖️', 'Toutes les tables de 1 à 10, dans les deux sens : 7 × 8 = 56, 56 = 7 × ?. Les mots facteur, produit et multiple. Astuces pour les tables de 6, 7, 8 et 9.'),
                m('ce2-maths-multiplication', 'Calcul', 'La multiplication posée', '🧮', 'Multiplier un nombre à deux ou trois chiffres par un nombre à un chiffre, puis à deux chiffres. Décomposer : 23 × 4 = 20 × 4 + 3 × 4.'),
                m('ce2-maths-division', 'Calcul', 'Le sens de la division', '➗', 'Partager en parts égales et faire des groupes, avec le signe ÷. S’appuyer sur les tables : 42 ÷ 7 = 6. Situations avec un reste. Pas de division posée.'),
                m('ce2-maths-calcul-mental', 'Calcul', 'Calculer vite de tête', '⚡', 'Ajouter 8, 9, 18, 19, 28, 29, 38 ou 39. Soustraire 9, 19, 29 ou 39. Multiplier par 10 ou 100, par 4 (double du double) ou 8, et par un nombre entier de dizaines (6 × 30). Ne pas dire « on ajoute un zéro » : chaque chiffre change de rang.'),
                m('ce2-maths-doubles-moities', 'Calcul', 'Doubles et moitiés', '✌️', 'Les doubles de 1 à 20, de 25, 30, 35, 40, 45, 50, 60, 75 et des centaines ; les moitiés des nombres pairs jusqu’à 40, des dizaines (70, 90, 150) et des centaines.'),

                m('ce2-maths-problemes-une-etape', 'Problèmes', 'Problèmes d’addition et de soustraction', '💭', 'Problèmes en une étape : chercher le tout, chercher une partie, comparer (de plus, de moins). Attention, « de plus » n’annonce pas toujours une addition. Nombres jusqu’à 10 000.'),
                m('ce2-maths-problemes-multiplier', 'Problèmes', 'Problèmes de multiplication et de partage', '🎁', 'Problèmes en une étape : des groupes égaux, combien de parts, combien dans chaque part, « fois plus » et « fois moins ». Compter des combinaisons : 3 tee-shirts et 4 shorts, combien de tenues ?'),
                m('ce2-maths-problemes-etapes', 'Problèmes', 'Problèmes à étapes', '🪜', 'Problèmes en deux ou trois étapes qui mélangent les opérations. Trouver ce qu’il faut calculer en premier, écrire la phrase réponse.'),

                m('ce2-maths-longueurs', 'Grandeurs et mesures', 'Les longueurs', '📐', 'mm, cm, dm, m et km : 1 cm = 10 mm, 1 dm = 10 cm, 1 m = 100 cm, 1 km = 1 000 m. Choisir la bonne unité, comparer, estimer, convertir sans tableau de conversion.'),
                m('ce2-maths-perimetre', 'Grandeurs et mesures', 'Le périmètre', '🏁', 'Le périmètre est la longueur du tour d’une figure. Le calculer en additionnant les longueurs des côtés d’un polygone. Pas de formule. Pas d’aire.'),
                m('ce2-maths-masses-contenances', 'Grandeurs et mesures', 'Masses et contenances', '🧪', 'Masses : g, kg et t, 1 kg = 1 000 g, 1 t = 1 000 kg. Contenances : L, dL et cL, 1 L = 10 dL = 100 cL. Choisir l’unité, comparer, estimer avec des objets connus.'),
                m('ce2-maths-monnaie', 'Grandeurs et mesures', 'La monnaie et la virgule', '💶', 'Euros et centimes : 1 € = 100 c. Lire et écrire un prix avec une virgule (3,50 €, c’est 3 euros et 50 centimes). Comparer, additionner et soustraire des prix, rendre la monnaie. La virgule seulement pour des prix.'),
                m('ce2-maths-heure', 'Grandeurs et mesures', 'L’heure et les durées', '🕒', 'Lire l’heure en heures et minutes sur une horloge à aiguilles, matin et après-midi. 1 h = 60 min. Calculer une durée entre deux heures d’une même journée, trouver l’heure de fin.'),

                m('ce2-maths-figures', 'Géométrie', 'Carré, rectangle, losange, triangle', '🔷', 'Reconnaître et décrire le carré, le rectangle, le losange, le triangle et le triangle rectangle : côtés de même longueur, angles droits, sommets. Le codage de l’angle droit et des côtés égaux.'),
                m('ce2-maths-cercle', 'Géométrie', 'Le cercle et les instruments', '⭕', 'Le cercle et son centre, le compas. Règle, équerre et compas : à quoi sert chaque instrument. Point, segment, milieu, points alignés, angle droit. Décrire les étapes d’une construction.'),
                m('ce2-maths-symetrie', 'Géométrie', 'La symétrie', '🦋', 'Reconnaître si une figure a un ou plusieurs axes de symétrie en imaginant un pliage. Compléter une figure sur un quadrillage : chaque point et son symétrique sont à la même distance de l’axe.'),
                m('ce2-maths-solides', 'Géométrie', 'Les solides', '🧊', 'Cube, pavé, pyramide, boule, cône, cylindre. Faces, arêtes et sommets : 6 faces, 12 arêtes et 8 sommets pour le cube et le pavé. La forme des faces. Le patron d’un cube.'),

                m('ce2-maths-donnees', 'Données', 'Tableaux et diagrammes', '📊', 'Lire un tableau à double entrée ou les données d’un diagramme en barres (présentées en tableau), comparer, additionner, résoudre un problème avec ces données.'),
            ],
        ],
        [
            // Programme de 2020 (BO n° 31 du 30 juillet 2020). Les programmes de 2026 (sciences, histoire-géographie)
            // n'arrivent au CE2 qu'à la rentrée 2027 : il faudra alors de nouveaux modules, avec de nouveaux identifiants.
            'id' => 'monde', 'title' => 'Questionner le monde', 'emoji' => '🔬', 'color' => 'vert',
            'groups' => ['Le vivant', 'Le corps et la santé', 'La matière et les objets', 'Le temps', 'L’espace'],
            'modules' => [
                m('ce2-monde-animaux', 'Le vivant', 'Grandir et se reproduire', '🐣', 'Le cycle de vie des animaux : naissance, croissance, reproduction, mort. Ovipares (œufs) et vivipares. Croissance continue ou avec métamorphose (papillon, grenouille).'),
                m('ce2-monde-chaines', 'Le vivant', 'Les chaînes alimentaires', '🦊', 'Régimes alimentaires : végétarien, carnivore, omnivore. Chaînes alimentaires de 3 ou 4 maillons, la flèche veut dire « est mangé par ». Prédateur et proie. Ce qui se passe si un maillon disparaît.'),
                m('ce2-monde-plantes', 'Le vivant', 'De la fleur au fruit', '🌻', 'Le cycle de vie d’une plante à fleurs : graine, germination, croissance, fleur, fruit, nouvelles graines. Ses besoins : eau, lumière, sels minéraux. Une expérience avec un pot témoin.'),
                m('ce2-monde-environnement', 'Le vivant', 'Protéger les milieux de vie', '🌳', 'Les êtres vivants dépendent de leur milieu (mare, forêt, haie) et les uns des autres. Gestes pour protéger la nature : déchets, eau, insectes utiles.'),

                m('ce2-monde-mouvements', 'Le corps et la santé', 'Os, muscles et articulations', '🦴', 'Le squelette, les articulations (coude, genou, épaule) et les muscles permettent les mouvements. Un muscle se contracte ou se relâche. Le corps grandit.'),
                m('ce2-monde-sante', 'Le corps et la santé', 'Bien manger, bien dormir', '🥕', 'Les catégories d’aliments et leur rôle, varier ses repas, l’eau. Le sommeil, l’activité physique, l’hygiène des mains et des dents ; dents de lait et dents définitives (incisives, canines, molaires).'),

                m('ce2-monde-etats-eau', 'La matière et les objets', 'Solide, liquide, gaz', '💧', 'Les trois états de l’eau. La glace fond et l’eau gèle à 0 °C. L’évaporation : l’eau devient de la vapeur, un gaz invisible. La condensation : la buée. Lire un thermomètre.'),
                m('ce2-monde-air', 'La matière et les objets', 'L’air est une matière', '🌬️', 'L’air est un gaz : on ne le voit pas mais il existe, il occupe de la place, on peut le transvaser et le comprimer (seringue, pompe). Le vent est de l’air qui bouge.'),
                m('ce2-monde-electricite', 'La matière et les objets', 'Le circuit électrique', '💡', 'Un circuit simple : pile, fils, ampoule, interrupteur. Circuit ouvert ou fermé. Matériaux conducteurs (métaux) et isolants (plastique, bois). Dangers : ne jamais faire d’expérience avec une prise.'),
                m('ce2-monde-objets', 'La matière et les objets', 'Les objets techniques et le numérique', '⚙️', 'À quoi sert un objet et comment il fonctionne. Lire les étapes d’un montage. L’ordinateur : clavier, souris, écran, fichier. Prudence en ligne : ne pas donner ses informations personnelles.'),

                m('ce2-monde-temps', 'Le temps', 'Mesurer le temps long', '⏳', 'Année, décennie, siècle (100 ans), millénaire (1 000 ans). Lire une frise et y ranger des évènements. Le calendrier : mois, saisons, année bissextile.'),
                m('ce2-monde-prehistoire-moyen-age', 'Le temps', 'De la préhistoire au Moyen Âge', '🏰', 'Comment vivaient les gens autrefois : se loger, se nourrir, s’habiller, à la préhistoire, chez les Gaulois et les Gallo-Romains, au temps des châteaux forts. Ordre des grandes périodes. Vie quotidienne, pas de récit de guerre.'),
                m('ce2-monde-temps-modernes', 'Le temps', 'De Louis XIV à nos grands-parents', '🕯️', 'La vie quotidienne au temps de Louis XIV, au XIXe siècle (usines, train à vapeur, école de Jules Ferry) et au temps des grands-parents. Comparer avec aujourd’hui : éclairage, transports, école, communication.'),
                m('ce2-monde-personnages', 'Le temps', 'Grandes dates et personnages', '👑', 'Quelques repères à situer sur une frise : Vercingétorix, Charlemagne, Jeanne d’Arc, Louis XIV, le 14 juillet 1789, Napoléon Ier, Louis Pasteur, Marie Curie, le 11 novembre 1918, le 8 mai 1945. Une ou deux phrases par repère.'),

                m('ce2-monde-terre-soleil', 'L’espace', 'La Terre, le Soleil et les saisons', '🌞', 'La Terre est une boule qui tourne sur elle-même en 24 heures (le jour et la nuit) et autour du Soleil en un an. L’alternance des saisons. La Lune tourne autour de la Terre.'),
                m('ce2-monde-cartes', 'L’espace', 'Cartes, plans et points cardinaux', '🧭', 'Globe, planisphère, carte et plan. La légende, les points cardinaux et la rose des vents. Les 6 continents (Afrique, Amérique, Antarctique, Asie, Europe, Océanie) et les 5 océans.'),
                m('ce2-monde-france', 'L’espace', 'La France', '🇫🇷', 'La forme de la France, Paris sa capitale, les pays voisins, les mers et l’océan qui la bordent, quelques grandes villes, fleuves (Seine, Loire, Rhône, Garonne) et montagnes (Alpes, Pyrénées). Il y a aussi la France d’outre-mer.'),
                m('ce2-monde-paysages', 'L’espace', 'Vivre ailleurs dans le monde', '🏜️', 'Comparer des paysages et des modes de vie : ville, campagne, littoral, montagne, désert, forêt tropicale, régions polaires. Comment on s’y loge, s’habille et se déplace selon le climat.'),
            ],
        ],
        [
            // Programme de 2020 pour le CE2 jusqu'à la rentrée 2027 (comme pour « Questionner le monde »).
            'id' => 'anglais', 'title' => 'Anglais', 'emoji' => '💂', 'color' => 'bleu',
            'groups' => ['Communiquer', 'Vocabulaire', 'Culture'],
            'modules' => [
                m('ce2-anglais-se-presenter', 'Communiquer', 'Me présenter', '👋', 'What’s your name? My name is… How old are you? I’m eight. Where do you live? I live in… Where are you from? I’m from France. Ne pas confondre : I’m eight (et non I have eight).'),
                m('ce2-anglais-emotions', 'Communiquer', 'Comment vas-tu ?', '😊', 'How are you? I’m fine, happy, sad, tired, hungry, thirsty, angry, scared. Please, thank you, you’re welcome, sorry.'),
                m('ce2-anglais-gouts', 'Communiquer', 'J’aime, je n’aime pas', '❤️', 'I like, I love, I don’t like. Do you like…? Yes, I do. No, I don’t. Avec la nourriture, les animaux, les sports.'),
                m('ce2-anglais-can', 'Communiquer', 'Ce que je sais faire', '🏊', 'I can swim, I can’t fly. Can you…? Yes, I can. No, I can’t. Verbes : run, jump, swim, sing, dance, ride a bike, climb, read.'),
                m('ce2-anglais-consignes', 'Communiquer', 'Consignes de classe et de jeu', '🙋', 'Stand up, sit down, listen, repeat, look, open, close, write, draw, colour, cut, stick, it’s your turn.'),
                m('ce2-anglais-nombres', 'Vocabulaire', 'Les nombres jusqu’à 50', '🔢', 'One à twenty, puis thirty, forty, fifty et twenty-one, thirty-five… Ne pas confondre thirteen et thirty. How many…?'),
                m('ce2-anglais-date-meteo', 'Vocabulaire', 'Jours, mois et météo', '📅', 'Les jours, les mois, les saisons. What day is it today? When is your birthday? It’s in May. What’s the weather like? It’s sunny, rainy, cloudy, windy, snowing.'),
                m('ce2-anglais-famille', 'Vocabulaire', 'La famille', '👪', 'Mother, father, sister, brother, grandmother, grandfather, aunt, uncle, cousin. This is my… Have you got a brother? I’ve got two sisters.'),
                m('ce2-anglais-corps', 'Vocabulaire', 'Le corps et le visage', '🖐️', 'Head, hair, eyes, ears, nose, mouth, shoulders, arms, hands, fingers, legs, knees, feet, toes. I’ve got blue eyes. L’adjectif se place avant le nom.'),
                m('ce2-anglais-vetements', 'Vocabulaire', 'Vêtements et couleurs', '👕', 'T-shirt, jumper, trousers, skirt, dress, coat, hat, shoes, socks, gloves, scarf, et les couleurs. A red hat. I’m wearing…'),
                m('ce2-anglais-nourriture', 'Vocabulaire', 'La nourriture', '🍎', 'Bread, butter, cheese, egg, chicken, fish, apple, strawberry, carrot, potato, cake, milk, water, juice. Breakfast, lunch, dinner. I’d like an apple, please.'),
                m('ce2-anglais-maison', 'Vocabulaire', 'La maison', '🏠', 'Kitchen, bedroom, bathroom, living room, garden, bed, table, chair, door, window. Where is the cat? It’s in, on, under…'),
                m('ce2-anglais-culture', 'Culture', 'Fêtes et vie au Royaume-Uni', '🇬🇧', 'London, le drapeau, Big Ben, le bus rouge, l’uniforme à l’école, la livre sterling. Halloween, Christmas, Easter : les mots et les traditions.'),
            ],
        ],
        [
            'id' => 'emc', 'title' => 'EMC', 'emoji' => '🤝', 'color' => 'rose',
            'groups' => ['Vivre ensemble', 'La République', 'Prendre soin'],
            'modules' => [
                m('ce2-emc-regles', 'Vivre ensemble', 'Règles, droits et devoirs', '📏', 'À quoi servent les règles à l’école, à la maison, dans la rue. Un droit et un devoir. Règle et loi : la loi est la même pour tous. Le conseil d’élèves et le délégué.'),
                m('ce2-emc-respect', 'Vivre ensemble', 'Respecter les autres et leurs différences', '💛', 'Respecter chacun, fille ou garçon, avec ou sans handicap, quelles que soient ses origines. L’empathie : comprendre ce que ressent l’autre. Écouter un avis différent et donner le sien sans blesser.'),
                m('ce2-emc-harcelement', 'Vivre ensemble', 'Dire non au harcèlement', '🛑', 'Harcèlement : des moqueries ou des violences qui se répètent. Que faire si on est victime ou témoin : ne pas rester seul, en parler à un adulte de confiance, appeler le 3018. Ton rassurant.'),
                m('ce2-emc-republique', 'La République', 'Les symboles et les valeurs', '🇫🇷', 'Drapeau, Marianne, Marseillaise, 14 juillet, devise : ce que veulent dire Liberté, Égalité, Fraternité. La laïcité à l’école : chacun est libre de croire ou de ne pas croire. Le maire, le président de la République.'),
                m('ce2-emc-securite', 'Prendre soin', 'Se protéger et porter secours', '🚸', 'La sécurité à pied, à vélo et en voiture, les dangers de la maison. Donner l’alerte : le 15, le 17, le 18, le 112, le 114. Dire où on est et ce qui se passe. Ne pas se mettre en danger.'),
                m('ce2-emc-planete', 'Prendre soin', 'Agir pour la planète et sur les écrans', '♻️', 'Trier, réutiliser, économiser l’eau et l’énergie. Bien se conduire en ligne : politesse, informations personnelles, temps d’écran, demander à un adulte.'),
            ],
        ],
        [
            // Hors programme de l'école : suite des modules de CE1, avec un rappel pour l'enfant qui débute.
            'id' => 'arabe', 'title' => 'Arabe', 'emoji' => '🌙', 'color' => 'jaune',
            'groups' => ['Les bases', 'Lire et écrire', 'Communiquer', 'Vocabulaire'],
            'modules' => [
                m('ce2-arabe-alphabet', 'Les bases', 'Réviser l’alphabet', '🔤', 'Les 28 lettres, leur nom et leur son. Distinguer les lettres qui se ressemblent grâce aux points : ب ت ث ; ج ح خ ; د ذ ; ر ز ; س ش.'),
                m('ce2-arabe-formes', 'Les bases', 'La lettre change de forme', '🔗', 'La forme d’une lettre seule, au début, au milieu et à la fin du mot, avec quelques lettres fréquentes : ب، م، ل، ك، ي. Les six lettres qui ne s’attachent pas à la suivante : ا د ذ ر ز و.'),
                m('ce2-arabe-voyelles', 'Les bases', 'Voyelles courtes et longues', '🎵', 'Fatha (a), kasra (i), damma (ou), soukoun (pas de voyelle), et les voyelles longues avec ا و ي. Comparer بَ et بَا, بُ et بُو, بِ et بِي.'),
                m('ce2-arabe-lire-mots', 'Lire et écrire', 'Lire des mots', '📖', 'Lire des mots courts avec leurs voyelles et connaître leur sens : بَاب (porte)، بَيْت (maison)، قَلَم (stylo)، كِتَاب (livre)، قَمَر (lune)، شَمْس (soleil).'),
                m('ce2-arabe-article', 'Lire et écrire', 'L’article al', '🌞', 'L’article ال veut dire le, la ou les : كِتَاب (livre), الكِتَاب (le livre). Le reconnaître au début d’un mot. Découvrir que le l ne s’entend pas dans الشَّمْس.'),
                m('ce2-arabe-cest', 'Lire et écrire', 'C’est un…, c’est une…', '👉', 'هَذَا avec un nom masculin, هَذِهِ avec un nom féminin : هَذَا بَيْتٌ (c’est une maison), هَذِهِ مَدْرَسَةٌ (c’est une école). La lettre ة à la fin de beaucoup de noms féminins.'),
                m('ce2-arabe-saluer', 'Communiquer', 'Saluer et remercier', '🙏', 'السَّلَامُ عَلَيْكُمْ ; مَرْحَبًا ; صَبَاحُ الخَيْرِ ; شُكْرًا ; عَفْوًا ; مَعَ السَّلَامَةِ : le sens, et quand on les utilise.'),
                m('ce2-arabe-se-presenter', 'Communiquer', 'Me présenter', '👋', 'مَا اسْمُكَ؟ (à un garçon), مَا اسْمُكِ؟ (à une fille), اِسْمِي… ; كَيْفَ حَالُكَ؟ ; أَنَا بِخَيْرٍ : poser la question et répondre.'),
                m('ce2-arabe-nombres', 'Vocabulaire', 'Les nombres de 0 à 10', '🔢', 'صِفْر، وَاحِد، اِثْنَان، ثَلَاثَة، أَرْبَعَة، خَمْسَة، سِتَّة، سَبْعَة، ثَمَانِيَة، تِسْعَة، عَشَرَة, et les chiffres ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩.'),
                m('ce2-arabe-famille', 'Vocabulaire', 'La famille', '👪', 'أَب (père)، أُمّ (mère)، أَخ (frère)، أُخْت (sœur)، جَدّ (grand-père)، جَدَّة (grand-mère). Dire « mon, ma » : أَبِي، أُمِّي، أَخِي، أُخْتِي.'),
                m('ce2-arabe-couleurs', 'Vocabulaire', 'Les couleurs', '🎨', 'أَحْمَر (rouge)، أَزْرَق (bleu)، أَخْضَر (vert)، أَصْفَر (jaune)، أَبْيَض (blanc)، أَسْوَد (noir), au masculin seulement.'),
                m('ce2-arabe-animaux', 'Vocabulaire', 'Les animaux', '🐪', 'قِطّ (chat)، كَلْب (chien)، حِصَان (cheval)، جَمَل (chameau)، أَسَد (lion)، بَقَرَة (vache)، دَجَاجَة (poule)، سَمَكَة (poisson)، عُصْفُور (oiseau).'),
                m('ce2-arabe-nourriture', 'Vocabulaire', 'La nourriture', '🍞', 'خُبْز (pain)، مَاء (eau)، حَلِيب (lait)، جُبْن (fromage)، تُفَّاح (pommes)، مَوْز (bananes)، تَمْر (dattes). Dire ce que l’on aime : أُحِبُّ التُّفَّاحَ.'),
                m('ce2-arabe-classe', 'Vocabulaire', 'L’école', '🎒', 'مَدْرَسَة (école)، قِسْم (classe)، مُعَلِّم (maître)، مُعَلِّمَة (maîtresse)، كِتَاب (livre)، دَفْتَر (cahier)، قَلَم (stylo)، حَقِيبَة (cartable).'),
            ],
        ],
    ];
}
