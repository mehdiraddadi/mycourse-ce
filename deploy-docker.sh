#!/usr/bin/env bash
# Envoie le projet sur le VPS IONOS et (re)lance les conteneurs Docker.
# Utilisation : ./deploy-docker.sh   (serveur et dossier modifiables : VPS=root@IP VPS_DIR=/chemin ./deploy-docker.sh)
# Le fichier .env doit déjà exister sur le serveur (voir .env.example et README-DOCKER.md).
set -euo pipefail
cd "$(dirname "$0")"

VPS="${VPS:-root@212.227.213.85}"
VPS_DIR="${VPS_DIR:-/var/www/premier-envol}"

if [[ -z "$VPS" ]]; then
  echo "Indique le serveur : VPS=root@IP_DU_VPS ./deploy-docker.sh" >&2
  exit 1
fi

ssh "$VPS" "command -v docker >/dev/null || { echo 'Docker n est pas installé sur le serveur : curl -fsSL https://get.docker.com | sh' >&2; exit 1; }; mkdir -p '$VPS_DIR'"
rsync -rtvz --delete \
  --exclude node_modules --exclude dist --exclude images --exclude .idea --exclude .git \
  --exclude server/vendor --exclude server/api/config.php --exclude server/config.ionos.php \
  --exclude .env \
  ./ "$VPS:$VPS_DIR/"

ssh "$VPS" "cd '$VPS_DIR' && test -f .env || { echo 'Crée $VPS_DIR/.env à partir de .env.example' >&2; exit 1; }
  docker compose -f docker-compose.prod.yml up -d --build --remove-orphans && docker image prune -f >/dev/null && docker compose -f docker-compose.prod.yml ps"
echo "✅ Site mis en ligne."
