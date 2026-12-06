// Start-up configuration: every environment variable the app reads, validated once. A missing or
// malformed variable stops the app with its name (.env.example documents each one).
import { z } from 'zod';

/**
 * The runtime pg pool's size, `TEZG_PG_POOL_MAX` (AD-SYS-4 rules 7 and 9, ARCH §4; decision log Impl-2 #38).
 * - `min: 2`: a job run holds `job:<name>` on one connection for the whole run while its work runs on a second, so a
 *   smaller pool could never run a job. Serverless instances use this minimum, which is also the default.
 * - `max: 50`: a sane ceiling; a long-lived server sets 10 (docker-compose.yml, the k6 and E2E servers), and the
 *   Postgres behind it must allow every instance's pool at once.
 */
export const PG_POOL_MAX = { default: 2, min: 2, max: 50 } as const;

/** A comma-separated list of ids: letters, digits, dots and hyphens ("sv03.5, me02.5, SV2a"). */
const ID_LIST = /^\s*[A-Za-z0-9.-]+(?:\s*,\s*[A-Za-z0-9.-]+)*\s*$/;
/** The card languages the catalog holds (decision log Impl-2 #53); the catalog module's CatalogLanguage. */
const LANGUAGES = ['en', 'es', 'ja'] as const;
const listOf = (value: string) => [...new Set(value.split(',').map((id) => id.trim()))];

