#!/usr/bin/env bash
# Builds the backend in Release, starts it on a fresh prepared copy of a database and records a snapshot
# and a benchmark of the current working tree.
#
# Usage: scripts/perf/run.sh <source.db> <out-dir> [port]
#   <out-dir>/snapshot.json  regression baseline (compare with compare-snapshots.mjs)
#   <out-dir>/bench.json     latency, throughput and image weight
#   <out-dir>/db-size.txt    database size after startup (migrations and maintenance included)
set -euo pipefail

SOURCE_DB=$1
OUT_DIR=$2
PORT=${3:-5099}
REPO_ROOT=$(cd "$(dirname "$0")/../.." && pwd)
WORK_DIR=$(mktemp -d)
BASE_URL="http://127.0.0.1:${PORT}"

mkdir -p "$OUT_DIR"
cleanup() {
  [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" 2>/dev/null && wait "$BACKEND_PID" 2>/dev/null
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

dotnet publish "$REPO_ROOT/src/backend/DailyChallenges.csproj" -c Release -o "$WORK_DIR/app" --nologo -v quiet
node --no-warnings "$REPO_ROOT/scripts/perf/prepare-db.mjs" "$SOURCE_DB" "$WORK_DIR/app.db"

(cd "$WORK_DIR/app" && exec env SQLITE_PATH="$WORK_DIR/app.db" ASPNETCORE_ENVIRONMENT=Development \
  ASPNETCORE_URLS="$BASE_URL" Logging__LogLevel__Default=Warning \
  dotnet DailyChallenges.dll > "$OUT_DIR/backend.log" 2>&1) &
BACKEND_PID=$!

node --no-warnings --input-type=module -e "
  import { waitUntilUp } from '$REPO_ROOT/scripts/perf/lib/api.mjs'
  await waitUntilUp('$BASE_URL')"
sleep 3

du -b "$WORK_DIR"/app.db* | awk '{ total += $1 } END { print total }' > "$OUT_DIR/db-size.txt"
node --no-warnings "$REPO_ROOT/scripts/perf/snapshot.mjs" "$BASE_URL" "$OUT_DIR/snapshot.json"
node --no-warnings "$REPO_ROOT/scripts/perf/bench.mjs" "$BASE_URL" "$OUT_DIR/bench.json" | tee "$OUT_DIR/bench.md"
