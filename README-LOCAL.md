# Lancer Premier Envol en local (à la maison)

Le site tourne sur cet ordinateur. La tablette de l'enfant s'y connecte par le Wi-Fi de la maison.

## Ce qu'il faut installer (une seule fois)

| Outil | Pour quoi | Vérifier |
|---|---|---|
| Node.js 20 ou plus + npm | le site (React + Vite) | `node -v` |
| PHP 8.2 ou plus (avec `pdo_mysql`, `curl`, `mbstring`) | l'API | `php -v` |
| Composer | les bibliothèques PHP (SDK Claude) | `composer -V` |
| Docker | la base de données MariaDB | `docker ps` |

## Première installation

```bash
npm install                      # bibliothèques du site
(cd server && composer install)  # bibliothèques PHP (fait aussi automatiquement au premier lancement)
```

Configuration de l'API : `server/api/config.php`. Elle est déjà prête pour la base locale :

```php
'db_host' => '127.0.0.1',
'db_port' => 3407,
'db_name' => 'pe',
'db_user' => 'pe',
'db_pass' => 'pepass',
'anthropic_api_key' => 'sk-ant-...',   // à remplir
'signup_open' => true,
```

La **clé API Claude** sert à préparer les semaines à partir des photos des fiches et à rédiger les cours et examens.
Crée-la sur https://console.anthropic.com (API keys) et colle-la dans `anthropic_api_key`.
Sans clé, le site marche, mais rien ne peut être généré.

## Lancer le site

```bash
npm run dev
```

Cette seule commande lance, dans l'ordre :

1. **la base de données** : conteneur Docker `premier-envol-db`, port `127.0.0.1:3407` ;
2. **l'API PHP** : `127.0.0.1:8000`, journal dans `/tmp/premier-envol-php.log` ;
3. **le site** : port `5173`, visible sur le Wi-Fi.

Elle affiche ensuite les adresses à ouvrir :

```
👉 Sur cet ordinateur : http://localhost:5173
👉 Sur la tablette (même Wi-Fi) : http://192.168.1.25:5173
```

L'adresse est la même pour l'enfant et pour le parent : l'écran d'accueil propose « Je suis un enfant » ou « Je suis un parent ».
L'adresse IP peut changer (redémarrage de la box) : relis celle qu'affiche `npm run dev`.

**Ctrl+C** arrête le site et l'API. La base de données continue de tourner en arrière-plan.
Elle redémarre toute seule avec l'ordinateur.

## Première utilisation

1. Ouvre le site → « Je suis un parent » → « Créer un compte ».
2. Dans l'espace parent, crée le compte de chaque enfant (l'identifiant est créé automatiquement, tu choisis le mot de passe).
3. Sur la tablette, l'enfant choisit « Je suis un enfant » et se connecte.

## Autres commandes

| Commande | Rôle |
|---|---|
| `npm run dev:site` | lance seulement le site (l'API doit déjà tourner) |
| `npm run build` | construit le site dans `dist/` |
| `docker stop premier-envol-db` | arrête la base de données |
| `docker start premier-envol-db` | redémarre la base de données |

Les comptes et la progression sont gardés dans le volume Docker `premier-envol-db`, même après un redémarrage.
Ne lance pas `docker volume rm premier-envol-db` : toutes les données seraient effacées.

## En cas de problème

| Message | Cause | Solution |
|---|---|---|
| `http proxy error: /api/index.php … ECONNREFUSED 127.0.0.1:8000` | l'API PHP ne tourne pas (site lancé avec `vite` ou `npm run dev:site` seul) | lancer `npm run dev` |
| `Port 5173 is already in use` | le site tourne déjà dans un autre terminal | fermer l'autre terminal, ou utiliser l'adresse déjà ouverte |
| erreur de l'API, page vide après connexion | voir le journal | `tail -50 /tmp/premier-envol-php.log` |
| `Cannot connect to the Docker daemon` | Docker n'est pas démarré | `sudo systemctl start docker` |
| la tablette n'ouvre pas la page | pas sur le même Wi-Fi, ou pare-feu | vérifier le Wi-Fi ; `sudo ufw allow 5173/tcp` si le pare-feu est actif |
