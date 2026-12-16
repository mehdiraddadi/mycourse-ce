#!/usr/bin/env bash
# Met à jour le site sur le VPS IONOS : git pull dans le clone du serveur, puis (re)construit et relance les conteneurs.
# Utilisation : ./deploy-docker.sh   (serveur, dossier et branche modifiables : VPS=root@IP VPS_DIR=/chemin BRANCH=master ./deploy-docker.sh)
# Prérequis : le projet est cloné sur le serveur dans VPS_DIR, et VPS_DIR/.env existe (voir .env.example et README-DOCKER.md).
# Le serveur récupère le code depuis GitHub : commit et push tes modifications avant de lancer ce script.
set -euo pipefail
cd "$(dirname "$0")"

VPS="${VPS:-root@212.227.213.85}"
VPS_DIR="${VPS_DIR:-/var/www/mycourse-ce}"
BRANCH="${BRANCH:-master}"

# Le serveur ne voit que ce qui est poussé sur GitHub : prévenir s'il reste des modifications locales.
if [[ -n "$(git status --porcelain)" ]]; then
  echo "⚠️  Modifications non commitées (elles ne seront pas déployées) :" >&2
  git status --short >&2
fi
git fetch --quiet origin "$BRANCH"
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse "origin/$BRANCH")" ]]; then
  echo "⚠️  La branche locale diffère de origin/$BRANCH : fais « git push » si tu veux déployer tes derniers commits." >&2
fi

ssh "$VPS" "set -e
  command -v docker >/dev/null || { echo 'Docker n est pas installé sur le serveur : curl -fsSL https://get.docker.com | sh' >&2; exit 1; }
  cd '$VPS_DIR' 2>/dev/null || { echo 'Clone d abord le projet dans $VPS_DIR (git clone … $VPS_DIR)' >&2; exit 1; }
  test -f .env || { echo 'Crée $VPS_DIR/.env à partir de .env.example' >&2; exit 1; }
  git fetch origin '$BRANCH'
  git checkout '$BRANCH'
  git pull --ff-only origin '$BRANCH'
  echo \"Version déployée : \$(git log -1 --format='%h %s')\"
  docker compose -f docker-compose.prod.yml up -d --build --remove-orphans
  docker image prune -f >/dev/null
  docker compose -f docker-compose.prod.yml ps"
echo "✅ Site mis en ligne."
