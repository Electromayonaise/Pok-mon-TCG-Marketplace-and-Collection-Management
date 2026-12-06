// The app's runtime composition root, shared by the tRPC route and the server-rendered pages
// (decision log Impl-2 #2). It holds the only system-clock adapter, outside the `src/` wall-clock
// scan (AD-SYS-6), and the log sink, since `src/` writes to no console. The services, the identity
// gate and the wired router come from src/server/composition.ts, built on first use so
// `next build` reads no configuration. `_server` is a private Next.js folder: it is never a route.
import { createAuth, type Auth } from '../../src/server/auth.js';
import { DatosGovTrm } from '../../src/modules/catalog/infra/datos-gov-trm.js';
import { PokemonTcgFeed } from '../../src/modules/catalog/infra/pokemontcg.js';
import { ScrydexFeed } from '../../src/modules/catalog/infra/scrydex.js';
import { EcbRates } from '../../src/modules/catalog/infra/ecb.js';
import { TcgdexFeed } from '../../src/modules/catalog/infra/tcgdex.js';
import { ClamAvScanner } from '../../src/server/adapters/clamav.js';
import { SanitizingScanner } from '../../src/server/adapters/sanitizer.js';
import { BrevoEmailSender } from '../../src/server/adapters/brevo-email.js';
import { ResendEmailSender } from '../../src/server/adapters/resend-email.js';
import { S3ObjectStorage } from '../../src/server/adapters/s3-storage.js';
import { compose } from '../../src/server/composition.js';
import { db } from '../../src/server/db.js';
import { betterAuthSessions } from '../../src/server/sessions.js';
import { loadConfig } from '../../src/shared-kernel/config.js';
import { serveTrpc } from '../../src/server/trpc/init.js';
import type { ErrorBody } from '../../src/shared-kernel/explanation.js';
import type { CatalogFeedSource, EurRateSource, FxRateSource, MalwareScanner, ObjectStorage } from '../../src/shared-kernel/external.js';
import type { Clock } from '../../src/shared-kernel/ports.js';
import { createLogger } from '../../src/shared-kernel/regulated.js';
import { consoleEmailSender, devAdaptersEnabled, fileCatalogFeed, fixtureEur, fixtureFx, LocalObjectStorage, passThroughScanner } from './dev-adapters.js';

export const systemClock: Clock = { now: () => new Date() };

/** BE-2: the development adapters, when TEZG_DEV_ADAPTERS=1 (refused in production); else the ports stay unwired. */
const dev = devAdaptersEnabled()
  ? { storage: new LocalObjectStorage(), scanner: passThroughScanner, feed: fileCatalogFeed, fx: fixtureFx, eurFx: fixtureEur(() => systemClock.now()), email: consoleEmailSender }
  : null;
if (dev) console.log('[dev-adapters] local storage, pass-through scanner, console mail, file catalog feed, fixture TRM and EUR rate are on');
const log = createLogger((line) => console.error(line));

let app: ReturnType<typeof compose> | undefined;
let authInstance: Auth | undefined;

/**
 * Better Auth on the app database and the system clock (Story 2.6). Verification email goes through Resend (decision
 * log Impl-2 #52, #71) or Brevo (#70) when configured, else the dev console sender; with none, UNWIRED_EMAIL binds.
 */
function appAuth(): Auth {
  if (!authInstance) {
    const config = loadConfig();
    const email = config.email
      ? config.email.kind === 'brevo'
        ? new BrevoEmailSender({ apiKey: config.email.apiKey, from: config.email.from })
        : new ResendEmailSender({ apiKey: config.email.apiKey, from: config.email.from })
      : dev?.email;
    authInstance = createAuth({ prisma: db().prisma, ...config.auth, clock: systemClock, ...(email ? { email } : {}) });
  }
  return authInstance;
}

/**
 * The real adapters, when configured: the catalog feed (TCGdex #53, pokemontcg.io or Scrydex) and TRM source (decision
 * log Impl-2 #51), and object storage on Backblaze B2 (#71) or any S3 API, the upload scanner (in-process sanitizing #58, or clamd #52). Each one set wins over its dev adapter; unset, the dev
 * adapter (TEZG_DEV_ADAPTERS=1) or nothing binds the port. The ECB's EUR/USD rates (#54) come with the TCGdex feed, the
 * one source quoting Cardmarket's euros; the ECB file is public and keyless, so nothing configures it.
 */
