# Daily Challenges

[![Release](https://img.shields.io/github/v/release/thecaaz/daily-challenges-web?style=flat-square)](https://github.com/thecaaz/daily-challenges-web/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/thecaaz/daily-challenges-web/ci.yml?branch=main&label=CI&logo=github&style=flat-square)](https://github.com/thecaaz/daily-challenges-web/actions/workflows/ci.yml)
[![Backend](https://img.shields.io/docker/v/caaz/daily-challenge-web-backend?sort=semver&label=backend&logo=docker&style=flat-square)](https://hub.docker.com/r/caaz/daily-challenge-web-backend)
[![Frontend](https://img.shields.io/docker/v/caaz/daily-challenge-web-frontend?sort=semver&label=frontend&logo=docker&style=flat-square)](https://hub.docker.com/r/caaz/daily-challenge-web-frontend)
[![Repo size](https://img.shields.io/github/repo-size/thecaaz/daily-challenges-web?style=flat-square)](https://github.com/thecaaz/daily-challenges-web)
[![Top language](https://img.shields.io/github/languages/top/thecaaz/daily-challenges-web?style=flat-square)](https://github.com/thecaaz/daily-challenges-web)

A full-stack web application for submitting and tracking daily challenge scores with leaderboards, personal history, and an XP/level system.

## Features

- **Submit scores** for daily challenges, with optional screenshot uploads
- **Leaderboards** — per-game highscores and personal highscore history
- **XP and levels** — earn XP for each submission; level up as you accumulate points
- **Submission detail** — view individual submission scores and screenshots
- **Admin panel** — create/edit/delete games, manage and score submissions with date filtering
- **Admin user management** — manage users, audit xp, add/remove xp
- **Authentication** — register and log in with username/password
- **Profile** - show last active date, show active games, submission counts, best scores

## Stack

Backend (C# / ASP.NET Core)
- Folder: `src/backend`
- Uses EF Core with SQLite (app.db)

Frontend (React + Vite)
- Folder: `src/frontend`
- Uses Material UI.

Run (development)

1. Backend: open a terminal and run:

```
dotnet run --project src/backend
```

2. Frontend: in another terminal:

```
cd src/frontend
npm install
npm run dev
```

Open the VS Code debugger and run the "Run Full Stack" compound configuration to start both.

**Docker**

- **Build images (first time or after changes):**

```bash
docker compose build
```

- **Start services with the compose file (mounts SQLite at /data/app.db):**

```bash
docker compose up --detach --build
```

- **Observability:** the `observability` service ([grafana/otel-lgtm](https://github.com/grafana/docker-otel-lgtm)) stores the backend's logs, metrics and traces for 14 days in the `telemetry_data` volume. Grafana is at `http://localhost:3000`, without login. Dashboards saved as JSON in [observability/dashboards/](observability/dashboards/) are loaded into the "Daily Challenges" folder, among them the "Daily Challenges" dashboard (health, requests, response times, scoring, submissions, disk, slow traces and warnings). The stack runs as uid 1654 (the backend's), so the backend can read its volume and report the telemetry's disk usage; the `observability-volumes` step hands the volumes to that uid on every start. Load tests: k6 scripts and a "Load test" dashboard in [loadtest/](loadtest/README.md), run against this compose stack. Health endpoints: `/api/health/live` and `/api/health/ready` (backend, also through the frontend), `/health/live` and `/health/ready` (frontend). No personal data is exported: user, friend and league routes keep only their route template, and client addresses, user ids and SQL parameter values are dropped.

- **Upgrading an existing deployment:** the backend container now runs as a non-root user (uid 1654), so a database volume created by an older image must be handed over once before starting the new image:

```bash
docker run --rm -v daily-challenges-web_sqlite_data:/data alpine chown -R 1654:1654 /data
```

- **Back up the database before upgrading to a release that changes its schema.** The screenshot-storage release moves every screenshot into its own table (two migrations, the second rebuilds the `Submissions` table outside a transaction) and then compacts the file once with `VACUUM`, which needs free disk space of about twice the database size (it is skipped, with a log warning, when the space is missing). Stop the backend and copy the volume's files first:

```bash
docker compose stop backend
docker run --rm -v daily-challenges-web_sqlite_data:/data -v "$PWD":/backup alpine sh -c 'cp /data/app.db* /backup/'
```

  To roll back, stop the backend, copy the files back into the volume and start the previous image.

- The frontend container now listens on port 8080 inside the container (compose maps it to `127.0.0.1:5173`), and the SPA calls the API on the same origin through nginx (`BACKEND_URL` empty). Both ports are only published on `127.0.0.1`; put your public reverse proxy on the same host in front of the frontend container, not the backend. Publishing the frontend on all interfaces would let clients spoof `X-Forwarded-For`.
- If the API is served under a path prefix (`BACKEND_URL` with a path, e.g. `https://host/backend`), set `Jwt__RefreshCookiePath` to the auth endpoints' path as the browser sees it (`/backend/api/auth`). The refresh cookie is only sent to that path; the default is `/api/auth`.

- **Client IPs (rate limiting):** the request chain is `client → optional TLS proxy (on a private network) → frontend nginx → backend`. The frontend nginx trusts `X-Forwarded-For` only from private/loopback addresses (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.1`, see `set_real_ip_from` in [src/frontend/nginx.conf](src/frontend/nginx.conf)), resolves the real client IP from it, and forwards that single address to the backend as `X-Forwarded-For`. The backend trusts exactly one hop (`ForwardLimit=1`, the nginx container) and uses that IP for its per-IP auth rate limiter. Your TLS proxy must therefore reach the frontend container from a private address and append the client IP to `X-Forwarded-For` (most proxies do by default). If it connects from a public address, add that address as another `set_real_ip_from`; without it, every request appears to come from the proxy and all clients share one rate-limit bucket.

- The compose file is for local use only and needs no settings: the backend runs in Development and signs tokens with the dev-only key in `appsettings.Development.json` (mounted into the container; images never contain it), and Grafana needs no login. A deployment uses its own compose file with `ASPNETCORE_ENVIRONMENT=Production`, a strong `Jwt__Key` (≥ 32 chars, e.g. `openssl rand -base64 48`; the backend refuses to start without it, and changing it logs everyone out) and, for Grafana, `GF_AUTH_ANONYMOUS_ENABLED=false` plus `GF_SECURITY_ADMIN_PASSWORD`, with Grafana reached through an SSH tunnel.
- `ADMIN_USERNAME` names the first admin. On a database without an admin, registering that username makes the account admin. In Production nobody becomes admin without it, so a fresh public instance can't be claimed by whoever registers first.

- The backend listens on port `5000` and uses the environment variable `SQLITE_PATH` to locate the database file. The compose file mounts a volume at `/data` and sets `SQLITE_PATH=/data/app.db` so the SQLite file is persisted in the named volume `sqlite_data`.

- To use a host folder for the DB instead of a named volume, run (from repo root):

```bash
docker compose down
docker compose up --build -d
```

## Migrations

Database schema changes are managed with Entity Framework Core migrations. There are two convenient ways to create and apply migrations.

- From the repository root (explicit project paths):

```bash
dotnet ef migrations add <Name> --project src/backend/DailyChallenges.csproj --startup-project src/backend/DailyChallenges.csproj
dotnet ef database update --project src/backend/DailyChallenges.csproj --startup-project src/backend/DailyChallenges.csproj
```

The migration files are created under [src/backend/Migrations](src/backend/Migrations). After running `migrations add`, review the generated migration before applying it.