/** An optional variable left blank (`VAR=` in .env, or docker compose's `${VAR:-}`) counts as unset. */
const blankIsUnset = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const Env = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  // S-7: the HMAC key of every stored caller IP (ARCHITECTURE §14, decision log Impl-1 #34).
  IP_HMAC_KEY: z.string().refine((key) => Buffer.byteLength(key, 'utf8') >= 32, 'must be at least 32 bytes'),
  // S-9: the bearer of every `/api/jobs/*` call (Story 1.6, decision log Impl-2 #11).
  JOBS_SECRET: z.string().refine((key) => Buffer.byteLength(key, 'utf8') >= 32, 'must be at least 32 bytes'),
  // The runtime pool's `max` (decision log Impl-2 #38): a whole number from 2 to 50, 2 when unset.
  TEZG_PG_POOL_MAX: z.string().regex(/^[0-9]+$/, 'must be a whole number').transform(Number)
    .pipe(z.number().int().min(PG_POOL_MAX.min).max(PG_POOL_MAX.max)).optional(),
  // The real catalog feed and TRM sources (decision log Impl-2 #51; Scrydex #52; TCGdex #53). Unset: the ports stay
  // unwired, or the dev adapters answer when TEZG_DEV_ADAPTERS=1. A set source wins over the dev adapter.
  TEZG_CATALOG_SOURCE: blankIsUnset(z.enum(['pokemontcg', 'scrydex', 'tcgdex'])),
  // Set ids, comma-separated ("sv3pt5,sv8"); required with pokemontcg and scrydex (Scrydex uses pokemontcg.io's ids).
  // With tcgdex, optional: only these TCGdex set ids ("sv03.5,SV2a"); unset reads every set of the series.
  TEZG_CATALOG_SETS: blankIsUnset(z.string().regex(ID_LIST, 'must be set ids, comma-separated')),
  // TCGdex: the international series read in English and Spanish (default "sv,me"), the Japanese ones (default "SV,M"),
  // and the card languages read (default "en,es,ja").
  TEZG_TCGDEX_SERIES: blankIsUnset(z.string().regex(ID_LIST, 'must be series ids, comma-separated')),
  TEZG_TCGDEX_SERIES_JA: blankIsUnset(z.string().regex(ID_LIST, 'must be series ids, comma-separated')),
  TEZG_TCGDEX_LANGUAGES: blankIsUnset(z.string().regex(ID_LIST, 'must be languages, comma-separated')
    .refine((v) => listOf(v).every((l) => (LANGUAGES as readonly string[]).includes(l)), `must be some of ${LANGUAGES.join(', ')}`)),
  // Optional: raises pokemontcg.io's daily limit; sent as a header, never logged.
  POKEMONTCG_API_KEY: blankIsUnset(z.string()),
  // Scrydex's key and team id; both required with TEZG_CATALOG_SOURCE=scrydex. Sent as headers, never logged.
  SCRYDEX_API_KEY: blankIsUnset(z.string()),
  SCRYDEX_TEAM_ID: blankIsUnset(z.string()),
  TEZG_FX_SOURCE: blankIsUnset(z.enum(['datos-gov'])),
  // Optional Socrata app token for datos.gov.co (higher rate limits).
  DATOS_GOV_APP_TOKEN: blankIsUnset(z.string()),
  // The production adapters (decision log Impl-2 #52). Each group is all-or-nothing; unset leaves the port to the dev
  // adapter (TEZG_DEV_ADAPTERS=1) or unwired.
  // Object storage on any S3-compatible store (Backblaze B2, Impl-2 #71; Cloudflare R2): the endpoint and one bucket.
  TEZG_STORAGE: blankIsUnset(z.enum(['s3'])),
  S3_ENDPOINT: blankIsUnset(z.url({ protocol: /^https?$/ })),
  S3_BUCKET: blankIsUnset(z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/, 'must be a bucket name')),
  S3_REGION: blankIsUnset(z.string()),
  S3_ACCESS_KEY_ID: blankIsUnset(z.string()),
  S3_SECRET_ACCESS_KEY: blankIsUnset(z.string()),
  // The upload scanner: `sanitize` re-encodes images and checks PDFs in process (Impl-2 #58, free); `clamav` asks a clamd
  // daemon reachable over TCP (#52).
  TEZG_SCANNER: blankIsUnset(z.enum(['sanitize', 'clamav'])),
  CLAMAV_HOST: blankIsUnset(z.string()),
  CLAMAV_PORT: blankIsUnset(z.string().regex(/^[0-9]+$/, 'must be a port number').transform(Number).pipe(z.number().int().min(1).max(65535))),
  // Verification email through Resend (#52: a sender on a verified domain, "TEZG <no-responder@tezg.co>") or Brevo (#70:
  // a single verified sender address, no domain needed). At most one of the two keys; EMAIL_FROM is "Name <address>" or
  // a bare address.
  RESEND_API_KEY: blankIsUnset(z.string()),
  BREVO_API_KEY: blankIsUnset(z.string()),
  EMAIL_FROM: blankIsUnset(z.string().regex(/^\s*(?:[^<>]*<\s*[^<>\s]+@[^<>\s]+\s*>|[^<>\s]+@[^<>\s]+)\s*$/, 'must be "Name <address>" or an address')),
}).superRefine((e, ctx) => {
  const need = (name: keyof typeof e, when: string) => {
    if (!e[name]) ctx.addIssue({ code: 'custom', path: [name], message: `is required with ${when}` });
  };
  if (e.TEZG_CATALOG_SOURCE && e.TEZG_CATALOG_SOURCE !== 'tcgdex') need('TEZG_CATALOG_SETS', `TEZG_CATALOG_SOURCE=${e.TEZG_CATALOG_SOURCE}`);
  if (e.TEZG_CATALOG_SOURCE === 'scrydex') {
    need('SCRYDEX_API_KEY', 'TEZG_CATALOG_SOURCE=scrydex');
    need('SCRYDEX_TEAM_ID', 'TEZG_CATALOG_SOURCE=scrydex');
  }
  if (e.TEZG_STORAGE === 's3') {
    for (const name of ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const) need(name, 'TEZG_STORAGE=s3');
  }
  if (e.TEZG_SCANNER === 'clamav') need('CLAMAV_HOST', 'TEZG_SCANNER=clamav');
  if (e.RESEND_API_KEY) need('EMAIL_FROM', 'RESEND_API_KEY');
  if (e.BREVO_API_KEY) need('EMAIL_FROM', 'BREVO_API_KEY');
  if (e.RESEND_API_KEY && e.BREVO_API_KEY) ctx.addIssue({ code: 'custom', path: ['BREVO_API_KEY'], message: 'cannot be set with RESEND_API_KEY; pick one email sender' });
});