function realSources(): { feed?: CatalogFeedSource; fx?: FxRateSource; eurFx?: EurRateSource; storage?: ObjectStorage; scanner?: MalwareScanner } {
  const { catalogSource: c, fxSource, storage: s, scanner } = loadConfig();
  const feed = c?.kind === 'tcgdex'
    ? new TcgdexFeed({ series: c.series, seriesJa: c.seriesJa, languages: c.languages, setIds: c.setIds, now: () => systemClock.now().getTime() })
    : c?.kind === 'scrydex'
      ? new ScrydexFeed({ expansionIds: c.setIds, apiKey: c.apiKey, teamId: c.teamId })
      : c ? new PokemonTcgFeed({ setIds: c.setIds, apiKey: c.apiKey }) : null;
  return {
    ...(feed ? { feed } : {}),
    ...(c?.kind === 'tcgdex' ? { eurFx: new EcbRates() } : {}),
    ...(fxSource ? { fx: new DatosGovTrm({ appToken: fxSource.appToken }) } : {}),
    ...(s ? {
      storage: new S3ObjectStorage({
        endpoint: s.endpoint, bucket: s.bucket, region: s.region,
        credentials: { accessKeyId: s.accessKeyId, secretAccessKey: s.secretAccessKey }, now: () => systemClock.now(),
      }),
    } : {}),
    ...(scanner ? { scanner: scanner.kind === 'sanitize' ? new SanitizingScanner() : new ClamAvScanner({ host: scanner.host, port: scanner.port }) } : {}),
  };
}

/** The composed application, built once per process. */
export function application(): ReturnType<typeof compose> {
  if (!app) {
    const { ipHmacKey, jobsSecret } = loadConfig();
    const auth = appAuth();
    app = compose({
      pool: db().pool, clock: systemClock, sessions: betterAuthSessions(auth), ipHmacKey, jobsSecret, log, auth,
      ...(dev ? { storage: dev.storage, scanner: dev.scanner, feed: dev.feed, fx: dev.fx, eurFx: dev.eurFx } : {}),
      ...realSources(),
      // Scan to list (decision log Impl-2 #49): no card model is deployed yet, so no `recognizer` is bound and scans
      // name no card. A trained model plugs in here as a `CardRecognizer` (src/shared-kernel/external.ts).
    });
  }
  return app;
}

/** Serves one `/api/auth/*` request behind the AD-IDN-3 guard (Story 2.6). */
export function handleAuth(req: Request): Promise<Response> {
  return application().auth(req);
}

/** Serves one `/api/jobs/<job>` request (Story 1.6). */
export function handleJob(req: Request): Promise<Response> {
  return application().jobs(req);
}

/** Serves one tRPC request through the wired router, with batching off (R-9, in serveTrpc). */
export function handleTrpc(req: Request): Promise<Response> {
  const a = application();
  return serveTrpc(req, a.router, systemClock, { identity: a.identity, ipHmac: a.ipHmac, log });
}

/** What a server component gets back from one procedure: its data, or the platform's ErrorBody. */
export type ProcedureResult<T> = { ok: true; data: T } | { ok: false; error: ErrorBody };

/**
 * Calls one tRPC procedure in-process for a server-rendered page (Story 9.6), with the request's cookies, so the page
 * goes through the same identity gate, parser and error formatter as the browser's `/api/trpc/<procedure>` calls.
 */
export async function callProcedure<T>(procedure: string, input: unknown, requestHeaders: Pick<Headers, 'get'>, kind: 'query' | 'mutation' = 'query'): Promise<ProcedureResult<T>> {
  const headers = new Headers();
  const cookie = requestHeaders.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  const url = `http://tezg.internal/api/trpc/${procedure}`;
  const req = kind === 'query'
    ? new Request(`${url}?input=${encodeURIComponent(JSON.stringify(input))}`, { headers })
    : new Request(url, { method: 'POST', headers: { ...Object.fromEntries(headers), 'content-type': 'application/json' }, body: JSON.stringify(input) });
  const body = (await (await handleTrpc(req)).json()) as { result?: { data: T }; error?: ErrorBody };
  return body.error ? { ok: false, error: body.error } : { ok: true, data: body.result!.data };
}
