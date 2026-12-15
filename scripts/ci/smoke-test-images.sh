#!/usr/bin/env bash
# Starts Postgres and the backend and frontend images the way docker-compose does and checks what only a running
# nginx can show: the config loads, the app and API are reachable through the proxy, text responses
# are gzip-compressed for clients that accept it, and the cache headers are unchanged.
#
# Usage: scripts/ci/smoke-test-images.sh <backend-image> <frontend-image>
set -euo pipefail

BACKEND_IMAGE=$1
FRONTEND_IMAGE=$2
POSTGRES_IMAGE=postgres:18.7-alpine
POSTGRES_PASSWORD=$(openssl rand -hex 24)
NETWORK=smoke-$$
BASE_URL=http://127.0.0.1:8080
FAILURES=0

cleanup() {
  if (( FAILURES > 0 )); then
    docker logs smoke-postgres-$$ 2>&1 | tail -20 || true
    docker logs smoke-backend-$$ 2>&1 | tail -40 || true
    docker logs smoke-frontend-$$ 2>&1 | tail -40 || true
  fi
  docker rm -f smoke-postgres-$$ smoke-backend-$$ smoke-frontend-$$ >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Captured before matching: piping straight into `grep -q` would break the pipe on an early match,
# which pipefail then reports as a failure.
headers_of() {
  local headers
  headers=$(curl -s -o /dev/null -D - "$@")
  printf '%s\n' "${headers//$'\r'/}"
}

has_header() {
  local pattern=$1 headers; shift
  headers=$(headers_of "$@")
  grep -qiE "$pattern" <<< "$headers"
}

expect() {
  local description=$1 pattern=$2; shift 2
  if has_header "$pattern" "$@"; then
    echo "ok   - $description"
  else
    echo "FAIL - $description"
    FAILURES=$((FAILURES + 1))
  fi
}

expect_not() {
  local description=$1 pattern=$2; shift 2
  if has_header "$pattern" "$@"; then
    echo "FAIL - $description"
    FAILURES=$((FAILURES + 1))
  else
    echo "ok   - $description"
  fi
}

docker network create "$NETWORK" >/dev/null
docker run -d --name smoke-postgres-$$ --network "$NETWORK" --network-alias postgres \
  -e POSTGRES_USER=dailychallenges -e POSTGRES_DB=dailychallenges -e POSTGRES_PASSWORD="$POSTGRES_PASSWORD" \
  "$POSTGRES_IMAGE" >/dev/null
for _ in $(seq 1 30); do
  docker exec smoke-postgres-$$ pg_isready -q -h 127.0.0.1 -U dailychallenges -d dailychallenges && break
  sleep 1
done

docker run -d --name smoke-backend-$$ --network "$NETWORK" --network-alias backend \
  -e ASPNETCORE_ENVIRONMENT=Production \
  -e ConnectionStrings__Default="Host=postgres;Database=dailychallenges;Username=dailychallenges;Password=$POSTGRES_PASSWORD" \
  -e Jwt__Key="$(openssl rand -base64 48)" "$BACKEND_IMAGE" >/dev/null
docker run -d --name smoke-frontend-$$ --network "$NETWORK" -p 8080:8080 -e BACKEND_URL= "$FRONTEND_IMAGE" >/dev/null

for _ in $(seq 1 60); do
  curl -sf -o /dev/null "$BASE_URL/api/achievements" && break
  sleep 1
done

INDEX_HTML=$(curl -sf "$BASE_URL/")
ENTRY_SCRIPT=$(grep -m1 -oE '/assets/index-[^"]+\.js' <<< "$INDEX_HTML")
GZIP=(-H 'Accept-Encoding: gzip')

expect "index.html is revalidated" '^cache-control: no-cache' "$BASE_URL/"
expect "app bundle is gzip-compressed" '^content-encoding: gzip' "${GZIP[@]}" "$BASE_URL$ENTRY_SCRIPT"
expect "app bundle stays cached for a year" '^cache-control: public, max-age=31536000, immutable' "${GZIP[@]}" "$BASE_URL$ENTRY_SCRIPT"
expect "app bundle varies by Accept-Encoding" '^vary: accept-encoding' "${GZIP[@]}" "$BASE_URL$ENTRY_SCRIPT"
expect_not "clients without gzip get it uncompressed" '^content-encoding' "$BASE_URL$ENTRY_SCRIPT"
expect "API JSON is gzip-compressed through the proxy" '^content-encoding: gzip' "${GZIP[@]}" "$BASE_URL/api/achievements"
expect "API answers through the proxy" '^HTTP/[0-9.]+ 200' "$BASE_URL/api/achievements"

if (( FAILURES > 0 )); then
  echo "$FAILURES smoke check(s) failed"
  exit 1
fi
echo "All smoke checks passed"
