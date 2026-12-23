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
