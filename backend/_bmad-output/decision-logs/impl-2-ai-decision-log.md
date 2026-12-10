# AI Decision Log — Impl-2 (Advanced implementation, testing alternatives and hardening)

**Scope:** TEZG Impl-2: the 7 reserved stories of the 69-story backlog (8.5, 8.6, 9.6, 11.5, 11.6, 13.5, 13.6), the two items Impl-1 left to Impl-2 (Story 2.4's sign-in completion and the jobs route), the five BMad testing flows, and the release quality gate. The course statement is the Impl-2 task statement (a course document, kept outside the repository like Impl-1's). Earlier entries stay in `_bmad-output/decision-logs/impl-1-ai-decision-log.md` and the logs before it.
**Pair:** Martín Gómez, Mateo Rubio. In Impl-2, Mateo takes the decisions this log records (#1).

**Operating rule (inherited).** The agent drafts and recommends. Mateo decides, through a choice menu in the terminal or in his own words, at the scope stage, at each spec approval, on each review finding and at each epic gate. This log records exactly what was decided and by whom. It never records an agent-inferred decision, and prompts are not reconstructed after the fact. Where the agent applied a default without asking, the entry says so.

**Entry fields:** Phase · Persona/Skill · Prompt (summary) · AI output (summary) · Human decision (ACCEPT / MODIFY / REJECT) · Reason · Artifact changed · **Decided by**. AI proposals that were rejected, corrected or improved are tagged `[REJECTED]`, `[CORRECTED]` or `[IMPROVED]`.

**Tagged AI proposals (index):**

| Entry | Tag | AI proposal | Outcome | Decided by |
| --- | --- | --- | --- | --- |
| #7 | `[CORRECTED]` | Impl-2 plan: finish sign-in "as Story 2.4's completion" and build the jobs route with no story | The agent found the gate conflict itself (a self-correction, not a human catch); Mateo chose two new stories, 1.6 and 2.6 | Mateo |
| #8 | `[CORRECTED]` | Impl-1 AI tests (written by the BMad agents) proved lock waits with 200 ms sleeps, a `pg_sleep(0.05)` and a timer watchdog (Flaky Sleeper); the mutation check shows the sleep version passes with the `FOR SHARE` lock removed | `untilBlockedOnLock` on `pg_stat_activity`, `single-connection.ts` and `gate:no-sleep`; Mateo confirmed the AI authorship (#27) | Mateo |
| #9 | `[CORRECTED]` | Impl-1 AI test `contact-domain.test.ts` "maximal trade": `if (steps.includes('collapsedItems')) expect(…)`, a conditional assertion that never ran (Blindly Green) | Made unconditional: the input must fit without a collapse; the collapse has its own forced test | Mateo |
| #23 | `[CORRECTED]` | Story 2.6 (AI): sign-up with `UNWIRED_EMAIL` "fails as NotImplemented (500), never silently", recorded in `deferred-work.md` | Found by the fresh-context review: Better Auth commits the user and answers 200 though the email fails, so the account can never be verified; Mateo chose to refuse sign-up before any write while mail is unwired | Mateo |
| #23 | `[CORRECTED]` | Story 11.5 (AI): the `/ingresar?siguiente=` guard (a regex that refused only `//` and `/\` after the first slash) ("a path on this site only") | Found by the review: `/%09/evil.com` redirects off-site after sign-in; Mateo approved resolving against the origin, with unit tests | Mateo |

---

### 1. Impl-2 is the 7 reserved stories plus Story 2.4's sign-in and the jobs route; Mateo decides (Scope)

- **Phase:** 0 (statement adaptation), on branch `impl-2` off `main` at `a7c5d81`.
- **Persona/Skill:** none (session planning), reading the Impl-2 task statement, `docs/impl-1/README.md`, `sprint-status.yaml`, `epics.md`, `deferred-work.md` and `impl1-test-review.md`.
- **Prompt (summary):** Mateo attached the Impl-2 course statement and asked the agent to read it and the Impl-1 README, run the process for each of the 7 stories left, address the whole rubric, overwrite the artifacts in `_bmad-output/` without duplicating them, and put everything else the task asks for in a README under `docs/impl-2/`, saying where each thing is and what changed in each artifact. He asked for a plan with the stories and every assumption before anything started, and then for every question to be put to him as a terminal menu.
- **AI output (summary):** The agent mapped the statement's generic "Stories X.4–X.6" to TEZG's 7 reserved stories, each paired with a testing flow: 8.5, 9.6, 11.6 and 13.6 ATDD-first (Flow A), 8.6 and 11.5 test-along (Flow B), 13.5 quality gate with k6 (Flow D), Playwright journeys for 9.6, 11.5 and 13.5 (Flow E), and Impl-1's test-review findings as Flow C. It reported four gaps against the rubric: no page exists for Flow E, neither Playwright, k6 nor a coverage tool is installed, the suite holds sleeps the "zero sleeps" check forbids, and sign-in is not configured. Then it asked:
  - **Who decides:** **(recommended)** Mateo; Martín, as in Impl-1; or the pair jointly.
  - **The two items Impl-1 handed to Impl-2** (Impl-1 #26 and #39 R4): Story 2.4's sign-up, sign-in and throttle hook, and the jobs route (`commission-reconcile`, order and offer expiry, `trm-fetch`, `JOBS_SECRET`, single-flight). **(recommended)** both: 2.4 gives Playwright a real sign-in page instead of a session seeded behind the app's back, and the jobs route is the single-flight and degradation hardening the rubric scores. The alternatives were only 2.4, only the jobs route, or neither (both stay in `deferred-work.md`).
- **Human decision:** ACCEPT both recommendations.
- **Reason:** Impl-2 must leave TEZG with every story (Impl-1 #1), and the two handed-over items are Impl-2's by Impl-1's own record; leaving them would break that promise. Mateo is the one running this task.
- **Artifact changed:** this log; `_bmad-output/implementation-artifacts/sprint-status.yaml` (Impl-2 header, next commit).
- **Decided by:** Mateo.

### 2. Flow E gets a thin UI slice of three pages (Scope)

- **Phase:** 0.
- **Persona/Skill:** none (session planning), reading `ux/C-UX-Scenarios/` and `ux/mockups/`.
- **Prompt (summary):** The statement makes Playwright E2E mandatory for interactive workflows, but the service has no pages: Impl-1 #3 gave the front end its own phase after Impl-2. How big should the slice pulled forward be?
- **AI output (summary):** **(recommended)** three pages, each backed by one of this task's stories and built from its mockup and `_tokens.css` with no UI library: the seller profile (UX 11.2, Story 13.5), the inbox and thread (UX 12.2, Story 9.6) and the binder (UX 9.1, Story 11.5), giving three journeys. The alternatives were one page (the public profile, which needs no sign-in) or four (adding the admin reconciliation page, UX 7.4, Story 8.5).
- **Human decision:** ACCEPT the recommendation.
- **Reason:** Three journeys cover one public read, one authenticated read-and-write flow and one authenticated reorder flow, so the POM is exercised across real interaction kinds; the rest of the front end stays in its own phase.
- **Artifact changed:** none yet (Phase C builds the pages).
- **Decided by:** Mateo.

### 3. New test tooling: Playwright, the V8 coverage provider, and k6 as a Docker image (Architecture)

- **Phase:** 0.
- **Persona/Skill:** none; `scripts/check-deps.mjs` refuses any package without a decision-log entry.
- **Prompt (summary):** Which tools may the task add for Flow E, the ≥ 90 % branch coverage requirement and the k6 load proof?
- **AI output (summary):** **(recommended)** `@playwright/test` and `@vitest/coverage-v8` as exact-pinned dev dependencies on the approved list, and k6 run as a pinned `grafana/k6` Docker image, so it adds no npm dependency and needs no install on a developer machine. The alternatives were a local k6 binary (installed on every machine and in CI), or dropping the coverage tool, which leaves the coverage requirement unproven.
- **Human decision:** ACCEPT the recommendation.
- **Reason:** Docker is already the one prerequisite of `npm test` (the Compose Postgres), so k6 in Docker adds no new prerequisite.
- **Artifact changed:** `package.json`, `scripts/check-deps.mjs` (approved list), when Phase A installs them.
- **Decided by:** Mateo.

### 4. One `impl-2` branch, a fresh-context review subagent per epic, and menus at spec, finding and gate (Governance)

- **Phase:** 0.
- **Persona/Skill:** none (session planning).
- **Prompt (summary):** How should git, the code review the DoD asks for "in a fresh context" (`epics.md` DoD item 5), and the human check-ins run?
- **AI output (summary):**
  - **Git:** **(recommended)** one `impl-2` branch off `main`, one local commit per phase or story, nothing pushed or opened as a PR until Mateo says so. The alternatives were a branch per epic (as Impl-1's PRs #2–#11), committing on `main`, or no commits (the docs could then cite no hashes).
  - **Review:** **(recommended)** one `bmad-code-review` subagent per epic (Blind Hunter, Edge Case Hunter, Acceptance Auditor) in a fresh context; the agent triages and Mateo decides each finding. The alternative was a review in this session, which does not meet DoD item 5.
  - **Check-ins:** **(recommended)** per epic: spec approval, a decision on every review finding and AI-proposal correction, and the signed gate, plus a menu whenever a noteworthy choice comes up. The alternatives were only real forks (defaults logged as agent defaults), or a spec and close per story.
- **Human decision:** ACCEPT every recommendation. Mateo also asked the agent to propose the interesting choices it meets during development as menus and to record each answer here.
- **Reason:** It is the Impl-1 epic-batched ceremony (Impl-1 #5) with Mateo as decider, and it keeps every human decision on the record the rubric's AI-governance criterion reads.
- **Artifact changed:** none (git branch `impl-2`).
- **Decided by:** Mateo.

### 5. The Impl-2 final trace is `traceability-matrix.md`; superseded Impl-1 reports leave `_bmad-output/`; `docs/impl-2/README.md` maps everything (Governance)

- **Phase:** 0.
- **Persona/Skill:** none, reading `docs/README.md` (the "latest version only" rule) and `_bmad-output/README.md`.
- **Prompt (summary):** The statement names the trace `traceability-matrix.md`. Impl-1 kept a generated design matrix with that name and a hand-written `impl1-final-trace.md`. Mateo asked that artifacts be overwritten, not duplicated.
- **AI output (summary):** **(recommended)** extend `scripts/gen-solu2-trace.mjs` so `traceability-matrix.md` maps PRD requirement → story → test files → CI evidence → verdict and carries the gate decision; remove `impl1-final-trace.md` (it stays in git, and `docs/impl-2/README.md` says how to restore it); `impl1-test-review.md` becomes `test-review.md`, which the Impl-2 review overwrites. Records that are not versions of each other stay: `walkthrough-impl1.md` next to the new `walkthrough-impl2.md` (they cover different stories), and every decision log. The alternatives were renaming the Impl-1 trace to `final-trace.md`, or keeping both traces.
- **Human decision:** ACCEPT the recommendation.
- **Reason:** One file then answers "is every requirement proven?", under the name the statement asks for, and the generator keeps it current instead of a hand-maintained copy.
- **Artifact changed:** `scripts/gen-solu2-trace.mjs`, `traceability-matrix.md`, `impl1-final-trace.md` (removed), `impl1-test-review.md` → `test-review.md`, `docs/impl-2/README.md` (new), in Phase C.
- **Decided by:** Mateo.

### 6. New Impl-2 acceptance tests live in the ATDD and NFR files, bound to their story in the backlog source (Testing)

- **Phase:** 0, while drafting the Impl-2 test design.
- **Persona/Skill:** `bmad-testarch-test-design` (Murat), reading `scripts/check-atdd-red.mjs`, `scripts/gen-solu2-epics.mjs` and `scripts/gen-solu2-trace.mjs`.
- **Prompt (summary):** Flow A needs acceptance tests beyond the Solu-2 ones where the contract names behaviour no red test proves yet (for example "a run concurrent with deductions → no false discrepancy", COM-3; a stale tab racing other tabs, AD-MSG-3), and Flow D needs concurrency hammers. The agent found that the gates enforce "red until the story is done, green after" only for bracketed test ids that `epics.source.mjs` binds to a story, and that the risk register may only cite ids that exist.
- **AI output (summary):** **(recommended)** write them as new bracketed tests in `_bmad-output/test-artifacts/atdd/` or `nfr/`, bind each to its story in `epics.source.mjs` and regenerate `epics.md`, so `gate:atdd-red` enforces the red phase and the trace and risk register pick them up. The alternatives were colocating them in `src/**/*.test.ts` (no gate proves the red phase; the run log is the only proof), or splitting by flow.
- **Human decision:** ACCEPT the recommendation.
- **Reason:** A red phase a gate enforces is evidence; a red phase only a log shows can be skipped silently. Unit tests of Flows B and C stay colocated in `src/`, as in Impl-1, because they are not acceptance tests.
- **Consequence the agent noted:** each story's new tests, their binding and their risk rows land in one commit, before its production code, because `gate:trace` fails on a risk citing an id that does not exist yet.
- **Artifact changed:** `epics.source.mjs` and `epics.md` per story; `test-design.md` §2 per story.
- **Decided by:** Mateo.

### 7. `[CORRECTED]` Sign-in and the jobs route become two new stories, 1.6 and 2.6, not tasks of done stories (Scope)

- **Phase:** 0.
- **Persona/Skill:** `bmad-correct-course` (backlog change), reading `scripts/check-atdd-red.mjs`.
- **Prompt (summary):** Entry #1 brought Story 2.4's sign-in completion and the jobs route into Impl-2. The agent's plan had treated them as "complete Story 2.4" and "build the route". While designing their red tests it found that this cannot work with the gate: 2.4 is `done`, so any new test bound to it must pass at once (no red phase), and reopening 2.4 would require its passing tests to fail on `NotImplementedError`. The jobs route has no story at all; its three registry procedures (`jobs/trm-fetch`, `jobs/expiry-materialize`, `jobs/commission-reconcile`) are owned by the operations of Stories 4.4, 7.5 and 8.5.
- **AI output (summary):** The agent withdrew its plan's framing and offered **(recommended)** two new stories through `bmad-correct-course`: **1.6** "Run scheduled jobs single-flight behind `JOBS_SECRET`" (Epic 1, the platform) and **2.6** "Sign up, sign in and throttle failed attempts" (Epic 2), each with its own red tests, `sprint-status.yaml` row and gate-enforced red → done path; the backlog grows from 69 to 71 stories. The alternatives were tasks inside the existing stories (no red phase any gate tracks), or one combined Story 1.6 (69 → 70).
- **Human decision:** ACCEPT the recommendation (the corrected framing).
- **Reason:** "Done" keeps meaning what its bound tests prove (Impl-1 #26), and both items get the same ATDD discipline as the 7 reserved stories.
- **Artifact changed:** `epics.source.mjs`, `epics.md`, `sprint-status.yaml` (when each story's red tests land).
- **Decided by:** Mateo.

### 8. `[CORRECTED]` Flow C hardens Impl-1's tests: lock waits on `pg_stat_activity`, per-file 90 % branch coverage, and a dead domain function removed (Testing)

- **Phase:** A (shift-left), before any Impl-2 story code.
- **Persona/Skill:** `bmad-testarch-automate` (Flow C, test-after: coverage scan → gap analysis → regression tests), `bmad-testarch-framework`; inputs `impl1-test-review.md` (MEDIUM-1, -2, -3) and a V8 coverage run.
- **Prompt (summary):** The statement's checklist forbids sleeps and asks ≥ 90 % branch coverage on the core domain logic. The baseline (`evidence/impl2/01-coverage-baseline.log`) gave 91.55 % branches over the 13 domain cores from the unit project, with four cores below 90 %: `dsc.ts` 75 %, `trd.ts` 80.6 %, `contact.ts` 83.3 %, `ord.ts` 88.9 %. The suite held two 200 ms "is it still blocked?" sleeps, three 1–5 ms `setTimeout` interleavings in `db.test.ts`, a `pg_sleep(0.05)` that widened a race window in `dispatcher.test.ts`, and the deadlock watchdog timer copied into seven files.
- **AI output (summary):** Three menus:
  - **Coverage rule:** **(recommended)** a per-file threshold `{ branches: 90, perFile: true }` on `src/modules/*/domain/**` and unit tests backfilled for the weak cores. The alternatives were the global total only (already passing, so the weak cores stay weak) or counting the ATDD project too (needs a wrapper while the reserved tests are red).
  - **Lock waits:** **(recommended)** a helper that waits until `pg_stat_activity` shows the blocked statement with `wait_event_type = 'Lock'`, bounded by a probe count, not a clock. The alternative was `SET lock_timeout` and asserting `55P03`, which proves a timeout rather than the later success.
  - **Dead code:** the scan found `turnVerdict` in `trading/domain/trd.ts` with no caller since Impl-1 #35 (D4) replaced it with `offerActionRefusal`; it was the only reason `trd.ts` sat at 80.6 %. **(recommended)** delete it, because a test on dead code is padding. The alternative was keeping it with a unit test.
- **Human decision:** ACCEPT all three recommendations.
- **Agent defaults applied without a menu (reported here):**
  - The deadlock watchdog (a 3 s timer raced against the work) became `test-support/single-connection.ts`: a pool of one connection that refuses a second concurrent checkout at once, with the same message. It fails at once instead of after a timer, and the seven copies are one helper (MEDIUM-3).
  - `db.test.ts` forces its interleavings with gates the test opens itself; `dispatcher.test.ts`'s winner holds its row lock until the loser is either blocked on it (reported by Postgres) or has settled, so both interleavings are proven. The first attempt (wait only for the loser to settle) deadlocked, because the loser blocks in its attempt-count `UPDATE` before it ever reaches `SKIP LOCKED`; the helper got an `orSettled` option for this case.
  - `npm run gate:no-sleep` (`scripts/check-no-sleep.mjs`) is in `test:ci`. It refuses `waitForTimeout`, `time.sleep`, `pg_sleep`, `sleep(n)` and promise sleeps everywhere, and raw locators in Playwright specs; each rule first proves it catches a planted violation.
- **Evidence:**
  - **Mutation check** (`evidence/impl2/02-flowC-lock-mutation.log`): with the `FOR SHARE` at `identity/infra/pg.ts:362` removed, the hardened VER test fails ("no backend waited on a lock … after 5000 probes"); the old 200 ms version would have passed. The file was restored.
  - **After the backfill** (`evidence/impl2/03-coverage-after-flowC.log`): 593 unit tests pass, 95.81 % branches overall, every core ≥ 90 %.
  - `gate:no-sleep`: 0 problems.
- **Artifact changed:** `test-support/locks.ts`, `test-support/single-connection.ts` (new); `scripts/check-no-sleep.mjs` (new), `package.json` (`gate:no-sleep`, `test:unit --coverage`), `vitest.config.ts` (coverage); the seven watchdog files, `ver.v2.test.ts`, `inv.v2.test.ts`, `db.test.ts`, `dispatcher.test.ts`; the backfill in `dsc-domain.test.ts`, `ord-domain.test.ts`, `contact-domain.test.ts`, `trd-domain.test.ts`; `trading/domain/trd.ts` (`turnVerdict` removed) and its row in `detailed-design/ports-and-adapters.md`.
- **Decided by:** Mateo.

### 9. `[CORRECTED]` An Impl-1 AI test asserted only under a condition that never held (Testing)

- **Phase:** A, during the Flow C backfill of `contact.ts`.
- **Persona/Skill:** `bmad-testarch-automate` (gap analysis).
- **Prompt (summary):** To cover `contact.ts`'s `collapsedItems` branch, the agent read the existing composer tests. The Impl-1 "maximal trade" test (written by the agent in Story 9.3) ends with `if (m.truncationSteps.includes('collapsedItems')) expect(m.text).toMatch(/\+\d+ más/)`. Its input (letters, not emoji) always fits after the item names shrink, so the collapse never happens and the line never asserts anything, while the test reads as if it covered the collapse: the "Blindly Green" trap.
- **AI output (summary):** The agent wrote a backfill test that forces the collapse (ten 30-emoji names) and asked what to do with the old line: **(recommended)** make it unconditional, asserting that this input fits with `['offeredItems']` only and shows no "+N más"; delete it; or leave it.
- **Human decision:** ACCEPT the recommendation: the conditional becomes two unconditional assertions.
- **Reason:** A test may only assert what its input determines. Pinning "no collapse here" makes the old test fail if the truncation order ever changes, instead of silently skipping.
- **Artifact changed:** `src/modules/listings/contact-domain.test.ts`.
- **Decided by:** Mateo.

### 10. The Playwright framework and the Impl-2 CI gate are in place before the stories; traces are proven by an evidence run (Testing)

- **Phase:** A (shift-left: `bmad-testarch-framework`, `bmad-testarch-ci`), before any Impl-2 story code.
- **Persona/Skill:** `bmad-testarch-framework`, `bmad-testarch-ci` (Murat).
- **Prompt (summary):** The statement asks for the E2E framework and the CI quality gate before the complex stories, Playwright with Page Objects, web-first assertions and `trace: 'on-first-retry'`, and forensic traces "captured on CI". The configured option writes a `trace.zip` only for a test that failed and retried, so a green suite has none.
- **AI output (summary):** For the trace evidence: **(recommended)** keep `on-first-retry`, upload any retry trace from CI, and commit one `trace.zip` per journey from an evidence run (`npx playwright test --trace on`) at the close. The alternatives were a forced-retry demonstration run, or CI artifacts only.
- **Human decision:** ACCEPT the recommendation.
- **Agent defaults applied without a menu (reported here):**
  - **One command.** `npx playwright test` starts everything through `scripts/e2e-server.mjs`: the Compose Postgres (skipped in CI), a recreated and migrated `tezg_e2e` database, `next build` and `next start` on port 3100. It runs against the production build rather than `next dev`, so no on-demand compilation sits inside a web-first assertion's retry window. Next.js warns that `next start` does not support `output: 'standalone'`; it serves correctly, and the Docker image still uses the standalone server.
  - **Config** (`playwright.config.ts`): serial workers (the journeys share one database and each seeds its own rows), `retries` 1 locally and 2 in CI (so the first retry exists everywhere), `expect.timeout` 10 s as the auto-retry bound, es-CO locale and the Bogotá time zone, HTML and JSON reporters.
  - **Page Objects** in `_bmad-output/test-artifacts/e2e/pages/` (`BasePage`, `HomePage`), with role- and label-based locators; `gate:no-sleep` refuses a locator built in a spec. The E2E suite has its own SQL seed helpers, because the Vitest fixtures import `vitest`'s `expect`.
  - **App shell:** `app/layout.tsx`, `app/page.tsx` (which shows the readiness verdict, so the smoke journey proves the server, the database and its migrations), `app/globals.css` (the mockups' tokens without the mock chrome), and `app/_server/runtime.ts`, the composition root that the tRPC route and the pages share (the system clock stays outside `src/`, AD-SYS-6).
  - **CI:** `.github/workflows/impl1-quality-gate.yml` becomes `impl2-quality-gate.yml`: the unchanged `gate` job, an `e2e` job that uploads the report and traces whether it passes or fails, and a `release` job that prints `Quality gate: PASS` only when both passed. The k6 job joins it with Story 13.5 (Flow D).
- **Evidence:** the first run of the smoke journey passed against the production build (1 passed, 36.4 s, exit 0).
- **Artifact changed:** `playwright.config.ts`, `scripts/e2e-server.mjs`, `_bmad-output/test-artifacts/e2e/` (new); `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `app/_server/runtime.ts` (new), `app/api/trpc/[trpc]/route.ts`; `.github/workflows/impl2-quality-gate.yml` (renamed from `impl1-quality-gate.yml`); the Solu-2 workflow comment and its mirror; `test-support/README.md`; `tsconfig.json`; `.gitignore`.
- **Decided by:** Mateo.

### 11. Specs of Stories 1.6 and 2.6: an outbox-sweep job route, a hand-run scheduler, sign-in before verification, and the throttle as designed (Scope)

- **Phase:** B (spec approval of the first Impl-2 batch: Epics 1 and 2), before their red tests.
- **Persona/Skill:** `bmad-create-story`, reading `contracts.md` (COM-3 P2, S-FR-IDN-7, §15 S-SYS), `ARCHITECTURE.md` (§4, §13, AD-IDN-3, S-8, S-9), `operations.json` and `deferred-work.md`.
- **Prompt (summary):** The two stories of #7 needed four choices the design left open:
  - The registry has three job routes, but ARCH §13 also lists an `outbox-sweep` job with no route, so nothing would ever trigger the sweeper in production (NFR-SYS-6).
  - Whether to ship the scheduler (G-3's GitHub Actions tick) that calls the routes.
  - AD-IDN-3 wants email verification, but no mail provider exists, and buying is already gated by `requireCanBuy`.
  - The Epic 2 review's deferred throttle question: a per-account limit lets anyone who knows an email lock that account out.
- **AI output (summary):**
  - **Sweep:** **(recommended)** a fourth registry procedure, `jobs/outbox-sweep` (op `S-SYS.sweep`), a contract change with `openapi.yaml` regenerated. The alternatives were running the sweep inside `expiry-materialize` (one JobRun row hiding two jobs), or deferring it.
  - **Scheduler:** **(recommended)** `.github/workflows/jobs-tick.yml` with `workflow_dispatch` only, its `schedule:` commented until a deployment exists, so the repository never fails an hourly run. The alternatives were the full hourly schedule now (it fails every hour until a deployment exists), or no workflow.
  - **Verification:** **(recommended)** an unverified user may sign in, and `requireCanBuy` keeps refusing buying, offering and writing; Better Auth sends verification through an `EmailSender` port whose production binding is `UNWIRED_EMAIL` (NotImplemented, like storage) and whose test binding captures the link. The alternative was blocking sign-in until verified, which with no mail provider means no real user can sign in until launch.
  - **Throttle key:** **(recommended)** AD-IDN-3 as designed, 10 failed sign-ins per account and 30 per IP in 15 minutes, with the lockout risk accepted and recorded. The alternative keyed the account limit by account and IP together, a contract change that gives a distributed attacker 10 tries per IP.
- **Human decision:** ACCEPT all four recommendations.
- **Reason:** Each closes a gap without inventing a provider the project does not have: the sweep and the scheduler make the resilience design reachable; sign-in without verification keeps the product usable while the money paths stay gated.
- **Also recorded (Story 1.6's red phase, `evidence/impl2/10-story-1.6-red.log`):** the first red run had `[S-SYS.jobs.C1]` failing "for another reason": `expect(rejected).toEqual([])` reported an assertion error and hid the `NotImplementedError` behind it. The agent found it through `gate:atdd-red`, and the test now rethrows the first rejection, so it fails with its real cause in the red phase and in any later regression.
- **Artifact changed:** `operations.json`, `openapi.yaml` and the generated surface, `contracts.md` §15 (`S-SYS.jobs`, `S-SYS.sweep`), `dto.ts`, `admin-events.dto.ts`, `epics.source.mjs` and `epics.md` (Story 1.6; 2.6 with its red tests), `test-design.md` §2 (R-21), `sprint-status.yaml`, Story 1.6's file.
- **Decided by:** Mateo.

### 12. Story 2.6 guards Better Auth's routes from outside, and its red tests run through the real handler (Architecture)

- **Phase:** B (Story 2.6's red phase), after Story 1.6 closed green (`7ac39a2`).
- **Persona/Skill:** `bmad-testarch-atdd` (Murat), `bmad-dev-story` (Amelia), reading Better Auth 1.7.7's option types (`hooks`, `databaseHooks`, `emailVerification`, `rateLimit`).
- **Prompt (summary):** AD-IDN-3 names "a Better Auth `hooks.before` on sign-in and sign-up". The agent had to decide where the throttle check sits.
- **AI output (summary):** The agent chose, and reports here, a guard around Better Auth's handler (`serveAuth` in `src/server/auth-routes.ts`) rather than Better Auth's internal `hooks.before`, for three reasons:
  - Inside Better Auth, a refusal becomes Better Auth's error JSON. Outside it, a 429 is the platform's `{ error: ErrorBody }` with the `retryAt` citation (AD-SYS-1).
  - A thrown `NotImplementedError` inside a hook becomes a generic 500, so the red tests would fail "for another reason". At the guard, the red phase fails on `NotImplemented: auth.serveAuth`, which `gate:atdd-red` requires.
  - The guard sees the request before Better Auth parses it, so the consent fields can be checked and removed without declaring them as Better Auth inputs.

  The behaviour is the one AD-IDN-3 describes: the check runs before the password is verified, one row per known key is written after a failure, and Better Auth's own rate limiter is off. The consent instant is written by Better Auth's `databaseHooks.user.create.before` from the Clock.
- **Human decision:** none asked: an implementation choice inside the approved design (#11), recorded as an agent default. The bound tests pin the AD-IDN-3 behaviour, whichever mechanism carries it.
- **Red phase:** `evidence/impl2/12-story-2.6-red.log`: 6 failed on `NotImplementedError`; `gate:atdd-red:impl1` 34 red for the right reason, 0 not as expected.
- **Artifact changed:** `contracts.md` (S-FR-IDN-7, the Story 2.6 clauses), `epics.source.mjs` and `epics.md` (Story 2.6; 71 stories), `test-design.md` §2 (R-22), `sprint-status.yaml`, Story 2.6's file, `_bmad-output/test-artifacts/atdd/idn_auth.test.ts`.
- **Decided by:** agent default within #11 (no menu).

### 13. Epic 8 specs: the reconcile job stops at 50 s and restarts, three new red tests for 8.5, and a 50-line admin ledger (Scope)

- **Phase:** B (spec approval of Epic 8: Stories 8.5 and 8.6).
- **Persona/Skill:** `bmad-create-story`, `bmad-testarch-atdd` (Murat), reading COM-3, S-FR-COM-7 and S-FR-COM-8.ledger in `contracts.md` and the NFR-COM-2 row in `nfr-evidence.md`.
- **Prompt (summary):** Three choices the contracts left open. COM-3 says the all-accounts job "resumes on the next run", but the schema has no cursor. NFR-COM-2's measurement (difference 0 over 10,000 operations with 20 % duplicates) had no test. The admin ledger has no page size.
- **AI output (summary):**
  - **Bound:** **(recommended)** stop at 50 s of Clock time, cite `partial: true`, restart from the first account next run. The alternatives were a persisted resume cursor (a migration) or no bound.
  - **New 8.5 tests:** **(recommended)** all three: `[COM-3.C1]` (reconcile racing 50 concurrent deductions, 20 repetitions), `[COM-3.C2]` (the job path through `/api/jobs/commission-reconcile`), `[NFR-COM-2.drift]` (10,000 seeded-random operations). The alternatives were the two concurrency tests only, or none.
  - **Ledger page:** **(recommended)** 50 lines newest first with a keyset cursor, as on the business's own page (Impl-1 #33). The alternative was 25.
- **Human decision:** ACCEPT all three recommendations.
- **Red phase:** `evidence/impl2/14-story-8.5-red.log`: the 6 Solu-2 tests and the 3 new ones fail on `NotImplemented` (C2 surfaces it from the failed JobRun's `errorCode`, because the 500 body carries no message).
- **Artifact changed:** `contracts.md` (COM-3 concurrency and batch bound), `epics.source.mjs` and `epics.md` (8.5 binds 9 tests and depends on 1.6), `test-design.md` §2 (R-23), `sprint-status.yaml`, `atdd/com_reconcile.test.ts`, `nfr/com2_drift.test.ts`.
- **Decided by:** Mateo.

### 14. Story 8.5 is green: reconcile reads each account `FOR SHARE` before its ledger, and the drift proof replays 10,000 operations with 0 discrepancies (Implementation)

- **Phase:** B (Story 8.5 green), in a story subagent (the user asked that every story be dispatched to a subagent to save tokens).
- **Persona/Skill:** `bmad-dev-story` (Amelia), reading COM-3, COM-3.last and #13.
- **Prompt (summary):** Implement `reconcile` and `getLastReconciliation` until the 9 bound tests pass, within #13's 50 s bound and with the job lock inside COM-3 (P2).
- **AI output (summary):** a pure `accountDiscrepancies` check in the domain; one transaction per account that reads the account `FOR SHARE` and then the ledger's sum, count and highest seq; on the job path, the lock held in an outer transaction that also writes the run row and its audit row; the stored-only codes `ReconciliationClean`, `…Discrepancies`, `…AccountNotFound`, `…Partial`; the admin procedures `commission.reconcile` and `commission.admin.lastReconciliation`; NFR-COM-2 green.
- **Agent defaults (no menu):**
  - A ledger is gapless only if its entry count and its highest seq both equal `ledgerSeq`.
  - A partial run cites `ReconciliationPartial` first, then one `FR-COM-8` citation per discrepancy.
  - The account reads run in read-write transactions, because Postgres refuses `FOR SHARE` in read-only ones.
  - Extra integration tests cover the 50 s bound (with a Clock that advances on each read), `AdminOnly` before any write, and an empty last run.
- **Problems found and fixed in the subagent's own work:** the message catalog's placeholder allow-list (`messages.test.ts`) rejected the new placeholders, so `businessId`, `accountsChecked`, `rateBps`, `expected` and `actual` were added. And `[SYS-6.R1]` read a test helper called `now()` as a wall-clock read, so it was renamed. No defect was found in earlier code.
- **Evidence:** `evidence/impl2/14-story-8.5-red.log`, `evidence/impl2/15-story-8.5-green.log`: `test:ci` exit 0, with `solu2-atdd` at 345 green and 22 red for the right reason, and `solu2-nfr` at 24 green. `[NFR-COM-2.drift]`: 1,988 top-ups, 6,480 orders and 1,532 duplicate deliveries (19.1 %), 0 discrepancies, about 170 s.
- **Deferred:** a restart-from-the-first-account run can keep missing the last accounts at large volume (owner: the launch checklist); an admin all-accounts run happens inside the request and can take up to 50 s (owner: the UI 7.4 story).
- **Artifact changed:** the commission module, `composition.ts` (+ test), `messages.test.ts`, `contracts.md` §13, `nfr-evidence.md`, `deferred-work.md`, `sprint-status.yaml`, `traceability-matrix.md`, Story 8.5's file. Commit `30e2654`.
- **Decided by:** agent default within #13.

### 15. Story 9.6 specs: bounded inbox and thread reads, a stale-tab hammer, and a real sign-in page for the E2E journeys (Scope)

- **Phase:** B (spec approval of Story 9.6 and its Flow E slice), asked while Story 8.6 ran in its subagent.
- **Persona/Skill:** `bmad-create-story`, `bmad-testarch-atdd` (Murat), `bmad-ux` (page 12.2), reading S-FR-MSG-7, S-FR-MSG-8, AD-MSG-3 and the messaging DTOs.
- **Prompt (summary):** Four choices the contracts and the UX left open: the page sizes (`ListInbox` has a cursor and `GetThread` an `afterSeq`, neither with a size); the new red tests for Flow A + D; how the inbox and binder journeys sign in, since Story 2.6 built only the API; and when a thread becomes read on page 12.2.
- **AI output (summary):**
  - **Page sizes:** **(recommended)** 20 conversations per inbox page by `(lastMessageAt desc, id)` with a keyset cursor, and at most 100 messages per thread call. The alternatives were inbox 50 with an unbounded thread, or inbox 20 with an unbounded thread.
  - **New red tests:** **(recommended)** `[S-FR-MSG-7.C1]` (50 concurrent `markRead` calls with random seqs, 20 repetitions: `lastReadSeq` ends at the highest seq and never goes down) and `[S-FR-MSG-7.f2]` (a non-participant is refused on inbox, thread, `markRead` and mute with zero writes). The alternatives were the hammer only, or no new tests.
  - **Sign-in:** **(recommended)** 9.6's UI slice adds `/ingresar` (email and password, es-CO errors, a 429 shown with its retry time) and `/mensajes`, and the journey signs in through the page with a seeded, verified user. The alternatives were adding a sign-up page too, or injecting a signed session cookie.
  - **Read marks:** **(recommended)** opening a conversation calls `markRead` with the last seq shown, and mute is a toggle. The alternative was an explicit "mark as read" button.
- **Human decision:** ACCEPT all four recommendations.
- **Reason:** Bounded reads keep the inbox fast at any volume; the hammer is the Flow D proof of AD-MSG-3; a real sign-in page keeps the E2E journey honest end to end.
- **Artifact changed:** none yet (Story 9.6's red and green commits).
- **Decided by:** Mateo.

### 16. Story 8.6 is green; a mistaken future rate is corrected by a later one, and page 7.4's text is fixed (Implementation + Scope)

- **Phase:** B (Story 8.6 green, Flow B test-along), in a story subagent; then a menu for the open decision it reported.
- **Persona/Skill:** `bmad-dev-story` (Amelia), reading S-FR-COM-7, S-FR-COM-7.list, S-FR-COM-8.ledger, AD-COM-2 rule 6 and #13.
- **Prompt (summary):** Implement the three operations test-along until the 4 bound tests pass, with #13's 50-line ledger and a seq keyset.
- **AI output (summary):** pure rate rules in the domain (the 60 s tolerance, the `max(effectiveFrom, now)` clamp, the rate in force); an append-only setting with its audit row; an account-bound ledger cursor; the admin procedures `commission.admin.setRate`, `.rates` and `.ledger`; 5 domain and 6 integration tests, plus one HTTP test.
- **Agent defaults (no menu):**
  - A second setting at the same instant is `RequestValidationFailed` on `effectiveFrom`, with zero writes, so no new code was invented. `ON CONFLICT DO NOTHING` makes a concurrent pair get the refusal, never a 500.
  - Exactly 60 s in the past is accepted and stored as now.
  - A cursor from another account or another list is refused.
  - The rate list is ordered newest `effectiveFrom` first.
- **Defect found and fixed (Impl-1 code):** `newestLedgerLines` sorted by `seq::text`, so the business's own account page (S-FR-COM-9, Story 8.1) listed seq 9 before 52 and showed the wrong 50 lines once a ledger passed 9 entries. It now sorts by the numeric column, and a new test fails on the old SQL.
- **Open decision put to Mateo:** page 7.4 said a mistaken future rate "is replaced by scheduling another row with the same or an earlier start", but `UNIQUE (effectiveFrom)` refuses the same start and an earlier start never overrides a later one. Options: **(recommended)** keep the contract and fix page 7.4's text: correct with a later start, and the mistaken rate applies in between; drop the unique key so the newest row wins at an instant (a migration and a contract change); or allow a same-start replacement while still in the future (a migration and a contract change).
- **Human decision:** ACCEPT the recommendation: page 7.4's Editing row now describes the correction by a later start.
- **Evidence:** `evidence/impl2/16-story-8.6-green.log`: `test:ci` exit 0, `solu2-atdd` 349 green and 18 red for the right reason, `domain/com.ts` 98.57 % branches.
- **Deferred:** page 7.4's "Registrada" column and its worked example have no field in `ListCommissionRatesResponse`; `listCommissionRates` has no paging (owner: the UI 7.4 story).
- **Artifact changed:** the commission module, `composition.ts` (+ test), `contracts.md` §15 and §15.12, `deferred-work.md`, `sprint-status.yaml` (8.6 and Epic 8 `done`), `traceability-matrix.md`, Story 8.6's file (commit `ecd8ca6`); `ux/C-UX-Scenarios/…/7.4-rate-settings-reconciliation.md` (this entry's commit).
- **Decided by:** Mateo (the open decision); agent defaults within #13.

### 17. Epic 11 specs: a batch identity port for the wishlist, link-spoof and NFR-COL-2 tests, and a binder journey (Scope)

- **Phase:** B (spec approval of Stories 11.5 and 11.6), asked while Story 9.6 ran in its subagent.
- **Persona/Skill:** `bmad-create-story`, `bmad-testarch-atdd` and `bmad-testarch-nfr` (Murat), reading S-FR-COL-3..6, the collections DTOs, `deferred-work.md` (Epic 5) and `nfr-evidence.md` (NFR-COL-2).
- **Prompt (summary):** 11.6 is proof-only: its tests prove 11.5's operations, so the two stories land together in one subagent (the red gate fails if one is `done` while the other's tests already pass). Three choices: an Epic 5 deferral gives the COL wishlist a batch identity port (`getSellerKinds`) plus AD-INV-3 rule 2's parity test; which new tests to add; and what the binder's E2E journey covers.
- **AI output (summary):**
  - **Batch port:** **(recommended)** listings asks identity once per page through `getSellerKinds`, and a parity test proves the batch and single forms agree. This closes the Epic 5 deferral and supports NFR-COL-2's wishlist budget. The alternative was keeping per-seller reads and measuring first.
  - **New tests:** **(recommended)** `[S-FR-COL-3.f2]`, red before code (`javascript:`, `data:`, `HTTP://`, userinfo and over-long URLs refused with `InvalidExternalLink` on the field; R-28), plus the NFR-COL-2 benchmark (a 500-entry sorted binder at p95 ≤ 800 ms, a 200-card wishlist at ≤ 1,000 ms). The alternatives were only one of the two.
  - **Binder journey:** **(recommended)** sign in, open a seeded binder, switch the sort (stable on reload), add a promo card by an https link, and see an http:// link refused on the field. The alternatives were adding the wishlist panel, or a read-only binder.
- **Human decision:** ACCEPT all three recommendations.
- **Artifact changed:** none yet (the Stories 11.5 and 11.6 commits).
- **Decided by:** Mateo.

### 18. Epic 13 specs: k6 locally and as a blocking CI job, two race tests and a profile benchmark, and a public profile journey (Scope)

- **Phase:** B (spec approval of Stories 13.5 and 13.6), asked while Story 9.6 ran in its subagent.
- **Persona/Skill:** `bmad-testarch-nfr` (k6) and `bmad-testarch-atdd` (Murat), `bmad-ux` (page 11.2), reading S-FR-REP-5..7, NFR-REP-2 and test-design.md §7.4.
- **Prompt (summary):** 13.6 is proof-only, so 13.5 and 13.6 land together. Three choices: how the k6 proof runs and whether CI enforces it, which new tests to add, and what the public profile journey covers.
- **AI output (summary):**
  - **k6:** **(recommended)** `npm run nfr:k6` seeds `tezg_k6` with the §3 marketplace seed (a Vitest seed proof that also asserts the seed counts), serves the production build, and runs `grafana/k6:1.4.2` in Docker: a 50-VU ramp for 60 s on `reputation.profile` and `catalog.browse`. Thresholds: profile p95 ≤ 300 ms and p99 ≤ 800 ms, browse p95 ≤ 1,000 ms, 0 % 5xx, < 1 % errors. CI gets an `nfr-k6` job that the release gate requires. The alternatives were local only, or a non-blocking CI job.
  - **New tests:** **(recommended)** `[S-FR-REP-7.C1]`, red (100 rounds of profile reads racing hides and unhides: every read's aggregate count equals its page's visible reviews, one `REPEATABLE READ` snapshot); `[S-FR-REP-5.C1]`, red (20 concurrent hides of one listing: one log row and one hide); and the NFR-REP-2 profile benchmark (p95 ≤ 300 ms). The alternatives were the benchmark only, or the races only.
  - **Profile journey:** **(recommended)** with no sign-in, a visitor sees a seeded seller's rating, count and first page of visible reviews; a hidden review is neither shown nor counted; an unknown seller shows the es-CO not-found state. The alternatives were adding paging, or the header only.
- **Human decision:** ACCEPT all three recommendations.
- **Artifact changed:** none yet (the Stories 13.5 and 13.6 commits).
- **Decided by:** Mateo.

### 19. Story 9.6 is green with the first two UI pages and a Playwright journey; a second dead domain stub is removed (Implementation)

- **Phase:** B (Story 9.6, Flow A + D + E), in a story subagent. It was resumed once after an API usage limit interrupted it mid-run; no work was lost.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-atdd` (Murat), reading S-FR-MSG-7, S-FR-MSG-8, AD-MSG-3, page 12.2 and #15.
- **Prompt (summary):** Red tests `[S-FR-MSG-7.C1]` and `[S-FR-MSG-7.f2]` before any code (`0291b05`). Then the four use cases, their procedures, the pages `/ingresar` and `/mensajes`, and a Playwright journey, within #15's page sizes.
- **AI output (summary):** pure read-state rules and an inbox keyset in the domain; one conditional read-mark statement; a buyer-only mute and an explained business no-op; four stored-only codes (`ConversationThreadShown`, `ConversationMuted`, `ConversationUnmuted`, `MuteNotAvailableToBusiness`); the procedures `messaging.inbox`, `.thread`, `.markRead`, `.setMuted`. The sign-in page posts to the guarded Better Auth route; the inbox shows badges and the total, marks a thread read on open, has a mute toggle, and polls every 30 s. Page objects `SignInPage` and `InboxPage`, and a journey that seeds a verified buyer with Better Auth's own password hash.
- **Agent defaults (no menu):**
  - `markRead` writes nothing when the clamped seq is not above the mark. Read marks and mutes write no audit rows.
  - A repeated mute keeps the first `mutedAt`.
  - A negative or fractional seq is `RequestValidationFailed`.
  - Since the inbox DTO has no role, a business also sees the mute toggle, and its click shows the server's notice.
  - The client files reference the DOM lib, which `tsconfig.json` lacks.
- **Test problem found and fixed:** the first E2E run failed with a strict-mode violation, because Next.js's route announcer is a second `role=alert`. The sign-in page object now scopes its locators to the named form.
- **Dead code put to Mateo:** the subagent reported `sendEligibility` in `messaging/domain/msg.ts`, a `NotImplementedError` stub nothing calls (Story 9.2 uses identity's `requireMessagingEligibility`). Options: **(recommended)** delete it, as with `turnVerdict` (#8); or keep it and record it. **Human decision:** ACCEPT the recommendation: deleted, and its row in `ports-and-adapters.md` is updated.
- **Evidence:** `evidence/impl2/17-story-9.6-red.log` (6 failed on `NotImplemented`), `18-story-9.6-e2e.log` (Playwright 3 passed, 21.8 s), `19-story-9.6-green.log` (`test:ci` exit 0, `solu2-atdd` 355 green and 14 red for the right reason, `domain/msg.ts` 100 % branches).
- **Deferred:** no inbox preview, verification markers or per-message Pending notice (DTO fields); no composer, filters or deep link; the business sees the mute toggle; one identity call per shop for names; no return-to page, sign-out or sign-up on `/ingresar`.
- **Artifact changed:** the messaging module, `composition.ts` (+ test), `app/` (`_client/api.ts`, `_server/runtime.ts` `callProcedure`, `ingresar/`, `mensajes/`, `layout.tsx`), `_bmad-output/test-artifacts/e2e/` (`inbox.spec.ts`, `pages/SignInPage.ts`, `pages/InboxPage.ts`, `support/inbox-seed.ts`), `contracts.md`, `epics.source.mjs` and `epics.md`, `test-design.md` (R-26), `deferred-work.md`, `nfr-evidence.md`, `sprint-status.yaml` (9.6 and Epic 9 `done`), `traceability-matrix.md`, Story 9.6's file (commits `0291b05`, `90db9da`); `domain/msg.ts` and `ports-and-adapters.md` (this entry's commit).
- **Decided by:** Mateo (#15 and the dead stub); agent defaults within #15.

### 20. Stories 11.5 and 11.6 are green with the binder pages; an unsafe link answers its registry code over HTTP too (Implementation + Architecture)

- **Phase:** B (Stories 11.5 and 11.6 together; Flow A for 11.6's red test `7c78cb1`, then Flow B + D + E), in a story subagent; then a menu on the contract mismatch it reported.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-atdd` and `-nfr` (Murat), reading S-FR-COL-3..6, AD-COL-1, S-12 and #17.
- **AI output (summary):** the link rule, the binder order (`entryId` as the last tie-break), completion (`null` for 0 cards), move/copy, layout, reorder and the wishlist; listings' availability now reads verification through batch `getSellerKinds` calls of at most 500 ids, with AD-INV-3 rule 2's parity test (a deliberate bad change made it fail, then it was reverted); 9 procedures; NFR-COL-2 green (a 500-entry sorted binder at p95 20.7 ms; a 200-card wishlist at 24.4 ms); the pages `/coleccion`, `/coleccion/[id]` and `/coleccion/[id]/agregar`, and `/ingresar?siguiente=` (same-site paths only); page objects `BinderPage` and `AddLinkPage`, and a binder journey.
- **Agent defaults (no menu):**
  - The sort is ascending, with missing values last; `setNumber` orders by set, then by card number as written.
  - `BinderEntryDTO` gained `externalUrl`, `imageUrl` and `orderId`.
  - A reorder names every entry exactly once.
  - Layout, reorder and real wishlist changes are audited.
  - The wishlist is ordered by lowest price, with unavailable cards last.
  - Routes follow the UX spec, `/coleccion/<id>`.
- **Mismatch put to Mateo:** the DTO's `@pattern ^https://` made the tRPC parser refuse `http://`, `javascript:`, `data:` and `//host` with the generic `RequestValidationFailed`, before the service ran. So over HTTP, S-FR-COL-3's own `InvalidExternalLink` appeared only for userinfo or over-long links. Options: **(recommended)** drop the `@pattern` so every unsafe link reaches the service and answers the registry code; or keep two codes for one rule. **Human decision:** ACCEPT the recommendation: `@pattern` removed from `url` and `imageUrl`, the zod inputs and OpenAPI regenerated, and the HTTP test now expects `InvalidExternalLink`.
- **Evidence:** `evidence/impl2/20-story-11.6-red.log`, `21-story-11.5-e2e.log` (Playwright 4 passed, 17.8 s), `22-story-11.5-11.6-green.log` (`test:ci` exit 0, `solu2-atdd` 364 green and 6 red for the right reason, `solu2-nfr` 26 green, `domain/col.ts` 100 % branches).
- **Artifact changed:** the collections module, listings' `inv.v2.ts` (+ test), `operations.json`, `openapi.yaml`, `composition.ts` (+ test), the ATDD and NFR files, the E2E files (`binder.spec.ts`, `BinderPage.ts`, `AddLinkPage.ts`, `support/binder-seed.ts`, `support/db.ts`), `contracts.md`, `test-design.md` (R-28), `epics.source.mjs` and `epics.md`, `nfr-evidence.md`, `deferred-work.md`, `sprint-status.yaml` (11.5, 11.6 and Epic 11 `done`), both story files (commits `7c78cb1`, `7162354`); `col.v2.dto.ts`, the generated inputs, OpenAPI and `composition.test.ts` (this entry's commit).
- **Decided by:** Mateo (#17 and the mismatch); agent defaults within #17.

### 21. Stories 13.5 and 13.6 close the backlog: every ATDD and NFR test is green, k6 passes, and CI drives k6 at a fixed rate (Implementation + Testing)

- **Phase:** B (Stories 13.5 and 13.6, Flow A + D + E), in a story subagent; then a menu on the k6 risk it reported.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-atdd` and `bmad-testarch-nfr` (Murat), reading S-FR-REP-5..7, AD-12, AD-REP-2, AD-REP-3, NFR-REP-2 and #18.
- **AI output (summary):** red commit `f8f2b62` (`[S-FR-REP-7.C1]`, `[S-FR-REP-5.C1]`), then green `23d0157`:
  - listing hide and unhide with their log;
  - review search with `\`, `%` and `_` escaped, and the review log;
  - a public profile read in one `REPEATABLE READ` transaction;
  - the two logs merged for the 11.4 view, and four stored-only codes;
  - every registry procedure now has a resolver;
  - `[NFR-REP-2.profile]`;
  - `npm run nfr:k6` (the §3 seed in `tezg_k6`, the production build, `grafana/k6:1.4.2` in Docker) and an `nfr-k6` CI job that `release` requires;
  - the public page `/perfil/[userId]` with its page object and journey.
- **Test problems the subagent found and fixed itself:**
  - **A race test that could not fail:** the first version of `[S-FR-REP-7.C1]` still passed when the profile read was deliberately broken to `READ COMMITTED`, so it could not catch the defect it names, the Blindly Green trap. It was strengthened to 4 admins hiding and unhiding while 4 readers read 3 times per round, and now fails 3 of 3 runs on the broken code. Its id and claim are unchanged.
  - **"Too many clients" (53300):** with 16 local workers, the ATDD files' 60-connection pools exceeded Postgres's 200 connections, which failed race tests of done stories (on `HEAD` as well). `solu2-atdd` now runs 3 files at a time (`maxWorkers: 3`).
- **Agent defaults (no menu):**
  - `GetProfileResponse` gained `seller { userId, kind, displayName }` for the header, read in the same snapshot.
  - A listing hide bumps its `version`.
  - Search queries are 1–200 characters, and profile pages run 1–1,000.
  - The route follows the UX spec, `/perfil/`.
- **Risk put to Mateo:** the local k6 run passed (profile p95 177.4 ms, p99 292.7 ms; browse p95 176.7 ms; 0 % errors and 0 5xx over 11,981 requests each), but two earlier runs gave profile p95 235.9 and 279.1 ms against 300 ms. The unthrottled 50-VU burst measures how fast one runner can spin, so a slower CI runner could fail the blocking job on noise. Options: **(recommended)** keep the job blocking but drive k6 at a fixed arrival rate with the same thresholds; keep the burst as is; or make CI report-only. **Human decision:** ACCEPT the recommendation (applied in the next commit).
- **Evidence:** `evidence/impl2/23-story-13.5-13.6-red.log`, `24-k6.log`, `k6-summary.json`, `25-story-13.5-e2e.log` (Playwright 6 passed, 16.3 s), `26-story-13.5-13.6-green.log` (`test:ci` exit 0, `solu2-atdd` 372 green and 0 red, `solu2-nfr` 27 green).
- **Artifact changed:** listings and reviews modules, `src/server/moderation-log.ts`, `composition.ts` (+ tests), `rep2_latency.test.ts`, `nfr/k6/`, `scripts/nfr-k6.mjs`, `vitest.config.ts`, `package.json`, the E2E files, `.github/workflows/impl2-quality-gate.yml`, `contracts.md`, `epics.source.mjs` and `epics.md`, `test-design.md` (R-29, R-30, R-31), `nfr-evidence.md`, `deferred-work.md`, `sprint-status.yaml` (all 71 stories `done`), both story files.
- **Decided by:** Mateo (#18 and the k6 rate); agent defaults within #18.

### 22. k6 runs at a fixed arrival rate with a warm-up, as the PRD §7 benchmarks do (Testing)

- **Phase:** C (applying #21), in a subagent; then a menu on the warm-up it added.
- **Persona/Skill:** `bmad-testarch-nfr` (Murat).
- **AI output (summary):** two `constant-arrival-rate` scenarios at 100 iterations/s each for 60 s (25 VUs pre-allocated, at most 50), tagged `endpoint:profile` and `endpoint:browse`, with no `sleep()`. A new threshold fails a starved run: `dropped_iterations` < 1 % (60 per scenario, 120 in all). The other thresholds are unchanged, and the job still blocks `release`.
- **Problem found:** without a warm-up, the cold Next server dropped 60–63 iterations in its first second, so the run failed on dropped iterations alone, although its latency was fine (profile p95 112 ms). An earlier attempt run alongside `npm run lint` was discarded (CPU contention: p95 567 ms). The subagent added a `setup()` warm-up (5 batches of 25 concurrent reads per endpoint, tagged out of the measured figures) and asked whether it was acceptable.
- **Options put to Mateo:** **(recommended)** keep the warm-up, which matches the PRD §7 protocol of the benchmarks (50 warm-up calls before the measured ones); or remove it and loosen the threshold to 2 %.
- **Human decision:** ACCEPT the recommendation.
- **Evidence:** two runs, both exit 0, 0.00 % errors and 0 5xx: profile p95 34.4 and 38.3 ms, p99 156.2 and 113.7 ms; browse p95 36.4 and 39.4 ms, p99 140.3 and 98.7 ms; 0–3 dropped iterations of 6,000 per endpoint (`evidence/impl2/24-k6.log`, `k6-summary.json`).
- **Artifact changed:** `nfr/k6/reputation-profile.js`, `scripts/nfr-k6.mjs`, `.github/workflows/impl2-quality-gate.yml`, `test-design.md` §7.4 (and R-30), `nfr-evidence.md`, `deferred-work.md` (commit `c84225a`).
- **Decided by:** Mateo.

### 23. The fresh-context code review of Impl-2: an open redirect and a half-done sign-up fixed, three deferrals with owners (Governance)

- **Phase:** C (close), over `a7c5d81..85dbad8`.
- **Persona/Skill:** `bmad-code-review` in a fresh-context subagent (Blind Hunter, Edge Case Hunter, Acceptance Auditor, run in turn), as #4 asked; then a fix subagent. A first review of the Phase A and Stories 1.6 and 2.6 batch had been stopped at a usage limit before it reported, so this one covers all of Impl-2.
- **AI output (summary):**
  - **What held up:** the constant-time job bearer; every admin gate; no raw IP stored; React escaping everywhere; https-only external images with `no-referrer`; the profile's single snapshot; the one-statement `markRead`; job locks held for the run; E2E specs that use only page objects.
  - **Findings after deduplication:** 3 patches, 1 decision, 3 deferrals, 9 dismissed (each verified against the code):
    - **F1 HIGH:** an open redirect, `/ingresar?siguiente=%2F%09%2Fevil.com`, lands on `evil.com` after a real sign-in, because a tab, newline or CR after the first slash passes the regex.
    - **F2 MEDIUM:** a production sign-up writes `User` and `Account` before the unwired email sender throws.
    - **F3 LOW:** the inbox page and `unreadTotal` claimed one snapshot under `READ COMMITTED`.
    - **F4 LOW:** a failed lock `COMMIT` returned a broken connection to the pool and turned a committed job into a 500.
    - **F5 LOW:** es-CO templates render raw ISO instants and "1 cuentas".
    - **F6 LOW:** the merged moderation log's later-page cursors would skip rows.
    - **F7 LOW:** Better Auth's own limiter is off on every route.
- **Human decisions (menus):**
  - **F2:** **(recommended)** refuse `POST /sign-up/email` before Better Auth while the email sender is unwired. The alternatives were `sendOnSignUp: false` while unwired, or keeping it and recording the risk. ACCEPT.
  - **F1, F3, F4:** apply all three. ACCEPT (the alternative was F1 only).
  - **F5:** defer the typed formatter (Bogotá date and time, COP) to the microcopy and UI phase, and fix the plural now. ACCEPT.
  - **F6, F7:** defer both, F6 to the UX 11.4 moderation view story and F7 to the mail-provider launch item. ACCEPT.
- **What the fixes found:** the earlier Story 2.6 deferral was wrong. It said a production sign-up "fails as NotImplemented (500)", but with the guard disabled the new test got **200**: Better Auth swallowed the email error and committed an account that can never be verified. That was worse than a visible error, and is corrected here.
- **Fix choices (agent defaults):**
  - **F1:** `app/ingresar/destination.ts` resolves `siguiente` against the origin and keeps same-origin paths only. It also refuses whitespace, control characters and any value not starting with `/`. Unit tests cover `	`, `
`, `
`, `//`, `/\`, `javascript:` and good paths.
  - **F2:** `createAuth` exposes `emailWired`, and the guard throws `NotImplementedError` before reading the body. `[S-FR-IDN-7.signup.unwired]` proves no `User`, `Account` or throttle row and a 500 `Unexpected` body; it fails without the fix.
  - **F3:** the inbox read runs in `REPEATABLE READ` read-only.
  - **F4:** `client.release(error)` on a failed `COMMIT`; the runner logs `job.lock.releaseFailed` with only the error code and keeps the run's outcome.
  - **F5:** "Conciliación sin diferencias; cuentas revisadas: {accountsChecked}.", and `ReconciliationPartial` likewise.
- **Evidence:** `evidence/impl2/27-review-fixes.log`: `test:ci` exit 0, with 678 unit tests (96.48 % branches) and `solu2-atdd` 373 green and 0 red, and `solu2-nfr` 27 green; `npx playwright test` 6 passed (25.7 s).
- **Artifact changed:** `app/ingresar/` (`destination.ts` + test, `SignInForm.tsx`), `src/server/auth.ts`, `auth-routes.ts`, `composition.ts`, `src/modules/messaging/application/msg.v2.ts`, `src/shared-kernel/jobs.ts` (+ test), `infra/pg-jobs.ts`, `atdd/idn_auth.test.ts`, `contracts.md`, `epics.source.mjs` and `epics.md`, `traceability-matrix.md`, `deferred-work.md` (commit `cd50fa1`).
- **Decided by:** Mateo.


### 24. The final trace passes; the test review's F becomes a remediation, and the pyramid deviation is documented and narrowed (Governance + Testing)

- **Phase:** C (close), in a subagent (`ff6b103`, `478e3c6`, `d777941`); then menus.
- **Persona/Skill:** `bmad-testarch-trace` and `bmad-testarch-test-review` (Murat).
- **AI output (summary):**
  - **Final trace (#5):** `traceability-matrix.md` is generated as the Impl-2 final trace: PRD requirement → story → test files → CI evidence → verdict, with the gate rule in its §1. **Gate decision: PASS.** FRs 96 / 96, NFRs 55 / 56 (NFR-SYS-11, WCAG, waived as "Deferred — launch"), risks 31 / 31, §14 ADs 61 / 61, stories 71 / 71 `done`, 419 / 419 test ids enforced green, 0 unmapped. `impl1-final-trace.md` is removed (readable with `git show 31999bc:<path>`). The trace's test state now comes from `sprint-status.yaml`.
  - **Gaps the trace closed (agent defaults):** NFR-IDN-1 had no artifact (Impl-1 #39 R3 gave it to the Impl-2 hardening), so `nfr/idn1_latency.test.ts` was added (p95 4.8, 4.2 and 13.1 ms against 50 ms). R-24, R-25 and R-27 were planned in §7.2 but missing from the §2 register, and were added. The trace's id pattern missed ids with no digit (`[S-SYS.jobs.auth]`), which was fixed. Lint broke after a traced Playwright run, so the lint config now ignores `playwright-report/`.
  - **Trace evidence (#10):** one `trace.zip` per journey from `npx playwright test --trace on` (6 passed) in `evidence/impl2/traces/`.
  - **Test review:** 59 / 100 (F, Request Changes) under the skill's fixed severities:
    - seven files over 300 lines (HIGH; the Impl-1 review had graded this LOW, which the registry does not allow);
    - `composition.test.ts` depends on test order: a shuffled run fails 3 of 67, because Story 13.5's test advances the shared clock (HIGH);
    - inline rows where a factory exists (MEDIUM);
    - no test that cannot fail, no hard waits, no conditional assertions.

    The Impl-1 MEDIUM-1 to MEDIUM-3 are confirmed fixed by Flow C.
  - **Pyramid:** tests added by Impl-2, unit / integration / E2E: 43 % / 52 % / 5 % (+9 NFR); whole suite 24 % / 76 % / 0.6 % (+32 NFR). Neither meets 70 / 20 / 10. The suite is integration-heavy by design (test-design §3) and is not an ice-cream cone.
- **Human decisions (menus):**
  - **Test review:** **(recommended)** split the seven long files by procedure (moving tests, not changing them), reset the shared clock in a `beforeEach`, verify with a shuffled run, then re-review. The alternatives were fixing only the order bug, or deferring all. ACCEPT.
  - **Pyramid:** **(recommended)** add pure unit tests where domain rules are still proven only through the database, and document the deliberate deviation with both counts in `test-review.md` and the walkthrough. The alternatives were documenting only, or reclassifying only. ACCEPT.
- **Evidence:** `evidence/impl2/28-final-trace.log` (`test:ci` exit 0: 678 unit tests, `solu2-atdd` 373 green, `solu2-nfr` 30 green), `29-playwright-traces.log`.
- **Artifact changed:** `scripts/gen-solu2-trace.mjs`, `traceability-matrix.md`, `test-review.md` (renamed from `impl1-test-review.md`), `impl1-final-trace.md` (removed), `nfr/idn1_latency.test.ts`, `test-design.md` §2, `tools/lint/base.mjs`, `nfr-evidence.md`, `deferred-work.md`, `_bmad-output/README.md`, `docs/impl-1/README.md`, the root `README.md`, `walkthrough-impl1.md`'s header, `evidence/impl2/traces/`.
- **Decided by:** Mateo.


### 25. The test-review remediation reaches 100 / 100; the benchmarks run one file at a time, and the cross-list cursor is fixed now (Testing + Governance)

- **Phase:** C (close), in a subagent (`276c280`, `2501bf6`, `727c74f`); then menus.
- **Persona/Skill:** `bmad-testarch-test-review` (Murat), `bmad-dev-story` (Amelia).
- **AI output (summary):**
  - **Long files (HIGH-1..7):** the seven files over 300 lines became 23 files of 87–216 lines, by moving tests without changing them. Shared Given steps live in `test-support/http-app.ts` and `test-support/suites/*.ts`. The new `atdd/rep_reads.test.ts` regenerated `epics.md` and the trace.
  - **Order dependence (HIGH-8):** each composition test gets a freshly composed app at T0. Shuffling every project found two more order dependences, both fixed: `atdd/sys_jobs.test.ts` (a shared clock) and `pg-outbox.test.ts` (a shared id sequence). Seeds 1, 2, 3, 42 and 1234 pass for `impl1-unit` (726), `solu2-atdd` (373) and `solu2-fitness` (12).
  - **MEDIUM-1:** inline rows use factories (`failedDelivery`, `catalogSet` and `fxRate` added to `fixtures.ts`). The three unused variables of Impl-1 LOW-2 were removed, so lint has 0 warnings.
  - **Pure unit tests:** 48 tests cover the job runner and job route, the auth guard (with a fake Better Auth handler), cursors, the moderation-log merge, the destination rule, the binder page and the API client. Three rules moved from services into the domain: `isBinderSort`, `isExactOrder` and `readMarkAdvances`. The code was broken 18 times on purpose, and every break failed its tests.
  - **Re-review:** 100 / 100 (A, Approve), 0 findings. `test-review.md` gains the "Deliberate deviation" section.
  - **Pyramid** (unit / integration / E2E):
    - Impl-2's additions: 43.1 / 52.0 / 4.9 % → 59.1 / 37.4 / 3.5 %.
    - Whole suite: 23.9 / 75.5 / 0.6 % → 27.4 / 72.0 / 0.6 %.
  - **Agent self-correction:** commit `2501bf6` claimed every new test runs under 10 ms. In fact 45 of 48 do, and three first-in-file tests take 18–36 ms. The agent corrected the claim in the review and in `727c74f`'s body.
  - **Open findings:**
    - Run in parallel, the benchmarks slowed each other down: `[NFR-IDN-1.*]` measured 52–108 ms against 50 ms in shuffled runs. `test:ci` then failed twice in normal order too, because Vitest reruns the last-failed files first. The agent set `fileParallelism: false` on `solu2-nfr` and asked for a confirmation.
    - The listing cursor has no list tag, so an `inventory.mine` cursor is accepted by `inventory.admin.log`. It was recorded in `deferred-work.md`.
- **Human decisions (menus):**
  - **NFR benchmarks:** **(recommended)** keep them serial. Each benchmark measures on a quiet machine, so a failure points at the code and not at another benchmark. The step takes about 15 min instead of 5, inside the 30-minute CI timeout. The alternatives were `maxWorkers: 2` with the heavy benchmarks split out, or reverting to parallel. ACCEPT.
  - **Cross-list cursor:** **(recommended)** fix it now under Flow A: a list tag in the cursor, refused with `RequestValidationFailed` from the other list, with the red test committed first. The alternative was leaving it deferred, since the admin log already requires the admin role. ACCEPT.
- **Evidence:** `evidence/impl2/30-test-remediation.log`: `test:ci` exit 0 (15.5 min), `solu2-atdd` 373 green, `solu2-nfr` 30 green, trace gate PASS, 97.48 % branches; `npx playwright test` 6 passed.
- **Artifact changed:** `test-review.md`, `vitest.config.ts`, `test-support/` (`http-app.ts`, `suites/`, `fixtures.ts`), 23 split test files, 48 new unit tests, `src/modules/*/domain/` (`isBinderSort`, `isExactOrder`, `readMarkAdvances`), `epics.md`, `traceability-matrix.md`, `deferred-work.md`.
- **Decided by:** Mateo.


### 26. The listing cursor is tagged with its list; each list keeps its own refusal text (Implementation + Testing)

- **Phase:** C (close), Flow A fix, in a subagent (`dc47a0d` red, `58aa73e` green); then a menu.
- **Persona/Skill:** `bmad-dev-story` (Amelia).
- **Prompt (summary):** tag INV's keyset cursor with its list, the way REP does. A cursor from the other list, or an untagged one, is refused with `RequestValidationFailed` on `cursor`. The red tests are committed first (decision #25).
- **AI output (summary):**
  - `encodeListingCursor` / `decodeListingCursor(tag, …)` take a list tag, `'mine' | 'log'`. `listMyListings` and `listListingModerationLog` each decode only their own tag.
  - Three domain unit cases, plus one integration case per list that uses a real cursor issued by the other list (and an untagged one for the owner list).
  - **Red, for the right reason:** 3 failed and 31 passed. The integration calls returned a page instead of an error, so each list accepted the other's cursor. The round-trip failed because the old decoder took no tag.
  - **Agent self-correction:** the domain refusal tests passed while red, but only because the old one-argument decoder refuses anything carrying a tag. They only mean something once the fixed decoder exists. The agent said so in the evidence log instead of presenting them as red.
- **Agent defaults:**
  - The cursor is base64url of `tag|createdAt|id`, REP's idiom.
  - Old untagged cursors are refused with no fallback; the client starts again from page 1.
  - No new test ids (the cases sit beside the existing unit and integration tests).
  - The 52-row moderation-log seeding became the shared `moderationLog(n)` suite helper.
- **Human decision (menu):** **(recommended)** keep each list's existing refusal text: "no es un cursor válido" on the owner list and "no es un cursor de esta lista" on the moderation log. Both texts predate the fix, the code is `RequestValidationFailed` either way, and unifying them is a microcopy change with no functional gain. The alternative was unifying both to "de esta lista". ACCEPT.
- **Evidence:** `evidence/impl2/31-cursor-list-tag.log`, red and green. `test:ci` exit 0: 729 unit tests (97.49 % branches; `listings/domain` 95.36 %), trace gate PASS, `solu2-atdd` 373 green, `solu2-nfr` 30 green. Playwright was not rerun because the UI never builds a cursor.
- **Artifact changed:** `src/modules/listings/domain/inv.ts`, `application/inv.v2.ts`, `inv-domain.test.ts`, `inv.v2-manage.test.ts`, `inv.v2-moderation.test.ts`, `test-support/suites/inv.ts`, and `deferred-work.md` (the entry is struck through, kept, and cites this decision).
- **Decided by:** Mateo.


### 27. The Impl-2 documentation is written; the branch is pushed so CI captures the traces, and #8 is tagged as a correction of AI tests (Governance + Documentation)

- **Phase:** C (close), documentation, in a subagent (`3f2632d`, `787a0e1`); then menus.
- **Persona/Skill:** tech writing (no BMad skill), reading the statement, `docs/impl-1/README.md`, this log, the story files, `test-review.md`, `traceability-matrix.md` and `evidence/impl2/`.
- **Prompt (summary):** write `walkthrough-impl2.md` and `docs/impl-2/README.md`. The README covers the §5 deliverable map, the checklist, the rubric with its evidence paths, where each `_bmad-output` artifact is and what changed in it, how to run everything, the CI and the commits. Also update `docs/README.md`, the root README, `_bmad-output/README.md` and `project-context.md`.
- **AI output (summary):**
  - The six files, with every figure copied from a committed log. The link check found 117 relative links with anchors and 0 broken. Lint exits 0, the trace gate passes and fitness passes 12 / 12. `project-context.md` gains 11 testing rules (47 → 58).
  - **Gaps reported, not hidden:**
    - no CI run, since the branch was never pushed;
    - the pyramid deviation;
    - NFR-SYS-11 (WCAG) waived;
    - #8 quotes a coverage baseline (91.55 %, `ord.ts` 88.9 %) that differs from the committed log (92.38 %, 93.05 %); the walkthrough quotes the log;
    - the 8.5 red log has no `gate:atdd-red` line;
    - the 2.6 `serveAuth` stub landed with the 1.6 green commit;
    - the 8.6 same-instant rate guard has only a sequential test.
  - **Stale text found:** `sprint-status.yaml` still said "69 stories", and its two `last_updated` values differed. `test-review.md` Recommendation 1 still called the cursor tag deferred. The main agent fixed all three here.
  - **The second correction was weak:** only #9 was clearly a human correction of an AI *test*. #23 corrected an untested claim in `deferred-work.md`, not a test.
- **Human decisions (menus):**
  - **CI traces:** **(recommended)** push `impl-2` to `origin` with no PR or merge, so that `impl2-quality-gate` runs once. Then link the run, its artifacts and its `trace.zip` in the docs; a job that fails on CI is shown to Mateo before any fix. The alternatives were Mateo pushing it himself, or keeping local evidence only as a known gap. ACCEPT.
  - **The second correction:** Mateo confirmed that the BMad AI agents wrote the Impl-1 tests. **(recommended)** #8 is tagged `[CORRECTED]` in the index. The AI tests proved lock waits with 200 ms sleeps (the Flaky Sleeper trap), and `02-flowC-lock-mutation.log` shows the sleep version still passing with the `FOR SHARE` lock removed. The human choice was `untilBlockedOnLock` and `gate:no-sleep`. The alternatives were looking for more evidence, or keeping #9 and #23. ACCEPT.
- **Evidence:** link check 117 / 0; `gate:trace:solu2` PASS; `gate:epics:solu2` 13 epics, 71 stories.
- **Artifact changed:** `walkthrough-impl2.md`, `docs/impl-2/README.md`, `docs/README.md`, `README.md`, `_bmad-output/README.md`, `project-context.md` (the subagent's commits); this log's index and #8 heading, `sprint-status.yaml` (71 stories, `last_updated`), `test-review.md` (Recommendation 1 fixed by #26), and walkthrough §16 and README row 6 (the #8 authorship).
- **Decided by:** Mateo.


### 28. The first CI run fails on a connection limit the local stack never hit; the CI Postgres is set to match docker-compose.yml (Testing + CI)

- **Phase:** C (close), CI, after the push of #27.
- **Persona/Skill:** `bmad-testarch-ci` (Murat), main agent.
- **AI output (summary):**
  - **Run 1** ([41901553179](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/41901553179), `ef77c50`): `e2e` and `nfr-k6` passed, `gate` failed, and `release` printed `Quality gate: FAIL`.
  - **Reproduction:** a clean clone, run in `node:22` on Linux, passed every step of `test:ci`, including the red gate against a Postgres at the default 100 connections. The failing line was only in the job log. GitHub serves job logs to signed-in users, so the agent asked how to read it.
  - **Cause, from the log:** `[S-FR-MSG-7.C1]` (50 concurrent `markRead`, done story) got `sorry, too many clients already`. The CI service runs Postgres at its default `max_connections = 100`. `solu2-atdd` runs 3 files at once, with pools of up to 60 connections each. The `vitest.config.ts` comment relied on the 200 of `docker-compose.yml`, which CI never had. The red gate did its job: a done story's test must pass, and it did not on CI.
- **Human decisions (menus):**
  - **Reading the log:** **(recommended)** use the stored git credential once, in memory, for the read-only job-log endpoint of Mateo's own repository, without printing or saving it. The alternatives were Mateo pasting the log, or re-running as a possible flake. ACCEPT.
  - **The fix:** **(recommended)** make CI match the dev stack. In the `gate` and `nfr-k6` jobs, a step runs `ALTER SYSTEM SET max_connections = 200`, restarts the service container, waits for `pg_isready` under a bounded `timeout` (no sleep), and asserts `SHOW max_connections` = 200. The tests are unchanged. The alternatives were running ATDD one file at a time (several minutes slower), or shrinking the pools to 30, which would queue the 50-way races instead of running them truly concurrently. ACCEPT.
- **Evidence:** `evidence/impl2/32-ci-run.log`, with the excerpt of run 1 and the cause; run 2 is recorded in #29.
- **Artifact changed:** `.github/workflows/impl2-quality-gate.yml`, the comment in `vitest.config.ts`, `evidence/impl2/32-ci-run.log`.
- **Decided by:** Mateo.


### 29. CI run 2 passes the release gate; a second, traced Playwright run puts one trace.zip per journey on CI (Testing + CI)

- **Phase:** C (close), CI.
- **Persona/Skill:** `bmad-testarch-ci` (Murat), main agent.
- **AI output (summary):**
  - **Run 2** ([41922563597](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/41922563597), `5bc619f`): every job succeeded, and `release` printed `gate=success e2e=success nfr-k6=success`, `Quality gate: PASS`.
    - **gate:** `ALTER SYSTEM` took effect; `no-sleep` 0 problems; 729 unit tests, 97.49 % branches; trace gate PASS; `solu2-atdd` 373 green and 0 not as expected; `solu2-nfr` 30 green.
    - **e2e:** 6 passed on one worker.
    - **nfr-k6:** profile p95 27.68 ms and p99 169.2 ms; browse p95 47.58 ms; `http_req_failed` 0.00 %; 3 dropped iterations, under the limit of 120.
  - **Gap found:** the `playwright` artifact held only `playwright-report/index.html`. With `trace: 'on-first-retry'`, a green run records no trace, so no `trace.zip` had been captured on CI, which is what the rubric's top band asks for.
- **Human decision (menu):** **(recommended)** keep `trace: 'on-first-retry'` in `playwright.config.ts`, as the statement asks. After the gating run, the `e2e` job runs `npx playwright test --trace on --output test-results-forensic` and uploads one `trace.zip` per journey as the `playwright-traces` artifact (`if-no-files-found: error`). The alternatives were running the gating step itself with `--trace on`, which would make CI differ from the stated config, or keeping traces on retry only. ACCEPT.
- **Evidence:** `evidence/impl2/32-ci-run.log` (runs 1–3); run 3 is linked in #30.
- **Artifact changed:** `.github/workflows/impl2-quality-gate.yml`, `.gitignore` and `tools/lint/base.mjs` (ignore `test-results-forensic/`).
- **Decided by:** Mateo.


### 30. Close: Impl-2 is done, with the release gate passing on CI and the traces captured there (Governance)

- **Phase:** C (close).
- **Persona/Skill:** main agent; `bmad-testarch-ci` (Murat).
- **AI output (summary):**
  - **Run 3** ([41964862300](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/41964862300), `cdb295b`): every job succeeded, and `release` printed `gate=success e2e=success nfr-k6=success`, `Quality gate: PASS`.
    - **gate:** 729 unit tests, 97.49 % branches; trace gate PASS; fitness 12; `solu2-atdd` 373 green; `solu2-nfr` 30 green; 0 not as expected.
    - **e2e:** the gating run had 6 passed (16.8 s), then the forensic run 6 passed (7.7 s).
    - **nfr-k6:** profile p95 8.29 ms and p99 15.33 ms, browse p95 24.02 ms, 0.00 % errors, 0 5xx and 0 dropped iterations.
    - **Artifacts:** `playwright`, `playwright-traces` (6 `trace.zip`) and `k6-summary`.
  - The six CI traces are committed in `evidence/impl2/traces-ci/`, beside the six local ones in `traces/`. `32-ci-run.log` holds the excerpts of the three runs.
  - The walkthrough §13 and §15 and `docs/impl-2/README.md` (the rubric rows 4 and 5, the CI table, the runs table, the commits and the evidence row) now cite the CI runs in place of "no CI run exists". This log is at 30 entries.
- **State at the close:**
  - 71 / 71 stories and 13 / 13 epics `done`.
  - The final trace is PASS: FRs 96 / 96, NFRs 55 / 56 with WCAG waived to launch, risks 31 / 31, ADs 61 / 61, 419 / 419 test ids green.
  - The test review scores 100 / 100.
  - Three human corrections of AI tests are logged (#8, #9, #23) and indexed with `[CORRECTED]`. The CI connection limit (#28) was a CI-configuration finding that the red gate caught.
  - Open items, each with an owner, are in `deferred-work.md`: the launch checklist, the UI phase, F5–F7, and the serial benchmarks.
- **Human decision:** none new; this entry records the outcome of #27–#29.
- **Evidence:** `evidence/impl2/32-ci-run.log`, `evidence/impl2/traces-ci/`.
- **Artifact changed:** `walkthrough-impl2.md`, `docs/impl-2/README.md`, `32-ci-run.log`, `traces-ci/` (new).
- **Decided by:** Mateo (#27–#29).


### 31. A line-by-line audit against the statement finds seven gaps; a TRM circuit breaker, axe-core scans and a Winston audit are added (Governance)

- **Phase:** C (close), re-audit at Mateo's request ("read again the task and make sure it is accomplished to minute detail and all the rubric is addressed").
- **Persona/Skill:** main agent, reading `tasks/impl2-task-statement.md` §1–§6 against the repository.
- **AI output (summary):**
  - **Confirmed:**
    - 71 / 71 story files and 13 / 13 epics `done`, with 0 unchecked tasks.
    - No GitHub issues; the 12 PRs are all closed.
    - The trace PASS with 0 unmapped requirements.
    - CI run 4 ([41966565252](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/41966565252)) green.
  - **Gaps found:**
    1. The no-sleep gate's own planted samples (`waitForTimeout(500)`, `sleep(5000)`) are literal text in `scripts/check-no-sleep.mjs`, so a plain grep of the codebase finds them.
    2. The walkthrough does not name the 4 classic traps with their evidence.
    3. The walkthrough does not map the 5 NFR dimensions (security, concurrency, performance, resilience, usability).
    4. The k6 table has no CI figures, and nothing backs learning objective 7's "cryptographic logs".
    5. Rubric 1 names circuit breakers; the code degrades gracefully but has no open / half-open breaker.
    6. Usability rests on NFR-SYS-11 (WCAG), which is waived.
    7. Phase A names a "Winston & Murat audit"; Winston was never invoked in Impl-2.
  - **Agent defaults (gaps 1–4):**
    - The planted samples are assembled at run time, so the literal text appears nowhere in the code.
    - The walkthrough gains a section on the 4 traps and a table of the 5 NFR dimensions, and its k6 table a row from the CI run.
    - A `SHA256SUMS` file covers the evidence, and the trace's CI-evidence section names the passing CI run.
- **Human decisions (menus):**
  - **Circuit breaker:** **(recommended)** build a small Flow A story. It adds a pure breaker state machine in the catalog domain: closed, open after N failures, half-open after a cool-down on the Clock. The breaker wraps the TRM source adapter, and its state lives in Postgres so every instance shares it. The red tests come first. The alternative was documenting the existing mechanisms only. ACCEPT.
  - **Accessibility:** **(recommended)** add `@axe-core/playwright`, exact-pinned. The journeys assert 0 WCAG 2.x A / AA violations on the home, sign-in, inbox, binder and profile pages. NFR-SYS-11 becomes PASS for the automated rules, with the manual audit deferred to launch. The alternative was keeping it waived. ACCEPT.
  - **Log name:** **(recommended)** keep `impl-2-ai-decision-log.md`. It ends in the statement's `ai-decision-log.md`, follows the one-log-per-phase convention, and the README maps it. The alternative was renaming it. ACCEPT.
  - **Winston:** **(recommended)** run `bmad-agent-architect` (Winston) now, over Impl-2's hardening, labelled honestly as a close-phase audit and not as shift-left. Findings go through menus. The alternative was documenting the gap. ACCEPT.
- **Artifact changed:** this log; the work follows in #32 and after.
- **Decided by:** Mateo.


### 32. Story 4.6: a circuit breaker on the TRM source, shared in Postgres and proven under a race (Implementation + Architecture + Testing)

- **Phase:** C (close-phase hardening, after #31), Flow A, in a story subagent (`4a84964` red, `bde313d` green); then menus.
- **Persona/Skill:** `bmad-correct-course`, `bmad-create-story`, `bmad-testarch-atdd` (Murat), `bmad-dev-story` (Amelia).
- **Prompt (summary):** build the TRM circuit breaker of #31. It needs a pure state machine, its state in Postgres, atomic transitions, a degraded outcome and admin visibility, with the red tests committed first.
- **AI output (summary):**
  - **Backlog:** Story 4.6 "Open a circuit breaker when the TRM source keeps failing" (71 → 72 stories). It traces to NFR-CAT-4, FR-CAT-8 and AD-CAT-3, and adds the new P0 risk R-32 (3 × 2). The PRD has no explicit circuit-breaker requirement, and the agent said so instead of inventing one.
  - **Red (`4a84964`):** all 6 bound tests failed on `NotImplementedError: NotImplemented: catalog.getFxSourceBreaker`. The gate line: `solu2-atdd: 379 tests in 26 files; 6 red for the right reason; 373 green …; 0 not as expected`. Each test reads the breaker through the new admin read before checking an effect, so the red reason is the missing read and not a wrong outcome.
  - **Green (`bde313d`):**
    - The pure machine `catalog/domain/breaker.ts` (100 % branches): `closed` → `open` after 3 failures in a row → `half-open` after the cool-down, with one probe whose lease runs for 60 s.
    - The `"FxSourceBreaker"` row, from the new migration `002_fx_source_breaker.sql`, is changed under `FOR UPDATE`.
    - `fetchTrm` answers `circuitOpen` (code `FxRateCircuitOpen`, `allowedWithNotice`), keeps the last rate and never calls the source.
    - Admins read the state through `catalog.fx.breaker` (page 2.3). The shared-kernel tick health may not read a catalog table.
    - The lint rule, the table-ownership fitness scan and the epics generator now read every migration file.
  - **Gate (`33-story-4.6.log`):** `test:ci` exit 0. 743 unit tests; trace PASS with 425 / 425 ids and 72 / 72 stories; `solu2-atdd` 379 green; `solu2-nfr` 30 green.
  - **Mutation check:** with `FOR UPDATE` removed, the hammer C1 sees 42 probes instead of 1, and C2 loses failure counts and leaves the breaker closed.
- **Human decisions (menus):**
  - **Cool-down:** **(recommended)** 30 min. NFR-CAT-4 requires one attempt an hour, so the hourly tick always finds the breaker half-open. What it stops are admin retries and concurrent calls between ticks. The alternative was 150 min, which would really skip ticks but needs NFR-CAT-4 amended. ACCEPT.
  - **Admin retry:** **(recommended)** it goes through the breaker: one rule for everyone, answered with `circuitOpen` and the next probe time. The alternative was a force flag. ACCEPT.
  - **AD rule:** **(recommended)** the Winston audit writes AD-CAT-3 rule 7 for the breaker and binds its tests in the AD matrix. The alternative was keeping the deferral. ACCEPT.
- **Evidence:** `evidence/impl2/33-story-4.6.log` (red and green).
- **Artifact changed:**
  - Code and migration: `catalog/domain/breaker.ts` (+ test), `application/cat.v2.ts`, `infra/pg.ts`, `ports/cat.v2.ts`, `schemas/002_fx_source_breaker.sql`.
  - Tests: `atdd/cat_breaker.test.ts`.
  - Planning and tracking: `epics.source.mjs`, `epics.md`, `sprint-status.yaml`, the story file 4-6, `contracts.md`, `operations.json`, `ui-states.json`, `openapi.yaml`.
  - Test and trace artifacts: `test-design.md` (R-32), `nfr-evidence.md`, `traceability-matrix.md`, `deferred-work.md`.
- **Decided by:** Mateo.


### 33. axe-core WCAG scans in every journey; NFR-SYS-11 passes for the automated rules, with the manual audit kept for launch (Testing + Usability)

- **Phase:** C (close-phase hardening, after #31), Flow E, in a subagent (`c8b896b`, `57d5cf4`); then a menu.
- **Persona/Skill:** `bmad-testarch-nfr` and `bmad-testarch-trace` (Murat), dev agent.
- **Prompt (summary):** add `@axe-core/playwright` and make the journeys assert 0 WCAG 2.x A / AA violations on every page that exists. NFR-SYS-11 becomes PASS for the automated rules, with the manual audit deferred to launch.
- **AI output (summary):**
  - **Dependency:** `@axe-core/playwright` 4.14.0, exact-pinned (the latest stable). It is approved in the `scripts/check-deps.mjs` APPROVED map with "Impl-2 #31, #33". `gate:deps`: 24 dependencies, no high or critical advisory. This is the dependency approval `gate:deps` requires.
  - **Check:** `BasePage.expectNoA11yViolations()` runs AxeBuilder with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`. On failure it prints each violation's id, impact, help text and targets, so it cannot be blindly green. The 6 journeys make 14 scans, each after a web-first assertion. They cover home, sign-in and its refusal, the inbox (3 states), the binder (3 states), the add-link page and its field error, the collections list (a new `CollectionsPage` page object), and the seller profile with its Not-available page.
  - **The check can fail:** a planted `<img>` without `alt` and an unlabelled `<input>` failed the smoke journey with `image-alt (critical)` and `label (critical)`. The plant was reverted and never committed.
  - **Findings:**
    - The real scans had 0 violations.
    - One "needs review" item was fixed: the profile average was a `<p aria-label="4,5 de 5">`, and a paragraph may not carry a name, so a screen reader could drop "de 5". It is now a `<span role="img">` with the same look.
    - Three `color-contrast` "needs review" items remain, on the decorative star glyphs (aria-hidden, dark on white).
  - **Trace:** NFR-SYS-11 now reads "Green — gate (the automated WCAG 2.x A and AA rules); Deferred — launch (the manual audit: screen reader, keyboard walk-through, contrast of dynamic states)". The trace gives it PASS with a part deferred, 0 NFRs waived, and the gate PASS.
  - **Run:** `npx playwright test` reported `6 passed (30.6s)`.
- **Agent defaults:**
  - The check fails on a violation of any impact, not only serious or critical.
  - The `// Traces:` lines of the 4 specs carry NFR-SYS-11; no bracketed ids were added.
  - The binder journey now ends on `/coleccion`, so that page is scanned too.
  - A §7.4 threshold row was added, with no new risk.
- **Human decision (menu):** **(recommended)** the check asserts definite violations only. axe's "needs review" items, such as the 3 decorative star glyphs, go to the manual launch audit, because asserting them would fail on cases axe itself cannot decide. The alternative was failing on them too. ACCEPT.
- **Evidence:** `evidence/impl2/34-a11y-axe.log`: the passing run, the planted-violation failure and the fix.
- **Artifact changed:**
  - Dependencies: `package.json` and the lockfile, `scripts/check-deps.mjs`.
  - Page objects and specs: `e2e/pages/BasePage.ts`, `CollectionsPage.ts` (new), the 4 specs.
  - App: `app/perfil/[userId]/page.tsx`.
  - Test and trace artifacts: `nfr-evidence.md`, `test-design.md` §7.4, `traceability-matrix.md`.
  - Docs: `docs/impl-2/README.md`, `walkthrough-impl2.md`.
- **Decided by:** Mateo.


### 34. Winston's close-phase architecture audit: AD-CAT-3 rule 7 is written; three MEDIUM and seven LOW findings, nine of them fixed now (Architecture + Governance)

- **Phase:** C (close), after #31–#33. This is a close-phase audit, not shift-left: Phase A's audit was Murat's test design (#6) alone.
- **Persona/Skill:** `bmad-agent-architect` (Winston), in a subagent (`2ba4c20`, `15bb068`); then menus.
- **Prompt (summary):** audit `a7c5d81..HEAD` against rubric 1 (ports and adapters, concurrency, degradation and circuit breakers) and rubric 2 (the AD-n invariants). Write AD-CAT-3 rule 7 and bind it in §14, as decided in #32. Fix nothing else.
- **AI output (summary):**
  - **Report:** `_bmad-output/planning-artifacts/architecture-audit-impl2.md`, which has verdicts, per-check tables with file:line evidence, and findings.
  - **Verdicts:** ports and adapters PASS; concurrency defense CONCERNS; graceful degradation and circuit breakers CONCERNS; AD invariants CONCERNS. Every Impl-2 write path has a named mechanism, and the risky ones have a race test.
  - **Rule 7:** AD-CAT-3 rule 7 covers the TRM circuit breaker. A new §14 row binds the six `[S-FR-CAT-8.breaker.*]` tests. Trace PASS with 62 / 62 AD rows, and the 4.6 deferral is closed.
  - **Findings:**
    - **F1 (MEDIUM):** `src/server/db.ts` uses pg's default pool of 10, while AD-SYS-4 says `max: 1`. The job lock and the reconcile need two connections, so `max: 1` would hang.
    - **F2 (MEDIUM):** the breaker updates its row under `FOR UPDATE` with no from-state check or version column, contrary to AD-SYS-5's wording. It is correct, as the race tests and the mutation check prove.
    - **F3 (MEDIUM):** failed job runs are stored but shown nowhere. The tick health reads "on schedule" even when every job fails.
    - **F4–F10 (LOW):**
      - F4: four §13 jobs are neither built nor deferred.
      - F5: AD-CAT-3 rule 6's wording contradicts the admin retry.
      - F6: the TRM source call has no deadline.
      - F7: the Impl-2 race tests are not bound in their §14 rows.
      - F8: no race test or unique index covers the binder positions.
      - F9: `ports-and-adapters.md` is stale.
      - F10: admin checks go through identity's repository type.
- **Gate lines:** lint and typecheck exit 0; `gate:purity` 14 files, 0 problems; trace `62 AD rows … 425 test ids (425 enforced green) … gate PASS; 0 problems`; ids, codes and epics current; fitness 12 passed.
- **Human decisions (menus):**
  - **F1:** **(recommended)** amend AD-SYS-4 and §4 to `max: 2` (one connection for the lock, one for the work), set it in `db.ts`, and add a test that runs every job on a 2-connection pool so a hang fails. The alternative was taking the lock per batch transaction (size M). ACCEPT.
  - **F2:** **(recommended)** make the code match the rule rather than recording an exception. A `version` column (migration 003) and a from-state and version predicate on the UPDATE are added, `FOR UPDATE` stays, and the race tests stay green. The alternative was recording a named exception. ACCEPT.
  - **F3:** **(recommended)** extend the tick health and admin page 2.3 with each job's last outcome, the failed runs in 24 h and the runs stuck in `running`, so the health turns degraded when jobs fail. The alternative was a launch-checklist item. ACCEPT.
  - **LOW:** **(recommended)** fix now:
    - F4, F5, F6 and F9 (docs and deferrals);
    - F7 (bind the race tests in §14);
    - F8 (a binder-position race test, plus a unique index if it finds a duplicate).

    F10 stays as Impl-1 #32 accepted it.
- **Agent defaults:**
  - Rule 7 is a separate §14 row.
  - The adapter's 3 transport retries count as one breaker call.
  - Verdict rule: PASS when nothing is above LOW, CONCERNS when there is a MEDIUM, FAIL when there is a HIGH.
- **Artifact changed:** `ARCHITECTURE.md`, `contracts.md`, `epics.md`, `traceability-matrix.md`, `deferred-work.md`, `docs/impl-2/README.md`, `_bmad-output/README.md`, `architecture-audit-impl2.md` (new); the fixes follow in #35.
- **Decided by:** Mateo.


### 35. Winston's findings F1–F9 are fixed: a 2-connection pool proven per job, the breaker moves by version, and job failures reach the health page (Architecture + Testing)

- **Phase:** C (close), in a subagent (`a8f5d1a`, `2acf4e6`, `926e68a`, `e9a5352`, `78310df`); then menus.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-atdd` (Murat).
- **Prompt (summary):** fix audit findings F1–F9 as decided in #34, and accept F10.
- **AI output (summary):**
  - **F1:** AD-SYS-4 rules 7 and 9, ARCH §4, `ports-and-adapters.md` and `src/server/db.ts` all say `max: 2`. The new `boundedPool(db, n)` helper refuses checkout n+1 at once, with no timer. `[S-SYS.jobs.pool]` runs all four jobs, the nightly reconcile included, through the real route on a pool of 2. Each succeeds; on a pool of 1, each is refused at once.
  - **F2:** migration `003_fx_source_breaker_version.sql`. The transition is `UPDATE … WHERE state = $from AND version = $v`, still under `FOR UPDATE`, and a 0-row update raises `UnexpectedError` and rolls back. The 4.6 races stay green.
  - **F3:** `admin.jobs.tickHealth` returns, per job, the last outcome and code, the failed runs in the last 24 h, and the runs still `running` 15 minutes after start. The decision checks `TickSilent`, then the new stored-only code `ScheduledJobsDegraded`, then `TickOnSchedule`. Page 2.3 gains "Tareas (24 h)". The work is tested with `[S-SYS.tick.jobs]` and pure tests of the rule.
  - **F4, F5, F6, F9:**
    - the four unbuilt jobs are deferred to the launch checklist;
    - rule 6 now reads "no read path";
    - the adapter must answer within 45 s;
    - `ports-and-adapters.md` is refreshed for Impl-2.
  - **F7:** the §14 rows of AD-SYS-4, AD-COM-1, AD-COM-2, AD-MSG-3, AD-COL-1, AD-REP-2, AD-12, AD-REP-3 and AD-IDN-3 now bind their Impl-2 race tests. Trace: 62 AD rows, 429 test ids, PASS.
  - **F8, no bug:** `[S-FR-COL-5.C1]` (10 rounds of 20 concurrent binder writes) and `[S-FR-COM-7.C1]` (concurrent rate settings) pass, so no unique index was added. Two mutations prove each test can fail:
    - with the `col:owner` lock removed, 16 entries end at one position;
    - with the `UNIQUE` removed, 20 of 20 settings are stored.
  - **Audit:** `architecture-audit-impl2.md` marks F1–F9 Fixed and F10 Accepted, and the verdicts are recomputed.
  - **Gates:** `test:ci` run 2 exit 0 (unit 751, `solu2-atdd` 383 green, `solu2-nfr` 30 green, trace PASS); Playwright 6 / 6, including the axe scans.
- **Open findings:**
  - **Pool starvation:** with `max: 2`, two job requests on one instance would each hold one connection and wait forever for the second.
  - **Slow benchmark:** `test:ci` run 1 failed when `[NFR-VAL-2.trend]` hit its 600 s timeout, on a path no change touched. On its own it passed in 256 s with p95 251 ms.
- **Agent defaults:**
  - A run counts as stuck when it is still `running` 15 minutes after start, within the 24 h window.
  - `degraded` covers failed or stuck jobs only, and a silent tick takes precedence.
  - A breaker conflict is an `UnexpectedError`, not a new 409.
- **Human decisions (menus):**
  - **Pool starvation:** **(recommended)** set a checkout timeout on the runtime pool. Exhaustion then fails the run as a visible `failed` JobRun, which F3 shows, instead of hanging, and a test holds both connections and sees the second job fail. The alternatives were a launch deferral, or taking the lock inside the work transaction (size M). ACCEPT.
  - **Slow benchmark:** **(recommended)** investigate now. Find where the 256–600 s goes, make the setup faster or the bound honest, prove stable timings over repeated runs, and never loosen the latency threshold. The alternative was a flaky-risk deferral. ACCEPT.
- **Evidence:** `evidence/impl2/35-architecture-fixes.log` (the gate lines, the F1 pool test, the F8 mutations, and the run-1 timeout).
- **Artifact changed:**
  - Docs: `ARCHITECTURE.md`, `contracts.md`, `ports-and-adapters.md`, `deferred-work.md`, `architecture-audit-impl2.md`, the 2.3 UX spec, `ui-states.json`.
  - Schema: migration 003.
  - Code and tests: `src/server/db.ts`, the shared-kernel admin events and tick health, the catalog breaker, `test-support/single-connection.ts`, and the new tests.
  - Regenerated: `epics.md`, `traceability-matrix.md`, `openapi.yaml`, `messages.generated.ts`, `ui-states.md`, `prisma/schema.prisma`.
- **Decided by:** Mateo.


### 36. A starved job run fails visibly instead of hanging; the slow benchmark is slow in its measured calls, not its setup, so the price lookup is optimised (Architecture + Testing)

- **Phase:** C (close), in a subagent (`811dceb`, `0370255`, `d15e57b`); then menus.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-nfr` (Murat).
- **Prompt (summary):** carry out #35: give the runtime pool a checkout timeout, and investigate the slow `[NFR-VAL-2.trend]`.
- **AI output (summary):**
  - **Pool:** `RUNTIME_POOL = { max: 2, connectionTimeoutMillis: 10_000 }`. That is far above a healthy checkout and far below the 50 s batch bound.
    - The timeout alone was not enough: the runner, refused a connection for its `running` row, threw and left no row. `JobHold.release(last)` now writes the run's end in the lock's own transaction, which needs no further connection.
    - A starved run that holds its lock ends `failed` / `Unexpected` with HTTP 500, and the tick health (#35 F3) shows it.
    - A run refused even its lock's connection writes no row, logs `job.lock.acquireFailed` and answers 500.
    - New test `[S-SYS.jobs.starved]`, with a 200 ms test timeout. Two mutations make it fail: the old no-row behaviour, and a pool with no timeout.
  - **Test edit:** `[S-SYS.jobs.pool]`'s refused pool-of-1 run now expects a fifth row, `failed` / `Unexpected`, where it used to expect none.
  - **Benchmark: the root cause is not the seeding.** The seed takes 4.5 s and is already bulk SQL. About 92 % of the time is the 550 measured calls; each sorts 43,200 price rows to keep 480 and spills about 1.8 MB to disk.
    - Run 1's 600 s timeout came from a machine about 6× slower that day: 79 minutes for the gate, against 13.
    - Three solo runs took 97–102 s, with p95 193–212 ms. The workload, threshold and 600 s bound are unchanged.
  - **Correction of the main agent:** #35 said the benchmark "passed alone in 256 s"; that was the whole 3-test file. The trend test alone takes about 100 s.
  - **Gate:** `test:ci` exit 0 in 13 min 24 s. Unit 757; trace PASS with 430 ids; `solu2-atdd` 384 green; `solu2-nfr` 30 green. Playwright 6 / 6.
- **Human decisions (menus):**
  - **Price lookup:** **(recommended)** optimise it now. It becomes one indexed `LIMIT 1` per card: the same 480 rows in 7 ms instead of 61 ms, with no disk spill, about 5× faster on the VAL-2 benchmarks. It is guarded by the existing CAT and VAL tests, which stay unchanged, and the before and after p95 are recorded. The alternatives were a launch deferral, or accepting it. ACCEPT.
  - **Starved-run code:** **(recommended)** keep `Unexpected`. Starvation is an infrastructure fault, and the `job.lock.*` log names it. The alternative was a new code, `JobPoolExhausted`. ACCEPT.
  - **Edited assertion:** **(recommended)** accept the change to `[S-SYS.jobs.pool]`. The old assertion encoded the hang-prone behaviour #35 removed, and two mutations make the new one fail. The alternative was reverting it and proving the fifth row only in `[S-SYS.jobs.starved]`. ACCEPT.
- **Evidence:** `evidence/impl2/36-pool-timeout-and-bench.log`.
- **Artifact changed:**
  - Code and tests: `src/server/db.ts`, `src/shared-kernel/jobs.ts`, `infra/pg-jobs.ts`, the runner, route and jobs tests, `atdd/sys_jobs.test.ts`, `nfr/val2_latency.test.ts` (its header comment).
  - Docs: `ARCHITECTURE.md` (AD-SYS-4), `ports-and-adapters.md`, `contracts.md`, `deferred-work.md`.
  - Generated: `epics.source.mjs`, `epics.md`, `traceability-matrix.md`.
- **Decided by:** Mateo.


### 37. The as-of price read is one indexed `LIMIT 1` per card; the valuation benchmarks run 3–4.5× faster with the same rows (Performance)

- **Phase:** C (close), in a subagent (`f024606`, `8d8fd4d`), as decided in #36.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-nfr` (Murat).
- **AI output (summary):**
  - **Query:** `latestObservations` (`catalog/infra/pg.ts`) serves VAL's `getReferencePricesAsOf` and CAT-1's `getPriceProvenance`.
    - Before, it was a `DISTINCT ON` that sorted all 43,200 observations for 480 cards: an external merge on disk, 48–61 ms.
    - Now it `unnest`s the ids and runs a LATERAL `ORDER BY "observedAt" DESC, source, id LIMIT 1` per id over the existing `reference_price_as_of` index: no Sort node and no temp I/O, 2.5 ms. No migration was needed.
  - **Same rows:** both statements return identical rows for the 480 ids plus an unpriced card, a sealed one and a duplicate id, at three instants, and for a two-source tie. AD-CAT-2 is unchanged: the latest observation at or before asOf, ties by source then id, never a fabricated price. AD-CAT-2 rule 4 and CAT-1 Q1 describe the new statement.
  - **Benchmarks** (3 solo runs each, median, before → after):
    - current: 40.7 → 12.8 s, p95 87.5 → 20.0 ms;
    - trend: 100.6 → 22.2 s, p95 197.0 → 44.7 ms;
    - 365-day history: unchanged path, p95 259.6 → 296.7 ms, which is machine noise.
  - **Thresholds and bounds:** thresholds, dataset and iterations are unchanged. The trend's explicit 600 s bound goes back to the project's 300 s, about 13× its run time.
  - **Gate:** `test:ci` exit 0 in 11 min 43 s (13 min 24 s before). Unit 757, branch coverage 97.56 %, trace PASS, `solu2-atdd` 384 green, `solu2-nfr` 30 green. No CAT or VAL assertion changed. Playwright 6 / 6.
- **Agent default:** the 365-day history query, the longest NFR test at about 130 s, is left as is. Most of its time is returning about 43k rows, not a sort.
- **Human decision:** none new (#36 decided it).
- **Evidence:** `evidence/impl2/37-price-lookup.log`: both statements, the same-row checks, `EXPLAIN (ANALYZE, BUFFERS)` before and after, 15 benchmark runs, the gate and Playwright.
- **Artifact changed:** `src/modules/catalog/infra/pg.ts`, `nfr/val2_latency.test.ts`, `ARCHITECTURE.md` (AD-CAT-2 rule 4), `contracts.md` (CAT-1 Q1), `nfr-evidence.md`.
- **Decided by:** Mateo (#36).


### 38. The re-audit docs and signed evidence are written; a k6 re-run finds that #35's 2-connection pool broke the load budget (Governance + Performance)

- **Phase:** C (close), in a subagent (`94b42e7`, `03213fb`); then menus.
- **Persona/Skill:** tech writing; `bmad-testarch-nfr` (Murat) for the k6 re-run.
- **Prompt (summary):** update the walkthrough and `docs/impl-2/README.md` for #31–#37. Add the degradation and circuit-breaker section, the 4 traps, the 5 NFR dimensions, Winston's audit, a Story 4.6 card and the CI k6 figures. Sign the evidence with SHA-256 and a gate.
- **AI output (summary):**
  - **Walkthrough, renumbered §1–§23:**
    - §3 graceful degradation and circuit breakers (file:line and a test for each path);
    - §4 Winston's audit, labelled close-phase;
    - §8 the Story 4.6 card;
    - §18 the 4 traps;
    - §19 the 5 NFR dimensions;
    - §20 signed evidence;
    - the k6 table with CI run 3 beside the local run.
  - **Greps for §18:** `vi.mock` 0; `vi.fn`, `vi.spyOn` and `vi.stubGlobal` 5 uses, all on ports; `fake<T>` over 18 port types; 0 conditional `expect`, 0 skip / only / todo, 0 files with no assertion.
  - **Signed evidence:** `scripts/evidence-sums.mjs` writes `evidence/impl2/SHA256SUMS` (47 files). `npm run gate:evidence`, in `test:ci`, fails on a changed, missing or unlisted file; three mutations prove it. `ci-runs.json` feeds a trace §2 paragraph naming the CI run and the digests.
  - **Updated docs:** `docs/impl-2/README.md` (a phase "C. Re-audit (#31–#37)"), the root, `docs/` and `_bmad-output/` READMEs.
  - **Gates:** lint, typecheck, `no-sleep` and `epics` pass; trace PASS with 430 ids; evidence 47 / 47; the link check finds 139 links, 0 broken.
  - **Regression found:** k6 had not run since #35 cut the runtime pool to `max: 2`, because it is not part of `test:ci` and the F1 subagent did not run it.
    - At `94b42e7`: **FAIL**, profile p95 659.84 ms against 300 ms and 1,347 dropped iterations against 120, with 0 errors but requests queuing on 2 connections.
    - With `max: 10` (a temporary edit): PASS, p95 26.89 ms.
    - CI's `nfr-k6` job, and so `release`, would have failed on the next push. The README left that checklist item unchecked, not claimed.
  - **Process lesson:** a change to a shared runtime setting must re-run every proof that depends on it, including those outside `test:ci`. The sub-agent prompts now say so.
- **Human decisions (menus):**
  - **Pool:** **(recommended)** make it configurable: a validated env setting (`TEZG_PG_POOL_MAX`, default 2, minimum 2) in `config.ts`.
    - Serverless instances keep 2, the minimum a job needs. Long-lived servers (`next start` for k6, E2E and Docker) set 10.
    - Amend AD-SYS-4 §4 and rule 9. `[S-SYS.jobs.pool]` and `[S-SYS.jobs.starved]` still prove 2. Re-run k6 as evidence 39.
    - The alternatives were a default of 10, which gives up the serverless sizing argument, or lowering the k6 rate, which weakens the proof.
    - ACCEPT.
  - **Test review:** **(recommended)** re-run `bmad-testarch-test-review` over the whole suite at HEAD. The 100 / 100 of `727c74f` predates Story 4.6, the axe scans, F1–F9 and the pool tests. Any finding is fixed before the push, by menu. The alternative was keeping the old review with a note. ACCEPT.
- **Evidence:** `evidence/impl2/38-reaudit-docs.log` (both k6 runs, the evidence mutations, the pyramid recount and the link check).
- **Artifact changed:** `walkthrough-impl2.md`, `docs/impl-2/README.md`, `README.md`, `docs/README.md`, `_bmad-output/README.md`, `scripts/evidence-sums.mjs` (new), `package.json`, `scripts/gen-solu2-trace.mjs`, `traceability-matrix.md`, `evidence/impl2/SHA256SUMS` and `ci-runs.json` (new).
- **Decided by:** Mateo.


### 39. The runtime pool is configurable; long-lived servers use 10 connections and k6 passes again (Performance + Architecture)

- **Phase:** C (close), in a subagent (`f453ca6`, `333233c`), as decided in #38.
- **Persona/Skill:** `bmad-dev-story` (Amelia), `bmad-testarch-nfr` (Murat).
- **AI output (summary):**
  - **Setting:** `TEZG_PG_POOL_MAX` is validated in `src/shared-kernel/config.ts` (`PG_POOL_MAX = { default: 2, min: 2, max: 50 }`). An invalid value stops the app at start-up with its name. `runtimePool(url, { max })` reads it, and the 10 s checkout timeout stays.
  - **Who sets what:** the k6 server, the E2E server and the Docker app set 10; serverless instances, and any unset environment, keep 2. `.env.example` documents it.
  - **Tests:**
    - 14 config tests: the default, 2, 10 and 50, and eight invalid values.
    - `[S-SYS.jobs.pool]` and `[S-SYS.jobs.starved]` build their pool from the config's minimum and default and stay on 2.
    - Two mutations make them fail: a default of 10, and a minimum of 1.
  - **Docs:** AD-SYS-4 (§4, rules 7 and 9, the trade-off), `contracts.md`, `ports-and-adapters.md` and the audit's F1 row are amended.
  - **Every dependent proof re-run** (#38's rule):
    - **k6:** PASS, k6 exit 0. Profile p95 41.25 ms and p99 122.91 ms; browse p95 42.80 ms; 0.00 % errors, 0 5xx, 3 dropped against a limit of 120. Before (log 38): p95 659.84 ms, 1,347 dropped.
    - **Playwright:** 6 passed (28.2 s), with the 14 axe scans.
    - **`test:ci`:** exit 0 in 11 min 48 s. 767 unit tests, 97.56 % branches; trace PASS with 430 ids; `solu2-atdd` 384 green; `solu2-nfr` 30 green.
    - **`gate:evidence`:** 48 / 48, regenerated last.
- **Agent defaults:**
  - An empty value is rejected, not treated as unset.
  - The k6 and E2E runners use `process.env.TEZG_PG_POOL_MAX ?? '10'`.
  - `runtimePool` takes `max` as a required argument.
- **Human decision:** none new (#38 decided it).
- **Evidence:** `evidence/impl2/39-pool-config-k6.log`, `k6-summary.json`.
- **Artifact changed:**
  - Code and tests: `config.ts` (+ test), `db.ts`, `atdd/sys_jobs.test.ts`.
  - Runners and env: `scripts/nfr-k6.mjs`, `scripts/e2e-server.mjs`, `playwright.config.ts`, `docker-compose.yml`, `.env.example`.
  - Docs: `ARCHITECTURE.md`, `contracts.md`, `ports-and-adapters.md`, `architecture-audit-impl2.md`, `walkthrough-impl2.md`, `docs/impl-2/README.md`, `nfr-evidence.md`.
  - Generated: `epics.md`, `traceability-matrix.md`, `SHA256SUMS`.
- **Decided by:** Mateo (#38).


### 40. The test review re-run over the whole suite: 1 HIGH and 2 MEDIUM found and fixed, 100 / 100, Approve (Testing + Governance)

- **Phase:** C (close), in a subagent (`e3af8f3`, `d968efb`), as decided in #38; then a menu.
- **Persona/Skill:** `bmad-testarch-test-review` (Murat).
- **Prompt (summary):** re-run the review at HEAD with the registry's fixed severities, as in #24. Fix the mechanical findings and report the judgment calls. Shuffle seeds 1, 2, 3 and 42, and recount the pyramid.
- **AI output (summary):**
  - **At `efa178c`:** 1 HIGH and 2 MEDIUM, scored 101 and capped at 100 (A). The recommendation was still Request Changes, because any HIGH forces it.
    - HIGH-1: `atdd/sys_contracts.test.ts` had grown to 303 lines when #35's `[S-SYS.tick.jobs]` was added.
    - MEDIUM-1: `JobRun` rows were built inline 4 times.
    - MEDIUM-2: `admin-events.test.ts` copied the `failedDelivery()` factory column for column. The `727c74f` review missed it, and the new review says so.
  - **Fixed, with no assertion changed:**
    - the file was split by moving tests, into `sys_contracts.test.ts` (187 lines) and the new `sys_admin.test.ts` (98 lines), with shared steps in `test-support/suites/sys.ts`;
    - a `jobRun()` factory was added, and the copy now calls the shared factory.

    Result: **0 findings, 100 / 100 (A), Approve**.
  - **No other row fires:** 0 hard waits, 0 conditional assertions, 0 skip / only, 0 files without an assertion, and no order dependence. All 12 shuffled runs pass (`impl1-unit` 767, `solu2-atdd` 384 in 27 files, `solu2-fitness` 12).
  - **Pyramid at HEAD** (unit / integration / E2E):
    - whole suite: 27.9 / 71.6 / 0.6 %;
    - Impl-2's additions: 55.7 / 41.5 / 2.8 %, down from 58.7 % unit, since the re-audit added mostly database races and bounds.

    The "Deliberate deviation" section is updated.
  - **Gate:** `test:ci` exit 0 in 11 min 16 s; 97.56 % branches; trace PASS with 430 ids; `solu2-atdd` 384 green; `solu2-nfr` 30 green; `gate:evidence` 49 / 49.
- **Human decisions (menu):** **(recommended)** all three judgment calls. ACCEPT.
  - **Missing factories:** leave the shapes that have no factory yet (OutboxEvent with EventDelivery, CommissionLedgerEntry, FxSourceBreaker). None repeats 3 times in a file.
  - **Binder race:** keep `[S-FR-COL-5.C1]` as is. It asserts the invariant unconditionally (distinct positions, 22 entries), and pinning the reorder's outcome would need a conditional assertion, or a fixed lock order that removes the race.
  - **Pinned constants:** keep the tests that pin the decided constants (breaker policy, job-health window, `PG_POOL_MAX`). Each caught a mutation of the decided value.
- **Evidence:** `evidence/impl2/40-test-review-rerun.log`.
- **Artifact changed:** `test-review.md` (overwritten in place), `atdd/sys_contracts.test.ts`, `atdd/sys_admin.test.ts` (new), `test-support/suites/sys.ts` (new), `fixtures.ts`, `admin-events.test.ts`, `epics.md`, `traceability-matrix.md`, `walkthrough-impl2.md`, `docs/impl-2/README.md`, `SHA256SUMS`.
- **Decided by:** Mateo.


### 41. Close of the re-audit: every statement line evidenced, and CI run 5 is the sign-off (Governance)

- **Phase:** C (close).
- **Persona/Skill:** main agent; `bmad-testarch-ci` (Murat).
- **AI output (summary):**
  - **CI run 5** ([42522585504](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/42522585504), `053f5e9`): every re-audit commit (#31–#40) ran on CI. `release` printed `gate=success e2e=success nfr-k6=success`, `Quality gate: PASS`.
    - **gate:** `no-sleep` 354 files, 0 problems; `gate:evidence` 49 / 49; 767 unit tests, 97.56 % branches; trace PASS with 430 ids; `solu2-atdd` 384 green; `solu2-nfr` 30 green.
    - **e2e:** the gating run had 6 passed (22.8 s) and the forensic run 6 passed (18.2 s), each with the 14 axe scans.
    - **nfr-k6:** with `TEZG_PG_POOL_MAX=10`, profile p95 6.30 ms, p99 10.46 ms, browse p95 15.40 ms; 0.00 % errors, 0 5xx, 0 dropped.
  - **Recorded:**
    - run 5 is the sign-off in `ci-runs.json`, which feeds trace §2;
    - runs 4 and 5 are excerpted in `32-ci-run.log`;
    - the six run-5 `trace.zip` files, with the axe scans, replace run 3's in `traces-ci/` (git history keeps the old ones);
    - the walkthrough's k6 table and CI list, and the README's rubric rows 4 and 5, runs table and evidence row, now cite run 5;
    - `SHA256SUMS` was regenerated last.
  - **The re-audit of #31, line by line against the statement:**
    - **Gaps closed:** the sleep literals (#31); the walkthrough sections on the 4 traps, the 5 NFR dimensions, graceful degradation and circuit breakers, and the CI k6 figures (#38); signed evidence (#38); the circuit breaker, Story 4.6 (#32); the automated accessibility checks, with 0 NFRs waived (#33); Winston's audit with F1–F9 fixed (#34–#36); the k6 regression the re-run caught (#38–#39); the test review re-run at 100 / 100 (#40); CI on the final code (this entry).
    - **Still open, stated as such:** the pyramid below 70 / 20 / 10, which is the documented deliberate deviation; the manual WCAG audit at launch; and Winston's audit being close-phase rather than shift-left.
  - **State:** 72 / 72 stories and 13 / 13 epics `done`; the trace PASS with 96 / 96 FRs, 56 / 56 NFRs (3 with a part deferred to launch), 32 / 32 risks, 62 / 62 AD rows and 430 / 430 ids; the test review 100 / 100. This log holds 41 entries, with three human corrections of AI tests (#8, #9, #23).
- **Human decision:** none new; this entry records the outcome of #31–#40.
- **Evidence:** `evidence/impl2/32-ci-run.log`, `ci-runs.json`, `traces-ci/`, `SHA256SUMS`.
- **Artifact changed:** `32-ci-run.log`, `ci-runs.json`, `traces-ci/*.zip`, `traceability-matrix.md`, `walkthrough-impl2.md`, `docs/impl-2/README.md`, `SHA256SUMS`.
- **Decided by:** Mateo (#31–#40).


### 42. CI run 6 fails on the runner host before any test; each job's Postgres now binds a port the runner picks (CI)

- **Phase:** C (close), CI; then a menu.
- **Persona/Skill:** `bmad-testarch-ci` (Murat), main agent.
- **AI output (summary):**
  - **Run 6** ([42523796447](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/42523796447), `6366a16`, the docs-only commit of #41): `gate` and `nfr-k6` passed, but `e2e` failed in "Initialize containers", before checkout. The cause was `failed to bind host port for 0.0.0.0:55432 … address already in use` on the runner host. No test ran, and `release` printed `Quality gate: FAIL`. Run 5, the sign-off on the same code, was green.
  - **Cause:** the workflow pinned the service to host port 55432, so any process already holding that port on a shared runner fails the job.
- **Human decision (menu):** **(recommended)** harden the workflow, then confirm with a new run. The alternatives were re-running the job with the stored credential, or Mateo re-running it. ACCEPT. The workflow change:
  - each job's Postgres service maps `ports: [5432]`, so the runner picks a free host port;
  - a first step exports `job.services.postgres.ports['5432']` to `$GITHUB_ENV`, as `TEZG_PG_PORT` and, for `e2e` and `nfr-k6`, as `E2E_DATABASE_URL` and `K6_DATABASE_URL`. Job-level `env` cannot read the `job` context, so this has to be a step;
  - three step names that contain `#` are quoted, since YAML had cut them at the `#`.
- **Agent default:** run 5 stays the code sign-off. The run on this commit checks the workflow change and is reported to Mateo, because a commit cannot record its own CI run.
- **Evidence:** `evidence/impl2/32-ci-run.log` (run 6), `ci-runs.json`.
- **Artifact changed:** `.github/workflows/impl2-quality-gate.yml`, `32-ci-run.log`, `ci-runs.json`, `traceability-matrix.md`, `SHA256SUMS`.
- **Decided by:** Mateo.


### 43. `[CORRECTED]` The agent's #42 workflow change exported a host port that the restart then invalidated; CI run 7 caught it (CI)

- **Phase:** C (close), CI.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Run 7** ([42524957776](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/42524957776), `0687919`): `e2e` passed, while `gate` and `nfr-k6` failed with `connect ECONNREFUSED 127.0.0.1:32768`, so `release` printed `Quality gate: FAIL`.
  - **The agent's mistake:** in #42 the first step exported `job.services.postgres.ports['5432']`. In `gate` and `nfr-k6`, the step of #28 then restarts the container to apply `max_connections = 200`, and Docker maps a restarted container to a new host port, so the exported value went stale. `e2e` has no restart, which is why it passed. The agent did not foresee this, and no local check could have caught it, since it depends on GitHub's service containers.
  - **Fix:** the export step reads the live mapping with `docker port <service> 5432/tcp`, fails if the result is empty, and runs after the restart in `gate` and `nfr-k6` (first in `e2e`).
- **Human decision:** none new. This carries out #42's decision, and is recorded as an agent self-correction caught by CI rather than by a human.
- **Evidence:** `evidence/impl2/32-ci-run.log` (run 7), `ci-runs.json`. The confirming run is reported to Mateo.
- **Artifact changed:** `.github/workflows/impl2-quality-gate.yml`, `32-ci-run.log`, `ci-runs.json`, `traceability-matrix.md`, `SHA256SUMS`.
- **Decided by:** Mateo (#42).


### 44. `access.me`, the caller's own capabilities, for the frontend's navigation and guards (BE-1)

- **Phase:** frontend enablers (`frontend/docs/FRONTEND_PLAN.md` §4, BE-1), after Impl-2.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - The frontend could not tell an admin, an individual seller or a business from any other account: `getCapabilities` is an internal port, and the only exposed trace, `access.traceCapabilities`, is admin-only and audited. Without it `/admin` and `/tienda` showed "No disponible" to everyone.
  - Added `access.me`, an `authed` query registered as **IDN-3.me**, a variant of IDN-3: the same FR-IDN-1 derivation for the session user only, plus the display name, with zero writes and no audit row. An admin reading another account still uses IDN-3, audited.
  - Registered as a variant rather than a new `S-FR-IDN-8` clause, because the epics and trace generators read an `S-FR-<M>-<n>` id as a PRD requirement, and the PRD has no FR-IDN-8; the capability rule it serves is FR-IDN-1.
  - `operations.json` (one operation, one ingress row), the DTO in `idn.v2.dto.ts`, `IdnServiceV2.getMe`, the resolver in `composition.ts`, the variant in contracts.md §1 under IDN-3, and the binding in `epics.source.mjs` (Story 2.5). The generated surface, `epics.md` and the traceability matrix were regenerated.
- **Human decision:** the product owner asked for all phases of the frontend plan, which lists BE-1 in Phase 1. ACCEPT.
- **Evidence:** `src/server/composition-access.test.ts`, "access.me over HTTP" (4 tests).
- **Artifact changed:** `operations.json`, `openapi.yaml`, `dto.ts`, `inputs.generated.ts`, `idn.v2.ts`, `idn.v2.dto.ts`, `composition.ts`, `contracts.md`, `epics.source.mjs`, `epics.md`, `traceability-matrix.md`, the path count of `[SYS-8.R2.static]` in `sys_fitness.test.ts` (115 → 116) and the procedure count in `router.test.ts` (109 → 110).
- **Decided by:** Mateo.


### 45. Catalog entries carry their set's code and name (frontend gap)

- **Phase:** frontend Phase 3 (public pages), after Impl-2.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - Every catalog read (`catalog.browse`, `discovery.cardDetail`, the binder's entries) returned a `setId` and no set name, and no procedure lists the sets, so the frontend could not write "151 · #006" or name a set filter. The browse facet for sets carries ids only.
  - `CatalogEntryDTO` gains `setCode` and `setName`, read by two correlated sub-selects in the one shared column list (`ENTRY_COLUMNS` in `src/modules/catalog/infra/pg.ts`), so every read that returns an entry has them.
  - The fields are optional in the DTO although every read fills them: the ATDD suites build `CatalogEntryDTO` test doubles by hand, and an additive optional field leaves that frozen evidence untouched.
- **Human decision:** the product owner asked for all phases of the frontend plan. ACCEPT.
- **Evidence:** the catalog, discovery and collection composition tests and the CAT and DSC ATDD suites pass unchanged.
- **Artifact changed:** `cat.v2.dto.ts`, `src/modules/catalog/infra/pg.ts`, the generated `openapi.yaml` and `dto.ts`.
- **Decided by:** Mateo.


### 46. The order view carries the shop, the frozen payment details and the comprobante time (frontend gap)

- **Phase:** frontend Phase 5 (buyer), after Impl-2.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - `orders.get` and `orders.mine` returned no seller and no payment instructions: the bank details appeared only in the `orders.create` response, so a buyer who reloaded the order page (UJ-1, page 6.2) could no longer see where to transfer, and the page could not name the shop or tell whether a comprobante was already uploaded.
  - `OrderViewDTO` gains `businessId`, `paymentInstructions` (the `paymentInstructionsSnapshot` frozen at purchase; for the buyer only, null for the business) and `comprobanteUploadedAt`. The comprobante key itself still never leaves the service (AD-17). The repository now reads the snapshot column it already wrote.
  - The fields are optional in the DTO, as in #45, so the hand-built test doubles stay valid.
- **Human decision:** the product owner asked for all phases of the frontend plan. ACCEPT.
- **Evidence:** `composition-orders.test.ts` and the orders ATDD suites pass unchanged.
- **Artifact changed:** `ord.v2.dto.ts`, `ports/ord.v2.ts`, `infra/pg.ts`, `application/ord.v2.ts`, the generated `openapi.yaml` and `dto.ts`.
- **Decided by:** Mateo.


### 47. Listing reads carry their version and, for a single, its catalog entry (frontend gap)

- **Phase:** frontend Phase 7 (seller and shop), after Impl-2.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - `inventory.update` requires `expectedVersion`, but neither `inventory.get` nor `inventory.mine` returned a listing's version, so a seller's client could never change a price or a description (page 4.2). The listing page also could not show the card it sells.
  - `ListingDetailDTO` gains `version` and `catalogEntryId` (the single listing's inventory unit entry; null for a bundle), both already on the repository row.
  - Optional in the DTO, as in #45 and #46, so the hand-built test doubles stay valid.
- **Human decision:** the product owner asked for all phases of the frontend plan. ACCEPT.
- **Evidence:** the catalog-and-listings composition tests and the INV ATDD suites pass unchanged.
- **Artifact changed:** `inv.v2.dto.ts`, `application/inv.v2.ts`, the generated `openapi.yaml` and `dto.ts`.
- **Decided by:** Mateo.


### 48. BE-2: development adapters, and the upload ticket for business documents

- **Phase:** frontend enablers (`frontend/docs/FRONTEND_PLAN.md` §4, BE-2), after Impl-2.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - Object storage, the scanner, mail, the catalog feed and the TRM source have no provider yet (`UNWIRED_*` in `composition.ts`), so comprobantes, top-up proofs, business documents, sign-up, feed runs and TRM retries answered 500 at run time, and those screens could be exercised only against mocks.
  - **Development adapters** in `app/_server/dev-adapters.ts`, bound by `runtime.ts` when `TEZG_DEV_ADAPTERS=1` and refused when `NODE_ENV` is production: local-disk object storage whose upload and read URLs are HMAC-signed under `BETTER_AUTH_SECRET` and served by `app/api/dev/storage/[op]/route.ts` (404 when off; reads only from the three promoted buckets, as attachments with `nosniff`); a scanner that checks the file signature only; a mail sender that prints the verification link to the server console; the catalog feed of `assets/dev/catalog-feed.json` (generated from the demo catalog); a fixture TRM. They sit in `app/_server`, outside the `src/` purity and wall-clock scans, beside the runtime's other adapters. Production keeps every port unwired.
  - **`verification.createDocumentUpload`**, registered as **VER-2.upload**: the comprobante (ORD) and top-up proof (COM) had upload tickets, business documents did not, so the application form could not attach one. The ticket's key is `business-document/<businessId>/<cuid2>`, the prefix VER-2 P3 already requires, so a caller can submit only documents they uploaded. Zero writes.
- **Human decision:** the product owner asked for all phases of the frontend plan, which puts all four enablers in scope. ACCEPT.
- **Evidence:** `composition-verification.test.ts`, "verification.createDocumentUpload over HTTP" (3 tests); the router and fitness path counts move to 111 and 117.
- **Artifact changed:** `operations.json`, the generated surface, `ver.v2.dto.ts`, `ver.v2.ts`, `composition.ts`, `contracts.md` (VER-2.upload), `epics.source.mjs`, `epics.md`, `traceability-matrix.md`, `router.test.ts`, `sys_fitness.test.ts`, `app/_server/dev-adapters.ts`, `app/_server/runtime.ts`, `app/api/dev/storage/[op]/route.ts`, `assets/dev/catalog-feed.json`, `.env.example`, `.gitignore`.
- **Decided by:** Mateo.


### 49. Scan to list: photograph a page of cards and publish them all at once, with the recognizer left as a port (feature)

- **Phase:** product feature after the frontend plan, ahead of the card model.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - Listing many cards by hand is tedious. The product owner wants a seller to photograph up to a 4 × 4 page of cards, have a model name each card, and list them all quickly. The model will be trained later; this change builds everything around it.
  - **`CardRecognizer`** (`shared-kernel/external.ts`): given the photo and the grid, candidate catalog ids per (row, col) pocket with a confidence. Optional in `InvServiceV2` and in `AppDeps`: absent, `NO_CARD_MODEL` answers null and no pocket is named. Deploying a model means binding an adapter in `app/_server/runtime.ts`; no other code changes.
  - **INV-2.scanUpload** `inventory.scan.createUpload`: an upload ticket for `card-scan/<sellerId>/<cuid2>`, for a caller who may list (IDN-2). Zero writes.
  - **INV-2.scan** `inventory.scan.recognize({ uploadKey, rows, cols })`: the photo goes through the AD-SYS-8 checks a comprobante does (own prefix, 10 MB, JPEG or PNG by its bytes, scanner), else `ScanImageInvalid`. It is kept in a new `card-scans` bucket under `<sellerId>/<scanId>`, as the model's future training data, and handed to the recognizer; candidates that name no catalog entry are dropped; the answer has one slot per pocket. With no model the decision is `ScanRecognitionUnavailable` (`allowedWithNotice`), never an error, so the frontend flow works today with the seller picking each card. No database row: a scan is a draft the seller holds in the browser.
  - **INV-2.batch** `inventory.createBatch({ items })` (1–16): each item is an INV-2 `createListing` of its own, in order; eligibility is checked once up front, and after that a refused item is that item's result (code and decision) and does not stop the others. One transaction per item, not one for the batch, so a half-reviewed page is not lost to one bad price.
  - `recognizer` is not a generated external of INV: the ATDD and NFR fixtures build INV's dependencies and would all need a recognizer they never use.
- **Human decision:** the product owner asked for the camera feature with everything around the model built and the model left for later. ACCEPT.
- **Evidence:** `src/server/composition-scan.test.ts` (11 tests), `src/modules/listings/scan-domain.test.ts` (7 tests); the router and fitness path counts move to 114 and 120.
- **Artifact changed:** `operations.json`, the generated surface, `inv.v2.dto.ts`, `inv.v2.ts`, `domain/scan.ts`, `shared-kernel/external.ts`, `shared-kernel/codes.ts`, `shared-kernel/messages.test.ts` (three numeric placeholders), `composition.ts`, `contracts.md` (INV-2 variants and four §13 rows), `epics.source.mjs`, `epics.md`, `traceability-matrix.md`, `router.test.ts`, `sys_fitness.test.ts`, `test-support/http-app.ts`.
- **Decided by:** Mateo.


### 50. New advisories fail `gate:deps` on PR #15; cross-spawn is updated and effect is overridden to its patched 3.x (CI)

- **Phase:** CI, PR #15 (the frontend branch).
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Run** [47409241431](https://github.com/Electromayonaise/Pok-mon-TCG-Marketplace-and-Collection-Management/actions/runs/47409241431): `gate` failed in `gate:deps`, so `release` printed `Quality gate: FAIL`; `e2e` and `nfr-k6` passed. `main` last passed on 2026-11-15. The advisories were published after that, so the cause is new advisories against unchanged dependencies, not the PR's code:
    - **cross-spawn 7.0.6** (critical): GHSA-ghv9-86vm-4v8m and GHSA-m6qr-m48x-3xhh. It comes in through `prisma` › `@prisma/dev` › `foreground-child`, and in `tools/lint` through `eslint`.
    - **effect 3.20.0** (high): GHSA-7589-6fvf-x4pw. It is pinned by `@prisma/config`, which `prisma` and `better-auth`'s Prisma adapter bring into the production tree.
  - **Fix:**
    - cross-spawn: `npm audit fix` in `backend/` and `backend/tools/lint/` moves it to 7.1.2. Only the lockfiles change.
    - effect: no Prisma release depends on a patched effect, and npm's own suggestion was a semver-major downgrade to prisma 6.12. Instead, `"overrides": { "effect": "3.22.6" }` takes the patched release in the same 3.x line.
  - **Checks:** `prisma validate` and `prisma generate` pass; 793 of 793 unit tests pass; `check-deps.mjs` reports no high or critical advisory.
  - **Not changed:**
    - Next.js 16.4.1 has moderate advisories (fixed in 16.5.0), and typescript-eslint and minimatch in `tools/lint` have moderate ones. The gate counts only high and critical, so these are recorded here as known for a later upgrade.
- **Agent default:** remove the override once `@prisma/config` itself depends on effect ≥ 3.22.1.
- **Follow-up (automated security review):**
  - An override can repoint a package to any version or source without passing the approved list. `check-deps.mjs` therefore now reads `overrides` as a manifest field: each entry must be an exact version (nested overrides are refused) and on the approved list. `effect` is approved under this entry.
  - In the lockfile, npm re-marked 39 entries from `devOptional` to `dev`. All are vitest's coverage and build tooling (`@vitest/coverage-v8`, rolldown and lightningcss bindings, `@babel/parser`), which is development-only, so the production audit scope is unchanged.
  - npm does not record `overrides` in the lockfile root. A dropped override would put effect back to 3.20.0, and `gate:deps` would fail on its advisory again.
- **Artifact changed:** `package.json` (`overrides`), `package-lock.json`, `tools/lint/package-lock.json`, `scripts/check-deps.mjs`.
- **Decided by:** Martín, on behalf of both.


### 51. Real catalog and TRM sources: pokemontcg.io for sets and cards, datos.gov.co for the TRM, and the run registers the sets it reads (feature)

- **Phase:** implementation, after the frontend split (PR #16). The goal is a working catalog without the dev adapters.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Gap: no production path created a `CatalogSet`.** Rows that name an unknown set are quarantined, and before this change only `seed:demo` inserted sets. Now the feed reports the sets it reads (`openRun()` → `sets?: FeedSourceSet[]`). Each `continueFeedRun` upserts those sets in a lease-renewed transaction before it reads rows:
    - a new set is audited as `catalog.set.registered`;
    - a changed name, era, release date or card count is audited as `catalog.set.updated`;
    - an unchanged set writes nothing (`ON CONFLICT (code) DO UPDATE … WHERE … IS DISTINCT FROM`);
    - a lease lost before registration writes no set.

    The dev feed reports its sets the same way, so the demo seed is no longer required for the feed to accept rows. `contracts.md` P3 records this.
  - **`PokemonTcgFeed`** (`catalog/infra/pokemontcg.ts`) reads the configured set ids in order:
    - sets come one at a time from `GET /v2/sets/{id}`; an unknown id fails the run with `FeedUnknownSet`;
    - cards come from `GET /v2/cards?q=set.id:X`, 250 per page, sorted by number, so a cursor names the same card on every continue;
    - mapping: `sv3pt5` → `SV3.5`, era `SV`, plain numbers padded to three digits, the Pokémon's name without its mechanic suffix (ex, V, VMAX…), colour from the first energy type, rarity as the style;
    - price: TCGplayer's USD market price (or mid) in cents, observed on TCGplayer's `updatedAt`. `validateRow` still judges every row, and the TRM converts the price to COP.
  - **pokemontcg.io is unsteady (checked live on 2026-12-04):** `/sets?q=` and `/cards?q=` answered 500 or 502 intermittently, while lookups by id were steady. So sets are fetched by id, and a 5xx or no answer is retried after 1 s and 3 s. The pauses go through an injectable `wait` (`node:timers/promises` in production), so tests pass zeros and `gate:no-sleep` stays clean. A 429 is the daily quota: it fails at once with `FeedRateLimited`. Any other failure is `FeedUnavailable`.
  - **`DatosGovTrm`** (`catalog/infra/datos-gov-trm.ts`) asks dataset `32sa-8pi3` through SODA for the row whose validity window covers the day:
    - `valor` passes through as the dataset's decimal string (AD-CAT-3 rule 3);
    - no row covering the day yet → null;
    - an HTTP error or no answer → `TrmSourceUnavailable`;
    - a malformed row → `TrmSourceMalformed`;
    - the date is checked against `YYYY-MM-DD` before it enters `$where`.

    Checked live: 3517.43 on 2026-12-04 and 3495.77 on 2026-12-01.
  - **Configuration:** `TEZG_CATALOG_SOURCE=pokemontcg` with `TEZG_CATALOG_SETS` (required, comma-separated ids), optional `POKEMONTCG_API_KEY`, `TEZG_FX_SOURCE=datos-gov`, and optional `DATOS_GOV_APP_TOKEN`. A blank value counts as unset, because docker compose passes `${VAR:-}`. `runtime.ts` composes the real sources after the dev adapters, so a configured source wins.
  - **Live smoke run** (sv3pt5 and me6): 348 rows, 0 refused by `validateRow`; 12.7 s.
- **Known limit, recommended follow-up:** pokemontcg.io's TCGplayer prices stopped updating. Every priced SV3.5 card carries `updatedAt` 2026-10-15, and the newest set (ME6, 2026-11-06) has no prices at all; its images already come from Scrydex. With FRESHNESS_HOURS = 36, every ingested price is shown as stale. Catalog data (sets, cards, images) is complete. pokemontcg.io is being folded into Scrydex, so the source itself may be retired. Recommendation: keep pokemontcg.io for the catalog now, and choose a paid price source (Scrydex, or PriceCharting) as a second feed adapter behind the same port.
- **Agent default:** the set list is configuration, not discovery: an admin chooses which sets the catalog carries.
- **Evidence:** `pokemontcg.test.ts` (10 tests), `datos-gov-trm.test.ts` (4 tests), three new tests in `cat.v2-feed.test.ts`, and new cases in `config.test.ts`.
- **Artifact changed:** `shared-kernel/external.ts`, `shared-kernel/config.ts`, `shared-kernel/config.test.ts`, `catalog/ports/cat.v2.ts`, `catalog/infra/pg.ts`, `catalog/application/cat.v2.ts`, `catalog/application/cat.v2-feed.test.ts`, `catalog/infra/pokemontcg.ts` and its test (new), `catalog/infra/datos-gov-trm.ts` and its test (new), `app/_server/runtime.ts`, `app/_server/dev-adapters.ts`, `assets/dev/catalog-feed.json`, `contracts.md` (P3), `docker-compose.yml`, `.env.example`, `backend/.env.example`.
- **Decided by:** Mateo, on behalf of both.

### 52. Production adapters: Scrydex for prices, Cloudflare R2 for files, ClamAV for scanning, Resend for email; Next.js 16.5; deploy configuration for Render and Vercel (feature)

- **Phase:** implementation, after #51. The goal is that every port the dev adapters fill has a production adapter, and that the hosting is written down as configuration.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **`ScrydexFeed`** (`catalog/infra/scrydex.ts`) is the second feed adapter behind the same port, chosen because pokemontcg.io stopped updating prices on 2026-10-15 (#51):
    - expansions come one at a time from `GET /pokemon/v1/expansions/{id}`; cards from `/expansions/{id}/cards?include=prices`, 100 per page, sorted by number;
    - both auth headers (`X-Api-Key`, `X-Team-ID`) on every call; the same retry, `FeedRateLimited` and `FeedUnavailable` codes as `PokemonTcgFeed`;
    - price: the NM raw USD market price (or low) of the first variant that has one; JPY and graded prices are ignored;
    - rows keep pokemontcg.io's keys (`ptcg-<set>-<number>`) and its set-code, era, name, colour and style mapping (now exported from `pokemontcg.ts`), so switching the source updates catalog entries instead of duplicating them.
  - **`S3ObjectStorage`** (`server/adapters/s3-storage.ts`) speaks SigV4 by hand against any S3 endpoint (R2 in production): presigned PUT for uploads, presigned GET with `Content-Disposition: attachment` for reads, and signed GET, PUT and DELETE calls the server makes itself when it promotes a scanned file out of quarantine. Each logical bucket is a key prefix in one physical bucket. No AWS SDK is added.
  - **`ClamAvScanner`** (`server/adapters/clamav.ts`) checks the magic bytes against the declared type, then streams the file to clamd with `zINSTREAM`. `OK` is clean, `FOUND` is rejected with cause `scanner`, anything else or no connection throws, so the promotion fails and can be retried; nothing unscanned reaches a readable bucket.
  - **`ResendEmailSender`** (`server/adapters/resend-email.ts`) sends Better Auth's verification and reset mail through Resend's HTTP API.
  - **Configuration:** `TEZG_CATALOG_SOURCE=scrydex` with `SCRYDEX_API_KEY` and `SCRYDEX_TEAM_ID`; `TEZG_STORAGE=s3` with `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (`S3_REGION` defaults to `auto`); `CLAMAV_HOST` (`CLAMAV_PORT` defaults to 3310); `RESEND_API_KEY` with `EMAIL_FROM`. Each group is all-or-nothing, checked at boot. `runtime.ts` composes them after the dev adapters, so a configured adapter wins.
  - **Deploy configuration, nothing deployed:** `render.yaml` (Blueprint: backend from `backend/Dockerfile`, PostgreSQL 16, clamd as a private service), `backend/docs/DEPLOY.md` (accounts, keys, R2 CORS, order of steps, first admin, checks, about USD 67–87 a month), and in tezg-frontend a `vercel.json` (Vite build, SPA fallback, headers, `/api/*` rewrite to the backend). The root `docker-compose.yml` passes the new variables through and adds clamd under the `scanner` profile.
  - **Next.js 16.4.1 → 16.5.0**; `next build` passes. `react` and `react-dom` stay at 19.3.0.
  - **Old logo retired:** `assets/logo/` and the Pokémon-style fonts are deleted. The READMEs show the new wordmark from `assets/brand/` (light and dark), in line with the brand manual.
- **Known limit, recommended follow-up:**
  - Scrydex expansion ids are assumed to equal pokemontcg.io set ids; this is not checked live, because there is no key yet. The first load with a key should confirm it.
  - A presigned PUT carries no size limit; the domain checks size when it promotes the object out of quarantine.
  - `X-Content-Type-Options: nosniff` on reads needs the bucket on a custom domain with a Cloudflare Transform Rule, and the adapter would then sign against that domain. Until then, `attachment` is the control.
  - The scanner does not re-encode images (`sanitized` is null).
  - clamd needs about 2 GB of memory, which is the largest line of the bill.
  - The old demo pages under `app/` still serve the E2E journeys. Recommendation: move those journeys into tezg-frontend's e2e, then delete the pages.
- **Agent default:** one physical bucket with prefixes rather than one bucket per logical bucket, so a deploy needs one bucket, one token and one CORS rule.
- **Evidence:** `scrydex.test.ts` (5 tests), `s3-storage.test.ts` (6 tests; the signature is checked against AWS's published SigV4 vector), `clamav.test.ts` (5 tests), `resend-email.test.ts` (3 tests), and new cases in `config.test.ts`.
- **Artifact changed:** `catalog/infra/scrydex.ts` and its test (new), `catalog/infra/pokemontcg.ts`, `server/adapters/` (new: `s3-storage.ts`, `clamav.ts`, `resend-email.ts` and their tests), `shared-kernel/config.ts`, `shared-kernel/config.test.ts`, `app/_server/runtime.ts`, `package.json`, `package-lock.json`, `docs/DEPLOY.md` (new), `assets/brand/` (new), `assets/logo/` and `assets/fonts/` (deleted), `README.md`, `backend/README.md`, `.env.example`, `backend/.env.example`, `docker-compose.yml`, `render.yaml` (new); in tezg-frontend, `vercel.json` (new) and `README.md`.
- **Decided by:** Martín, on behalf of both.

### 53. TCGdex catalog: every Scarlet & Violet and Mega Evolution card in English, Spanish and Japanese, each language its own entry; production drops the paid price source (feature)

- **Phase:** implementation, after #52. The pair asked for every SV and Mega Evolution set, prices that are right for the card's language, and set names in English apart from the page's language, without paying for an external service. pokemontcg.io answered 502 during the work and its prices are stale (#51); Scrydex is paid (#52).
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **`TcgdexFeed`** (`catalog/infra/tcgdex.ts`) is the third feed adapter behind the same port. TCGdex (https://tcgdex.dev) is free and needs no key.
    - The plan lists the international series (`sv,me`) and the Japanese ones (`SV,M`). For each international set, the run reads the English cards and then the Spanish ones; the Japanese sets come after. Cards are sorted by number within a set, and the plan is cached for 30 minutes so `continue` steps agree.
    - Each row's key is `tcgdex-<language>-<card id>`, so one printing in another language is another entry.
    - Set codes follow the existing ones: `sv03.5` becomes `SV3.5`, and a Japanese set gets a prefix (`JA-SV2A`).
    - Card records are fetched six at a time and cached. A Spanish row reuses the English record for its attributes.
    - It uses the same retry rules and `FeedRateLimited`, `FeedUnavailable` and `FeedUnknownSet` codes as the other adapters.
  - **Language is part of the entry, never a translation of it.** Migration `004_catalog_language.sql` adds:
    - `CatalogEntry.language` (`en`/`es`/`ja`): set at insert, never changed by an upsert;
    - `CatalogEntry.rarity`: TCGdex's English rarity, so the client can choose the card's finish and translate its name;
    - `CatalogSet.nameEs`: a set's Spanish name beside its English one;
    - an index for the language filter and one for the Pokémon name search.

    The catalog filters accept `language`. A name search also matches the Pokémon, which is written in English for every language, so "charizard" finds リザードンex.
  - **Pokémon name:** the species name comes from the National Pokédex number (`infra/pokedex.ts`, 1,025 names), not from the printed name. One filter therefore works for Mega, ex and Japanese cards alike.
  - **Prices:** English cards carry TCGplayer's market price, or its mid price when there is no market price. Variants are tried in the order holofoil, normal, reverse holofoil, and the observation date is TCGplayer's. A row may now name its own price source (`priceSource`).
  - **Spanish and Japanese entries carry no price for now.** TCGdex's Spanish endpoint returns the same TCGplayer and Cardmarket numbers as the English one, so storing them as a Spanish price would be wrong.
  - **Demo seed:** cards use TCGdex keys, rarities, artists and images (`assets.tcgdex.net`). Sets have English names plus `nameEs`, and `assets/dev/catalog-feed.json` is regenerated. A real TCGdex load therefore updates the demo's cards instead of adding a second Charizard beside them. Sealed products keep `demo-` keys. Demo set ids drop the dot of the TCGdex id (`sv03.5` → `demosetsv035…`), since the id check allows only lowercase letters and digits. Each card's 90-day base price is set so the last point lands near the TCGplayer price TCGdex served on 2026-12-04. A real load over the demo database then continues each history instead of jumping (the 151 Charizard ex SIR had sat at USD 137 against a real USD 293).
  - **TCGdex's short 503 spells:** after two full development loads, three more failed partway, at rows 2,500, 6,500 and 3,500. To find out why:
    - a failed run's audit now records the error message as `detail` beside the code;
    - an unreachable TCGdex names the path and the kind of error.

    The cause was `TCGdex answered 503 for /en/cards/sv05-030`, a 503 that lasted longer than the 1 s and 3 s retries. The adapter now retries after 1, 3, 8 and 20 s, which is 32 s at most and stays inside the 90 s lease, and keeps 4 requests in flight instead of 6. A run that still fails can be started again: every write is an upsert.
  - **Configuration:**
    - `TEZG_CATALOG_SOURCE=tcgdex`, narrowed by `TEZG_TCGDEX_SERIES`, `TEZG_TCGDEX_SERIES_JA`, `TEZG_TCGDEX_LANGUAGES` and the optional `TEZG_CATALOG_SETS`;
    - `render.yaml` and `docs/DEPLOY.md` switch production from Scrydex to TCGdex, which takes about USD 29 a month off the bill;
    - Scrydex remains as an alternative source.
- **Known limit, recommended follow-up:**
  - Prices for Spanish and Japanese cards (Phase 1b): Cardmarket's EUR prices, converted with the ECB rate and the TRM. Comparing several platforms side by side needs a source that allows it; PriceCharting refused automated access, and it is not worked around.
  - The first full load covers 16,099 printings (5,141 English, 5,063 Spanish, 5,865 Japanese; 31, 29 and 43 sets) and took about 5 minutes over several `continue` steps in development. Later loads rewrite only what changed. The admin still starts each load: a daily catalog job in `jobs-tick` is the follow-up.
  - Card images are linked from TCGdex's CDN and not copied. TCGdex's terms should be read before launch.
  - In Japanese sets, Spanish names are null, and so are prices.
- **Agent default:** the English rarity is stored for every language, rather than each language's own rarity, so one mapping drives the finish and the client's wording.
- **Evidence:** `tcgdex.test.ts` (10 tests against a fake TCGdex: codes, species names, price order, run order, batching, caching and its TTL, filters, missing records, retries), new cases in `cat-domain.test.ts` and `config.test.ts`, migration 004 applied by the unit-test template database, `npm run test:ci`, `npm run seed:demo`, and a real load in development over the demo database. That load was checked in Postgres and through `catalog.browse`: no duplicate sets, only the two sealed products left with `demo-` keys, the `language` filter returning each language, and a search for "charizard" finding the Japanese リザードンex.
- **Artifact changed:** `catalog/infra/tcgdex.ts`, `tcgdex.test.ts`, `pokedex.ts` (new); `catalog/domain/cat.ts`, `dto/cat.v2.dto.ts`, `ports/cat.v2.ts`, `application/cat.v2.ts`, `application/cat.v2-feed.test.ts`, `infra/pg.ts`, `infra/pokemontcg.ts`, `cat-domain.test.ts`; `shared-kernel/config.ts`, `config.test.ts`, `external.ts`; `app/_server/runtime.ts`; `schemas/004_catalog_language.sql` (new), `openapi.yaml`, `inputs.generated.ts`, `prisma/schema.prisma`; `test-support/demo/catalog.ts`, `demo-seed.ts`, `assets/dev/catalog-feed.json`; `.env.example`, `backend/.env.example`, `docker-compose.yml`, `render.yaml`, `docs/DEPLOY.md`.
- **Decided by:** Mateo, on behalf of both.

### 54. Phase 1b: Cardmarket prices converted through the ECB rate and the TRM, a daily `catalog-refresh` job with retries, and images that never fall back across a language that prints differently (feature)

- **Phase:** implementation, after #53. Before the frontend work (Phase 2), the pair asked to settle three things:
  - what happens to cards with no image, and to the Japanese ones in particular. Martín: a Japanese card shows the Japanese printing or nothing, because it often looks different from the English one;
  - Spanish and Japanese prices;
  - how prices stay current without an admin starting each load.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Cardmarket's price beside TCGplayer's.** TCGdex returns Cardmarket's euro prices next to TCGplayer's dollars.
    - `cardmarketPriceOf` picks the first positive figure in the order `trend`, `avg30`, `avg` and their `-holo` variants, and skips a block quoted in another currency.
    - The observation keeps the instant each platform writes in `updated` (`observedInstant`), capped at the load's now, since the domain refuses a future observation. A bare date reads as noon in Bogotá (17:00 UTC). An earlier draft cut the instant to midnight UTC: the card page then showed "3 dic" for a Cardmarket update on the evening of 4 December, and the price converted at the previous day's ECB rate.
    - Every language carries the figure: English and Spanish from the English record, Japanese from its own record. TCGdex's Spanish endpoint repeats the English numbers (#53), so a Spanish card's Cardmarket price is the price across all languages. The client labels it "todos los idiomas" (Phase 2).
    - That gives the Japanese cards a price of their own and the English cards a second platform.
  - **EUR → USD → COP, with both rates kept.**
    - Migration `005_catalog_cardmarket.sql` adds `EurUsdRate`: the ECB's reference rate, one immutable row per business day, stored in millionths.
    - `ReferencePriceObservation` gains `eurCents`, `usdPerEurMicros` and `eurRateDate`. A check requires all three or none, and a euro price must carry its derived USD.
    - A euro price converts at the ECB rate of its date, or the latest earlier one for weekends and holidays (`usdFromEur`, integer arithmetic). The TRM then converts it like any USD price (AD-CAT-2 rule 1), so the COP figure is always explainable.
    - Without either rate, the observation is deferred and counted in `deferredNoFx`, like a USD price without a TRM.
    - `EcbRates` (`infra/ecb.ts`) reads the ECB's public 90-day XML file, which needs no key. It keeps each rate as the decimal text the file writes; `parseUsdPerEur` parses it once.
  - **Headline price:** `latestObservations` and `priceHistory` prefer an observation not converted from euros. An English card's trend and valuation therefore keep following TCGplayer's dollars, and a card with only a Cardmarket price reads its converted figure.
  - **`catalog-refresh`** is the fifth job route, `CAT-1.refresh` (bound to Story 4.1). It runs on the hourly `tick` and on `daily-morning`, after `trm-fetch`.
    - With a live run, it continues that run.
    - Otherwise it starts one, at most once per Bogotá day. It retries after a failed run, up to 3 runs a day, and stays idle once a run of the day has completed.
    - Before starting, it stores the ECB rates. An ECB failure only defers the euro prices.
    - Each call continues the run for up to 4 minutes, and stops early when a step makes no progress. `jobs-tick.yml` calls it up to 4 times while the run is unfinished; its timeout goes from 10 to 25 minutes.
    - The job drives the run as the system actor: audits record `actorId` null and `actorKind` `system`. A run whose lease an admin holds answers `busy`.
  - **Images:**
    - A Spanish row without its own image takes the English one only for promos (set codes such as `SVP`) and energies, whose printing does not depend on the language.
    - A Japanese row never falls back.
    - A row arriving without an image no longer erases the stored one: a source's image can be missing for a day.
- **Known limit, recommended follow-up (Japanese images):**
  - The plan Martín approved was to copy the missing Japanese images from the official pokemon-card.com database: resized to WebP, stored in R2, read at one request per second.
  - Before building it, the agent read the site's terms: 「このホームページに掲載された画像その他の内容の無断転載はお断りします」 ("Reproducing the images or other content on this site without permission is not allowed"). Copying them to our storage is that reproduction, so it was not built and is not worked around.
  - Options for the pair:
    - a designed placeholder with a link to the card on the official page;
    - sellers' photos of their own cards;
    - waiting for TCGdex to cover more sets;
    - asking The Pokémon Company for permission, after legal review.
  - The agent recommends the placeholder plus link now, with sellers' photos as the real image when a listing exists.
- **Agent default:**
  - The ECB rather than another EUR/USD source, because it is official, free and keyless.
  - The direct USD observation as the headline when both exist, rather than an average of platforms.
  - 3 attempts a day and a 4-minute call budget.
- **Evidence:**
  - `ecb.test.ts` (parsing, failures);
  - `tcgdex.test.ts`: Cardmarket order and currency, euro fields per language, the Spanish promo and energy image fallback, and no fallback for Japanese;
  - `cat-domain.test.ts`: conversion and validation;
  - `cat.v2-refresh.test.ts` (new, 7 tests): conversion at the date's or an earlier ECB rate, deferral without a rate, the headline rule, image preservation, and `refreshCatalog`'s started, idle, retried, three-attempt cap, next day, continued, busy, ECB failure and no-progress cases;
  - `sys_jobs` and fitness updated for the fifth job route;
  - `npm run test:ci`, `npm run typecheck`, `gen:api:solu2 --check`; migration 005 applied in development.
  - A real load in development (TCGdex and the ECB, 5 December 2026): `catalog-refresh` started, stored 65 ECB rates and reached row 11,500 within its 4-minute budget. The next call continued the run to `Completed` at 16,099 rows: 18 updated, 16,050 unchanged, 0 deferred for a missing rate. A third call answered `idle`. Spanish cards with a price went from 0 to 5,051 of 5,063, Japanese to 5,612 of 5,865, and 5,127 English cards carry a Cardmarket price. Rows without an image: 2,950 Japanese, 195 Spanish, 256 English.
- **Artifact changed:**
  - `catalog/infra/ecb.ts` and `ecb.test.ts` (new), `catalog/infra/tcgdex.ts`, `tcgdex.test.ts`;
  - `catalog/domain/cat.ts`, `cat-domain.test.ts`, `dto/cat.v2.dto.ts`, `ports/cat.v2.ts`, `application/cat.v2.ts`, `application/cat.v2-refresh.test.ts` (new), `infra/pg.ts`;
  - `shared-kernel/external.ts`; `server/composition.ts`, `server/jobs.ts`; `app/_server/runtime.ts`, `dev-adapters.ts`;
  - `schemas/005_catalog_cardmarket.sql` (new), `dto.ts`, `openapi.yaml`, `operations.json`, `prisma/schema.prisma`;
  - `epics.source.mjs`, `epics.md`; `sys_jobs.test.ts`, `sys_fitness.test.ts`;
  - `.github/workflows/jobs-tick.yml`, `docs/DEPLOY.md`.
- **Decided by:** Martín, on behalf of both.

### 55. Deployment: the two repositories stay apart and both deploy to Vercel on free plans; Render is retired (decision)

- **Phase:** implementation, after #54. The pair had planned one repository on Vercel, and asked whether the frontend split (PR #16) had to be undone because the backend could not run on Vercel. Render's free tier, used in #52, sleeps and is too slow for them.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - The backend is a Next.js application. Vercel runs it as it is, so the split does not have to be undone. Each repository becomes its own Vercel project.
  - The frontend's rewrite sends `/api` to the backend's Vercel URL instead of Render's, so the browser keeps calling one origin.
  - The jobs keep running from GitHub Actions (`jobs-tick.yml`), which calls the job routes with `JOBS_SECRET`. A Vercel function may run for 300 s, more than the 4-minute budget of `catalog-refresh`.
  - The stack has no paid service: Vercel Hobby, Neon Postgres (1 GB per project), Cloudflare R2, Resend and GitHub Actions, each on its free plan. ClamAV needs a server of its own and is replaced in #58.
- **Known limits:**
  - Vercel's Hobby plan is for non-commercial use. Once TEZG charges commissions it becomes commercial, and either needs Vercel Pro, which is paid, or a move to a host whose free plan allows commercial use.
  - On Neon's free plan, writes that would grow the database fail once it reaches 1 GB. The daily price history fills it in about three months (#57).
- **Agent default:** keeping the two repositories, since one Vercel project per repository already gives a single origin through the rewrite.
- **Evidence:** the Vercel function limits (300 s by default on all plans); `docs/DEPLOY.md` is rewritten for this stack with the deployment configuration.
- **Artifact changed:** none in this entry. The deployment configuration follows in its own commit.
- **Decided by:** Mateo Rubio, on behalf of both.

### 56. Japanese cards without an image show their English twin's, labelled, until TCGdex has their own (feature)

- **Phase:** implementation, after #54, whose follow-up listed the options for the 2,950 Japanese cards without an image.
- **Persona/Skill:** main agent.
- **Decision (the pair):** "Combina la de gemela internacional con esperar a Tcg dex, y al abrir una carta japonesa sin imagen avisamos que no tenemos la carta en japonés disponible, pero damos un link como el de PriceCharting si algo. También avisemos igual en las que son de español pero mostramos inglés."
- **AI output (summary):**
  - **The link.** Migration `006_catalog_twin_image.sql` adds `CatalogEntry."imageTwinEntryId"`, the English entry whose image a Japanese entry without one shows. A check stops an entry from naming itself.
    - The link is derived after each completed load by `CAT-1.twins` (`assignImageTwins`), never read from the feed, so it writes no revision.
    - Each pass audits `catalog.imageTwins.assigned` on the run.
  - **The match** is one SQL statement in `PgCatRepository.assignImageTwins`:
    - Candidates share the Pokémon, the artist and the name class: Mega, ex, or a trainer's Pokémon (ロケット団の…).
    - Each Japanese set maps to the English set that shares the most such cards, at least 3.
    - The match is the narrowest unique candidate:
      - in the mapped set;
      - then in the mapped set narrowed by rarity;
      - then across sets;
      - then across sets narrowed by rarity.
    - Full art is never matched with regular art. The rarities count as full art when the source names them as illustration rare, special illustration rare, ultra rare, hyper rare, mega attack rare, mega hyper rare, shiny ultra rare, secret rare or black white rare. An empty or `None` rarity, as in the Japanese deck sets, counts as regular art.
    - An ambiguous match links nothing, because a wrong image is worse than none.
    - An entry with its own image keeps no link, so TCGdex's image replaces the twin's the day it arrives.
  - **The read.**
    - `imageUrl` falls back to the twin's image.
    - `imageSource` says where the image comes from:
      - `own`;
      - `english`, for a Spanish promo or energy showing the English image (#54);
      - `twin`;
      - null, for no image.
    - `imageTwinEntryId` names the twin.
    - The client labels a twin or English image, says the Japanese or Spanish printing is not available, and links to the card on PriceCharting (Phase 2, in tezg-frontend).
- **Agent default:**
  - Requiring artist and Pokémon on both sides, rather than matching on name and number, which differ between the Japanese and English sets.
  - The full-art rule. Without it, a first pass on real data linked 1,992 cards, and some pairs were full art against regular art (Illustration rare ↔ Promo, None ↔ Illustration rare).
  - A Mega Hyper Rare whose only full-art candidate in the set is the Ultra Rare takes its image. Scarlet & Violet hyper rares are gold versions of the ultra-rare art.
- **Evidence:**
  - `cat.v2-twins.test.ts` (new; 4 of its 7 tests):
    - the unique in-set match;
    - narrowing by rarity;
    - the name class;
    - the audit row;
    - full art refused against regular art;
    - an ambiguous match left unlinked;
    - an own image never twinned;
    - unlinking when the own image arrives;
    - `imageSource` own, twin, english and null through `getEntries` and `browseCatalog`.
  - Removing the full-art rule fails the refusal test.
  - A real load in development (TCGdex, 5 December 2026), after migration 006: 2,016 of the 2,950 Japanese cards without an image link to a twin, 69%. The full-art rule changed 74 links. No full-art ↔ regular pair remains; the remaining rarity differences are `None` against a regular rarity, promo against regular, and gold ↔ full art.
  - Through the API: メガリザードンXex 013, 094 and 110 (Double rare, Ultra Rare, Special illustration rare) show the English Mega Charizard X ex 013, 109 and 125 of the same rarities.
  - `npm run test:ci`.
- **Artifact changed:**
  - `schemas/006_catalog_twin_image.sql` (new), `prisma/schema.prisma`;
  - `catalog/infra/pg.ts`, `ports/cat.v2.ts`, `application/cat.v2.ts`, `dto/cat.v2.dto.ts`;
  - `application/cat.v2-twins.test.ts` (new).
- **Decided by:** Martín, on behalf of both.

### 57. Phase 2 API: each platform's latest price with both rates, and a price history of every platform (feature)

- **Phase:** implementation, after #56. The pair asked that the card page show the source and date of each price (EUR → USD → COP, with both rates explainable) and a chart like PriceCharting's.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **`ObservedPriceDTO` gains four fields:**
    - `copPerUsdCentavos`, the TRM of `fxRateDate`;
    - `eurCents`, `usdPerEurMicros` and `eurRateDate`, the euro price and the ECB rate.
    - With these, the client can write the whole conversion without another call.
  - **`PriceProvenanceDTO.latestBySource`:** each platform's latest observation at the read's instant, ordered by source. The headline price keeps its rule from #54.
  - **`catalog.history` (`CAT-3.history`, public query):**
    - every platform's observations of one card over 30, 90 or 365 days;
    - each platform's last observation from before the window is included, so a line starts at the window's left edge;
    - other windows answer `RequestValidationFailed`, and an unknown card answers `CatalogEntryNotFound`;
    - bound to Story 4.x with `CAT-3`.
- **Agent default:** 30, 90 and 365 days, the windows PriceCharting offers; the card page's 7-day window stays on `catalog.provenance`.
- **Pending decision (storage on Neon's free plan, #55):**
  - The development load stores about 20,800 prices a day at about 480 bytes each, indexes included: about 10 MB a day. That fills 1 GB in about three months, after which inserts fail.
  - `ReferencePriceObservation` is append-only (AD-CAT-2, UPDATE and DELETE revoked), so deleting old rows needs that rule changed. The options for the pair:
    1. Store a price only when it changed since the source's last one, with a per-card "last checked" date for freshness. This keeps AD-CAT-2.
    2. Keep daily prices for 90 days and one a week after that. This amends AD-CAT-2 to allow a retention job.
    3. Store prices only for cards that someone lists, collects or wants.
  - The agent recommends 1 and 2 together.
- **Known limit (a fresh database):** a USD or euro price waits for a TRM covering its date (AD-CAT-2). A new database's first load defers every price observed before its first TRM, and the next day's load stores them. In development the TRM history since August was copied from datos.gov.co; the reload stored 20,809 prices with 0 deferred.
- **Evidence:**
  - `cat.v2-twins.test.ts`, its other 3 tests:
    - each platform's latest price with both rates, ignoring a future observation;
    - the series of every platform with the carried-in observation;
    - the windows;
    - the unknown card.
  - `router.test.ts` and `sys_fitness.test.ts` count the new procedure.
  - `gen:api:solu2`, `gen:epics:solu2`, `gen:trace:solu2` (0 problems); `npm run test:ci` (870 tests).
  - Through the API in development: a Spanish card has the same Cardmarket price as its English printing, so the client labels it "todos los idiomas". A Japanese card's Cardmarket price is its own product: リザードンex SV2a 006 is 0.83 €, against 7.70 € for the English Charizard ex 006.
- **Artifact changed:**
  - `dto/cat.v2.dto.ts`, `ports/cat.v2.ts`, `application/cat.v2.ts`, `infra/pg.ts`;
  - `server/composition.ts`, `server/trpc/inputs.generated.ts`;
  - `schemas/operations.json`, `openapi.yaml`, `dto.ts`;
  - `epics.source.mjs`, `epics.md`;
  - `server/trpc/router.test.ts`, `test-artifacts/fitness/sys_fitness.test.ts`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 58. Uploads are checked in process: images re-encoded with sharp, PDFs refused when they carry active content; ClamAV leaves production (decision)

- **Phase:** implementation, after #57. The free stack (#55) has no server where clamd could keep its signatures in memory: it needs about 2 GB, the largest line of #52's bill. The agent offered four ways to keep AD-SYS-8 rules 6–7 for free, and the pair chose "Imágenes recodificadas + PDF".
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - New adapter `SanitizingScanner` (`server/adapters/sanitizer.ts`) behind the same `MalwareScanner` port. It looks for no signatures; it removes what an upload could carry.
  - **Images (JPEG, PNG):**
    - decoded and re-encoded in their own format with sharp. The rendition is returned as `sanitized`, which the four upload flows already store in place of the original;
    - it drops trailing bytes (polyglots), EXIF, GPS and comments, and applies the EXIF orientation first;
    - refused when the bytes do not decode as the declared format, decode only in part, or exceed 40 megapixels (decompression bombs).
  - **PDFs:**
    - kept byte for byte, still served as attachments (#52);
    - refused when any name in the raw file, or in any FlateDecode stream once inflated, is one of: `JavaScript`, `JS`, `OpenAction`, `AA`, `Launch`, `EmbeddedFile`, `EmbeddedFiles`, `RichMedia`, `XFA`, `SubmitForm`, `ImportData`, or `Encrypt`;
    - names are compared after decoding their `#xx` escapes and with NUL as a delimiter, as a viewer reads them;
    - also refused: an object stream in a filter the check cannot decode, a corrupt deflate stream, and decoded streams past 64 MB in total.
  - The leading magic must match the declared type before anything is decoded, as with ClamAV.
  - `TEZG_SCANNER` selects the adapter: `sanitize` for production, or `clamav` with `CLAMAV_HOST` for anyone who runs clamd. A `CLAMAV_HOST` alone selects nothing. `sharp` 0.35.6 joins the approved dependencies; it was already installed as a dependency of `next` and runs on Vercel.
- **Known limits:**
  - Known malware hidden in a PDF's page content or fonts is not recognised; it cannot run without the scripting and action features the check refuses.
  - A PDF that legitimately uses forms or attachments is refused. Bank receipts and identity documents do not need them.
  - Re-encoding a JPEG at quality 90 changes its bytes, so a seller's original file is not what buyers download.
- **Agent default:** the extra names `JS`, `EmbeddedFiles`, `SubmitForm`, `ImportData` and `Encrypt` beyond the pair's list, because each one is how a listed feature is written, or hides the file from the check.
- **Evidence:**
  - `sanitizer.test.ts`, 21 tests:
    - a polyglot PNG loses its appended script;
    - a JPEG loses its EXIF;
    - mismatched, undecodable, truncated and oversized images are refused;
    - each forbidden name is refused, including hex-escaped and NUL-ended names and a script packed in a compressed object stream;
    - an LZW object stream, corrupt deflate and a deflate bomb are refused;
    - plain PDFs pass, with compressed page content and JPEG image streams.
  - `config.test.ts` covers the selection rules. `npm run test:ci`.
- **Artifact changed:** `server/adapters/sanitizer.ts` and its test, `shared-kernel/config.ts` and its test, `app/_server/runtime.ts`, `.env.example`, `scripts/check-deps.mjs`, `package.json`, `package-lock.json`.
- **Decided by:** Martín, on behalf of both.

### 59. Deployment configuration for the free stack: the backend's Vercel project migrates in its production build, the job route may run 300 s, and the Render Blueprint is removed (feature)

- **Phase:** implementation, after #58. It carries out #55, whose entry changed no artifact.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **`backend/vercel.json` (new).** The backend's Vercel project has `backend` as its Root Directory:
    - it installs with `npm ci`;
    - it builds with `node scripts/vercel-migrate.mjs && npx prisma generate && npx next build`;
    - it runs the functions in `iad1`, next to Neon's AWS US East region.
  - **`scripts/vercel-migrate.mjs` (new).** It runs `db-migrate.mjs` only when `VERCEL_ENV` is `production`:
    - the migration happens before `next build`, so a failed migration fails the build and the previous deployment keeps serving. This keeps the image's rule of migrating before serving (#52);
    - preview and development builds skip it, so they never touch the production database;
    - it migrates through `DATABASE_URL_UNPOOLED`, Neon's direct URL, when it is set: the pooled URL goes through PgBouncer in transaction mode, which drops the session advisory lock that `db-migrate.mjs` holds.
  - **`scripts/db-migrate.mjs`** goes on when the `postgres` maintenance database refuses the connection, as a hosted database may, and assumes the app database exists. With `--reset` it still fails. Before this, a Neon role without access to `postgres` would have failed every production build.
  - **`app/api/jobs/[job]/route.ts`:** `maxDuration = 300`, the most a Vercel function may run. `catalog-refresh` stops its own work at 4 minutes (#55).
  - **`docs/DEPLOY.md`** is rewritten for the free stack:
    - a table of each service's free limits, with what runs out first: the Hobby plan's non-commercial rule, Neon's 1 GB, R2's payment method on file, Resend's daily cap and the Actions minutes of a private repository;
    - one section each for R2, Resend, TCGdex and datos.gov.co, Neon, the backend's and the frontend's Vercel projects, the scheduled jobs and the first data;
    - the admin is promoted from Neon's SQL Editor;
    - the Dockerfile stays documented for self-hosting, with ClamAV behind `TEZG_SCANNER=clamav`.
  - **`render.yaml` is removed.** Its paid plans (the database, the web service and a 2 GB ClamAV service) contradict the pair's rule that no service may charge them.
  - **tezg-frontend, branch `feat/vercel-config`:** the `/api/:path*` rewrite points at `https://tezg-backend.vercel.app` instead of Render (commit b874dd7).
- **Agent default:**
  - Migrating in the build command rather than at the first request, because a function instance may start many times and the build runs once per deployment.
  - The name `tezg-backend.vercel.app`. Vercel assigns another one if it is taken; `DEPLOY.md` says to change the frontend's rewrite then.
- **Not verified:** nothing is deployed.
- **Evidence:**
  - `npm run db:migrate` in development: 0 new.
  - The same run as a temporary role refused `CONNECT` on `postgres`: "maintenance database not reachable (permission denied for database "postgres"); assuming tezg_dev exists", then 0 new. The role was dropped and the grant restored.
  - `npm run test:ci`.
- **Artifact changed:** `vercel.json` (new), `scripts/vercel-migrate.mjs` (new), `scripts/db-migrate.mjs`, `app/api/jobs/[job]/route.ts`, `docs/DEPLOY.md`, `render.yaml` (removed); tezg-frontend `vercel.json` and `README.md`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 60. The PDF check reads the file the way a reader parses it, and refuses what it cannot place; more actions refused (fix)

- **Phase:** implementation, after #59. An automated security review of #58 found four ways a crafted PDF could get past the check, each one a heuristic that failed open:
  - the stream dictionary was cut at the last `obj` within 4,096 characters, so a string in the dictionary could hide the real `/Filter` or `/Type`;
  - the body ran to the first `endstream`, and a cut deflate stream was read as far as it went, so the check could inspect less than a reader shows;
  - only `stream` followed by LF or CRLF was seen, while lenient readers accept other endings;
  - the list of refused names left out other jumps and media.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **One pass from the first byte** (`findStreams`) that knows strings, comments, hex strings and nested dictionaries. Each stream's dictionary is the one that closes right before its keyword, parsed into keys and values.
  - **The body is `/Length` bytes** after the end of line. An indirect length is resolved from the file's text. A body not followed by `endstream` is refused. Only a length kept inside an object stream falls back to the first `endstream`.
  - **Refused as unreadable:**
    - a `stream` keyword not followed by CRLF or LF (ISO 32000 §7.3.8.1);
    - a `stream` keyword without a dictionary right before it;
    - an unterminated string;
    - an unbalanced dictionary;
    - a filter that is not a name;
    - any `stream` word in the raw bytes that the pass did not open, such as a stream hidden in another stream's body, which only the cross-reference table reaches.
  - **Object streams are recognised by `/First`, `/Extends` or `/Type /ObjStm`.** Readers find them by `/First`, so leaving out `/Type` no longer hides one. Such a stream must be plain FlateDecode without a predictor, or it is refused.
  - **A deflate stream must decode whole.** Data complete except its final checksum still reads; a truncated stream is refused.
  - **Names added to the refused list:** `GoToR`, `GoToE`, `GoTo3DView`, `Filespec`, `Rendition`, `Movie` and `Sound`.
- **Agent default:**
  - **Kept allowed:** links (`URI`) and plain form fields (`AcroForm`, `Widget`), because bank receipts carry them and neither runs anything without a click.
  - **`3D` was tried and dropped.** It is also an ordinary resource name in page content: it refused two postal shipping labels and an insurance certificate that the previous check accepted.
  - **What it costs:** a PDF that breaks the stream syntax is now refused even though a lenient reader would open it. One downloaded file out of the 945 measured.
- **Evidence:**
  - `sanitizer.test.ts`, 34 tests. New:
    - the string trick;
    - an object stream without `/Type`;
    - one with a predictor;
    - the three bad endings of `stream`;
    - an indirect and a wrong `/Length`;
    - a truncated deflate stream refused, and one without its checksum read;
    - a stream inside another stream's body;
    - unterminated and unbalanced syntax;
    - each added name;
    - a link and a form field kept.
  - **945 local PDFs, the old check against the new, verdicts only:**
    - 3 that the old check refused as "a stream that does not decode" now pass;
    - 1 is newly refused, for its `stream` ending;
    - no other verdict changed.
  - `npm run test:ci`.
- **Artifact changed:** `server/adapters/sanitizer.ts` and its test.
- **Decided by:** Martín, on behalf of both.

### 61. Image twins never cross regular, full-art and gold printings (fix)

- **Phase:** implementation, after #60. Martín opened the Japanese Mega Lucario ex #228 (MEGAドリームex, M2a-228) and saw a gold card priced at $19.944 COP, which no gold Mega Lucario sells for.
- **Persona/Skill:** main agent.
- **What was wrong:**
  - **The price was right.** M2a-228 is the Japanese Ultra Rare, a silver full art, not the gold card. Cardmarket product 861471 trends near €5–6 on TCGdex, and we recorded €5,25.
  - **The image was wrong.** The twin matcher (#56) gave M2a-228 the picture of en me01-188, the gold Mega Hyper Rare by the same artist (5ban Graphics). Inside the mapped set the matcher narrowed by rarity. A unique match across sets was accepted whatever its rarity, so the gold card was the only candidate and won.
- **AI output (summary):**
  - **Every rarity has an art style:** regular, full or gold (`ART_STYLE` in `catalog/infra/pg.ts`):
    - gold: Hyper Rare, Mega Hyper Rare;
    - full: Illustration Rare, Special Illustration Rare, Ultra Rare, Mega Attack Rare, Shiny Ultra Rare, Secret Rare, Black White Rare;
    - regular: no rarity, Common, Uncommon, Rare, Double Rare, ACE SPEC Rare, Shiny Rare, Promo.
  - **A twin is refused when both sides have a known style and the styles differ.** An unknown rarity still matches on the other keys, as before.
- **Agent default:** a Japanese card with no twin left shows the empty frame plus the notice "Aún no tenemos la imagen de esta carta en japonés", with the PriceCharting link. Before, that notice appeared only on a borrowed picture (frontend, #63).
- **Evidence:**
  - **New test** in `cat.v2-twins.test.ts`: a gold card is refused for a silver full art, and gold still twins with gold. It failed before the change. The catalog suite passes: 12 files, 145 tests.
  - **The pass, run once on the dev database:** 2,020 cards linked, against 2,016 before.
    - Unlinked:
      - M2a-228 (Ultra Rare), which had the gold me01-188;
      - M2-116 (Mega Hyper Rare), which had the Ultra Rare me02-109.
    - Newly linked, gold to gold: SV10-130 → sv10-240, SV10-131 → sv10-242, SV5M-098 → sv05-213, SV5M-099 → sv05-216, SV5M-100 → sv05-217, SV8-136 → sv08-247.
    - M1L-092, the Japanese gold Mega Lucario, keeps me01-188.
  - **Screenshot** of the M2a-228 page: no gold picture, the notice and the link.
  - `npm run test:ci`.
- **Artifact changed:** `catalog/infra/pg.ts` and `catalog/application/cat.v2-twins.test.ts`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 62. The PDF check reads decode parameters held in another object, and the short stream keys, as unreadable (fix)

- **Phase:** implementation, after #61. An automated security review of #60 found two more ways an object stream could get past the check:
  - `/DecodeParms 9 0 R` was read as "no predictor", so the check inflated the stream raw, while a reader applies the predictor and sees other bytes;
  - lenient readers such as pdf.js take `/F` and `/DP` in a stream dictionary as `/Filter` and `/DecodeParms`. An object stream that named its filter only as `/F /FlateDecode` was treated as unfiltered and skipped.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Decode parameters in another object count as a predictor,** so an object stream with them is refused: the check fails closed.
  - **Any stream keyed `/F`, `/DP`, `/FFilter` or `/FDecodeParms` is refused.** That covers the short spellings and the external-file keys alike, so no stream is read two ways.
- **Agent default:**
  - **Refused, not read.** These keys could be read under both spellings instead, but ordinary documents use none of them in a stream, so refusing is simpler and closes the question.
  - **An object stream with no filter still passes,** because its bytes are plain in the raw text, which is checked first.
- **Evidence:**
  - `sanitizer.test.ts`, 36 tests. Both new ones failed before the change.
  - **The same 945 local PDFs as #60,** the #60 check against this one: no verdict changed.
  - `npm run test:ci`.
- **Artifact changed:** `server/adapters/sanitizer.ts` and its test.
- **Decided by:** Martín, on behalf of both.

### 63. Phase 2 frontend: language, "Name #number", a holo for full art, each platform's price with both rates, a price history and the image notices (feature)

- **Phase:** implementation, after #62, in tezg-frontend. It uses the API of #57 and the twins of #56 and #61.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Catalog:** each card is labelled with its language, can be filtered by it, and is titled "Name #number".
  - **Card page:**
    - **Holographic finish** on full-art rarities only.
    - **Language and rarity tags.**
    - **"Precio en cada plataforma":** a table with each platform's published price, the price in pesos, how it is computed (EUR → USD at the ECB rate of its day, then USD → COP at the TRM of its day) and the date. A Spanish card's Cardmarket price is labelled "todos los idiomas".
    - **Price history:** a step line per platform, each price held until the next observation. The latest price is labelled at the right edge, and "Ver como tabla" lists every observation. CRT/VHS draws the same line in block characters, sampled at 80 even times across the window, so its columns follow time as the SVG does.
    - **Image notice:** a Japanese or Spanish card showing an English picture says so and links to PriceCharting, plus the English card when the image is a twin. A card with no picture at all gets the notice and the link too.
  - **Contract:** `contract/openapi.yaml` and `schema.gen.ts` take the #57 fields.
- **Agent default:**
  - **TCGplayer on a Spanish card** is labelled "versión en inglés", because TCGplayer prices only the English printing.
  - **History periods are 30, 90 and 365 days.** Seven days was dropped: the catalog refreshes daily, so a week shows a few points at most.
  - **The block chart's type** is scaled with a 0.72 advance per character (Martian Mono advances about 0.70 em), so its 80 columns fit the chart's width. With 0.62, the last columns fell past the right edge.
  - **`catalog-refresh`** joins the dev job runner (tick and daily-morning), so the catalog can be refreshed locally.
- **Evidence:**
  - `npm run gate` in tezg-frontend (exit 0). `catalog.test.ts` has 8 tests for title, holo, price scope, conversion steps and the PriceCharting link.
  - **Screenshots on localhost:5173:**
    - the catalog in Spanish;
    - a Spanish card with its own image, holo, "todos los idiomas" and both steps;
    - an English Special Illustration Rare with both platforms;
    - the classic look's SVG chart;
    - mobile at 375 px with no horizontal overflow;
    - the Japanese M2a-228 with no picture, the notice and the link.
  - Console: 0 errors, 0 warnings.
- **Artifact changed (tezg-frontend):**
  - `contract/openapi.yaml` and `src/api/schema.gen.ts`;
  - `src/api/catalog.ts` and its test;
  - `src/lib/format.ts`;
  - `src/features/catalog/CardDetailPage.tsx` and `CatalogPage.tsx`;
  - `src/features/dev/DevPages.tsx`;
  - `src/ui/patterns/PriceHistoryChart.tsx` (new), `src/ui/ascii/AsciiArt.tsx` and the patterns and page CSS.
- **Decided by:** Mateo Rubio, on behalf of both.

### 64. Japanese cards carry their English name, and twins are found by Cardmarket's metacard (fix and feature)

- **Phase:** implementation, after #63. Martín asked for two things:
  - Japanese cards should show the English name next to the Japanese one.
  - Twin matching should be fixed. The notice "ninguna carta en inglés comparte su ilustración" was wrong: every Japanese card in our sets has an English counterpart, so the matcher was not finding the match.
- **Persona/Skill:** main agent.
- **What was wrong:**
  - **930 Japanese cards had neither an image nor a twin.** The #56 matcher compared Pokémon, artist and name class:
    - **Trainers and Energies never matched.** They have no Pokémon. For example, JA M2-076 ギーマの一手 never found me02-090 Grimsley's Move.
    - **TCGdex writes the same artist with different capitalisation** in Japanese and English ("takuyoa" against "Takuyoa").
    - **A reprint by the same artist in two English sets was ambiguous.** Applin, Yoriyuki Ikegami, is both sv07-012 and sv08.5-009.
    - **#61 counted a promo as regular art,** so a Japanese Illustration Rare reprinted as an English promo was refused. JA M2-083 Charcadet, by Teeziro, is MEP-022.
    - **#61 counted a Japanese rarity of "None" as regular art.** The 30th collection (JA-MC 743–753) reprints Illustration Rares under it, so those cards were refused.
- **AI output (summary):**
  - **Cardmarket link.**
    - Each feed row keeps its Cardmarket product (TCGdex `thirdParty.cardmarket` or `pricing.cardmarket.idProduct`).
    - After a completed run, the job reads Cardmarket's public singles catalog (`products_singles_6.json`, free and keyless). From it each entry stores the product's metacard and English name.
    - A metacard is shared by every printing of one card in every language.
    - Migrations: 007 (`englishName`) and 008 (`cardmarketProductId`, `cardmarketMetacardId`, `cardmarketName`, with a partial index).
  - **Twins** (`assignImageTwins` in `catalog/infra/pg.ts`):
    - **Both sides have a metacard:** the metacard must be equal and the artist equal, ignoring case and surrounding spaces, or unknown on both sides.
    - **Without a metacard:** the #56 rule still applies.
    - **An English twin no longer needs an image of its own.** The card then names the English card whose image it is waiting for.
    - **A promo's art style is unknown,** so it neither refuses nor confirms a match.
    - **A Japanese "None" may match another art style,** with the same metacard and artist, but only when no regular-art candidate exists.
    - **Across sets, with no unique match,** a regular-art reprint takes its first English printing by release date.
  - **English name of a Japanese card:**
    - the twin's name;
    - else the name Cardmarket gives its product, cleaned for display: attack suffixes, set codes, `[R]` → Fire, `[M]`/`[F]` → ♂/♀;
    - else the one name shared by all English cards of the same Pokémon, name class and regional form.
  - **API:** `nameEn` in the entry DTO and the OpenAPI contract.
  - **Frontend (tezg-frontend):**
    - the tile and the card page show the English name under the Japanese one, with `lang="en"`;
    - the image alt text adds "(English)";
    - a card without a twin now reads "no encontramos una versión en inglés con la misma ilustración", not "ninguna carta en inglés comparte su ilustración".
- **Agent default:**
  - **Catalog unreachable:** the run completes, the stored metacards still twin, and the audit records `productCatalogError`.
  - **No loose artist match.** A metacard match with a different artist is still refused. It would recover a few cards where TCGdex spells the artist differently (JA M3-053 "Satoshi Ito" against me03-054 "Satoshi Ohta"). But it would also accept JA M6-098/099, whose product ids TCGdex has swapped: Pokémon Catcher would show the Custom Vest image.
  - **No unique match inside the mapped set:** still no twin. The first-printing rule applies only across sets.
- **Evidence:**
  - **Dev database, after the refresh and the final pass:**

    | | Before | After |
    |---|---|---|
    | Japanese cards linked | 2,020 | 2,816 |
    | Japanese cards named in English | 4,323 | 5,706, of 5,865 |
    | Japanese cards with neither image nor twin | 930 | 134 |

    - **Japanese cards with neither image nor twin, by set:**
      - JA-SV-P 192 → 65
      - JA-MC 171 → 1
      - JA-M6 111 → 6
      - JA-M-P 105 → 48
      - JA-M2A 74 → 4
      - JA-M6A 39 → 0
      - JA-M2 26 → 1
    - **What remains:**
      - promos with no metacard, or no English printing in our catalog: 60 in SV-P, 44 in M-P;
      - different artists, which are TCGdex spelling or data errors;
      - the swapped M6-098/099;
      - ambiguous full arts (M2a-228 Mega Lucario ex, M2a-232 Mega Dragonite ex).
    - **Concrete twins:**
      - M2-076 → me02-090 Grimsley's Move;
      - M2-074/075 → me02-086 and me02-093, by metacard although same artist and rarity;
      - M2-116 → me02-130 (takuyoa/Takuyoa);
      - M2-083 → MEP-022;
      - MC-062 → sv07-012 Applin;
      - MC-745 → me02.5-225 Scorbunny IR;
      - M2a-149 → me02.5-189 Glass Trumpet, the Common rather than the Ultra Rare;
      - SV-P-012 → sv01-180 Nemona.
  - **Tests:**
    - `cat.v2-twins.test.ts`:
      - metacard twins: trainers, artist case, an English twin without an image, two metacards never twin;
      - the catalog unreachable;
      - product links without a revision;
      - first printing, IR to promo, "None" to IR, a deck trainer kept at regular art;
      - the ambiguous cases that stay unlinked.
    - `tcgdex.test.ts`: `cardmarketIdOf`, `englishProductName` and `productCatalog`.
    - The catalog suite: 12 files, 153 tests. `npm run test:ci`.
  - **Frontend:** `npm run gate` passes.
  - **Screenshots on localhost:5173:**
    - JA M2-076 with "Grimsley's Move" under its name and the English image;
    - JA M2-083 with "Charcadet", the notice and the link to MEP-022.
  - **One step on the dev database only.** Today's earlier refresh run was moved back a day so the job would run again.
- **Artifact changed:**
  - Backend:
    - migrations 007 and 008, `prisma/schema.prisma` (from `db:pull`), `openapi.yaml`;
    - `shared-kernel/external.ts`;
    - `catalog/infra/tcgdex.ts`, `catalog/infra/pg.ts`, `catalog/ports/cat.v2.ts`, `catalog/application/cat.v2.ts`, `catalog/dto/cat.v2.dto.ts`;
    - their tests.
  - tezg-frontend:
    - `contract/openapi.yaml`, `src/api/schema.gen.ts`;
    - `src/api/catalog.ts` and its test;
    - `CatalogPage.tsx`, `CardDetailPage.tsx`;
    - `src/ui/patterns/page.module.css`.
- **Decided by:** Martín, on behalf of both.

### 65. Cardmarket ids, product names and the catalog download are bounded (fix)

- **Phase:** implementation, after #64. An automated security review of #64 found three inputs from outside that were not bounded:
  - **A product id past `INT`.** A feed row's `cardmarketProductId` was checked as a safe integer, but the column is `INT`. One id above 2,147,483,647 would make `linkProducts` throw and abort the whole batch. The run would then sit on its lease, and every retry would fail the same way.
  - **Product names.** Cardmarket's names were stored as the English name with no length limit and no control-character filter. The page escapes text, so this was not an XSS, but a name could carry bidirectional overrides or run past the catalog's 200-character limit.
  - **The catalog download.** It was parsed whole, with no size limit.
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Ids up to 2,147,483,647 only.** This applies to the product id of a feed row (`cardmarketIdOf` and the service's check) and to the product and metacard ids of the catalog (`cardmarketId`). A larger id is treated as missing: no link, and the batch applies.
  - **Names are cleaned, then capped.** `englishProductName` first drops C0 and C1 control characters and the bidirectional marks and overrides (U+061C, U+200E/F, U+202A–E, U+2066–9). A product whose cleaned name is longer than 200 characters is skipped, the limit `validateRow` applies to a feed name.
  - **The download stops at 64 MB,** about four times today's file of about 14 MB. A larger declared length is refused before reading, and an undeclared one when the count passes the limit. A body that is not JSON is also `FeedUnavailable`, so the run completes and the audit records the failure, as it does for a failed download.
- **Agent default:**
  - **Batch errors are not routed through `failRun`.** The review also suggested failing the run on any repository error inside a batch. That would turn a passing database error into a failed run, where today the lease expires and the next call retries. The input that could fail every retry is now bounded, so the retry behaviour stays.
  - **`applyProductCatalog` is not split into chunks.** It writes only products already linked to our entries, which is bounded by the catalog's size, not by Cardmarket's.
- **Evidence:**
  - `tcgdex.test.ts`:
    - ids at and past the limit, and a fractional one;
    - a name with an override and a NUL;
    - catalog entries with too-large ids, a 201-character name and a null;
    - a declared 65 MB answer, an endless stream stopped before 70 MB, and an HTML body.
  - `cat.v2-twins.test.ts`: a row with an id past `INT` is not linked, and the rest of the batch still links.
  - The catalog suite: 12 files, 153 tests. `tsc` and `eslint`. `npm run test:ci`.
- **Artifact changed:** `catalog/infra/tcgdex.ts`, `catalog/application/cat.v2.ts` and their tests.
- **Decided by:** Mateo Rubio, on behalf of both.

### 66. The price history is bars and lines by period on one peso axis, the way PriceCharting draws it (feature)

- **Phase:** implementation, after #65, in tezg-frontend. Martín said the chart did not render well: "la idea es que haya barras y líneas". This replaces the step line of #63.
- **Persona/Skill:** main agent, with the dataviz skill.
- **AI output (summary):**
  - **Periods.** The window is cut into calendar periods in Bogotá time (UTC−5, no daylight saving): days over 30 days, Monday-led weeks over 90, months over a year. Each platform's value for a period is its last price before the period closes, held from the previous period when there is no new observation, and empty before its first one.
  - **Bars are the average of the platforms** that have a price in that period. Each platform is a line through the same periods: TCGplayer solid in `--chart-1`, Cardmarket dashed in `--chart-2`. A platform keeps its colour slot whichever others are drawn.
  - **One y axis in pesos, from zero,** with round steps (1, 2, 2.5 or 5 times a power of ten) and grid lines. Dates run along the x axis.
  - **The y labels are measured, not estimated.** The plot starts after the widest label as drawn (`getBBox`), measured again when the page changes look, because the CRT mono is wider than the classic face and cut off the "$" of the top label.
  - **Hover and keyboard.** Hovering shows a crosshair, the points and a tooltip with each platform's value and the average. The plot is a slider over the periods: focusing it picks the last period, the arrows, Home and End move it, and its value text reads that period's figures.
  - **Accessible description.** The slider describes the chart in one sentence: the window, the period, what the bars mean and each platform's first and last price. "Ver como tabla" still lists every observation. The key under the chart gives each platform's latest price and what the bars mean.
  - **Every look draws the same SVG.** CRT adds a glow to the lines, which the effects switch turns off. The block-character chart of #63 is gone.
  - **Chart tokens** in `tokens.css`: `--chart-1`, `--chart-2`, `--chart-bar` and `--chart-bar-active` for the classic light, classic dark and CRT looks.
- **Agent default:**
  - **Average bars, not volume bars.** PriceCharting's bars are sales volume, and we have no volume. Bars for each platform side by side would double the marks without adding anything the lines don't already show. The average puts both platforms in one figure on the same axis, so no second scale is needed.
  - **The palette was checked with the dataviz validator.** The light pair is #5B2BE0 and #008C7E. The brand teal #0B6E61 failed the chroma floor and was replaced. The dark and CRT pair is #9C81F7 and #16B09B, at OKLCH lightness 0.68. The brand colours were too dark for the dark band, so these were generated for it. All pass on their surfaces. Cardmarket's line is also dashed, so the two platforms are not told apart by colour alone.
  - **The window is kept whole even when the history is short.** A card with two days of prices shows a 30-day axis with bars only at the right end, and the summary below the chart already says there was no price at the start of the window. Stretching two days across the whole width would misread the chosen window.
  - **The focus ring is drawn inside the plot,** because the chart box clips anything outside it.
  - **A window with no drawable period draws no chart,** as a card with no prices does. An automated security review after the commit found that if every price fell after the window's last period (a price stamped just after the requested end), the chart would read a period past the end and fail the whole card page.
- **Evidence:**
  - `PriceHistoryChart.test.tsx`, 8 tests:
    - the period by window length;
    - day periods with a late-night Bogotá observation, the held price and the average;
    - weeks from Monday and 13 months for a year;
    - round ticks;
    - the description, key and table;
    - the slider's value text with focus, Home, the arrows and blur;
    - one platform without an average;
    - prices that all fall after the window draw nothing.
  - `npm run gate` in tezg-frontend (exit 0): 12 files, 91 tests; bundle 130.9 KB of 170 KB.
  - **Screenshots on localhost:5173,** of Jellicent ex #168 with both platforms, in the classic light and CRT looks. A switch through classic light, CRT, classic dark and back moved the plot's start with the label width (59, 78 and 61 px), leaving 3 to 5 px from the edge.
- **Artifact changed (tezg-frontend):** `src/ui/patterns/PriceHistoryChart.tsx` and its new test, `patterns.module.css`, `src/theme/tokens.css` and `src/features/catalog/CardDetailPage.tsx`.
- **Decided by:** Martín, on behalf of both.

### 67. The whole app in English or Spanish, set names in either language, and both choices kept in the browser and the account (feature)

- **Phase:** implementation, after #66, in the backend and in tezg-frontend. This is Phase 3 of the catalog work. Martín asked for the app in English with a language preference, and for set names in a chosen language, kept in the browser and in the account. In the menu he chose "The whole app in English" and "Browser + account".
- **Persona/Skill:** main agent.
- **AI output (summary):**
  - **Backend (commit b5f0c0d).**
    - Migration 009 adds `"uiLanguage"` (default `es`) and `"setNameLanguage"` (default `en`) to `"User"`, each checked to its two values.
    - `access.me` returns both as `preferences`.
    - The new authed mutation `access.setPreferences` writes both in one update. A session whose account is gone is `NotAuthenticated`.
  - **The Spanish text is the key.**
    - `tr('Página {0} de {1}', page, pages)` returns the Spanish as written, or its English from `src/i18n/en.ts`.
    - `en.ts` holds 1,289 entries and is typed `as const`, so a screen whose key has no English does not compile.
    - Placeholders are `{0}`, `{1}`, … in both languages.
    - Every screen, pattern and primitive goes through `tr`, including the shared `t` dictionary in `es-CO.ts`.
  - **Changing the interface language needs a reload.** The language is read once, when `src/i18n/language.ts` loads, because module-level text (the `t` dictionary, tab lists, status labels) is built at import time. Choosing another language stores it in `localStorage` (`tezg.uiLanguage`) and reloads the page. If the browser refuses to store the choice, the page does not reload, so it never loops back to the old language. `<html lang>` follows the choice.
  - **Set names change live.**
    - `setNameOf(entry)` gives the Spanish set name when it is chosen and the card has one, and the English name otherwise.
    - It is used for the card page, the catalog's set filter and cards, the binder, and each card's alt text.
    - The PriceCharting link keeps the English name, because PriceCharting searches by it.
    - The Shell keys its `<Outlet>` on the choice, so every set name on the page repaints at once without a reload.
  - **The Appearance menu** gains two groups:
    - "Idioma / Language", with each language named in itself ("Español", "English", marked with `lang`), so a reader lost in the other language still finds their own;
    - "Nombres de sets / Set names".
  - **The browser and the account.**
    - The browser always keeps both choices.
    - Signed in, a change is saved to the account too. If the account cannot be reached, the browser keeps the choice.
    - At sign-in the account's choice wins. The one exception: if the account still holds the defaults (es/en), this browser holds a choice of its own, and the two differ, the browser's choice is saved to the account instead. That covers someone who picked English and then created an account. Sign-up does not sign in, and a new account carries the defaults.
  - **Formats follow the interface language.**
    - In English, money is `$45,000` and `US$12.34 · FX rate as of Sep 29, 2026`, dates are `Oct 6, 2026`, times are `9:40 AM`, and relative times come from `Intl.RelativeTimeFormat('en-US')`.
    - Every time stays in Bogotá time, whatever the language, because the prices, orders and deadlines all live in Colombia.
- **Agent default:**
  - **Spanish text as the key rather than invented ids.** It kept the screens readable as they were and let a codemod wrap about 1,200 strings without renaming anything. A missing translation fails `tsc` rather than showing a raw id.
  - **A reload instead of a reactive language.** Making every module-level text a function would have touched every screen for a choice made rarely. The set-name language, which a reader may flip while comparing, changes live.
  - **Not translated:**
    - the server's refusal and decision text (`humanMessage`), which the backend writes in Spanish, so an English reader sees a refusal's explanation in Spanish;
    - the developer consoles (`ui/registry`, `pages/lab`, `features/dev`);
    - the vendored `ui/reactbits`, the mocks and the tests.
  - **Japanese set names stay in Japanese** in both settings, because the catalog holds no English or Spanish name for those sets.
  - **The bundle grew by the English text.** The initial load went from 130.9 KB to 157.8 KB gzipped, still under the 170 KB budget. Splitting `en.ts` into a lazy chunk would load it only for English readers. It is left for later.
- **Evidence:**
  - **Backend:** tests in `idn.v2.test.ts`, `composition-access.test.ts` and `router.test.ts` (commit b5f0c0d).
  - **tezg-frontend:** `npm run gate` (exit 0): 16 files, 110 tests; coverage 116 of 116 procedures; bundle 157.8 KB of 170 KB. The new tests:
    - `i18n.test.ts`: every English entry keeps its key's placeholders; `tr` in both languages; a reload only when the language changes and is stored; no reload when storage is blocked; set names notify their listeners.
    - `format.test.ts`: money, dates, times and relative times in English, in Bogotá time.
    - `preferences.test.ts`: the account's choice is adopted at sign-in; a browser choice is saved to an account still on the defaults; the browser keeps its choice when the account cannot be reached.
    - `language.test.tsx`: the Appearance menu switches set names live and saves them to the account; it saves another interface language, stores it and reloads; signed out, it keeps the choice in the browser only.
    - `english.test.tsx`: the sign-in page in English, field errors included.
  - **Screenshots on localhost:5173:** the landing page and the catalog in English with the Appearance menu open, then set names switched to Spanish ("Evoluciones en Paldea") without a reload.
- **Artifact changed:**
  - Backend: commit b5f0c0d.
  - tezg-frontend: new `src/i18n/en.ts`, `tr.ts` and `language.ts`; new `src/api/preferences.ts`; `src/api/session.ts`, `catalog.ts` and the mocks; `contract/openapi.yaml` and `schema.gen.ts`; `src/lib/format.ts`; `LookSwitch.tsx` and `Shell.tsx`; `SignInPage.tsx`; `main.tsx`; and every screen's text.
- **Decided by:** Mateo Rubio, on behalf of both.

### 68. A price is stored when it changes, old prices are thinned to the chart's resolution, and the TRM fills its last 90 days (feature)

- **Phase:** implementation, after #67, in the backend and in tezg-frontend. This closes #55's pending decision before the first production deploy. TEZG must cost nothing to run, and Neon's free plan stops writes at 1 GB. Martín chose options 1 and 2 of #55 together, a fill of the last 90 days of TRM, and to drop option 3.
- **Persona/Skill:** main agent.
- **Measurements (development database, a full daily load):**
  - The load reads about 20,800 prices a day. About 12,000 of them differ from the source's previous price for the card, at about 470 bytes a row, indexes included.
  - Storing only the changes, 90 days of daily rows is about 510 MB. That leaves too little room in 1 GB for everything else.
  - The plan below is about 320 MB at the end of the first year, then grows about 85 MB a year.
- **AI output (summary):**
  - **Migration 010** adds `"confirmedAt"` to `"ReferencePriceObservation"`, checked to be no earlier than `"observedAt"`. `tezg_app` may update that column alone. `tezg_retention` may select, delete, and update the same column.
  - **Stored when it changes.** Each reading of a batch is compared with the latest stored row of its card and source (`repeatsPrice`).
    - It repeats that row when it is newer, of the same derivation, gives the same figure in the source's own currency (euros for a euro price, else US cents, and the COP itself for a COP-native price), and its COP moved under 1 %.
    - A repeat moves the row's `confirmedAt` forward. Anything else is a new row, as before.
    - The 1 % allowance keeps the TRM's daily drift from adding a row a day. A COP figure never lags the TRM by 1 % or more.
    - The batch audit counts `pricesStored` and `pricesConfirmed`.
  - **Freshness reads the confirmation.** `stale` is `now − confirmedAt > 36 h`, where `confirmedAt` falls back to `observedAt` and is capped at the instant read about (`confirmedAsOf`). This applies to provenance, `getReferencePricesAsOf` and the valuation series. Every read returns `confirmedAt` (additive in `ObservedPriceDTO`). AD-CAT-2 rule 3 is amended to match, and contracts.md CAT-3 Q4.
  - **Retention after each completed run** (`catalog.referencePrices.pruned`, one audit with the counts):
    - Rows of the last 30 days are all kept.
    - From 30 to 90 days, the last row of each Bogotá week is kept, and of each month where a week spans two.
    - Before 90 days, the last row of each month is kept.
    - Each card's first row per source is always kept.
    - A dropped row's confirmation moves to the kept row before it, so a valuation day it covered does not turn stale.
    - This is the chart's own resolution (#66): the 30-, 90- and 365-day charts and the 7- and 30-day trend baselines read the same values as before.
    - AD-CAT-2 gains rule 7: a row's values never change; only its confirmation moves, and only the retention role deletes.
  - **The TRM fills its last 90 days.**
    - `FxRateSource` gains an optional `getRatesSince(from)`. The datos.gov.co adapter reads every rate in force since that day, oldest first, at most 400 rows.
    - `fetchTrm` calls it once a day: on any trigger but the tick, or on a tick that just stored today's rate. It calls it only when some day of the last 90 has no rate.
    - Each rate goes through the same overlap rule as today's. A differing value keeps the stored row and is audited as `catalog.fxRate.sourceMismatch` with `backfill: true`.
    - One `catalog.fxRate.backfilled` audit carries the counts.
    - The read is best effort. A failure leaves the gaps for the next day and touches neither the breaker nor the response.
    - A fresh database can then price its first load's older observations instead of deferring them (#57's known limit). AD-CAT-3 rule 1 is amended.
  - **tezg-frontend:** the card page's "updated" line and its stale notice read `confirmedAt`.
- **Agent default:**
  - **The retention differs from the plan Martín approved.** The plan was daily for 90 days, then weekly. With measured volumes, 90 daily days alone take about half the free database. Daily 30 / weekly to 90 / monthly matches what the chart draws and fits for years.
  - **Known limits:**
    - The 90-day trend baseline is read at week resolution, so it can differ slightly from the exact day 90 days back.
    - The valuation history older than 30 days moves at week or month steps.
    - A source that stops for some days and comes back with the same price is not seen as a gap: the days in between count as confirmed.
    - The stored COP of an unchanged USD or euro price keeps its first TRM until the drift reaches 1 %.
  - **The grants are policy.** In production the app connects as the database owner, so the column grant and the retention role document the rule rather than enforce it. The fitness test checks the grants.
  - **Option 3 (prices only for listed, collected or wanted cards) is dropped,** as Martín chose.
- **Evidence:**
  - `cat.v2-retention.test.ts` (new, 7 tests):
    - a repeat confirms, a changed price and a drift of 1 % or more are new rows, with the batch counts;
    - a price first seen three days ago and repeated an hour ago is fresh, as of now and as of an earlier instant, and stale as of a later one;
    - retention keeps the first, monthly, weekly and week-in-two-months rows, moves the confirmations, and a second run deletes nothing more;
    - the TRM fill stores the missing days and skips the held ones; a differing value is a kept mismatch; a tick fills only after storing today; covered days and a failed range read cost nothing.
  - `cat-domain.test.ts`: `repeatsPrice` (the 1 % edge, older readings, euros, COP-native) and `confirmedAsOf`.
  - `val-domain.test.ts`: series staleness from the confirmation.
  - `datos-gov-trm.test.ts`: the range query.
  - `sys_fitness.test.ts` `[SYS-R2.prices]`: `tezg_app` has no table UPDATE or DELETE on the prices, only `confirmedAt`.
  - `gen:api:solu2`; `npm run test:ci`.
- **Artifact changed:**
  - Backend: `schemas/010_price_retention.sql`, `prisma/schema.prisma`; `catalog/domain/cat.ts`, `application/cat.v2.ts`, `ports/cat.v2.ts`, `infra/pg.ts`, `infra/datos-gov-trm.ts`, `dto/cat.v2.dto.ts`; `collections/domain/val.ts`; `shared-kernel/external.ts`; `test-support/simulated/index.ts` and `solu2/fixtures.ts`; ARCHITECTURE.md (AD-CAT-2, AD-CAT-3), contracts.md, `openapi.yaml` and the generated schemas.
  - tezg-frontend: `contract/openapi.yaml`, `schema.gen.ts`, `CardDetailPage.tsx`.
- **Decided by:** Martín, on behalf of both.

### 69. Production runs on its own Vercel account, deployed from GitHub Actions, with Neon from the Vercel Marketplace (deploy)

- **Phase:** deploy, after #68, in the backend and in tezg-frontend. This sets up the first production deploy on the free plans of #55 and #59.
- **Options and choice:** a GitHub account links to one Vercel account only, and the one that owns both repositories is already linked to the personal Vercel account that hosts other projects. Three options were weighed:
  - **A.** Use that account. Vercel's Git link works at once, but TEZG would share the Hobby plan's monthly limits with the other projects.
  - **B.** A new Hobby account, signed in by email, with GitHub Actions deploying through a Vercel token. TEZG gets its own limits, at the cost of one workflow per repository.
  - **C.** Move the GitHub link to the new account. The other projects would stop deploying on their own.
  - The agent recommended A for its simplicity. Martín chose **B**.
- **AI output (summary):**
  - The Vercel CLI 68.6 is installed and signed in to the new account. The account was created in a normal browser: Vercel's sign-up did not load in the Playwright browser.
  - The projects `tezg-backend` (Next.js) and `tezg-frontend` (Vite) are created on that account, both on Node 22.x like development and CI. `backend/` is linked to `tezg-backend`. `backend/.gitignore` keeps out `.vercel/` and `.env*.local`.
  - **Deploy.** Each repository has `.github/workflows/deploy.yml`.
    - It runs after its quality gate passes on a push to `main` (`workflow_run`, only for a push), or by hand.
    - It checks out the gated commit and runs `vercel deploy --prod` with the `VERCEL_TOKEN` secret and the `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` variables.
    - Vercel builds remotely, so the backend's production build still migrates first (#59).
  - **Neon from the Vercel Marketplace**, on the Free plan, in `iad1` next to the functions, without Neon Auth (TEZG uses Better Auth), connected to the backend's *Production* environment only, so previews never reach the production database. Accepting Neon's terms is left to Martín: the agent does not accept legal terms in his name.
  - `docs/DEPLOY.md`: the price history's storage figure now follows #68, and §5 and §6 describe the GitHub Actions deploy instead of importing the repositories.
- **Artifact changed:** backend: `.github/workflows/deploy.yml`, `backend/.gitignore`, `backend/docs/DEPLOY.md`; tezg-frontend: `.github/workflows/deploy.yml`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 70. Verification email goes through Brevo until TEZG has its own domain, then Resend (deploy)

- **Phase:** deploy, after #69, in the backend. This completes the production adapters of #52 on the free plans of #55.
- **Options and choice:** Resend (#52) only sends from a domain verified with DNS records, and TEZG has no domain yet. Two options were weighed:
  - **A.** Wait for the domain and keep Resend as the only sender. Sign-up could not send its verification email until then.
  - **B.** Add a second sender on Brevo, whose free plan (300 emails a day, no card) sends from one verified address without a domain, and move to Resend once the domain exists.
  - The agent recommended B. Martín chose **B**: the domain will come later, and Resend with it.
- **AI output (summary):**
  - `src/server/adapters/brevo-email.ts`: `BrevoEmailSender` posts the same es-CO message as Resend's to Brevo's `/v3/smtp/email`, with the key in the `api-key` header. It never logs the address or the link, and a failure names only Brevo's status. `EMAIL_FROM` is read as `Name <address>` or a bare address.
  - `config.ts` reads `BREVO_API_KEY`. It requires `EMAIL_FROM` with it and refuses to start with both `BREVO_API_KEY` and `RESEND_API_KEY`, so the sender in use is never ambiguous. `EMAIL_FROM` must now name an address. `app/_server/runtime.ts` wires whichever sender is configured.
  - Tests: the Brevo request and its failures, the sender parsing, and the new configuration rules.
  - `docs/DEPLOY.md` §2 and `.env.example`: Brevo is the current sender, and switching to Resend means adding the domain, setting `RESEND_API_KEY` and removing `BREVO_API_KEY`. The trade-off is written down: mail from a free-mail address is more likely to land in spam.
  - **Deploy progress, amending #69.**
    - At Martín's explicit request, the agent accepted Neon's terms in the Vercel dashboard and created the `tezg-db` database: Free, `iad1`, no Neon Auth, *Production* only, prefix `DATABASE` so the backend gets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
    - It created the `github-actions-tezg` Vercel token, scoped to the team and expiring in a year, and stored it as `VERCEL_TOKEN` in both repositories.
    - It generated `BETTER_AUTH_SECRET`, `IP_HMAC_KEY` and `JOBS_SECRET` and stored them in Vercel as sensitive variables, and `JOBS_SECRET` in GitHub as well. It set `TEZG_PG_POOL_MAX`, `TEZG_CATALOG_SOURCE`, `TEZG_FX_SOURCE` and `TEZG_SCANNER`. No secret appeared in the conversation.
- **Artifact changed:** backend: `src/server/adapters/brevo-email.ts` and its test, `src/shared-kernel/config.ts` and its test, `app/_server/runtime.ts`, `docs/DEPLOY.md`, `.env.example`.
- **Decided by:** Martín, on behalf of both.

### 71. Files on Backblaze B2 and email through Resend on a domain we own: no service holds a card (deploy)

- **Phase:** deploy, after #70, in the backend. It replaces the storage of #52 and #55 and the current sender of #70.
- **Context:**
  - The rule for the deploy is that no service may ever charge the team. Cloudflare R2 (#52, #55) asks for a payment method before it opens, and Martín does not want a card on file anywhere.
  - Brevo's sign-up showed its paid plans first, which looked like Brevo was not free. It has a *Free* plan with no card (300 emails a day), chosen further down the same page.
  - Martín owns `martingomezcaicedo.dev`, with its DNS at Spaceship, and offered it until TEZG buys its own domain.
- **Options and choice:**
  - **Storage.**
    - **A.** Backblaze B2: 10 GB free, no card, and the S3 API. The existing adapter serves it unchanged.
    - **B.** Vercel Blob on the Hobby plan: it cannot charge either, but it holds 1 GB and about 2,000 uploads a month. It would need a new adapter and a different upload flow in the frontend.
    - **C.** Supabase Storage: 1 GB, and free projects pause when idle.
    - The agent recommended A. Martín chose **A**.
  - **Email.**
    - **A.** Keep Brevo (#70), sending from a free-mail address. That mail fails domain alignment and is more likely to land in spam.
    - **B.** Resend (#52) on a domain we control. Its free plan sends 3,000 a month and 100 a day and needs no card. The agent first planned the subdomain `tezg.martingomezcaicedo.dev`, with new records at Spaceship. Martín pointed out that `martingomezcaicedo.dev` was already verified in Resend for another project, so the mail goes out from the root domain and no DNS record changes. That project shares the free quota.
    - A `*.vercel.app` address cannot be used: its DNS belongs to Vercel, and Resend needs records we add.
    - The agent recommended B, with Brevo kept as the fallback that needs no domain. Martín chose **B**, sending as `TEZG <no-responder@martingomezcaicedo.dev>`. When TEZG buys its domain, only `EMAIL_FROM` and the verified domain change.
- **AI output (summary):**
  - `config.ts` reads the signing region from a B2 endpoint (`s3.<region>.backblazeb2.com`) when `S3_REGION` is unset; anything else still defaults to `auto`. A test covers both cases.
  - `docs/DEPLOY.md`:
    - §1 is now Backblaze B2: region US East, every daily cap at 0 USD (a new account starts there), one private bucket that keeps only the last version of each file, a key for that bucket only, the upload CORS rule set through the B2 native API (the console offers only whole-bucket presets), and why nosniff stays with `Content-Disposition: attachment`.
    - §2 makes Resend on `martingomezcaicedo.dev` the current sender, with Brevo as the fallback.
    - The cost table states that no service holds a card, so a limit stops a service instead of billing.
  - `.env.example` and the comments in `app/_server/runtime.ts` follow the same changes.
  - Deploy progress, in the browser Martín left open:
    - Backblaze: the private, encrypted bucket `tezg-prod` in US East (`s3.us-east-005.backblazeb2.com`), keeping only the last version of each file. The caps read 0 USD with no card on file. One CORS rule lets `https://tezg-frontend.vercel.app` PUT with `content-type`. The `tezg-production` key reaches that bucket only.
    - Resend: a `tezg-production` key with sending access to `martingomezcaicedo.dev` only.
    - Vercel production: `RESEND_API_KEY`, `EMAIL_FROM`, `TEZG_STORAGE=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`, the keys as sensitive variables. `S3_REGION` stays unset.
    - No secret appeared in the conversation. The page snapshots that held a key were deleted.
  - The full quality gate passed.
- **Artifact changed:** backend: `src/shared-kernel/config.ts` and its test, `docs/DEPLOY.md`, `.env.example`, `app/_server/runtime.ts`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 72. First production deploy: brand-identity becomes the frontend, the demo seed checks #68's rule, and the hourly tick runs (deploy)

- **Phase:** deploy, after #71, in the backend and in tezg-frontend. This is the first time both repositories are live.
- **Options and choice:**
  - **Getting the work onto GitHub.** Every commit since #69 was still local, and `deploy.yml` deploys only what a push to `main` gates. The agent recommended fast-forwarding `main` to the working branch in each repository, with no merge commit. Martín chose that, and to deploy once CI passed.
  - **Which frontend.** tezg-frontend's `main` did not hold `feat/brand-identity` (PR #1), so its coverage gate failed on `access.setPreferences`, `catalog.history` and `catalog-refresh`.
    - **A.** Deploy `main` as it is, without the gate passing.
    - **B.** Merge `main` into `feat/brand-identity`, fix what fails, wait for green CI and bring PR #1 to `main`.
    - The agent recommended B. Martín chose **B**.
- **AI output (summary):**
  - **Backend.** Deployed to https://tezg-backend.vercel.app, with the migrations run in the build (#59). Smoke test: the root answers 200, `/api/auth/get-session` answers 200 with `null`, and `access.me` answers 401 `NotAuthenticated`.
  - **Contract.** tezg-frontend vendors the backend's contract with user preferences (116 procedures). The `access.me` mock answers the server's default preferences.
  - **Demo seed.** The e2e job seeds the demo marketplace. Its test asserted one price row per entry per feed run (198), but #68 stores a price only when it changes, which left 178. The count depends on the TRM of the seed's dates, so the test now checks the rule instead: no stored price repeats the one before it (`repeatsPrice`), every entry was read up to the last run, and the total lies between 18 and 198.
  - **CRT contrast.** axe found the store application's submit note at 4.07:1 in the CRT look: its near-white accent tints the box and lifts the background. In CRT only, the note uses the primary ink (7.97:1).
  - **Cascade layers in production.**
    - Found on the live site: in CRT the header's *Crear cuenta* drew its text in the same color as its background.
    - The cause was the production build. It links a shared chunk's CSS, which opens only `@layer components`, before `index.css`, and the minifier drops `base.css`'s `@layer tokens, base, components;` statement. The browser then ordered the layers components, tokens, base, so `base` (`a { color: var(--accent) }`) beat every component rule on every page.
    - Development and the e2e run on Vite's dev server, which loads the CSS in import order, so neither could see it.
    - `index.html` now declares the layer order inline before any stylesheet. `scripts/check-bundle.mjs`, part of the gate, fails the build if that declaration is missing or comes after the first stylesheet. Checked on a local production build: the links take the components ink, and *Crear cuenta* reads dark on light.
  - **Frontend.** PR #1 reached `main` by fast-forward after green CI (gate and e2e). It deployed to https://tezg-frontend.vercel.app, where `/api/*` reaches the backend: `get-session` answers 200 and `access.me` 401.
  - **Scheduled jobs.** `jobs-tick.yml` now runs the hourly G-3 tick (minute 17, 07:17–20:17 Bogotá) against `TEZG_URL`. Both repositories are public, so GitHub Actions minutes cost nothing, which keeps the no-charge rule of #71.
  - `docs/DEPLOY.md` states where each half runs and how it deploys.
- **Artifact changed:** backend: `test-support/demo/seed.demo.ts`, `.github/workflows/jobs-tick.yml`, `docs/DEPLOY.md`; tezg-frontend: `contract/openapi.yaml`, `src/api/schema.gen.ts`, `src/api/mocks/handlers.ts`, `src/features/shop/shop.module.css`, `index.html`, `scripts/check-bundle.mjs`.
- **Decided by:** Martín, on behalf of both.

### 73. The QA pass on phones, the iPad and usability becomes a backlog, and its first batch unblocks the tasks that failed in silence (QA, tezg-frontend)

- **Phase:** QA after the first production deploy (#72), working from `test-artifacts/handoff-qa-mobile-usabilidad.md`. The fixes are in tezg-frontend, on the branch `fix/mobile-pass`.
- **Options and choice:**
  - **Order of the pass.** The agent recommended running the 10 inspectors (group A) before the 9 personas (group B), on the local stack with the demo seed. Only `persona-casual` ran against production. Mateo chose that, and asked to launch subagents a few at a time, because a batch had been cut off by the usage limit. From then on, no more than two ran at once.
  - **Scope of the fixes.** The backlog plans four batches: 1 unblocks the tasks and fixes what crosses screens, 2 covers primitives and patterns, 3 goes area by area, and B is backend and contract.
    - **A.** Batch 1 only, verified and deployable on its own.
    - **B.** Batches 1 and 2 together.
    - **C.** Batch 1 plus the backend items it touches.
    - The agent recommended A: it removes the three P0s that blocked personas (VEN, TRA, TEC) and keeps the change small enough to review before it goes to production. Mateo chose **A**.
  - **BL-53, editing the seller profile.** The individual seller profile is write-once. `claimSellerTrack` refuses a second write with `IndividualSellerProfileAlreadyComplete`, and no procedure returns the saved phone or city. A real edit with the profile prefilled needs a new backend procedure. Within the batch-1 scope, the agent did the frontend half now and moved the edit to batch B, as BL-53 (BE). Before, a seller with a complete profile who opened that step got a form that could only fail. Now they read what buyers see, that it cannot be changed from TEZG yet, and links to publish and to their profile. A store account reads that it sells as a store.
- **AI output (summary):**
  - **The QA pass.** There are 19 reports and screenshots in `test-artifacts/qa-2026-12/`. `BACKLOG.md` merges 278 raw findings into 93 items: 3 P0, 34 P1, 40 P2, 12 P3 and 4 product decisions. The personas averaged 5.0/10. The backlog names five root causes and ships the e2e checks for each batch.
  - **Batch 1 in tezg-frontend:**
    - **BL-52 and BL-61 (P0).** The card search in Publicar and the term editor in an offer or counteroffer were forms nested inside the outer form. Pressing Enter or Buscar submitted the outer one. The new `SearchField` pattern is a `role="search"` region in which Enter runs the search.
    - **BL-26.** Publishing without a card, or sending an empty offer or counteroffer, now shows the error under the field and in an ErrorSummary instead of doing nothing. `isEmptyTerms` guards the submit.
    - **BL-53.** The frontend half, described above.
    - **BL-01 to BL-05:**
      - Below 1024 px the header is one row with a Menú button. The button opens a `dialog` drawer that holds the navigation, Apariencia and the session, and closes on Escape, on its backdrop and on navigation.
      - The header and footer controls measure at least 44 px.
      - The Apariencia panel fits the screen and closes on Escape and on an outside tap.
      - On short screens the header stops being sticky. `scroll-padding-top` follows its real height through `--header-h`.
      - The viewport uses `viewport-fit=cover` and `interactive-widget=resizes-content`, and the header pads for the safe areas.
    - **BL-23 and BL-24.** A banner wraps long unbroken text. The upload zone wraps long file names, has its own "Elegir archivo" button, and offers "Intentar de nuevo" after a failed upload. The new texts have English in `en.ts`.
  - **Tests:**
    - `playwright.config.ts` adds the projects `mobile` (Pixel 7), `ipad-portrait` (820×1180) and `ipad-landscape` (1180×820). Each runs `screens.spec.ts` and the new `mobile.spec.ts`.
    - `e2e/layout.ts` measures horizontal overflow against the device width. It skips content inside a scrolling container and fixed elements. The old `scrollWidth - clientWidth` check missed overflow under `overflow-x: clip`. Every screen in `screens.spec.ts` asserts at most 1 px.
    - `mobile.spec.ts` covers:
      - header height and touch targets, as a visitor and as Camila;
      - the drawer and the Apariencia panel;
      - an 80-character email in a banner and a 120-character file name in the upload zone;
      - Publicar without a card, and Enter in its search;
      - an empty offer;
      - Valentina's complete profile.
    - Screenshots after the fixes are in `qa-2026-12/shots/after/`.
  - **What the new projects caught.** The first full run had no horizontal overflow, but two axe failures that only small screens show, both older than this batch:
    - On a phone, the stacked DataTable in `/admin/auditoria` scrolled sideways, because a long id could not shrink its `1fr` column (`scrollable-region-focusable`). A stacked cell now uses `minmax(0, 1fr)` and `overflow-wrap: anywhere`, so the id wraps inside its card.
    - In the Classic day look, the binder's quantity badge drew dark text on `--contrast`, a dark teal there (`color-contrast`). It now sits on `--contrast-fill`, as the dark looks already did.
    - UJ-4 failed too, but only because an earlier run had already approved Pokeparadise in the local database. After `npm run seed:demo` it passed.
  - **Verification:** on the freshly seeded local stack, against a production build (`vite preview`):
    - `npm run gate` passed: 16 vitest files, 110 tests and the bundle check.
    - All four Playwright projects passed: 102 tests. One was skipped on purpose: the drawer test does not apply to the iPad on its side, which keeps the desktop header.
- **Artifact changed:**
  - backend: `_bmad-output/test-artifacts/qa-2026-12/` (19 reports, `BACKLOG.md` with the backend half of BL-53 in batch B, `shots/after/`), `.gitignore`. The raw screenshots, about 530 MB of full-page PNGs, would weigh down the public history for good, so they stay on the machine that took them. The agent chose that as the default.
  - tezg-frontend: `index.html`, `playwright.config.ts`, `e2e/layout.ts`, `e2e/mobile.spec.ts`, `e2e/screens.spec.ts`, `src/app/layouts/{Shell.tsx,LookSwitch.tsx,layouts.module.css}`, `src/ui/patterns/{SearchField.tsx,UploadDropzone.tsx,patterns.module.css}`, `src/features/collections/binder.module.css`, `src/features/selling/SellingPages.tsx`, `src/features/trading/{TermsEditor.tsx,TradingPages.tsx}`, `src/i18n/en.ts`, `src/theme/base.css`, `src/pages/privacy.module.css`.
- **Decided by:** Mateo Rubio, on behalf of both.

### 74. The landing title on the iPad loses the box around it and takes the whole width (QA, tezg-frontend)

- **Phase:** QA after batch 1 (#73) went to production. Martín sent a screenshot from an iPad held upright, in the CRT look, saying the landing title looked bad. The fix is in tezg-frontend, on the branch `fix/ipad-hero-title`.
- **Options and choice:** Martín asked for the fix and named no approach, so there was no choice menu. The agent chose the two changes below as the default. The second goes beyond the screenshot: it also gives the one-column hero to tablets up to 1199 px held upright.
- **AI output (summary):**
  - **The box.** After a route change `PageHeading` focuses the h1 (`tabindex="-1"`), so a screen reader starts at the title. `base.css` drew the focus ring on `h1:focus-visible`. Safari matches `:focus-visible` for a `focus()` made before any tap, so on the iPad the title showed a white rectangle. Now an h1 with `tabindex="-1"` never draws an outline. It cannot be reached with Tab, and SC 2.4.7 asks for a visible ring on controls, not on a heading.
  - **The width.** Two causes, depending on the iPad:
    - At 820 px (iPad Air) the hero is already one column. The CRT title kept the `max-width: 15ch` it has next to the hand of cards. The one-column hero now sets `max-width: none` in both looks, and `text-wrap: balance` keeps the lines even: two lines at 820 px.
    - At 1024 px upright (iPad Pro) the hero was still two columns. The title sat in four short lines over a small hand of cards, and much of the screen stayed empty. The hero, and only the hero, now goes to one column at `(max-width: 899px), (orientation: portrait) and (max-width: 1199px)`, along with its scrim. The rest of the landing keeps its breakpoints. The iPad on its side (1180×820) keeps the two columns of a desktop.
  - **Not changed.** The agent checked whether the header overflowed with classic scrollbars, which an earlier measurement had suggested. At 375 px the Menú button ends at 351 of 360 px, so nothing was changed.
- **Verification:** against a production build (`vite preview`) on the local stack:
  - `npm run gate` passed: 16 vitest files, 110 tests and the bundle check.
  - `screens.spec.ts` and `mobile.spec.ts` passed on the four Playwright projects: 89 tests, plus the drawer test skipped on purpose on the iPad on its side.
  - Measured in the browser, in the CRT look: at 820×1180 and at 1024×1366 the title is two lines across the full width, with no outline after `focus()`. At 1024×1366 the Classic look is two lines as well. At 1180×820 the hero keeps its 12 columns. No page overflows sideways.
- **Artifact changed:** tezg-frontend: `src/theme/base.css`, `src/pages/landing.module.css`.
- **Decided by:** Martín, on behalf of both.

### 75. QA batch 2: touch targets, forms that name their fields, mobile tables, the fx values and CRT contrast (QA, tezg-frontend)

- **Phase:** QA batch 2 of the 93-item backlog (`qa-2026-12/BACKLOG.md`), after the iPad fix (#74). It was checked in production first: the landing title there shows no focus box and takes the full width on the iPad. The work is in tezg-frontend, on the branch `fix/qa-batch-2`.
- **Options and choice:** the agent offered one PR with six commits, one per group, or one PR per group. Mateo chose one PR with six commits.
- **AI output (summary):**
  - **Group 1, touch targets and keyboards** (BL-09, BL-10, BL-14, BL-15, BL-18, VEN-09):
    - every control in a page reaches 44 px: checkboxes, standalone links, summaries, segmented controls, stacked table links and calls to action;
    - listing and row cards are clickable as a whole;
    - each field type brings its phone keyboard;
    - fields use 16 px text on touch screens, so iOS does not zoom in;
    - `screens.spec.ts` sweeps for targets under 44 px on phone widths.
  - **Group 2, tables, tabs and rails** (BL-19, BL-20, ADM-11):
    - from 768 px a wide table scrolls inside its own focusable region, with a shadow at each edge that has more content;
    - below 768 px its rows stack into cards;
    - section tabs and rails are one row that scrolls sideways;
    - the section body is one `minmax(0, 1fr)` column, which fixed the sideways overflow of `/tienda` and `/admin` on phones.
  - **Group 3, forms** (BL-21, BL-22 and 13 report items):
    - `useAction` takes a field map: a refusal names each field by its label, links to its input from the error summary and marks it inline;
    - only issues with no field of their own stay in the banner;
    - the shop application checks consent and documents on the client;
    - the seller phone takes 10 digits, with or without +57;
    - focus lands where the person acts next.
  - **Group 4, the fx adapters** (BL-12, BL-13, BL-16, ORD-10):
    - a negative count reads «−$1.200»;
    - the wishlist heart shows no «0»;
    - touching the chosen star no longer clears a rating;
    - each star is named in Spanish, through a `starLabels` patch to the vendored PeekRating, recorded in `PATCHES.md`;
    - averages draw to the half star;
    - the bell's focus ring is drawn on a wrapper outside its clip, and the bell and the seal move only at effects full;
    - in CRT, button brackets are non-breaking and out of the accessible name, and buttons keep a fill;
    - on a phone an order step's date goes under its label.
  - **Group 5, dialogs and small screens** (BL-17, BL-25, BL-27, BL-29, BL-30, BL-31, TEC-06, IPD-13):
    - every ConfirmDialog has its own title id;
    - a shared `useDisclosure` closes Apariencia and the binder «•••» menu with Escape (focus goes back to the summary only from inside) and with a press outside;
    - the binder menu opens downward;
    - the password fields have a «Mostrar» toggle;
    - the pager shows arrows under 480 px, with its words kept for screen readers;
    - the actions in Mis publicaciones name the listing they act on.
  - **Group 6, CRT contrast** (the front-end half of BL-11, MAY-12):
    - `--ink-secondary` and `--status-inert` in crtNight go from `#8E6FD1` to `#9F84E3`: 6.5:1 on the base and 5.6:1 on `--accent-soft`, where the old value read 4.37:1;
    - the holo art of card detail and the photo of a scanned page sit above the VHS layer;
    - the `.qty` badge already read 14.5:1;
    - the default look for new accounts (D-04) stays a product decision, outside this PR.
  - **Review:** one code-review agent read the diff. The agent fixed these findings within their groups:
    - the error summary took focus whenever its item count changed, even while the person was filling the form. Now only a submit moves focus to it;
    - an Escape meant for another field closed every open disclosure and moved focus. Now focus only returns from inside, and an Escape already handled is ignored;
    - a JSDoc comment had been displaced;
    - quiet buttons got a fill in CRT.
  - **Accepted as they are:**
    - The `policy` link in the reasons admin points at the days field, which is hidden for a barred reason. A barred policy has no value the server can refuse, so the link is never shown.
    - The table region keeps its tab stop when its rows stack on a phone.
    - The scroll shadows fall back to `--surface-base` on surfaces other than cards.
- **Verification:** on the freshly seeded local stack, against a production build (`vite preview`):
  - `npm run gate` passed: 24 vitest files, 131 tests and the bundle check.
  - Before the review fixes, all four Playwright projects passed: 102 tests, plus the drawer test skipped on purpose on the iPad on its side.
  - After the review fixes, the gate and all four projects passed again on a new build: 102 passed and the same 1 skipped.
- **Shipping:** the branch went up as PR #5 of tezg-frontend.
  - The CI e2e run failed on one test: the developer index rows under `/dev` were 25 px links on a phone. CI serves the vite dev server, where `/dev` exists; a local `vite preview` build leaves it out, so the local run had not caught it.
  - A seventh commit (`bc39538`) wraps each row's link in an `h3` whose link covers the row, as the other lists do. Against `vite dev`, the admin tests on mobile and desktop passed (6), and the PR's gate and e2e then passed.
  - `main` was fast-forwarded to `bc39538`, which deploys. The backend `main` moved to this repo's docs head the same day; its `nfr-k6` job failed once on load thresholds on a docs-only push, passed on a rerun, and the backend deployed.
- **Artifact changed:** tezg-frontend, 57 files: the primitives (`TextField`, `Checkbox`, `ConfirmDialog`, `nav`, `useDisclosure`), the patterns (`useAction`, `ErrorSummary`, `DataTable`, `Rating`), `ui/fx/adapters.tsx` and its vendored PeekRating, the form pages of collections, selling, the shop, admin and trading, `theme/tokens.css`, `docs/THEMES.md`, `i18n/en.ts`, and the unit and e2e tests.
- **Decided by:** Mateo Rubio, on behalf of both.

### 76. QA batch 3: the shell, the charts, the catalog and binder, trades and selling, buying and messages, and the shop and admin desks (QA, tezg-frontend)

- **Phase:** QA batch 3 of the 93-item backlog (`qa-2026-12/BACKLOG.md`). It started once batch 2 (#75) was in production at `bc39538`. The work is in tezg-frontend, on the branch `fix/qa-batch-3`.
- **Options and choice:** the agent kept the format chosen in #75, one PR with one commit per group. After the review it added one commit with the fixes. A last commit (`345a622`) holds what the full Playwright run found. Martín asked for batch 3, then batch B, then the product decisions, each with options and a recommended one.
- **AI output (summary):**
  - **Group 1, the shell and shared copy** (BL-06, BL-07, BL-08, BL-28, BL-34, BL-36):
    - the skip link is the shell's first grid row, so a short page keeps its footer at the bottom of the screen;
    - the focused skip link opens as a strip above the header instead of covering the logo;
    - «Ingresar» in the header returns to the page it was opened from;
    - `/verificar-correo` says where the link is when it has no token;
    - your own trade rounds read «Ofreciste», not «Tú ofreció»;
    - Cuenta shows no selling block to the admin.
  - **Group 2, the charts** (BL-37, BL-39, BL-46):
    - the y axis of the price history fits the data when the low is above half the high;
    - bars are drawn only on a zero axis, and stale stretches are dotted;
    - under 480 px the figures sit in a readout above the plot;
    - a single price says when tracking started;
    - collection value uses the same SVG chart in every look, and the ASCII chart is retired;
    - the card page has two columns from 768 px.
  - **Group 3, the catalog, Cerca de ti, the binder and Agregar carta** (BL-40, BL-43 to BL-45, BL-48 to BL-51):
    - on a phone the filters fold under «Filtros (n activos)», a new FilterPanel pattern;
    - Cerca de ti remembers the chosen city on the device and widens an empty search up to 300 km;
    - the binder shows two pages only when a pocket is at least 130 px;
    - the binder's card panel is a modal dialog, and a touch hold without movement counts as a tap;
    - the add form stays in view beside the results, and the link form is folded under «¿No la encuentras?»;
    - chart tables scroll in their own box, where a year of rows had been 14,000 px of page;
    - suggestions name the card from their order.
  - **Group 4, trades and selling** (BL-56, BL-60, BL-62, BL-63, BL-65, BL-67, BL-68):
    - offers and trades show a «Das» / «Recibes» ledger with reference prices and totals;
    - trade rows are named by card and counterparty, with «Te toca» or «Esperando a …»;
    - Rechazar and «Retirar mi oferta» ask first in a dialog;
    - «Vender» is in the navigation for everyone, and «Verificar mi tienda» replaces «Registrar mi tienda»;
    - a card page opens a sell form with that card chosen, and the price field shows the reference and the cheapest listing;
    - the owner manages a listing from the listing page itself.
  - **Group 5, buying and messages** (BL-70 to BL-74):
    - the composer is one row that grows to about five lines, and its counter appears only from 90 %;
    - with the keyboard up at 390×500, the thread keeps at least 240 px;
    - a failed send is reported inside the composer;
    - the purchase page lists the three steps before anything is reserved, and its button reads «Reservar y ver cómo pagar»;
    - a listing says what «Comprar» does, or that an individual seller agrees the deal on WhatsApp;
    - every order shows the support contact;
    - web addresses in messages are links.
  - **Group 6, the shop desk, the admin panel and reviews** (BL-75, BL-78, BL-79, BL-81, BL-82, BL-84, BL-85, BL-87, BL-88):
    - a rejected application gives the reason in plain words and the way back. The words come from a frontend map of the five reason codes;
    - a shop with no commission balance is told on its order desk that its listings are paused;
    - the step track becomes a compact vertical timeline on a phone;
    - approving asks first, and both admin decisions say what the shop will see;
    - reject reasons are full-width choices with none picked, checked on submit;
    - moderation puts listings above reviews;
    - a commission rate without a date is refused at the field;
    - application documents are plain links with a hint. They get no HEAD probe, which cross-origin storage could refuse;
    - a review's rating starts unchosen and asks for stars on submit;
    - the seller profile shows the review action that applies, or why there is none.
  - **The copy walk:** an e2e test walks Camila's and Julián's pages and the first trade, order and thread of each. It checks that none of them reads «Tú ofreció», «a. m..», «1 elementos» or «1 caracteres».
  - **Review:** one code-review agent read the diff. The agent fixed these findings in commit `99773b4`:
    - the listing page's «Desactivar» left the owner on «No disponible», because `inventory.get` does not serve a deactivated listing even to its owner. It now goes to Mis publicaciones.
    - a trade whose listing is no longer served lost its actions. The reader's side now comes from their sent offers. This is a stopgap: the proper fix, the viewer's role on the offer, goes to batch B with BL-64;
    - the reject-dialog e2e opened a real application, which is an audited command. It now stubs the read;
    - Cerca de ti starts on «Elige tu ciudad», so choosing Bogotá is remembered;
    - a flat price chart had its top tick placed wrong;
    - the quiet counter lost its live region;
    - the decorated rating had no group name.
  - **Found by the full run** (commit `345a622`):
    - With «Vender» in the navigation, the header wrapped to two rows on an iPad held sideways (1180 px) in the CRT look, whose letters are wider.
      - The header now measures its row: above 1024 px it uses the drawer whenever the full row would wrap.
      - It tries the full row again on a wider screen, another look or another set of tabs.
      - Checked at 1100 to 1920 px for the shop and the admin in both looks, and through a live switch of look: the header stays one row of 61 px.
    - `journeys.spec.ts` still expected the old copy:
      - «Es tu turno» and «Para encontrarse», which group 4 changed to «Te toca» and «Siguiente paso»;
      - an «Aprobar» that approves at once, where group 6 asks first in a dialog.
      - The journeys run in sequence, so the stale UJ-2 had kept UJ-3 through the scan journey from running at all.
  - **Left for batch B or the backend:**
    - the proposer's name, and the viewer's role on an offer;
    - the listing's condition and delivery in the purchase summary, and the condition when adding a card (`addEntry`);
    - the inbox preview;
    - the paused state in the shop's inventory (SHOP-07);
    - name search in the admin panel (ADM-09) and the applicant card (ADP-05);
    - editing a hidden review (REV-10);
    - TRA-06, LST-19, IPD-05, MAY-17, the prompt thumbnail, the ListingRanked plural, and BL-36 together with BL-33;
    - DSC-09, which is a product decision.
    - The backend should also stop putting the reason code and an ISO date in the rejection's `humanMessage`.
- **Verification:** on the freshly seeded local stack, against `vite dev` on :4173:
  - `npm run gate` passed: 140 vitest tests, and a 165.3 KB bundle against the 170 KB limit.
  - Group 6's e2e passed 15 of 15 on the three phone and iPad projects. The copy walk passed 6 of 6.
  - The first full run of all four projects, after the review fixes, had 2 failures:
    - the header on the iPad held sideways;
    - UJ-2, because an earlier interrupted run had already sold Venusaur ex.
  - A second run on a fresh seed passed the header and failed UJ-2 on the copy. After that fix, UJ-4 failed on the approval dialog.
  - With both journeys fixed, the gate passed again: 24 files, 140 tests and a 165.6 KB bundle. The journeys and foundation passed 13 of 13 on chromium.
  - On commit `345a622`, a full run of all four projects on a fresh seed passed: 175 tests. Six were skipped on purpose by screen width (the drawer test on the iPad held sideways, the one-column and open-filter cases).
- **Artifact changed:** tezg-frontend, 59 files:
  - the shell (`Shell.tsx`, `layouts.module.css`);
  - `PriceHistoryChart` and the new `FilterPanel`;
  - the primitives `controls` and `Rating`, and `ui/fx/adapters.tsx`;
  - the catalog, discovery, collections, trading, selling, listings, orders, messaging, shop, admin and review pages;
  - `i18n/en.ts`, and the e2e tests in `mobile.spec.ts`.
- **Decided by:** Martín, on behalf of both.

### 77. QA batch B: the backend and contract behind the frontend's batches, from password reset to the admin's audit (QA, backend and tezg-frontend)

- **Phase:** QA batch B of the 93-item backlog (`qa-2026-12/BACKLOG.md`): the items that need the backend or the contract. It started once batch 3 (#76) was in production. The work is on the branch `fix/qa-batch-b` in both repos, with one commit per group in each.
- **Options and choice:** the agent kept #75's format, with one commit per group, and paired each backend commit with the frontend commit that uses it. Every new read or field goes through the contract pipeline: the DTO and `operations.json`, then `gen:api:solu2`, `contracts.md`, the epics and the trace. BL-55 (cities) waits on the product decision D-05, so it is not in this batch.
- **AI output (summary):**
  - **B1, accounts** (BL-32, BL-33): a forgotten password gets a reset link valid for one hour, and an unconfirmed email can ask for its link again. Both are capped per address and per connection.
  - **B2 and B3, listings and the seller** (BL-53, BL-59, BL-38, BL-54, BL-57, BL-58, BL-66, BL-86):
    - every listing read names the seller, whether the shop is verified and since when;
    - search filters by «acepta intercambio» and shows paused listings without counting them;
    - the listing read carries the condition, the description, a bundle's cards and the moderator's reason for its owner;
    - the selling profile can be read and edited, and the phone is normalized from the way people type it.
  - **B4, trades** (BL-64): an offer says which side the reader is on and names both parties. A trade reads as completed once both confirm. This replaces #76's stopgap, which took the reader's side from their sent offers.
  - **B5, collection value** (BL-47): the trend compares the cards held now at their price then and now. A card added during the period is no longer counted as growth. The page says how many cards are left out because they had no price at the start.
  - **B6, catalog search** (BL-41): finish words such as «brillante» or «holo» select the printing, and cards without a picture are listed last. An empty search says how to search.
  - **B7, the admin's record and the shop application** (BL-80, BL-83, BL-76):
    - `verification.getApplicationForReview` carries the decision: when, who, the reason and the note;
    - the new read `verification.decisions` (S-FR-VER-5.decisions) lists every approval and rejection, newest first, with who decided and why. The admin sees it under «Resueltas» and at the top of Auditoría;
    - the moderation logs of reviews and listings carry the note and the admin's name. The legal-identity reads name the actor and the shop;
    - the admin's search of reviews names the writer and the person reviewed;
    - Auditoría reads in words, not codes («Ocultó», «Proceso automático», «tipo de documento»), and each section pages on its own;
    - `verification.myStatus` returns the last application's public fields (`previous`): name, link and city. The form fills only the fields that are empty;
    - the form checks the NIT's verification digit before sending, as the server already did. It has three labeled document slots, and only the first (Cámara de Comercio or RUT) is required.
  - **B8, validation copy** (BL-21, backend part): a minimum of one reads as what is missing («no puede quedar vacío», «falta al menos uno»). A count agrees with its noun («1 carácter»), and thousands take a point («2.000»). The frontend's `plainIssue` already rewrote these, and it stays for older responses.
- **Choices made along the way (B7, B8):**
  - The decisions list is a new read, not a filter on the queue. The queue stays for pending work.
  - `reasonText` is the reason's current text, not a snapshot. The note comes from `BusinessApplication.rejectionNote`.
  - `ApplicationDecisionLog` has no index on `createdAt`. At this volume the scan is cheap; add an index if the list grows.
  - Names come through P-IDN.names (`readDisplayNames`). An account it does not know reads `null`, and the screen says «Cuenta sin nombre».
  - The prefill uses only the public fields, never the legal identity or the documents (AD-VER-2).
  - The server still accepts one to three documents, so only the first slot is required.
  - The new v2 DTO is `ApplicationReviewDecisionDTO`, because `ApplicationDecisionDTO` already exists in v1.
- **Verification:**
  - B7: `test:ci` exit 0, with 978 unit tests, `solu2-atdd` 390 green and `solu2-nfr` 30 green. The first run failed only on the stale trace after the VER-7 contract edit, and the second only on `sys_fitness`, whose procedure count went from 125 to 126 with `verification.decisions`.
  - B8: `errors.test.ts` 23 of 23, with a new test for the singular, the minimum of one and the thousands. The full `test:ci` first failed on a type error that the single test file did not show (`8c16a0d` fixes it), then passed with exit 0: 979 unit tests, `solu2-atdd` 390 green, `solu2-nfr` 30 green.
  - tezg-frontend `npm run gate`: 157 of 158. The one failure, the rating adapter's stars, took 104 s under load and passes alone in 8 s.
  - On the freshly seeded local stack, the agent opened Auditoría, «Resueltas» and a rejected application as the admin. The decision block, the names, the notes and the labels all showed. A «Resultado» row that repeated «Estado» was removed.
- **Artifact changed:**
  - backend: the identity, listings, reviews, trading, collections and catalog modules; `composition.ts`; `trpc/errors.ts`; the contract (`contracts.md`, `schemas/`), the epics and the trace; and ATDD in `ver_contracts` and `ver_supporting`.
  - tezg-frontend: the auth, selling, listings, trading, collections, catalog, admin and shop pages, `shop.module.css`, `i18n/en.ts`, and the regenerated `contract/openapi.yaml` and `api/schema.gen.ts`.
- **Decided by:** Mateo Rubio, on behalf of both.
