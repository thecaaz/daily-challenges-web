#!/usr/bin/env bash
# Practice run of the move from SQLite (1.x) to Postgres (2.x), on a copy of a production backup, in throwaway
# containers on their own network. Nothing of the running stacks is touched.
#
#   1. Before the downtime: the old backend runs on the copy, a practice user registers, every API answer is
#      recorded (as every user). Postgres is already running, the images are already there.
#   2. Downtime (timed): stop the old backend, dbmove copy (with verify), start the new backend until it is ready.
#   3. After: the same requests against the new backend, compared with the old answers; then login in other case,
#      registration and a submission.
#
# Usage: tools/DbMove/practice/run.sh [backup.tar.gz | app.db]
#   Default: the newest ~/Backups/dailychallenges/dailychallenges-*.tar.gz.
#   OLD_IMAGE      the release production runs (default caaz/daily-challenge-web-backend:1.32.0)
#   NEW_IMAGE      default: built from this checkout
#   DBMOVE_IMAGE   default: built from this checkout
#   WORK_ROOT      where each run gets its folder (default ~/dbmove-practice; snap Docker sees only non-hidden
#                  folders in $HOME)
#
# Passed when it ends with "PASSED": copy verified, every answer identical, all checks ok. Exit code 0, else 1.
# The run folder keeps old.json, new.json and differences.txt (they contain production data); the database copy
# is deleted at the end.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../.." && pwd)
API=(python3 -I "$HERE/api.py")

OLD_IMAGE=${OLD_IMAGE:-caaz/daily-challenge-web-backend:1.32.0}
NEW_IMAGE=${NEW_IMAGE:-}
DBMOVE_IMAGE=${DBMOVE_IMAGE:-}
POSTGRES_IMAGE=postgres:18.7-alpine
SOURCE=${1:-$(ls -t "$HOME"/Backups/dailychallenges/dailychallenges-*.tar.gz 2>/dev/null | head -1)}
WORK=${WORK_ROOT:-$HOME/dbmove-practice}/$(date +%Y-%m-%d_%H%M%S)
NAME=dbmove-practice-$$
READY_TIMEOUT_SECONDS=120

PG_PASSWORD=$(python3 -I -c 'import secrets; print(secrets.token_hex(24))')
export PRACTICE_JWT_KEY=$(python3 -I -c 'import secrets; print(secrets.token_urlsafe(48))')
CONNECTION="Host=$NAME-postgres;Database=dailychallenges;Username=dailychallenges;Password=$PG_PASSWORD"

say() { printf '\n== %s\n' "$*"; }
now() { date +%s.%N; }
seconds_since() { python3 -I -c "import sys; print(f'{float(sys.argv[2]) - float(sys.argv[1]):.1f}')" "$1" "$(now)"; }

cleanup() {
  docker rm -f "$NAME-old" "$NAME-new" "$NAME-postgres" >/dev/null 2>&1 || true
  docker volume rm "$NAME-pgdata" >/dev/null 2>&1 || true
  docker network rm "$NAME" >/dev/null 2>&1 || true
  rm -rf "$WORK/data"
}
trap cleanup EXIT

# Waits until the backend answers /api/health/ready; prints its log and fails if it stops or takes too long.
wait_ready() {
  local container=$1 url=$2
  for _ in $(seq 1 $((READY_TIMEOUT_SECONDS * 4))); do
    curl -sf -o /dev/null "$url/api/health/ready" && return 0
    if [[ $(docker inspect -f '{{.State.Running}}' "$container") != true ]]; then break; fi
    sleep 0.25
  done
  echo "$container did not get ready:" >&2
  docker logs --tail 40 "$container" >&2
  return 1
}

url_of() { echo "http://$(docker port "$1" 5000/tcp | head -1)"; }

start_backend() {
  local container=$1 image=$2; shift 2
  docker run -d --name "$container" --network "$NAME" -p 127.0.0.1::5000 \
    -e ASPNETCORE_ENVIRONMENT=Production -e Jwt__Key="$PRACTICE_JWT_KEY" "$@" "$image" >/dev/null
}

say "Preparing (not part of the downtime)"
[[ -f $SOURCE ]] || { echo "No backup found; pass a backup .tar.gz or an app.db." >&2; exit 2; }
echo "  source: $SOURCE"
echo "  run folder: $WORK"
mkdir -p "$WORK/data"
if [[ $SOURCE == *.tar.gz ]]; then
  tar -xzf "$SOURCE" -C "$WORK/data" --strip-components=1 db/app.db
