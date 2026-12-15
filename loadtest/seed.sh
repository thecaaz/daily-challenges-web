#!/usr/bin/env bash
# Replaces the load test database with a copy of a 1.x SQLite database: a server backup archive (with db/app.db
# inside) or an app.db file. The move tool copies it into an emptied Postgres database and verifies the copy.
# The backend is stopped first, so nothing writes while the database is replaced.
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
"${compose[@]}" up --detach --wait postgres
"${compose[@]}" exec -T postgres psql --username=dailychallenges --dbname=postgres --quiet \
  --command='DROP DATABASE IF EXISTS dailychallenges WITH (FORCE)' \
  --command='CREATE DATABASE dailychallenges OWNER dailychallenges'
"${compose[@]}" run --rm --build loadtest-seed
rm loadtest/data/app.db
echo "Seeded. Start the stack: ${compose[*]} up --build --detach"
