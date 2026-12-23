# Piou avec Docker (en local et sur le serveur IONOS)

Une seule image Docker (`Dockerfile`) contient le site React compilé et l'API PHP 8.3 (Apache).
Elle tourne avec une base MariaDB 11 :

| | Fichier | Conteneurs | Adresse |
|---|---|---|---|
| **En local** | `docker-compose.yml` | `app` + `db` | `http://localhost:8080` |
| **Serveur IONOS** | `docker-compose.prod.yml` | `app` + `db` + `caddy` (HTTPS) | `https://212-227-213-85.sslip.io` |

---

## A. En local

Il faut seulement **Docker**. Node, PHP et Composer ne sont pas nécessaires : tout est construit dans l'image.

1. La clé API Claude se met dans le fichier `.env` à la racine du projet (déjà créé sur cet ordinateur) :
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```
2. Lancer :
   ```bash
   docker compose up -d --build      # ou : npm run docker
   ```
3. Ouvrir `http://localhost:8080`. Sur la tablette (même Wi-Fi) : `http://IP_DE_L_ORDINATEUR:8080`
   (l'IP s'obtient avec `hostname -I`).

| Besoin | Commande |
|---|---|
| voir les journaux de l'API | `npm run docker:logs` |
| arrêter | `npm run docker:stop` |
| après une modification du code | `npm run docker` (reconstruit l'image, ~1 min) |

Les conteneurs redémarrent seuls avec l'ordinateur. La base locale Docker est dans le volume
`premier-envol-local_db-data` : elle est **séparée** de celle de `npm run dev` (conteneur `premier-envol-db`).

Pour modifier le code avec rechargement immédiat dans le navigateur, `npm run dev` (voir `README-LOCAL.md`) reste plus pratique.

---

## B. Sur le serveur IONOS (212.227.213.85)

Le projet est **cloné avec git** dans **`/var/www/mycourse-ce`** sur le serveur (dépôt `git@github.com:mehdiraddadi/mycourse-ce.git`).
Le serveur récupère le code depuis GitHub : pour déployer une modification, il faut d'abord la **commiter et la pousser**.

### Pas de nom de domaine ?

`212-227-213-85.sslip.io` est un nom gratuit qui pointe automatiquement vers `212.227.213.85`.
Caddy obtient avec lui un vrai certificat HTTPS (Let's Encrypt) : les mots de passe ne circulent pas en clair
et l'appli peut être installée sur l'écran d'accueil de la tablette.
- Pour du HTTP simple sur `http://212.227.213.85` (sans chiffrement, déconseillé) : `DOMAIN=:80` dans `.env`.
- Avec un vrai domaine plus tard : `DOMAIN=envol.mondomaine.fr` + un enregistrement DNS A vers l'IP, puis `docker compose up -d`.

### 1. Préparer le serveur (une seule fois)

1. **Pare-feu IONOS** (Cloud Panel → Réseau → Stratégies de pare-feu) : autoriser **22**, **80** et **443** en TCP,
   et **443 en UDP**. (Au 16/12/2026, seul le port 22 répondait.)
2. Se connecter et installer Docker :
   ```bash
   ssh root@212.227.213.85
   curl -fsSL https://get.docker.com | sh
   ```
   Si Apache ou nginx est déjà installé sur le serveur, il occupe les ports 80/443 : l'arrêter
   (`systemctl disable --now apache2` ou `nginx`), car Caddy en a besoin. Pour voir qui les occupe : `ss -tlnp | grep -E ':(80|443) '`.
3. Cloner le projet (si ce n'est pas déjà fait). Le serveur doit pouvoir lire le dépôt GitHub
   (clé SSH du serveur ajoutée en *Deploy key* du dépôt, ou dépôt public avec l'adresse `https://`) :
   ```bash
   git clone git@github.com:mehdiraddadi/mycourse-ce.git /var/www/mycourse-ce
   ```
4. Créer le fichier de configuration (il n'est **pas** dans git, c'est voulu) :
   ```bash
   cd /var/www/mycourse-ce
   cp .env.example .env
   openssl rand -base64 24     # deux fois : un mot de passe pour DB_PASSWORD, un pour DB_ROOT_PASSWORD
   nano .env
   chmod 600 .env
   ```
   Remplir les deux mots de passe et la clé API Claude ; garder la ligne `COMPOSE_FILE=docker-compose.prod.yml`
   (elle fait utiliser la configuration HTTPS à toutes les commandes `docker compose` du serveur).
   Ce fichier reste **uniquement sur le serveur** ; `git pull` ne le touche jamais.

### 2. Mettre en ligne

**Première fois**, directement sur le serveur :

```bash
cd /var/www/mycourse-ce && docker compose up -d --build
```

Au premier lancement, la construction de l'image prend quelques minutes, Caddy obtient le certificat HTTPS
(quelques secondes) et l'API crée les tables (`pe_…`).

### 3. Après la première mise en ligne

1. Ouvrir `https://212-227-213-85.sslip.io` → « Je suis un parent » → « Créer un compte ».
2. Créer les comptes des enfants.
3. **Fermer les inscriptions** : ouvrir `https://212-227-213-85.sslip.io/admin` (mot de passe `ADMIN_PASSWORD` du `.env`)
   et décocher « Autoriser la création de nouveaux comptes parent ».

### Espace admin (`/admin`)

Il faut d'abord mettre `ADMIN_PASSWORD=…` dans `/var/www/mycourse-ce/.env`, puis `docker compose up -d`.
Depuis `/admin`, on peut :
- ouvrir ou fermer la création de comptes parent ;
- changer l'e-mail ou le mot de passe d'un parent (un nouveau mot de passe déconnecte ses appareils) ;
- créer un compte parent (même quand les inscriptions sont fermées) et le supprimer ;
- associer les mêmes enfants à deux parents (père et mère) : chacun les voit et les gère depuis son compte.

### Mettre à jour le site

Depuis ton ordinateur, à la racine du projet :

```bash
git add … && git commit -m "…" && git push
./deploy-docker.sh
```

Le script se connecte au serveur, fait `git pull` dans `/var/www/mycourse-ce`, puis
`docker compose -f docker-compose.prod.yml up -d --build`. Il prévient s'il reste des modifications non commitées
ou non poussées (elles ne seraient pas déployées). Serveur, dossier et branche se changent avec
`VPS=… VPS_DIR=… BRANCH=… ./deploy-docker.sh`.

Sans le script, sur le serveur : `cd /var/www/mycourse-ce && git pull && docker compose up -d --build`.

La base est dans le volume Docker `db-data` : comptes, semaines et progression sont conservés.

### Commandes utiles (sur le serveur, dans `/var/www/mycourse-ce`)

| Besoin | Commande |
|---|---|
| état des conteneurs | `docker compose ps` |
| version déployée | `git log -1 --oneline` |
| journaux de l'API | `docker compose logs -f app` |
| journaux HTTPS | `docker compose logs -f caddy` |
| redémarrer | `docker compose restart` |
| sauvegarder la base | `docker compose exec db sh -c 'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" pe' > sauvegarde-$(date +%F).sql` |
| restaurer une sauvegarde | `docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" pe' < sauvegarde.sql` |

Attention : `docker compose down -v` **efface la base** (le `-v` supprime les volumes).

### En cas de problème

| Problème | Solution |
|---|---|
| `Renseigne DB_PASSWORD dans .env` (ou `DOMAIN`…) | sur le serveur : `.env` incomplet ou sans `COMPOSE_FILE=docker-compose.prod.yml`. En local : ne pas mettre `COMPOSE_FILE` dans `.env` |
| `Crée /var/www/mycourse-ce/.env…` | créer le `.env` (étape 1.4) |
| `Clone d'abord le projet…` | cloner le dépôt (étape 1.3) |
| `git pull` refusé (`Not possible to fast-forward`, fichiers modifiés) | ne pas modifier le code sur le serveur ; voir `git status`, puis `git checkout -- .` pour annuler les changements locaux |
| `Permission denied (publickey)` au `git pull` | le serveur n'a pas accès au dépôt GitHub : ajouter sa clé (`cat ~/.ssh/id_ed25519.pub`) en *Deploy key* |
| la modification n'apparaît pas | elle n'a pas été poussée : `git push`, puis relancer `./deploy-docker.sh` |
| le site ne répond pas | ports 80/443 du pare-feu IONOS ; `docker compose ps` ; un Apache/nginx déjà présent ? |
| pas de certificat HTTPS | `docker compose logs caddy` ; le port 80 doit être ouvert pour Let's Encrypt |
| erreur 500 sur `/api/index.php` | `docker compose logs app` |
| « L’envoi d’e-mails n’est pas encore configuré » | remplir les lignes `SMTP_…` et `MAIL_FROM` dans `.env` (voir `.env.example`), puis `docker compose up -d` |
| « L’e-mail n’a pas pu être envoyé » | `docker compose logs app` donne la raison ; avec Gmail, il faut un mot de passe d'application, sans les espaces |
| « La création par IA n'est pas encore configurée » | remplir `ANTHROPIC_API_KEY` dans `.env`, puis `docker compose up -d` |
