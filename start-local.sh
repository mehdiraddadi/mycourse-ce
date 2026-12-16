#!/usr/bin/env bash
# Lance Premier Envol sur cet ordinateur : base de données (Docker), API PHP et site.
# La tablette de l'enfant s'y connecte par le Wi-Fi de la maison.
set -euo pipefail
cd "$(dirname "$0")"

# 0. Bibliothèques PHP (SDK Claude), la première fois.
[[ -d server/vendor ]] || (cd server && composer install --no-dev)

# 1. Base MySQL (les données sont gardées dans le volume Docker « premier-envol-db »).
if ! docker ps --format '{{.Names}}' | grep -qx premier-envol-db; then
  if docker ps -a --format '{{.Names}}' | grep -qx premier-envol-db; then
    docker start premier-envol-db >/dev/null
  else
    docker run -d --name premier-envol-db --restart unless-stopped \
      -e MARIADB_ROOT_PASSWORD=premier-envol-root -e MARIADB_DATABASE=pe \
      -e MARIADB_USER=pe -e MARIADB_PASSWORD=pepass \
      -v premier-envol-db:/var/lib/mysql -p 127.0.0.1:3407:3306 mariadb:11 >/dev/null
  fi
  echo "⏳ Démarrage de la base de données…"
  until docker exec premier-envol-db mariadb -upe -ppepass -e 'SELECT 1' pe >/dev/null 2>&1; do sleep 1; done
fi
echo "✅ Base de données prête"

# 2. API PHP (accessible seulement depuis cet ordinateur ; le site lui transmet les appels).
if ss -ltn | grep -q '127.0.0.1:8000 '; then
  PHP_PID=""
  echo "✅ API déjà lancée"
else
  # Plusieurs « workers » : la préparation d'une semaine par l'IA (1 à 3 minutes) ne bloque pas la tablette.
  PHP_CLI_SERVER_WORKERS=4 php -d max_execution_time=900 -d memory_limit=512M -d post_max_size=64M \
    -S 127.0.0.1:8000 -t server > /tmp/premier-envol-php.log 2>&1 &
  PHP_PID=$!
  trap 'kill $PHP_PID 2>/dev/null' EXIT
  echo "✅ API lancée"
fi

# 3. Site, visible sur le Wi-Fi de la maison.
PORT="${PORT:-5173}"
IP=$(hostname -I | awk '{print $1}')
echo ""
echo "👉 Sur cet ordinateur : http://localhost:$PORT"
echo "👉 Sur la tablette (même Wi-Fi) : http://$IP:$PORT"
echo "   (Ctrl+C pour arrêter)"
echo ""
if ss -ltn | grep -q ":$PORT "; then
  echo "✅ Le site tourne déjà (npm run dev)."
  [[ -n "$PHP_PID" ]] && wait "$PHP_PID"
else
  npx vite --host --port "$PORT" --strictPort
fi
