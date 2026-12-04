# Running TEZG

Every command to install, run, seed, test and stop TEZG, in one place. The backend and [frontend](https://github.com/Electromayonaise/tezg-frontend) READMEs explain the *why*; this page is the *how*. The frontend is its own repository, cloned next to this one at `../tezg-frontend`.

- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Root commands](#root-commands)
- [Settings (`.env`)](#settings-env)
- [Running the apps by hand](#running-the-apps-by-hand)
- [Demo data and accounts](#demo-data-and-accounts)
- [Database](#database)
- [Tests and quality gates](#tests-and-quality-gates)
- [Other commands](#other-commands)
- [Ports](#ports)
- [Stopping and resetting](#stopping-and-resetting)
- [Troubleshooting](#troubleshooting)

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | 22.19 or later (the frontend's tests need it; the backend runs on 22.12) | runs both apps, the tests and the gates |
| Docker Desktop | running | PostgreSQL 16 in every mode; the whole stack in production mode; the k6 image |
| Git | any | to clone both repositories (`npm run dev` clones the frontend on first run) |

On Windows, clone with long paths, because some paths under `.agents/skills/` are longer than 260 characters:

```bash
git clone -c core.longpaths=true https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management.git tezg
git clone https://github.com/Electromayonaise/tezg-frontend.git tezg-frontend   # optional: npm run dev clones it here on first run
cd tezg
```

## Quick start

From the repository root, with Docker running:

```bash
npm run dev
```

Open http://localhost:5173 and sign in as `camila.demo@tezg.test` / `clave-demo-camila`, or `admin.demo@tezg.test` / `clave-demo-admin`. Press Ctrl+C to stop everything.

## Root commands

Run these from the repository root. The root `package.json` holds scripts only: it has no dependencies, so `npm install` at the root is not needed.

| Command | What it does |
|---|---|
| `npm run dev` | **Development stack.** Starts PostgreSQL in Docker, then the backend (`next dev`) and the frontend (Vite) on your machine, with their logs in one terminal, prefixed `[backend]` and `[frontend]`. Ctrl+C stops all three. Serves http://localhost:5173 |
| `npm run prod` | **Production stack in Docker**, in the background: PostgreSQL, the backend image and the frontend image (nginx). Builds the images first. Serves http://localhost:8080 |
| `npm run prod:stop` | Stops the production stack (`docker compose down` at the root) |
| `npm run seed:demo` | Resets the development database and loads the demo marketplace (runs `npm run seed:demo` in `backend/`). Stop `npm run dev` first |

What `npm run dev` does, in order:

1. Creates `.env` from `.env.example` and `backend/.env` from `backend/.env.example` if they are missing, filling the three secrets with random values.
2. Checks that ports 5173 and 3000 are free and that Docker is running, and exits with a message if not.
3. Clones the frontend into `../tezg-frontend` if it is missing (or uses `TEZG_FRONTEND_DIR`), then runs `npm ci` in `backend/` and in the frontend if their `node_modules` are missing.
4. Runs `npm run db:up` and `npm run db:migrate` in `backend/`.
5. If `TEZG_SEED_DEMO=1` and the database has no accounts, runs `npm run seed:demo`. It never overwrites existing data.
6. Starts the backend with `BETTER_AUTH_URL=http://localhost:5173` (and `TEZG_DEV_ADAPTERS=1` if it is set), and the frontend proxying `/api/*` to the backend.
7. Prints "TEZG is ready" once `/api/health/ready` answers through the frontend.

The production stack (`npm run prod`) starts with an **empty database** and **without** the development adapters, as production does. Its PostgreSQL runs on tmpfs, so `npm run prod:stop` discards the data.

## Settings (`.env`)

The root `.env` is created from [`.env.example`](.env.example) on the first `npm run dev` or `npm run prod`. No command takes a URL: every URL is derived from these ports.

| Variable | Default | Used by | Meaning |
|---|---|---|---|
| `TEZG_FRONTEND_DIR` | empty (`../tezg-frontend`) | both | Where the frontend's repository is cloned, relative to this repository's root or absolute |
| `TEZG_FRONTEND_PORT` | `5173` | `dev` | The app's port |
| `TEZG_BACKEND_PORT` | `3000` | `dev` | The backend's port, behind the frontend's proxy |
| `TEZG_DEV_ADAPTERS` | `1` | `dev` | Local-disk uploads, sign-up links printed to the backend console, the fixture catalog feed and TRM, the scan recognizer stub. Never in production |
| `TEZG_SEED_DEMO` | `1` | `dev` | Load the demo marketplace on a first run, if the database has no accounts |
| `TEZG_PROD_PORT` | `8080` | `prod` | The port the production stack is served on |
| `TEZG_PUBLIC_URL` | empty | `prod` | The public origin when behind a domain (`https://tezg.example`); it becomes the backend's `BETTER_AUTH_URL` |
| `BETTER_AUTH_SECRET`, `IP_HMAC_KEY`, `JOBS_SECRET` | generated | `prod` | Production stack secrets, 32+ characters each. Keep them secret |

The backend has its own `backend/.env` (`DATABASE_URL`, its secrets, `TEZG_PG_POOL_MAX`), created the same way. Every variable is documented in [`backend/.env.example`](backend/.env.example). The frontend reads `TEZG_BACKEND_URL` (the proxy target, default `http://localhost:3000`); see the frontend's [`.env.example`](https://github.com/Electromayonaise/tezg-frontend/blob/main/.env.example).

## Running the apps by hand

Use this when you want each app in its own terminal, or only one of them.

### Backend and frontend in two terminals

PowerShell:

```powershell
# Terminal 1: the backend
cd backend
npm ci                    # first time: also generates the Prisma client and installs the lint toolchain
Copy-Item .env.example .env   # first time only
npm run db:up             # PostgreSQL 16 on 127.0.0.1:55432
npm run seed:demo         # resets tezg_dev, migrates and loads the demo marketplace
$env:TEZG_DEV_ADAPTERS="1"; $env:BETTER_AUTH_URL="http://localhost:5173"; npx next dev --port 3000

# Terminal 2: the frontend, from this repository's root
cd ../tezg-frontend
npm install               # first time: also installs the tools/ toolchain
npm run dev               # http://localhost:5173, proxies /api/* to http://localhost:3000
```

Git Bash, macOS or Linux, backend terminal:

```bash
cd backend
npm ci && cp .env.example .env && npm run db:up && npm run seed:demo
TEZG_DEV_ADAPTERS=1 BETTER_AUTH_URL=http://localhost:5173 npx next dev --port 3000
```

`BETTER_AUTH_URL` must be the origin the browser uses, which is the frontend's. If it is not, sign-in fails with "Invalid origin".

### Frontend only

| Command (in `../tezg-frontend`) | What it does |
|---|---|
| `npm run dev:mock` | http://localhost:5173 with no backend. MSW answers the session, `access.me` and the health probes; every other procedure answers 500, so most screens show their error state. Useful for the shell and the looks |
| `npm run dev` | The Vite dev server, proxying `/api/*` to `TEZG_BACKEND_URL` (default `http://localhost:3000`) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the build on http://localhost:4173, with the same proxy |

To point the dev server at a backend on another port: `$env:TEZG_BACKEND_URL="http://localhost:4000"; npm run dev` (PowerShell) or `TEZG_BACKEND_URL=http://localhost:4000 npm run dev` (bash).

### Backend only

Run these in `backend/`.

| Option | Commands | Serves |
|---|---|---|
| Development | `npm ci`, `cp .env.example .env`, `npm run db:up`, `npm run db:migrate`, `npm run dev` | API on http://localhost:3000 |
| Docker only (empty database) | `docker compose down`, then `docker compose up -d --wait` | API on http://localhost:3000. Stop it with `docker compose down` |
| Backend demo server | `npx playwright install chromium` (first time), `npx playwright test` (seeds `tezg_e2e`), then `npm run demo` | The backend's own thin demo pages on http://localhost:4000. For another port, set `DEMO_PORT=4100` |
| Production build | `npm run build`, then `npm start` | http://localhost:3000 (needs `.env`) |

Check that the backend is up:

```bash
curl http://localhost:3000/api/health/live    # {"status":"ok"}
curl http://localhost:3000/api/health/ready   # {"ready":true,...}
```

In PowerShell, write `curl.exe` instead of `curl`. To call the API by hand (tRPC over HTTP, the session cookie, the scheduled jobs), see [`backend/README.md` → "Use the API directly"](backend/README.md#use-the-api-directly-trpc-over-http).

## Demo data and accounts

`npm run seed:demo` (at the root, or in `backend/`) **drops** the database in `DATABASE_URL` (`tezg_dev` by default), migrates it, and writes the demo marketplace through the real procedures. It refuses to run when `NODE_ENV=production`. Stop `npm run dev` before running it.

| Account | Password | Try |
|---|---|---|
| `camila.demo@tezg.test` | `clave-demo-camila` | Buyer: orders in every state, a binder with value and trend, a wishlist, messages, a counter-offer |
| `julian.demo@tezg.test` | `clave-demo-julian` | Buyer and collector: an order still to pay, trades, reviews |
| `valentina.demo@tezg.test` | `clave-demo-valentina` | Individual seller (Bogotá): listings open to trade, offers received |
| `mateo.demo@tezg.test` | `clave-demo-mateo` | Individual seller (Medellín): one listing hidden by moderation |
| `andres.demo@tezg.test` | `clave-demo-andres` | Verified shop: order desk, balance, ledger |
| `lucia.demo@tezg.test` | `clave-demo-lucia` | Shop whose balance ran out: paused listings |
| `paradise.demo@tezg.test` | `clave-demo-paradise` | Shop whose application is under review |
| `buho.demo@tezg.test` | `clave-demo-buho` | Shop rejected, may reapply |
| `admin.demo@tezg.test` | `clave-demo-admin` | The admin panel, the developer consoles (`/dev`) and the component gallery (`/lab`) |

With `TEZG_DEV_ADAPTERS=1`, a new sign-up's verification link is printed in the backend's log, and uploads are stored in `backend/.dev-storage/`.

The backend demo server (`npm run demo`, port 4000) uses a different, smaller set from the Playwright seed: `julian.e2e@tezg.test` / `clave-segura-de-julian` and `camila.e2e@tezg.test` / `clave-segura-de-camila`.

## Database

Run these in `backend/`. PostgreSQL runs on tmpfs, so stopping its container deletes every database.

| Command | What it does |
|---|---|
| `npm run db:up` | Starts PostgreSQL 16 in Docker on 127.0.0.1:55432 and waits until it is healthy |
| `npm run db:migrate` | Creates `tezg_dev` if needed and applies pending migrations |
| `npm run db:reset` | Drops the development database and migrates from scratch (empty) |
| `npm run db:down` | Stops PostgreSQL, deleting all its data |
| `npm run db:pull` | Regenerates `prisma/schema.prisma` from the migrations, then the Prisma client |

## Tests and quality gates

### Frontend (in `../tezg-frontend`)

| Command | What it does |
|---|---|
| `npm run gate` | Everything CI checks, in order: typecheck, lint, the boundary-rule tests, the dependency gate, contract freshness, procedure coverage, unit tests, build, bundle budget |
| `npm run test` / `npm run test:watch` | Unit and component tests (Vitest), once or in watch mode |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint (jsx-a11y, hooks, import boundaries) |
| `npm run test:lint-rules` | Tests of the import-boundary rule |
| `npm run gate:deps` | Exact pins, approved list, no high or critical advisory |
| `npm run gate:contract` | Fails if `contract/openapi.yaml` or `src/api/schema.gen.ts` is stale |
| `npm run gate:coverage` | Fails if any backend procedure or job has no screen or console |
| `npm run gate:bundle` | Initial load and lazy chunk size budgets (gzipped) |
| `npm run e2e` | The Playwright journeys against the real backend. Needs the stack running with demo data and dev adapters, and `npx playwright install chromium` the first time. The write journeys change data, so run `npm run seed:demo` before a second run |

### Backend (in `backend/`)

| Command | What it does |
|---|---|
| `npm test` | `npm run db:up`, then `npm run test:ci` (about 12 minutes) |
| `npm run test:ci` | The full suite against a running PostgreSQL: lint, the dependency, no-sleep, evidence and Prisma gates, the unit and integration tests with coverage, then `gate:impl1`. This is what CI runs |
| `npm run test:unit` | Only the colocated `*.test.ts` tests, with coverage (about 30 s). Needs `npm run db:up` |
| `npx playwright test` | The 6 backend E2E journeys (1 to 3 min): starts PostgreSQL, seeds `tezg_e2e`, serves on port 3100 |
| `npm run nfr:k6` | The k6 load run (about 3 min): seeds `tezg_k6`, serves on port 3200, runs `grafana/k6` in Docker |
| `npm run typecheck` / `npm run lint` | TypeScript, no emit / ESLint |
| `npm run gate:deps` | Exact pins, approved list, no high or critical advisory |
| `npm run gate:impl1` | Typecheck, the contract, trace and purity gates, the fitness suite, the ATDD and NFR suites |
| `npm run gate:evidence` / `npm run gen:evidence` | Check / rewrite the SHA-256 sums of the run evidence |
| `npm run gate:prisma` | Fails when `prisma/schema.prisma` drifts from the migrations |

To run one test file, or to open a committed Playwright trace:

```bash
npx vitest run --project solu2-atdd _bmad-output/test-artifacts/atdd/cat_breaker.test.ts
npx playwright show-trace _bmad-output/test-artifacts/evidence/impl2/traces/binder-sort-and-add-link.zip
```

The full list of backend gates (`gate:*:solu2`, `gen:*:solu2`) is in [`backend/README.md` → "Tests and quality gates"](backend/README.md#tests-and-quality-gates).

### CI

GitHub Actions runs the backend gates from `backend/` (see `.github/workflows/`). The frontend's repository runs its own `quality-gate`: `npm run gate`, then the E2E journeys against this repository's `main`, checked out beside it.

## Other commands

| Where | Command | What it does |
|---|---|---|
| `../tezg-frontend` | `npm run contract:sync` | Copies the backend's generated `openapi.yaml` into the frontend's `contract/` |
| `../tezg-frontend` | `npm run gen:api` | Regenerates `src/api/schema.gen.ts` from the contract. Run it after `contract:sync` whenever the backend's API changes |
| `backend/` | `npm run gen:api:solu2` | Regenerates `openapi.yaml` from `operations.json` |
| `backend/` | `npm run gen:trace:solu2` | Regenerates the traceability matrix |

## Ports

| Port | What |
|---|---|
| 5173 | Frontend dev server (`npm run dev`), the app in development |
| 4173 | Frontend `npm run preview` |
| 8080 | Production stack (`npm run prod`) |
| 3000 | Backend in development, or the backend's own Docker compose |
| 4000 | Backend demo server (`npm run demo` in `backend/`) |
| 3100 | Backend Playwright server |
| 3200 | Backend k6 server |
| 55432 | PostgreSQL (`npm run db:up`) |

## Stopping and resetting

| To | Run |
|---|---|
| Stop the development stack | Ctrl+C in the `npm run dev` terminal (PostgreSQL keeps running) |
| Stop PostgreSQL and drop its data | `npm run db:down` in `backend/` |
| Get fresh demo data | Stop the stack, then `npm run seed:demo` at the root |
| Stop the production stack | `npm run prod:stop` at the root |
| Stop the backend-only Docker stack | `docker compose down` in `backend/` |
| Regenerate the local settings | Delete `.env` (and `backend/.env`); the next `npm run dev` creates new ones |

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Docker is not running` | Start Docker Desktop and run the command again |
| `port 5173 (or 3000) is already in use` | A dev server is still running: stop it, or change `TEZG_FRONTEND_PORT` / `TEZG_BACKEND_PORT` in `.env`. If the backend's Docker app container holds 3000, run `docker compose stop app` in `backend/` |
| Sign-in fails with "Invalid origin" | The backend's `BETTER_AUTH_URL` is not the origin in the browser. Use `npm run dev`, or set it to `http://localhost:5173` when running by hand. Use `localhost`, not `127.0.0.1` |
| The email or password is wrong, even with a demo password | The database has no demo data (PostgreSQL restarted, or it was never seeded). Run `npm run seed:demo` |
| Sign-in answers 429 | Too many failed sign-ins (10 per account, or 30 per IP, in 15 minutes). Wait, or run `npm run seed:demo` |
| Uploads, sign-up, "Ejecutar ingesta" or "Traer la TRM" answer 500 | The development adapters are off. Set `TEZG_DEV_ADAPTERS=1` |
| `npm ci` fails with `EPERM ... next-swc.win32-x64-msvc.node` | A Node process from `backend/` is still running. Stop it, then retry |
| `npm run db:up` fails because port 55432 is not available (Windows) | In an administrator PowerShell: `net stop winnat`, then `net start winnat` |
| `docker compose up` → `getaddrinfo EAI_AGAIN postgres` | Run `docker compose down` first, then `docker compose up -d --wait` |
| The backend restarts once with a Next.js security notice | Expected with Next.js 16.4.1. The stack restarts it automatically; upgrading Next.js is a pending follow-up |

More backend cases are in [`backend/README.md` → "Troubleshooting"](backend/README.md#troubleshooting).
