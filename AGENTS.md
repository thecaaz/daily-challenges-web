# Daily Challenges — Agent Instructions

## Stack

- **Backend**: C# / ASP.NET Core 10.0, EF Core 7 with SQLite, Swagger in dev
- **Frontend**: React 18 + Vite + Material UI (JS, not TS)
- **Solution file**: `daily-challenges-web.sln` at repo root

## Run locally

```bash
# Backend
dotnet run --project src/backend

# Frontend (separate terminal)
cd src/frontend && npm install && npm run dev
```

VS Code "Run Full Stack" compound config launches both.

## Build & test

```bash
# Backend build
dotnet build daily-challenges-web.sln

# Backend unit tests
dotnet test tests/backend

# Backend integration tests (uses real SQLite)
dotnet test tests/integration

# Frontend build
cd src/frontend && npm run build

# Frontend tests
cd src/frontend && npm test
```

## Migrations (EF Core)

Requires the global tool `dotnet-ef` (declared in `dotnet-tools.json`).

```bash
dotnet ef migrations add <Name> --project src/backend/DailyChallenges.csproj --startup-project src/backend/DailyChallenges.csproj
dotnet ef database update --project src/backend/DailyChallenges.csproj --startup-project src/backend/DailyChallenges.csproj
```

Migration files live in `src/backend/Migrations/`. Review generated migration before applying.

Migration rules:
- Never edit a migration that has been released (check `git tag --contains <commit>`). Fix data with a new migration instead.
- Never hard-delete user data in a migration. Backfill or keep columns nullable instead.
- Before adding a unique index, remove or merge existing duplicates in the same migration.
- Prefer modelling indexes, collations and computed columns in `AppDbContext` over raw SQL, so EF keeps them across table rebuilds and in `EnsureCreated` test databases.

## Docker

```bash
docker compose build          # first time or after changes
docker compose up --detach    # start services
```

Backend listens on `:5000`, sets `SQLITE_PATH` env var to locate the DB. A named volume `sqlite_data` persists the SQLite file.

`docker-compose.yml` is local-only and needs no settings: it runs the backend in Development, which uses the dev-only key in `src/backend/appsettings.Development.json` (`dotnet run` picks the same profile from `src/backend/Properties/launchSettings.json`). Deployments use their own compose file; there `Jwt__Key` must be a strong secret (≥ 32 chars, e.g. `openssl rand -base64 48`), or the backend refuses to start in Production. The compose file also starts Grafana with Prometheus, Loki and Tempo (`grafana/otel-lgtm`) at `http://localhost:3000`.

On a fresh database, set `ADMIN_USERNAME` (`Admin__BootstrapUsername`): the account registered with that username becomes admin while there is none. In Production nobody becomes admin without it; elsewhere the first account does.

## Architecture pointers

- `src/backend/Program.cs` — composition root; calls the extension methods in `src/backend/Startup/` (DI registration per feature, auth setup, middleware pipeline, DB migration on startup)
- `src/backend/Controllers/` — API endpoints
- `src/backend/Services/` — business logic (interfaces in `Services/Contracts/`)
- `src/backend/Repositories/` — data access (Ef* implementations)
- `src/backend/Data/AppDbContext.cs` — EF context; per-entity model configuration in `src/backend/Data/Configurations/`
- `src/backend/Migrations/` — EF migration files
- `src/backend/Middleware/` — custom middleware (e.g., exception handling)
- `src/frontend/src/main.jsx` — React entry point
- `src/frontend/src/App.jsx` — routing
- `src/frontend/src/api/` — HTTP client (axios), one module per concern (`index.js` wires them)
- `src/frontend/src/contexts/` — React contexts (Auth, Snackbar, Theme)
- `src/frontend/src/hooks/` — custom hooks
- `src/frontend/src/pages/` — route components
- `src/frontend/src/components/` — shared UI components
- `src/frontend/src/styles/tokens.js` — design tokens (colors, spacing)

## Testing notes

- Backend unit tests: `tests/backend/` — xUnit, Moq
- Backend integration tests: `tests/integration/` — xUnit, real SQLite via EF in-memory
- Frontend tests: Vitest with `happy-dom` (config in `vite.config.js`), setup in `src/frontend/src/test/setup.js`

## Constraints & conventions

- Code style follows `docs/clean-code.md` — read it before writing or refactoring code. In short: names over comments, no comments inside method/component bodies, small cohesive units, refactors in separate `refactor:` commits
- Commits follow conventional commits (enforced by semantic-release on `main`)
- Releases use semantic-release (`npm run release`), tags `v<major>.<minor>.<patch>`
- No secrets in repo — JWT key, Docker Hub credentials, etc. come from env/secrets
- `src/backend/appsettings.json` may contain dev-only defaults; production config is external
- `.github/agents/` contains custom Copilot agent definitions (C# backend, frontend UX)
- `.github/COPILOT_POLICY.md` — no cloud Copilot runs without explicit approval
