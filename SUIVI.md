# Suivi du projet Piou (CE1)

Journal de ce qui a été fait et de ce qu'il reste à faire. À mettre à jour à chaque étape.

## Fait

### 13/12/2026 : lancement en local
- **Problème** : `npm run dev` ne lançait que le site (Vite). L'API PHP (port 8000) ne tournait pas, d'où l'erreur
  `http proxy error: /api/index.php … ECONNREFUSED 127.0.0.1:8000`.
- **Correction** : dans `package.json`, `npm run dev` lance maintenant `start-local.sh`, qui démarre dans l'ordre
  la base MariaDB (Docker `premier-envol-db`, port 3407), l'API PHP (port 8000) et le site (port 5173).
  L'ancienne commande, qui lance le site seul, est devenue `npm run dev:site`.
- **Adresse** : `http://<IP de l'ordinateur>:5173` (par exemple `http://192.168.1.25:5173`). C'est la même pour l'enfant et pour le parent :
  l'écran d'accueil propose « Je suis un enfant » ou « Je suis un parent ».
- **Documentation ajoutée** :
  - `README-LOCAL.md` : lancer le projet à la maison ;
  - `README-IONOS.md` : mettre le site en ligne sur IONOS ;
  - section « Démarrer » ajoutée en haut de `README.md`.

### État de la configuration (13/12/2026)
| Élément | État |
|---|---|
| `server/api/config.php` (local) | ✅ prêt, clé API Claude remplie |
| `server/vendor` (bibliothèques PHP) | ✅ installé |
| `server/config.ionos.php` | ❌ valeurs d'exemple encore en place (`dbXXXXXXXX…`), mot de passe et clé API vides |
| `deploy.sh` : `IONOS_HOST`, `IONOS_USER`, `IONOS_DIR` | ❌ vides |

### 16/12/2026 : dockerisation pour un VPS IONOS
- **Pourquoi** : Docker ne tourne pas sur l'hébergement mutualisé IONOS ; cette voie vise un **VPS / Cloud Server** IONOS.
- **Fichiers ajoutés** :
  - `Dockerfile` : construit le site React (Node 22), installe les bibliothèques PHP (Composer), sert le tout avec PHP 8.3 + Apache ;
  - `docker-compose.yml` : `app` + `db` (MariaDB 11, volume `db-data`) + `caddy` (HTTPS automatique) ;
  - `docker/` : `config.docker.php` (config de l'API lue dans les variables d'environnement), `php.ini` (900 s, 64 Mo),
    `apache.conf` (`/vendor` bloqué), `Caddyfile` ;
  - `.env.example` (à copier en `.env` sur le VPS), `.dockerignore` (n'envoie ni secrets ni photos dans l'image) ;
  - `deploy-docker.sh` : `VPS=root@IP ./deploy-docker.sh` envoie le code et relance les conteneurs ;
  - `README-DOCKER.md` : le guide pas à pas.
- (Voir plus bas : la correction de la redirection HTTPS a été déplacée dans le Dockerfile.)
- **Testé en local** : image construite, site servi (200), `/vendor` et `api/config.php` bloqués (403),
  création d'un compte parent et des tables OK.

### 16/12/2026 (suite) : Docker en local, serveur 212.227.213.85 sans nom de domaine
- **En local** : `docker-compose.yml` (app + db, sans HTTPS) → `npm run docker`, `http://localhost:8080`.
  `npm run docker:stop` / `npm run docker:logs`. La clé Claude est dans `.env` (ignoré par Git, jamais envoyé).
  Testé : site 200, `api/config.php` 403, compte parent créé, clé IA lue.
- **Serveur** : projet cloné avec git dans `/var/www/mycourse-ce` ; `deploy-docker.sh` y fait `git pull` puis `docker compose up -d --build`.
- **Pas de domaine** : `DOMAIN=212-227-213-85.sslip.io` (nom gratuit qui pointe vers l'IP) → vrai HTTPS par Caddy.
- `public/.htaccess` remis comme avant ; c'est l'image Docker qui retire la redirection HTTPS d'Apache (Caddy s'en charge).
- Constaté le 16/12 : seul le port 22 du serveur répond ; 80 et 443 sont fermés.

### 16/12/2026 (suite) : `docker compose up -d` en local
- **Problème** : en local, `docker compose up -d` lisait la configuration du serveur → `required variable DOMAIN is missing`.
- **Correction** : `docker-compose.yml` = **local** ; `docker-compose.prod.yml` = **serveur** (Caddy/HTTPS).
  Sur le serveur, la ligne `COMPOSE_FILE=docker-compose.prod.yml` du `.env` fait utiliser la bonne configuration.