export type AppConfig = Readonly<{
  databaseUrl: string;
  auth: { secret: string; baseUrl: string };
  ipHmacKey: string;
  jobsSecret: string;
  pgPoolMax: number;
  /** The real catalog feed (Impl-2 #51); null leaves the port to the dev adapter or unwired. */
  catalogSource:
    | { kind: 'pokemontcg'; setIds: string[]; apiKey: string | null }
    | { kind: 'scrydex'; setIds: string[]; apiKey: string; teamId: string }
    | { kind: 'tcgdex'; series: string[]; seriesJa: string[]; languages: (typeof LANGUAGES)[number][]; setIds: string[] | null }
    | null;
  /** The real TRM source (Impl-2 #51); null leaves the port to the dev adapter or unwired. */
  fxSource: { kind: 'datos-gov'; appToken: string | null } | null;
  /** Object storage (Impl-2 #52); null leaves the port to the dev adapter or unwired. */
  storage: { kind: 's3'; endpoint: string; bucket: string; region: string; accessKeyId: string; secretAccessKey: string } | null;
  /** The upload scanner: in-process sanitizing (Impl-2 #58) or clamd (#52); null leaves the port to the dev adapter or unwired. */
  scanner: { kind: 'sanitize' } | { kind: 'clamav'; host: string; port: number } | null;
  /** Verification email through Resend (Impl-2 #52) or Brevo (#70); null leaves it to the dev console sender or unwired. */
  email: { kind: 'resend' | 'brevo'; apiKey: string; from: string } | null;
}>;

/**
 * The SigV4 region when S3_REGION is unset: Backblaze B2 (decision log Impl-2 #71) names it in its endpoint,
 * `s3.<region>.backblazeb2.com`, and signs with it; R2 and the rest take `auto`.
 */
function regionOf(endpoint: string): string {
  return /^s3\.([a-z0-9-]+)\.backblazeb2\.com$/.exec(new URL(endpoint).hostname)?.[1] ?? 'auto';
}

/** Parses `env` (default: `process.env`); throws one error listing every invalid variable. */
export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid configuration (see .env.example):\n  ${problems.join('\n  ')}`);
  }
  const e = parsed.data;
  return {
    databaseUrl: e.DATABASE_URL,
    auth: { secret: e.BETTER_AUTH_SECRET, baseUrl: e.BETTER_AUTH_URL },
    ipHmacKey: e.IP_HMAC_KEY,
    jobsSecret: e.JOBS_SECRET,
    pgPoolMax: e.TEZG_PG_POOL_MAX ?? PG_POOL_MAX.default,
    catalogSource: catalogSourceOf(e),
    fxSource: e.TEZG_FX_SOURCE === 'datos-gov' ? { kind: 'datos-gov', appToken: e.DATOS_GOV_APP_TOKEN ?? null } : null,
    storage: e.TEZG_STORAGE === 's3'
      ? { kind: 's3', endpoint: e.S3_ENDPOINT!, bucket: e.S3_BUCKET!, region: e.S3_REGION ?? regionOf(e.S3_ENDPOINT!), accessKeyId: e.S3_ACCESS_KEY_ID!, secretAccessKey: e.S3_SECRET_ACCESS_KEY! }
      : null,
    scanner: e.TEZG_SCANNER === 'sanitize'
      ? { kind: 'sanitize' }
      : e.TEZG_SCANNER === 'clamav' ? { kind: 'clamav', host: e.CLAMAV_HOST!, port: e.CLAMAV_PORT ?? 3310 } : null,
    email: e.RESEND_API_KEY
      ? { kind: 'resend', apiKey: e.RESEND_API_KEY, from: e.EMAIL_FROM! }
      : e.BREVO_API_KEY ? { kind: 'brevo', apiKey: e.BREVO_API_KEY, from: e.EMAIL_FROM! } : null,
  };
}

function catalogSourceOf(e: z.infer<typeof Env>): AppConfig['catalogSource'] {
  if (!e.TEZG_CATALOG_SOURCE) return null;
  if (e.TEZG_CATALOG_SOURCE === 'tcgdex') {
    return {
      kind: 'tcgdex',
      series: listOf(e.TEZG_TCGDEX_SERIES ?? 'sv,me'),
      seriesJa: listOf(e.TEZG_TCGDEX_SERIES_JA ?? 'SV,M'),
      languages: listOf(e.TEZG_TCGDEX_LANGUAGES ?? 'en,es,ja') as (typeof LANGUAGES)[number][],
      setIds: e.TEZG_CATALOG_SETS ? listOf(e.TEZG_CATALOG_SETS) : null,
    };
  }
  const setIds = listOf(e.TEZG_CATALOG_SETS!);
  return e.TEZG_CATALOG_SOURCE === 'scrydex'
    ? { kind: 'scrydex', setIds, apiKey: e.SCRYDEX_API_KEY!, teamId: e.SCRYDEX_TEAM_ID! }
    : { kind: 'pokemontcg', setIds, apiKey: e.POKEMONTCG_API_KEY ?? null };
}
