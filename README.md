<div align="center">

<img src="backend/assets/logo/tezg-wordmark.svg" height="120" alt="TEZG" />

<sub><b>TCG — but EZ</b> · Collection Tracker + Local Marketplace for Colombia</sub>

</div>

# TEZG

One accurate, COP-priced view of a Pokémon TCG collection, with a local marketplace growing on top of it: track what you own and what it is worth, buy from verified shops, and trade card for card with other Colombian collectors.

## Repository map

| Folder | What it is | Status |
|---|---|---|
| [`backend/`](backend/README.md) | The service: a Next.js 16 app serving tRPC 11 over PostgreSQL 16, with Better Auth sessions, scheduled jobs and health probes. It also holds the planning artifacts, the test suites and the course deliverables (`_bmad-output/`, `docs/`) | Built: 72 of 72 stories done |
| [`frontend/`](frontend/README.md) | The React app that is the product's user interface: a Vite SPA over the backend's HTTP API | Phases 1–9 of [`frontend/docs/FRONTEND_PLAN.md`](frontend/docs/FRONTEND_PLAN.md) built: every role, every procedure, three looks |
| `.github/workflows/` | The quality gates. The backend gates run from `backend/`; `frontend-quality-gate` runs from `frontend/` | |
| `.agents/`, `.claude/`, `.cline/`, `_bmad/` | AI tooling (BMAD and WDS skills and their configuration). BMAD writes to `backend/_bmad-output/` | |

The two apps are independent. Neither imports the other, each has its own README and tooling, and either folder can be split into its own repository with `git subtree split --prefix=<folder>`.

## Run it

One command per environment, from the repository root. Prerequisites: Node.js 22.12 or later and Docker running. Every command (by hand, per app, tests, database, ports, troubleshooting) is in [`RUNNING.md`](RUNNING.md).

```bash
git clone -c core.longpaths=true https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management.git tezg
cd tezg
npm run dev          # development: http://localhost:5173, with the demo marketplace
npm run prod         # production stack in Docker: http://localhost:8080
npm run prod:stop    # stops the production stack
```

No command takes a URL. Settings live in the root `.env`, which the first run creates from [`.env.example`](.env.example) with freshly generated secrets; the backend's own `backend/.env` is created the same way. Every URL is derived from the ports in `.env`.

| | `npm run dev` | `npm run prod` |
|---|---|---|
| Runs | PostgreSQL in Docker, the backend (`next dev`) and the frontend (Vite) on your machine, logs in one terminal; Ctrl+C stops all | PostgreSQL, the backend image and the frontend image (nginx) in Docker, in the background |
| First run | installs dependencies, migrates, and, when the database has no accounts, loads the demo marketplace | builds the images |
| Data | the demo accounts of [`frontend/README.md`](frontend/README.md) (`npm run seed:demo` resets it) | an empty database |
| Uploads, sign-up mail, feed, TRM | development adapters on (`TEZG_DEV_ADAPTERS=1`) | off, as in production, until real providers are wired |
| Settings in `.env` | `TEZG_FRONTEND_PORT`, `TEZG_BACKEND_PORT`, `TEZG_DEV_ADAPTERS`, `TEZG_SEED_DEMO` | `TEZG_PROD_PORT`, `TEZG_PUBLIC_URL` (behind a domain), the three secrets |

In both, the frontend serves the app and proxies `/api/*` to the backend, so the browser sees one origin.

The backend alone, from a fresh clone:

```bash
git clone -c core.longpaths=true https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management.git tezg
cd tezg/backend
docker compose down && docker compose up -d --wait
curl http://localhost:3000/api/health/ready
```

`core.longpaths=true` is needed on Windows, because some paths under `.agents/skills/` are longer than 260 characters.

For the development setup, the demo accounts, the API examples and the tests, read [`backend/README.md`](backend/README.md).

## Where to read next

- **Every command to run, seed, test and stop TEZG**: [`RUNNING.md`](RUNNING.md)
- **Using or changing the service**: [`backend/README.md`](backend/README.md)
- **Running or changing the web client**: [`frontend/README.md`](frontend/README.md)
- **The frontend plan and its design**: [`frontend/docs/FRONTEND_PLAN.md`](frontend/docs/FRONTEND_PLAN.md) and [`frontend/docs/THEMES.md`](frontend/docs/THEMES.md)
- **Course deliverables, one summary per task**: [`backend/docs/README.md`](backend/docs/README.md)
- **Every planning artifact**: [`backend/_bmad-output/README.md`](backend/_bmad-output/README.md)
