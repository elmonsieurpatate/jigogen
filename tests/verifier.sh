#!/bin/sh
# Tout ce qui doit passer avant de publier : « npm run verifier ».
set -e
cd "$(dirname "$0")/.."

for f in api/*.php tests/*.php; do php -l "$f" >/dev/null; done
npm run build
npx eslint js v4 components/ui theme.js dot.js
npm test --silent
php tests/dot.php
php tests/v4-regression.php
php tests/vivants.php

# les tests de l'API, sur un MariaDB jetable démarré pour l'occasion
base=$(mktemp -d)
moi=$(id -un)
mariadb-install-db --no-defaults --user="$moi" --datadir="$base/data" >/dev/null 2>&1 </dev/null
mariadbd --no-defaults --user="$moi" --datadir="$base/data" --socket="$base/s" --skip-networking >"$base/log" 2>&1 </dev/null &
serveur=$!
trap 'kill $serveur; wait $serveur 2>/dev/null; rm -rf "$base"' EXIT
i=0; until mariadb -S "$base/s" -e 'select 1' >/dev/null 2>&1 </dev/null; do i=$((i+1)); [ $i -lt 30 ]; sleep 1; done
if [ "${GITHUB_ACTIONS:-}" = true ]; then
  if command -v google-chrome >/dev/null 2>&1; then
    export JIGO_CHROMIUM=$(command -v google-chrome)
  else
    npx playwright install chromium
  fi
  export JIGO_TEST_REEL=1
fi
GENEA_TEST_DSN="mysql:unix_socket=$base/s" GENEA_TEST_USER="$moi" php tests/droits.php
