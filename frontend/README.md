# TEZG frontend

The web client of TEZG: a React single-page app (Vite, TypeScript) that talks to the [backend](../backend/README.md) over its HTTP API only. It never imports backend code. Its one link to the backend is a vendored copy of the generated contract, [`contract/openapi.yaml`](contract/openapi.yaml), so this folder can become its own repository.

**Status: Phases 1–9 of [`docs/FRONTEND_PLAN.md`](docs/FRONTEND_PLAN.md) are built, and most of Phase 10.** Every one of the 114 procedures and 4 job routes has a screen or a console, every role has its area, and the user journeys pass against the real backend in both looks. What is still open is listed in [What is not done](#what-is-not-done).

| Document | What it is |
|---|---|
| [`docs/FRONTEND_PLAN.md`](docs/FRONTEND_PLAN.md) | The implementation plan: stack, routes mapped to every backend procedure, the component library, the landing page, phases |
| [`docs/THEMES.md`](docs/THEMES.md) | The three looks: Classic light and dark (purple and mint) and CRT/VHS (purple phosphor tape), with every token and its contrast ratio |
| [`docs/PLAN.md`](docs/PLAN.md) | The list of React Bits components the library must contain |

## Quick start: the whole marketplace on your machine

Prerequisites: Node.js 22.12 or later (`.nvmrc`) and Docker running. From the repository root:

```bash
npm run dev          # http://localhost:5173
```

It starts PostgreSQL, the backend with its development adapters and this frontend, and on the first run installs the dependencies and loads the demo marketplace. Ports and switches are in the root `.env` (see the root README). To start over with fresh demo data, run `npm run seed:demo` from the root while the stack is stopped.

<details><summary>The same by hand, in two terminals</summary>

```bash
# terminal 1 — the backend, in backend/
npm ci && npm run db:up && npm run seed:demo
TEZG_DEV_ADAPTERS=1 BETTER_AUTH_URL=http://localhost:5173 npx next dev --port 3000

# terminal 2 — the frontend, in frontend/
npm install                                                              # also installs the tools/ toolchain
npm run dev                                                              # proxies /api/* to http://localhost:3000
```

</details>

Sign in with any demo account:

| Account | Password | Try |
|---|---|---|
| `camila.demo@tezg.test` | `clave-demo-camila` | buyer: orders in every state, her binder and its value, wishlist, messages |
| `julian.demo@tezg.test` | `clave-demo-julian` | trades, an order still to pay, reviews |
| `valentina.demo@tezg.test` | `clave-demo-valentina` | individual seller: listings open to trade, offers received |
| `andres.demo@tezg.test` | `clave-demo-andres` | verified shop: order desk, balance, ledger |
| `lucia.demo@tezg.test` | `clave-demo-lucia` | shop whose balance ran out: paused listings |
| `paradise.demo@tezg.test` | `clave-demo-paradise` | shop whose application is under review |
| `buho.demo@tezg.test` | `clave-demo-buho` | shop rejected, may reapply |
| `admin.demo@tezg.test` | `clave-demo-admin` | the admin panel, the developer consoles and `/lab` |

The backend README, ["The demo marketplace"](../backend/README.md#the-demo-marketplace-npm-run-seeddemo), describes the data. `TEZG_DEV_ADAPTERS=1` turns on the backend's development adapters (BE-2): uploads are stored on local disk, sign-up prints its verification link to the backend console, and the admin's "Ejecutar ingesta" and "Traer la TRM" work. Without it those actions answer 500, as they will in production until real providers are wired.

### Without a backend

```bash
npm run dev:mock   # http://localhost:5173
```

MSW answers `/api/*` in the browser from [`src/api/mocks/handlers.ts`](src/api/mocks/handlers.ts): the session, `access.me` and the health probes. Every other procedure answers the server's 500, so most screens show their transport-error state. This mode is for working on the shell and the look, not on data.

### The whole stack in Docker

From the repository root, `npm run prod` serves http://localhost:8080 (nginx serves the build and proxies `/api/*` to the backend); `npm run prod:stop` stops it. Its database starts empty and the development adapters are off, so it is the production topology, not a demo.

## What is where

| Area | Routes |
|---|---|
| Public | `/` landing · `/catalogo` · `/c/:id` card detail · `/cerca` nearby · `/publicacion/:id` · `/perfil/:userId` · `/ingresar` · `/registrarse` · `/verificar-correo` · `/ayuda` · `/estado` |
| Collector | `/coleccion` · `/coleccion/deseos` · `/coleccion/:id` binder · `/coleccion/:id/agregar` · `/coleccion/:id/valor` · `/coleccion/:id/valor/historial` · `/actividad/sugerencias` |
| Buyer | `/comprar/:listingId` · `/actividad/pedidos` · `/pedidos/:orderId` · `/resenas/:targetId` · `/contactar/:listingId` · `/mensajes` · `/mensajes/:id` · `/mensajes/nueva/:recipientId` |
| Trading | `/ofertar/:listingId` · `/actividad/intercambios` · `/intercambios/:offerId` |
| Selling | `/cuenta` · `/vender/perfil` · `/vender/nueva` · `/vender/escanear` (scan to list) · `/vender/publicaciones` · `/tienda/solicitud` · `/tienda/estado` |
| Shop desk (businesses) | `/tienda/pedidos` · `/tienda/pedidos/:orderId` · `/tienda/saldo` · `/tienda/movimientos` · `/tienda/pagos` |
| Admin | `/admin/solicitudes` (+ `/:id`) · `/admin/recargas` · `/admin/moderacion` · `/admin/catalogo` (+ `/entregas`) · `/admin/comisiones` · `/admin/cuentas` · `/admin/auditoria` · `/admin/politicas` |
| Developer (non-production builds) | `/dev` · `/dev/api` · `/dev/<módulo>` · `/dev/tareas` · `/lab` |

## Deployment topology

This is BE-4 of the plan. The browser talks to **one origin**, the frontend's. That origin serves the app and forwards `/api/*` (tRPC, Better Auth, health probes, jobs) to the backend.

```
browser ──► https://tezg.example ──┬── /*      the built app (static files)
                                   └── /api/*  proxied to the backend
```

- The backend's `BETTER_AUTH_URL` is the **frontend's public origin**, not the backend's own address.
- Session cookies are first-party, and there is no CORS.
- The proxy must not cache `/api/*`: session answers and signed document URLs are per person.
- A cross-origin deployment is possible later, but it needs backend code: `trustedOrigins`, CORS headers and `SameSite=None; Secure` cookies.

The three places that implement this topology are `vite.config.ts` (dev and `npm run preview`), `nginx.conf` (the image) and `../docker-compose.yml`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on 5173, proxying `/api/*` to `TEZG_BACKEND_URL` (default `http://localhost:3000`) |
| `npm run dev:mock` | Dev server answering `/api/*` from the MSW handlers |
| `npm run build` / `npm run preview` | Production build into `dist/`, and a local server for it (port 4173, same proxy) |
| `npm run test` | Unit and component tests (Vitest, Testing Library, MSW) |
| `npm run e2e` | Playwright journeys against the real backend (see below) |
| `npm run contract:sync` / `npm run gen:api` | Copy the backend's `openapi.yaml` into `contract/`, then regenerate `src/api/schema.gen.ts` |
| `npm run gate` | Everything CI checks (see [Gates](#gates)) |

### End-to-end journeys

With the quick-start servers running (demo data, development adapters on):

```bash
npx playwright install chromium   # first time only
npm run e2e
```

Three files, 22 journeys:

- `e2e/foundation.spec.ts` — sign in through the proxy, a wrong password, the status page.
- `e2e/screens.spec.ts` — each role opens every screen it reaches, in CRT/VHS and Classic light. Each screen must render its heading, show no transport error and log no page error, and axe must find no WCAG 2.2 AA violation in `main`.
- `e2e/journeys.spec.ts` — the journeys that write: UJ-1 a purchase with a comprobante, UJ-2 a trade, UJ-3 a shop application with a document, UJ-4 an admin approval, UJ-5 adding a card and reading the collection's value, plus a sign-up. They change the data, so run `npm run seed:demo` again before a second run.

## Folder map

```
contract/openapi.yaml   the backend's contract, vendored (npm run contract:sync)
scripts/                contract sync, type generation, dependency, coverage and bundle gates
tools/                  the TypeScript 5.9 toolchain: ESLint, openapi-typescript (TypeScript 7 has no JS API)
e2e/                    Playwright journeys
src/
├── app/                router, providers, layouts, guards, route error boundary
├── api/                typed client, error model, session (access.me), query hooks, catalog hooks, mocks, generated types
├── theme/              theme.config.ts, look preferences, ThemeProvider, tokens, fonts, the VHS layer
├── ui/
│   ├── primitives/     Button, TextField, Select, Textarea, Checkbox, ConfirmDialog, TabNav, Pager, Tag, live regions
│   ├── reactbits/      the 57 React Bits components, vendored (PATCHES.md lists the one change)
│   ├── ascii/          ASCII card art and charts, the VHS overlay
│   ├── fx/             adapters around React Bits: tokens, effects guard, lazy loading, native fallbacks
│   ├── patterns/       explainability banner, state indicator, price, card art, listing row, order status,
│   │                   valuation chart, upload dropzone, data table, ratings, query states, useAction
│   └── registry.ts     every component, its layer and where it is used (the source of /lab)
├── features/           admin, catalog, collections, dev, discovery, listings, messaging, orders, reviews,
│                       selling, shop, trading
├── pages/              landing, sign-in, sign-up, email verification, account, status, help, lab
├── lib/                formatters, the return-path allow-list, URL state
└── i18n/es-CO.ts       the app's own text (refusal text comes from the server)
```

Imports follow the layers of the plan. A feature imports only `api/`, `ui/`, `theme/`, `lib/` and `i18n/`, and features never import each other. `ui/` imports only downward, and nothing outside `ui/fx/` imports `ui/reactbits/`. The `tezg-frontend/boundaries` lint rule ([`tools/boundaries.mjs`](tools/boundaries.mjs)) enforces this.

## How the app works

- **Calls.** `call('orders.confirmPaid', { orderId })` is typed from the contract, including its HTTP verb and access level. Components read with `useProcedure(name, input, { poll })` and run commands with `useAction(name)` ([`src/ui/patterns/useAction.ts`](src/ui/patterns/useAction.ts)).
- **Failures.** A refusal is the server's own explanation (`decision.humanMessage`, never mapped from codes), shown in an explainability banner directly above the control it is about. The banner takes focus and is announced assertively. A transport failure says what failed and offers "Reintentar". Commands are never retried automatically.
- **Freshness.** Screens that show another party's actions (orders, the order desk, trades, messages, admin queues) poll every 30 s while visible.
- **Roles.** `useViewer()` reads Better Auth's session, then `access.me` for the role and capabilities. The admin and shop areas show "No disponible" to anyone else, with no "access denied" copy.
- **Thin reads.** Listing reads carry catalog ids; rows resolve card names and images through `discovery.cardDetail`, cached per card.

## Scan to list

The camera in the header (signed-in users) opens `/vender/escanear`. The seller picks the page layout (1 card, 2 × 2, 3 × 3 or 4 × 4) and takes a photo with the grid drawn over the camera. Where the browser offers no camera (an insecure origin, a refused permission, a desktop without one), a file input takes or picks the photo; on a phone it opens the camera app. The photo is uploaded and recognized, and each pocket becomes a draft: the card, condition, price and units, with the condition and price settable once for the whole page. "Publicar N cartas" sends them all with `inventory.createBatch` and shows each card's result.

No recognition model is deployed yet, so today the page says so and the seller searches for each card. When the backend binds a model (backend README, "Scan to list"), its best candidate per pocket is preselected and the others are offered as choices with their confidence; no frontend change is needed. The code is in [`src/features/selling/ScanPage.tsx`](src/features/selling/ScanPage.tsx), [`CameraCapture.tsx`](src/features/selling/CameraCapture.tsx) and [`scan.ts`](src/features/selling/scan.ts).

Phones browsing over the local network (`http://192.168.x.x:5173`) are not a secure origin, so the browser hides the live camera and the page uses the file input. The live viewfinder needs `localhost` or HTTPS.

## Theming and the component library

`<html data-theme data-mode data-effects>` selects the look. An inline script in `index.html` sets them before first paint, and [`src/theme/preferences.ts`](src/theme/preferences.ts) holds the same rules, which its tests check against that script. The switch is in the header ("Apariencia").

All 57 React Bits components of `docs/PLAN.md` are vendored in `src/ui/reactbits/` and listed in `src/ui/registry.ts`. Product pages use them through the adapters in `src/ui/fx/`, which fall back to native controls at effects off. `/lab` shows every entry, in whichever look is selected. Backgrounds load lazily, only while on screen, and never at effects off.

## Gates

`npm run gate` runs, in order: typecheck (TypeScript 7, strict) · lint (jsx-a11y strict, the React hook rules, the import-boundary rule) and the boundary rule's tests · the dependency gate (exact pins, approved list, `npm audit`) · contract freshness · procedure coverage (114 of 114 procedures and 4 of 4 jobs named by a screen or console) · unit and component tests · the production build · the bundle budget (initial load ≤ 170 KB gzipped, lazy chunks ≤ 60 KB).

CI runs the gate and then the E2E journeys against a seeded backend, in [`.github/workflows/frontend-quality-gate.yml`](../.github/workflows/frontend-quality-gate.yml).

## What is not done

- **The old demo pages in `backend/app/` stay.** The plan removes them in Phase 10, but the backend's six Playwright journeys and their committed evidence checksums depend on them. Removing them means rewriting backend evidence, which is its own decision.
- **The `git subtree split` rehearsal** has not been run yet. The work is now committed on branch `frontend`, so it can be.
- **Visual screenshot tests of `/lab` per look** are not written. The E2E journeys run every screen in two looks, but they compare no pixels.
- **Classic dark** has no journey of its own; Classic light and CRT/VHS do.
- **Token contrast gate.** The values marked `provisional` in `src/theme/tokens.css` (the CRT tokens THEMES.md does not give) are not yet checked by a contrast gate. The axe scans check rendered contrast on every screen, and they pass.
- **Most of the 57 React Bits components are library-only.** The registry marks which ones product pages use; the rest appear in `/lab` only.
- **Uploaded files are not real storage.** With the development adapters they live on the backend's disk (`.dev-storage/`). Production still needs a storage provider, a malware scanner and a mail provider.
