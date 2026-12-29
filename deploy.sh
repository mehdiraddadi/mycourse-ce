#!/usr/bin/env bash
# Met le site et son API en ligne sur l'hébergement IONOS (SFTP/SSH).
# Utilisation : ./deploy.sh   (le mot de passe SFTP est demandé au moment de l'envoi)
set -euo pipefail
cd "$(dirname "$0")"

# À remplir une fois (IONOS > Hébergement > SFTP & SSH).
IONOS_HOST="${IONOS_HOST:-}"   # ex. access123456789.webspace-data.io
IONOS_USER="${IONOS_USER:-}"   # ex. u12345678
IONOS_DIR="${IONOS_DIR:-}"     # dossier relié au sous-domaine, ex. premier-envol

if [[ -z "$IONOS_HOST" || -z "$IONOS_USER" || -z "$IONOS_DIR" ]]; then
  echo "Renseigne IONOS_HOST, IONOS_USER et IONOS_DIR en haut de deploy.sh" >&2
  exit 1
fi
if [[ ! -f server/config.ionos.php ]]; then
  echo "Crée server/config.ionos.php à partir de server/api/config.example.php (base MySQL IONOS)." >&2
  exit 1
fi

npm run build
(cd server && composer install --no-dev --optimize-autoloader)
mkdir -p dist/api
cp server/api/index.php server/api/lib.php server/api/mail.php server/api/quota.php server/api/generate.php server/api/catalogue.php server/api/themes.php server/api/admin.php server/api/programme.php server/api/programme_admin.php server/api/programme_ce2.php server/api/programme_cm1.php server/api/programme_cm2.php server/api/.htaccess dist/api/
cp server/config.ionos.php dist/api/config.php
cp -r server/vendor dist/vendor
echo "Require all denied" > dist/vendor/.htaccess
rsync -rtvz --delete -e "ssh -o StrictHostKeyChecking=accept-new" dist/ "$IONOS_USER@$IONOS_HOST:$IONOS_DIR/"
echo "✅ Site mis en ligne."
