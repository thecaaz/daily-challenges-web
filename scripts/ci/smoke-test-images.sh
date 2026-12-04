#!/usr/bin/env bash
# Starts the backend and frontend images the way docker-compose does and checks what only a running
# nginx can show: the config loads, the app and API are reachable through the proxy, text responses
# are gzip-compressed for clients that accept it, the cache headers are unchanged and the security
# headers are sent.
#
# Usage: scripts/ci/smoke-test-images.sh <backend-image> <frontend-image>
set -euo pipefail

BACKEND_IMAGE=$1
FRONTEND_IMAGE=$2
NETWORK=smoke-$$
BASE_URL=http://127.0.0.1:8080
FAILURES=0

cleanup() {
  if (( FAILURES > 0 )); then
    docker logs smoke-backend-$$ 2>&1 | tail -40 || true
    docker logs smoke-frontend-$$ 2>&1 | tail -40 || true
  fi
  docker rm -f smoke-backend-$$ smoke-frontend-$$ >/dev/null 2>&1 || true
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
docker run -d --name smoke-backend-$$ --network "$NETWORK" --network-alias backend \
  -e ASPNETCORE_ENVIRONMENT=Production -e SQLITE_PATH=/data/app.db \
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
expect "index.html has a strict script policy" "^content-security-policy: default-src 'self'; script-src 'self';" "$BASE_URL/"
expect "the app may not be framed" "^content-security-policy: .*frame-ancestors 'none'" "$BASE_URL/"
expect "API responses carry the security headers too" '^content-security-policy:' "$BASE_URL/api/achievements"
expect "HSTS is sent" '^strict-transport-security: max-age=' "$BASE_URL/"
expect "the theme script is a file, not inline" '^HTTP/[0-9.]+ 200' "$BASE_URL/theme-init.js"

if (( FAILURES > 0 )); then
  echo "$FAILURES smoke check(s) failed"
  exit 1
fi
echo "All smoke checks passed"
