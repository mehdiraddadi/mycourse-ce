# Déployer Premier Envol sur IONOS

Le site (React compilé) et l'API (PHP + MySQL) sont envoyés ensemble sur l'hébergement web IONOS.
L'enfant et le parent l'utilisent ensuite depuis n'importe où, sans que l'ordinateur de la maison reste allumé.

## Ce qu'il faut

- **Un hébergement web IONOS** avec PHP 8.2 ou plus, MySQL et un **accès SSH**.
  `deploy.sh` envoie les fichiers avec `rsync`, qui demande SSH, pas seulement SFTP.
- **Un domaine ou sous-domaine**, par exemple `envol.mondomaine.fr`.
- **Sur ton ordinateur** : Node.js + npm, Composer, `rsync` et `ssh`.
- **Une clé API Claude** (https://console.anthropic.com → API keys).

## 1. Préparer IONOS (une seule fois)

1. **Base de données** : IONOS → Hébergement → Bases de données → *Créer une base MySQL*.
   Note l'hôte (`dbXXXXXXXX.hosting-data.io`), le nom de la base (`dbsXXXXXXXX`), l'utilisateur (`dbuXXXXXXXX`) et le mot de passe.
   Les tables (préfixe `pe_`) sont créées automatiquement au premier appel.
2. **Version de PHP** : IONOS → Hébergement → PHP → choisis **8.2 ou plus** pour le dossier du site.
3. **Dossier et (sous-)domaine** : IONOS → Domaines → relie le (sous-)domaine à un dossier de l'hébergement,
   par exemple `premier-envol`. Active le **certificat SSL** (HTTPS).
4. **Accès SSH** : IONOS → Hébergement → SFTP & SSH. Note :
   - l'hôte, par exemple `access123456789.webspace-data.io` ;
   - l'utilisateur, par exemple `u12345678` ;
   - le mot de passe, demandé à chaque envoi.

## 2. Configurer le projet (une seule fois)

### Configuration de l'API en ligne

```bash
cp server/api/config.example.php server/config.ionos.php
```

Remplis `server/config.ionos.php` :

```php
return [
    'db_host' => 'dbXXXXXXXX.hosting-data.io',
    'db_port' => 3306,
    'db_name' => 'dbsXXXXXXXX',
    'db_user' => 'dbuXXXXXXXX',
    'db_pass' => 'mot de passe de la base',
    'anthropic_api_key' => 'sk-ant-...',
    'signup_open' => true,
];
```

Ce fichier contient des mots de passe. Ne le partage pas et ne le mets pas dans un dépôt Git.
Pendant l'envoi, il est copié en ligne sous `api/config.php`, et le `.htaccess` empêche les visiteurs de l'ouvrir.

### Accès SSH

Remplis les trois variables en haut de `deploy.sh` :

```bash
IONOS_HOST="${IONOS_HOST:-access123456789.webspace-data.io}"
IONOS_USER="${IONOS_USER:-u12345678}"
IONOS_DIR="${IONOS_DIR:-premier-envol}"
```

Tu peux aussi les donner au lancement, sans modifier le fichier :

```bash
IONOS_HOST=access123456789.webspace-data.io IONOS_USER=u12345678 IONOS_DIR=premier-envol ./deploy.sh
```

## 3. Mettre en ligne

```bash
./deploy.sh
```

Le script :

1. construit le site (`npm run build` → `dist/`) ;
2. installe les bibliothèques PHP sans les outils de développement (`composer install --no-dev`) ;
3. copie l'API dans `dist/api/`, avec `server/config.ionos.php` renommé en `config.php` ;
4. copie `server/vendor` dans `dist/vendor/` et en bloque l'accès depuis le web ;
5. envoie `dist/` dans le dossier IONOS avec `rsync --delete` : les fichiers en trop sur le serveur sont supprimés.

Le mot de passe SSH est demandé pendant l'envoi.

## 4. Après la première mise en ligne

1. Ouvre `https://envol.mondomaine.fr` → « Je suis un parent » → « Créer un compte ».
2. Crée les comptes des enfants.
3. **Ferme les inscriptions** pour que personne d'autre ne puisse créer de compte :
   mets un `'admin_password'` dans `server/config.ionos.php`, relance `./deploy.sh`, puis ouvre `/admin`
   et décoche « Autoriser la création de nouveaux comptes parent ».

## Mettre à jour le site

Après une modification du code, relance simplement :

```bash
./deploy.sh
```

Les comptes, les semaines et la progression sont dans la base MySQL IONOS : ils ne sont pas touchés par un nouvel envoi.

## En cas de problème

| Problème | Solution |
|---|---|
| `Renseigne IONOS_HOST, IONOS_USER et IONOS_DIR…` | remplir les trois variables (étape 2) |
| `Crée server/config.ionos.php…` | copier et remplir `config.example.php` (étape 2) |
| `rsync: command not found` ou connexion refusée | installer `rsync` ; vérifier que l'accès SSH est actif dans IONOS |
| page blanche ou erreur 500 sur `/api/index.php` | vérifier la version de PHP (8.2+) dans IONOS, puis les identifiants MySQL dans `config.ionos.php` |
| « erreur de connexion à la base » | l'hôte MySQL IONOS n'est joignable que depuis l'hébergement : c'est normal qu'il ne marche pas depuis la maison |
| la préparation d'une semaine s'arrête avant la fin | la génération par Claude prend 1 à 3 minutes : augmenter `max_execution_time` dans les réglages PHP d'IONOS si possible |
