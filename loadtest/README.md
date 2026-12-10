# Load tests

[k6](https://grafana.com/docs/k6/latest/) scripts that find how much load the backend takes before it gets too slow. They run
against the local Docker stack, never against a server: the test stack shares its machine with production.

| Script | One iteration | Default steps (per second) |
| --- | --- | --- |
| `login.js` | one login (BCrypt check) | 5, 10, 20, 30, 40, 50, 60, 80 |
| `dashboard.js` | one dashboard page view: four GETs at once | 5, 10, 20, 40, 60, 80, 100, 150 |
| `submission.js` | one submission with a 124 KB screenshot and thumbnail | 2, 5, 10, 15, 20, 30, 40 |

Each step ramps up in 10 s and holds for 50 s. k6 starts iterations at the step's rate no matter how slow the answers
get, like real users who don't wait for each other. The breaking point is the first step where p95 crosses the
limit or errors appear.

## Setup

`loadtest/compose.yml` layers over the local `docker-compose.yml`:

- The backend gets 4 CPUs, like the production server (4 vCPUs at 2.0 GHz). Local cores are faster, so local results
  are an upper bound for the server.
- The login rate limit is off (all k6 requests come from one IP).
- The backend exports metrics every 10 s instead of 60 s.
- Postgres uses its own data volume (`loadtest_postgres`), so the tests never write into the dev database.

Seed it once, with a server backup or any `app.db` of the last 1.x (SQLite) release; a fresh database has no games. The script empties the load test database and copies the SQLite data in with the move tool ([tools/DbMove](../tools/DbMove/README.md)), which also verifies the copy:

```bash
loadtest/seed.sh ~/Backups/dailychallenges/dailychallenges-<date>.tar.gz
```

Then start the stack:

```bash
docker compose -f docker-compose.yml -f loadtest/compose.yml up --build --detach
```

## Run

```bash
docker compose -f docker-compose.yml -f loadtest/compose.yml run --rm k6 run -o opentelemetry login.js
```

Watch the **Load test** dashboard in Grafana while it runs: <http://localhost:3000/d/load-test>. The top row is k6's
view (rate, p95 including waiting, requests in flight, errors). The bottom row is the backend's view (CPU, thread pool,
database time, memory).

Options, passed as `-e NAME=value` after `run`:

- `RATES=5,10,20`: the steps, in iterations per second.
- `STEP_SECONDS=60`: how long each step lasts, ramp included.
- `MAX_VUS=400`: how many requests k6 may have in flight. When all are busy, it drops iterations instead. Each VU
  takes about 1 MB, and the k6 container is limited to 1 GB, so stay well under 1,000.

## Test data

- Setup creates its users before the measured part starts, and its requests are tagged `name=setup`.
- `login.js` and `dashboard.js` share 200 users (`lt_pool_0` … `lt_pool_199`, with 3 friends each). They stay in the
  database across runs. Every day, `dashboard.js` has each of them submit to two games, so the dashboards have activity.
- `submission.js` registers new users every run (one submission per user, game and day), about 1,100 with the
  default steps.
- To start over, seed again.