else
  cp "$SOURCE" "$WORK/data/app.db"
fi
chmod 777 "$WORK/data" && chmod 666 "$WORK/data/app.db"

docker pull -q "$OLD_IMAGE" >/dev/null
docker pull -q "$POSTGRES_IMAGE" >/dev/null
if [[ -z $NEW_IMAGE ]]; then
  NEW_IMAGE=dailychallenges-backend:practice
  docker build -q -f "$REPO/src/backend/Dockerfile" -t "$NEW_IMAGE" "$REPO" >/dev/null
fi
if [[ -z $DBMOVE_IMAGE ]]; then
  DBMOVE_IMAGE=dailychallenges-dbmove:practice
  docker build -q -f "$REPO/tools/DbMove/Dockerfile" -t "$DBMOVE_IMAGE" "$REPO" >/dev/null
fi
echo "  old: $OLD_IMAGE, new: $NEW_IMAGE, dbmove: $DBMOVE_IMAGE"

docker network create "$NAME" >/dev/null
docker run -d --name "$NAME-postgres" --network "$NAME" -v "$NAME-pgdata:/var/lib/postgresql" \
  -e POSTGRES_USER=dailychallenges -e POSTGRES_DB=dailychallenges -e POSTGRES_PASSWORD="$PG_PASSWORD" \
  "$POSTGRES_IMAGE" >/dev/null
start_backend "$NAME-old" "$OLD_IMAGE" -e SQLITE_PATH=/data/app.db -v "$WORK/data:/data"
OLD_URL=$(url_of "$NAME-old")
wait_ready "$NAME-old" "$OLD_URL"
until docker exec "$NAME-postgres" pg_isready -q -h 127.0.0.1 -U dailychallenges; do sleep 0.25; done

say "Old backend (SQLite): recording the answers"
"${API[@]}" practice-user "$WORK" "$OLD_URL"
"${API[@]}" targets "$WORK" "$WORK/data/app.db"
"${API[@]}" capture "$WORK" "$OLD_URL" old

say "Downtime"
DOWN=$(now)
docker stop -t 30 "$NAME-old" >/dev/null
echo "  old backend stopped after $(seconds_since "$DOWN") s"
STEP=$(now)
docker run --rm --network "$NAME" -v "$WORK/data:/seed:ro" -e ConnectionStrings__Default="$CONNECTION" \
  "$DBMOVE_IMAGE" copy /seed/app.db 2>&1 | sed 's/^/  | /' || { echo "FAILED: dbmove did not copy and verify"; exit 1; }
echo "  copied and verified after $(seconds_since "$STEP") s"
STEP=$(now)
start_backend "$NAME-new" "$NEW_IMAGE" -e ConnectionStrings__Default="$CONNECTION"
NEW_URL=$(url_of "$NAME-new")
wait_ready "$NAME-new" "$NEW_URL"
echo "  new backend ready after $(seconds_since "$STEP") s"
DOWNTIME=$(seconds_since "$DOWN")
echo "  downtime: $DOWNTIME s"

say "New backend (Postgres): the same requests"
"${API[@]}" capture "$WORK" "$NEW_URL" new

say "Comparing the answers"
COMPARED=ok
"${API[@]}" compare "$WORK" || COMPARED=failed

say "Checks on the new backend"
CHECKED=ok
"${API[@]}" checks "$WORK" "$NEW_URL" "$REPO/loadtest/fixtures/screenshot.webp" "$REPO/loadtest/fixtures/thumbnail.webp" \
  || CHECKED=failed

ERRORS=$(docker logs "$NAME-new" 2>&1 | grep -cE '^(fail|crit):|"LogLevel":"(Error|Critical)"' || true)
echo "  errors in the new backend's log: $ERRORS"

say "Result"
echo "  copy and verify: ok (dbmove stops the run otherwise)"
echo "  answers identical: $COMPARED"
echo "  checks: $CHECKED"
echo "  downtime: $DOWNTIME s"
echo "  details: $WORK"
if [[ $COMPARED == ok && $CHECKED == ok && $ERRORS == 0 ]]; then
  echo "PASSED"
else
  echo "FAILED"
  exit 1
fi
