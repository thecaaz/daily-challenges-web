#!/usr/bin/env bash
# Replaces the load test database with a copy of another one: a server backup archive (with db/app.db
# inside) or an app.db file. Stops the backend first, so it never has the old file open.
set -euo pipefail
cd "$(dirname "$0")/.."

source=${1:?usage: loadtest/seed.sh <backup .tar.gz | app.db>}
compose=(docker compose -f docker-compose.yml -f loadtest/compose.yml)

mkdir -p loadtest/data
case "$source" in
  *.tar.gz) tar xzf "$source" -O db/app.db > loadtest/data/app.db ;;
  *) cp "$source" loadtest/data/app.db ;;
esac

"${compose[@]}" stop backend
"${compose[@]}" run --rm loadtest-seed
rm loadtest/data/app.db
echo "Seeded. Start the stack: ${compose[*]} up --build --detach"
