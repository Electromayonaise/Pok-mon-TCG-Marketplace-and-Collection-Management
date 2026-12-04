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
  // The real catalog feed and TRM sources (decision log Impl-2 #51). Unset: the ports stay unwired, or the dev adapters
  // answer when TEZG_DEV_ADAPTERS=1. A set source wins over the dev adapter.
  TEZG_CATALOG_SOURCE: blankIsUnset(z.enum(['pokemontcg'])),
  // pokemontcg.io set ids, comma-separated ("sv3pt5,sv8"); required with TEZG_CATALOG_SOURCE=pokemontcg.
  TEZG_CATALOG_SETS: blankIsUnset(z.string().regex(/^\s*[a-z0-9]+(?:\s*,\s*[a-z0-9]+)*\s*$/, 'must be pokemontcg.io set ids, comma-separated')),
  // Optional: raises pokemontcg.io's daily limit; sent as a header, never logged.
  POKEMONTCG_API_KEY: blankIsUnset(z.string()),
  TEZG_FX_SOURCE: blankIsUnset(z.enum(['datos-gov'])),
  // Optional Socrata app token for datos.gov.co (higher rate limits).
  DATOS_GOV_APP_TOKEN: blankIsUnset(z.string()),
}).superRefine((e, ctx) => {
  if (e.TEZG_CATALOG_SOURCE === 'pokemontcg' && !e.TEZG_CATALOG_SETS) {
    ctx.addIssue({ code: 'custom', path: ['TEZG_CATALOG_SETS'], message: 'is required with TEZG_CATALOG_SOURCE=pokemontcg' });
  }
});

export type AppConfig = Readonly<{
  databaseUrl: string;
  auth: { secret: string; baseUrl: string };
  ipHmacKey: string;
  jobsSecret: string;
  pgPoolMax: number;
  /** The real catalog feed (Impl-2 #51); null leaves the port to the dev adapter or unwired. */
  catalogSource: { kind: 'pokemontcg'; setIds: string[]; apiKey: string | null } | null;
  /** The real TRM source (Impl-2 #51); null leaves the port to the dev adapter or unwired. */
  fxSource: { kind: 'datos-gov'; appToken: string | null } | null;
}>;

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
    catalogSource: e.TEZG_CATALOG_SOURCE === 'pokemontcg'
      ? { kind: 'pokemontcg', setIds: [...new Set(e.TEZG_CATALOG_SETS!.split(',').map((id) => id.trim()))], apiKey: e.POKEMONTCG_API_KEY ?? null }
      : null,
    fxSource: e.TEZG_FX_SOURCE === 'datos-gov' ? { kind: 'datos-gov', appToken: e.DATOS_GOV_APP_TOKEN ?? null } : null,
  };
}