### 23/12/2026 : appli renommée « Piou » et essai gratuit de 7 jours
- **Nom** : « Premier Envol » devient « Piou » partout où il se voit (écrans, onglet, manifest, prompts IA, docs).
  Les identifiants techniques `premier-envol-*` (volumes Docker, clés du navigateur…) sont gardés : les changer viderait la base.
- **Essai gratuit** : colonne `access_until` dans `pe_parents` (`NULL` = sans limite). Un nouveau compte parent,
  inscrit seul ou créé par l'admin, a 7 jours ; les comptes existants sont passés sans limite.
- **À la fin de l'essai** : l'API refuse tout (code 402) au parent, sauf `me` et la déconnexion, et à ses enfants
  (un enfant garde l'accès si au moins un de ses parents l'a). Aucune donnée n'est effacée.
- **Admin** : durée de l'essai réglable ; sur chaque parent, « Sans limite », « +7 jours », « Remettre l'essai », « Couper l'accès ».
- **Plus tard** : le paiement n'aura qu'à repousser `access_until` à la fin de la période payée.

### 23/12/2026 (suite) : mot de passe oublié
- Un code à 6 chiffres est envoyé par e-mail au parent (PHPMailer, SMTP réglé par `SMTP_*` et `MAIL_FROM` dans `.env`).
  Code valable 15 minutes, 5 essais, 3 e-mails par heure et par compte (table `pe_password_resets`).

### 23/12/2026 (suite) : classe de CP, étape 1
- **Niveau `cp`** à côté de `gs` et `ce1`. Mêmes écrans que la GS (`src/gs/GsApp.jsx`), avec la consigne aussi écrite
  et des séances de 8 questions. Ce qui est commun aux deux parcours est dans `src/lib/parcours.js`.
- **Programme** (`src/cp/programme.js`) : lecture (7 jeux), nombres (5), calcul (4). Base fixe, sans IA.
- **Sons appris** : le parent les coche (réglage `cpSounds`) ; les jeux de lecture ne prennent que des mots lisibles
  avec ces sons. Un jeu qui n'a pas assez de matière affiche 🔒. Mots découpés en sons dans `src/cp/lexique.js`.
- **Reste** : étape 2 (écriture, dictée, problèmes, se repérer), étape 3 (semaine préparée par l'IA avec des consignes CP).

### 23/12/2026 (suite) : classe de CM1, étape 1
- **Niveau `cm1`** : mêmes écrans que le CE1 (cours, examens, semaines à partir des photos, évaluations sur un thème).
- **Programme** : `server/api/programme_cm1.php`, français (27 modules) et maths (28), d'après les programmes du cycle 3
  (BO n° 16 du 17/04/2025). Identifiants préfixés `cm1-`, à ne pas renommer (clés des cours et examens enregistrés).
- **IA selon la classe** : `CLASSES` dans `programme.php` ; les consignes du CE1 sont inchangées.
- **Semaines** : 14 générateurs de plus (`src/lib/generatorsCm.js`) : nombres jusqu'à 999 999, fractions, décimaux, divisions.
- **Affichage** : « 3/4 » est dessiné en fraction et lu « 3 quarts ». Lecture automatique coupée par défaut au CM1.

### 23/12/2026 (suite) : classe de CM2, étape 1
- **Niveau `cm2`**, sur la même base que le CM1. Programme dans `server/api/programme_cm2.php` : français (28 modules), maths (29),
  identifiants préfixés `cm2-`.
- **Limites données à l'IA** : entiers jusqu'à 999 999 999, décimaux jusqu'aux millièmes, fractions de dénominateur 60 au plus.
- **Semaines** : 13 générateurs de plus que le CM1 (`src/lib/generatorsCm2.js`) : fractions, millièmes, aires, durées, diviseurs.
- **Reste pour le CM** : étape 2 (autres matières, calcul mental chronométré), étape 3 (révisions espacées, « Prêt pour la 6e »).
- **À vérifier** : la vraie IA n'a pas encore été essayée au CM1 ni au CM2 (tests faits avec une fausse IA).

### 23/12/2026 (suite) : les autres matières au CM1 et au CM2
- **Six matières de plus par classe** : histoire, géographie, sciences, anglais, EMC, arabe. CM1 : 77 modules de plus
  (132 en tout) ; CM2 : 83 de plus (140 en tout). Dans `programme_cm1.php` et `programme_cm2.php`.
- **Les deux classes ne suivent pas les mêmes textes en 2026-2027** : le CM1 a les nouveaux programmes de 2026 (histoire-géo,
  sciences, langues), le CM2 garde les anciens (2020 et 2023). EMC : texte de 2024 pour les deux. Arabe : hors programme officiel.
- **À faire pour la rentrée 2027** : passer le CM2 aux programmes de 2026 en histoire-géo, sciences et anglais (nouveaux modules,
  avec de nouveaux identifiants).
- **Consignes à l'IA par matière** : `subject_rules()` dans `catalogue.php`. Rien ne change pour le CE1, le français et les maths.
- « 14/07 » n'est plus dessiné comme une fraction.

### 23/12/2026 (suite) : limite d'utilisation de l'IA pendant l'essai
- **Par compte parent, tous enfants compris** : 5 examens par jour et 2 semaines de révision pour tout l'essai (réglables dans l'admin).
  Une évaluation sur un thème compte pour un examen, et aussi pour une semaine si elle a des leçons et exercices.
