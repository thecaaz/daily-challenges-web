# Performance and regression scripts

Measure the API against a real database and prove that a change does not alter any response.
They need Node 22+ and the .NET SDK, and work only with a backend started in the Development
environment (they sign requests with the dev-only JWT key).

```bash
# Measure the current working tree (builds Release, starts it on a fresh prepared copy of the database)
scripts/perf/run.sh src/backend/app.db /tmp/perf/before

# ...change code, then measure again
scripts/perf/run.sh src/backend/app.db /tmp/perf/after

# Every GET response must be identical
node scripts/perf/compare-snapshots.mjs /tmp/perf/before/snapshot.json /tmp/perf/after/snapshot.json
```

| Script | What it does |
|---|---|
| `prepare-db.mjs` | Copies a database and moves its dates forward so its newest scoring day is today. The source is never opened by SQLite. |
| `snapshot.mjs` | Records about 1,500 GET responses (player, admin, anonymous) with signed-URL query strings masked; images as status, type, size and SHA-256. |
| `compare-snapshots.mjs` | Diffs two snapshots; exits 1 on any difference. |
| `bench.mjs` | Sequential p50/p95 and throughput at 8 concurrent clients per endpoint, plus the image weight of the busiest game's list page (first and repeat visit, honouring cache headers). |
| `run.sh` | All of the above for the current working tree, plus the database size after startup. |

The frontend has its own budget check for the JavaScript a first visit downloads: `cd src/frontend && npm run build && npm run size`.