- **Comptes « Sans limite »** : jamais bloqués. « Remettre l'essai » remet les compteurs à zéro, « +7 jours » non.
- **Technique** : `server/api/quota.php`, table `pe_ai_usage` créée toute seule. Réservation avant l'appel à l'IA, rendue en cas d'échec
  (10 échecs par jour au plus). Supprimer un examen ou un enfant ne rend rien.
- **Non limité** : la rédaction des cours, faite une seule fois par module pour tout le monde.
- **À revoir avec le paiement** : un compte qui a une date de fin d'accès est traité comme un essai.

### 25/12/2026 : grande section, indices et explications
- **Pourquoi** : l'enfant répondait sans être sûr ; « Bravo » ou « Essaie encore » ne lui disait pas pourquoi.
- **Première erreur** (ou bouton 💡) : un indice animé, sans la réponse. **Deuxième erreur**, ou réponse trouvée après une erreur :
  l'explication animée, puis ▶. **Juste du premier coup** : une phrase courte (« Oui ! Il y en a 4. »).
- **Deux cartes** : la carte ratée redevient disponible (avant, il n'en restait qu'une).
- **Questions ratées** : 3 au plus reviennent en fin de séance, avec la même notion ; elles ne changent pas les étoiles.
- **Code** : `hint`, `explain`, `good`, `notion` dans `src/gs/programme.js`, dessins dans `src/gs/Explain.jsx`, `speakSteps` dans `speech.js`.
  Le CP partage les mêmes jeux mais n'a pas (encore) d'explications : il fonctionne comme avant.

### 26/12/2026 : grande section, « avant, après, début, fin » et compter jusqu'à 20
- **Pourquoi** : l'enfant ne comprenait pas « commence », « finit », « avant », « après », donc pas les rimes ; et il compte seulement jusqu'à 10.
- **Domaine « Avant, après, début, fin »** (4 jeux) : le petit train, l'histoire dans l'ordre, le début et la fin du mot, pareil ou pas pareil.
- **« Les rimes » et « Le son du début »** : le mot est montré en petit train, le wagon à écouter s'allume.
- **Domaine « Compter jusqu'à 20 »** (5 jeux) : la suite, dix et encore, reconnaître, compter, le nombre caché. Paliers : 13, 16, 20.
  « Jusqu'à 20 » y a été déplacé (même identifiant `gs-compter-20`, les étoiles restent).
- **Leçons animées** au début de ces 9 jeux, à revoir avec 🎓. Montrées d'elles-mêmes tant que la dernière séance n'a pas 3 étoiles, et à chaque palier.
- **Travail du jour** : `after` sur un jeu = proposé seulement après 2 étoiles au jeu cité. Tous les jeux restent ouverts dans les menus.
- **Code** : `src/gs/Train.jsx`, `lesson` et `after` dans `src/lib/parcours.js`, consignes en étapes (`ask`) dans `src/gs/programme.js`.
- **Espace parent, « Le programme »** : suivait toujours le CE1 pour un enfant en grande section ou en CP ; montre maintenant ses jeux et ses étoiles.

### 26/12/2026 (suite) : programme modifiable dans l'admin (étape 1)
- **Admin → onglet « Programme »**, pour CE1, CM1 et CM2 : masquer, renommer, changer l'emoji et l'ordre des matières et des modules,
  modifier la consigne donnée à l'IA, refaire un cours (IA, confirmé à chaque fois), revenir à l'original. Valable pour toutes les familles.
- **Base dans le code, changements en base** : `server/api/programme_admin.php`, table `pe_programme_changes` créée toute seule.
  `programme_original()` = le code, `programme()` = avec les changements, `visible_programme()` = ce que voient les familles.
- **Masquer** garde examens, notes et XP ; les examens prêts du module attendent qu'il soit réaffiché.
- **Cours refait** : les anciens examens n'affichent plus le titre des parties (la numérotation a pu changer).
- **Limite** : « Évaluation sur un thème » et les semaines ont leur propre liste de matières, qui ne suit pas ces changements.
- **Un nouveau fichier PHP** doit être ajouté dans `Dockerfile` et `deploy.sh` (listes de fichiers).
- **Reste l'étape 2** : ajouter des matières et des modules.

### 29/12/2026 : grande section, le parent choisit les nombres à apprendre
- **Pourquoi** : une séance à 3 étoiles suffisait pour passer de 11-13 à 11-16, trois pour aller à 20, sans jamais redescendre.
- **Espace parent, « Les nombres à apprendre »** : cocher de 11 à 20 (réglage `gsNumbers`). Reste actif jusqu'au prochain changement ;
  liste vide = Piou choisit, avec les paliers comme avant.
- **Les 5 jeux de « Compter jusqu'à 20 »** ne demandent que ces nombres, chacun aussi souvent. Mauvaises réponses : plus petites ou choisies.
  Le niveau ne monte plus tout seul, la leçon revient quand le choix change, un nombre raté est reposé en fin de séance.
- **« Le nombre caché »** montre aussi le nombre d'après ; il est fermé si seul le 20 est choisi.
- **Travail du jour** : tant qu'aucun de ces jeux n'a été joué dans la journée, c'est l'un d'eux qui est proposé.
- **Code** : `pool` dans `src/lib/parcours.js`, `src/gs/NumbersPicker.jsx`.
- **Idée pour la suite** : le suivi par nombre (su, à revoir, souvent raté).

### 29/12/2026 (suite) : classe de CE2
- **Niveau `ce2`** : mêmes écrans que le CE1 (cours, examens, semaines à partir des photos, évaluations sur un thème, admin → Programme).
- **Programme** : `server/api/programme_ce2.php`, 106 modules : français (29), maths (26), questionner le monde (18), anglais (13), EMC (6), arabe (14). Identifiants préfixés `ce2-`,
  à ne pas renommer. Français et maths : programmes de 2024 (BO n° 41 du 31/10/2024). Arabe : hors programme officiel.
- **À faire pour la rentrée 2027** : « Questionner le monde » et l'anglais suivent encore les textes de 2020 ; les programmes de 2026
  arrivent au CE2 à la rentrée 2027 (nouveaux modules, avec de nouveaux identifiants).
- **Limites données à l'IA** : entiers jusqu'à 10 000, fractions jusqu'à 1 (dénominateur 12 au plus), virgule seulement pour les prix.
- **Semaines** : 11 générateurs de plus (`src/lib/generatorsCe2.js`) et 7 du CM1 limités à 10 000. Pas de semaine d'exemple (niveau CE1).
- **À vérifier** : la vraie IA n'a pas encore été essayée au CE2.

## Prochaine étape : déployer sur IONOS

**Option Docker (VPS)** — guide : `README-DOCKER.md`.
- [ ] Pare-feu IONOS : ouvrir 80 et 443 (TCP) + 443 (UDP) sur 212.227.213.85.
- [ ] Sur le serveur : installer Docker, cloner le dépôt dans `/var/www/mycourse-ce`, créer `.env` à partir de `.env.example`.
- [ ] Lancer `docker compose up -d --build` sur le serveur (ensuite : `git push` + `./deploy-docker.sh`), ouvrir `https://212-227-213-85.sslip.io`, créer les comptes, puis `SIGNUP_OPEN=false`.

**Option hébergement mutualisé (sans Docker)**

Guide détaillé : `README-IONOS.md`.

- [ ] **Vérifier l'offre IONOS** : PHP 8.2 ou plus, MySQL, **accès SSH** (`rsync` ne marche pas avec un simple SFTP)
      et durée maximale d'exécution PHP suffisante (la préparation d'une semaine par Claude prend 1 à 3 minutes).
- [ ] **IONOS → Bases de données** : créer la base MySQL et noter l'hôte, le nom, l'utilisateur et le mot de passe.
- [ ] **IONOS → PHP** : choisir la version 8.2 ou plus.
- [ ] **IONOS → Domaines** : relier un (sous-)domaine à un dossier (par exemple `premier-envol`) et activer le SSL.
- [ ] **IONOS → SFTP & SSH** : noter l'hôte, l'utilisateur et le mot de passe.
- [ ] Remplir `server/config.ionos.php` : identifiants MySQL et `anthropic_api_key`.
- [ ] Remplir `IONOS_HOST`, `IONOS_USER` et `IONOS_DIR` en haut de `deploy.sh`.
- [ ] Lancer `./deploy.sh`.
- [ ] Ouvrir le site en ligne, créer le compte parent, puis les comptes des enfants.
- [ ] Mettre `'signup_open' => false` dans `server/config.ionos.php`, puis relancer `./deploy.sh`.
- [ ] Tester depuis la tablette (connexion de l'enfant, une séance, la progression visible côté parent).

## Plus tard
- Garder ce fichier à jour après chaque changement important.
