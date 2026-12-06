import { describe, expect, it } from 'vitest';
import { loadConfig, PG_POOL_MAX } from './config.js';

const valid = {
  DATABASE_URL: 'postgresql://tezg:tezg@127.0.0.1:55432/tezg_dev',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:3000',
  IP_HMAC_KEY: 'k'.repeat(32),
  JOBS_SECRET: 'j'.repeat(32),
};

describe('loadConfig', () => {
  it('maps a valid environment to the app configuration', () => {
    expect(loadConfig(valid)).toEqual({
      databaseUrl: valid.DATABASE_URL,
      auth: { secret: valid.BETTER_AUTH_SECRET, baseUrl: valid.BETTER_AUTH_URL },
      ipHmacKey: valid.IP_HMAC_KEY,
      jobsSecret: valid.JOBS_SECRET,
      pgPoolMax: 2,
      catalogSource: null,
      fxSource: null,
      storage: null,
      scanner: null,
      email: null,
    });
  });

  it('reads the real catalog and TRM sources (decision log Impl-2 #51)', () => {
    const config = loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'pokemontcg', TEZG_CATALOG_SETS: ' sv3pt5, sv8 ,sv3pt5', TEZG_FX_SOURCE: 'datos-gov' });
    expect(config.catalogSource).toEqual({ kind: 'pokemontcg', setIds: ['sv3pt5', 'sv8'], apiKey: null });
    expect(config.fxSource).toEqual({ kind: 'datos-gov', appToken: null });
    expect(loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'pokemontcg', TEZG_CATALOG_SETS: 'sv1', POKEMONTCG_API_KEY: 'k' }).catalogSource).toMatchObject({ apiKey: 'k' });
    // docker compose passes an unset ${VAR:-} as "": blank is unset.
    expect(loadConfig({ ...valid, TEZG_CATALOG_SOURCE: '', TEZG_CATALOG_SETS: '', POKEMONTCG_API_KEY: '', TEZG_FX_SOURCE: '', DATOS_GOV_APP_TOKEN: '' })).toMatchObject({ catalogSource: null, fxSource: null });
  });

  it('refuses a catalog source without sets, an unknown source and a malformed set list', () => {
    expect(() => loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'pokemontcg' })).toThrow(/TEZG_CATALOG_SETS/);
    expect(() => loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'pricecharting', TEZG_CATALOG_SETS: 'sv1' })).toThrow(/TEZG_CATALOG_SOURCE/);
    expect(() => loadConfig({ ...valid, TEZG_FX_SOURCE: 'banrep' })).toThrow(/TEZG_FX_SOURCE/);
    expect(() => loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'pokemontcg', TEZG_CATALOG_SETS: 'sv1;drop' })).toThrow(/TEZG_CATALOG_SETS/);
  });

  it('reads Scrydex as the catalog source, with its key and team (decision log Impl-2 #52)', () => {
    const scrydex = { ...valid, TEZG_CATALOG_SOURCE: 'scrydex', TEZG_CATALOG_SETS: 'sv3pt5', SCRYDEX_API_KEY: 'llave', SCRYDEX_TEAM_ID: 'equipo' };
    expect(loadConfig(scrydex).catalogSource).toEqual({ kind: 'scrydex', setIds: ['sv3pt5'], apiKey: 'llave', teamId: 'equipo' });
    expect(() => loadConfig({ ...scrydex, SCRYDEX_TEAM_ID: '' })).toThrow(/SCRYDEX_TEAM_ID: is required with TEZG_CATALOG_SOURCE=scrydex/);
    expect(() => loadConfig({ ...scrydex, TEZG_CATALOG_SETS: undefined })).toThrow(/TEZG_CATALOG_SETS/);
  });

  it('reads TCGdex with its default series and languages, its set filter optional (decision log Impl-2 #53)', () => {
    expect(loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'tcgdex' }).catalogSource).toEqual({
      kind: 'tcgdex', series: ['sv', 'me'], seriesJa: ['SV', 'M'], languages: ['en', 'es', 'ja'], setIds: null,
    });
    expect(loadConfig({
      ...valid, TEZG_CATALOG_SOURCE: 'tcgdex', TEZG_TCGDEX_SERIES: 'sv', TEZG_TCGDEX_SERIES_JA: '', TEZG_TCGDEX_LANGUAGES: 'en, es', TEZG_CATALOG_SETS: 'sv03.5, SV2a',
    }).catalogSource).toEqual({ kind: 'tcgdex', series: ['sv'], seriesJa: ['SV', 'M'], languages: ['en', 'es'], setIds: ['sv03.5', 'SV2a'] });
    expect(() => loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'tcgdex', TEZG_TCGDEX_LANGUAGES: 'en,fr' })).toThrow(/TEZG_TCGDEX_LANGUAGES/);
    expect(() => loadConfig({ ...valid, TEZG_CATALOG_SOURCE: 'tcgdex', TEZG_CATALOG_SETS: 'sv03.5;drop' })).toThrow(/TEZG_CATALOG_SETS/);
  });

  it('reads the production storage, scanner and email adapters, each all-or-nothing (decision log Impl-2 #52)', () => {
    const r2 = {
      TEZG_STORAGE: 's3', S3_ENDPOINT: 'https://acct.r2.cloudflarestorage.com', S3_BUCKET: 'tezg-prod',
      S3_ACCESS_KEY_ID: 'id', S3_SECRET_ACCESS_KEY: 'secret',
    };
    const config = loadConfig({ ...valid, ...r2, TEZG_SCANNER: 'clamav', CLAMAV_HOST: 'clamav', RESEND_API_KEY: 're_x', EMAIL_FROM: 'TEZG <no-responder@tezg.co>' });
    expect(config.storage).toEqual({ kind: 's3', endpoint: r2.S3_ENDPOINT, bucket: 'tezg-prod', region: 'auto', accessKeyId: 'id', secretAccessKey: 'secret' });
    expect(config.scanner).toEqual({ kind: 'clamav', host: 'clamav', port: 3310 });
    expect(config.email).toEqual({ kind: 'resend', apiKey: 're_x', from: 'TEZG <no-responder@tezg.co>' });
    expect(loadConfig({ ...valid, TEZG_SCANNER: 'clamav', CLAMAV_HOST: 'scan', CLAMAV_PORT: '3311' }).scanner).toEqual({ kind: 'clamav', host: 'scan', port: 3311 });
    // Impl-2 #58: the in-process sanitizer needs nothing else; clamd needs its host, and a host alone selects nothing.
    expect(loadConfig({ ...valid, TEZG_SCANNER: 'sanitize' }).scanner).toEqual({ kind: 'sanitize' });
    expect(loadConfig({ ...valid, CLAMAV_HOST: 'scan' }).scanner).toBeNull();
    expect(() => loadConfig({ ...valid, TEZG_SCANNER: 'clamav' })).toThrow(/CLAMAV_HOST: is required with TEZG_SCANNER=clamav/);
    expect(() => loadConfig({ ...valid, TEZG_SCANNER: 'virustotal' })).toThrow(/TEZG_SCANNER/);
    expect(() => loadConfig({ ...valid, ...r2, S3_SECRET_ACCESS_KEY: '' })).toThrow(/S3_SECRET_ACCESS_KEY: is required with TEZG_STORAGE=s3/);
    expect(() => loadConfig({ ...valid, ...r2, S3_BUCKET: 'Bad_Bucket' })).toThrow(/S3_BUCKET/);
    // Impl-2 #71: Backblaze B2 signs with the region its endpoint names; S3_REGION, when set, still wins.
    const b2 = { ...r2, S3_ENDPOINT: 'https://s3.us-east-005.backblazeb2.com' };
    expect(loadConfig({ ...valid, ...b2 }).storage?.region).toBe('us-east-005');
    expect(loadConfig({ ...valid, ...b2, S3_REGION: 'eu-central-003' }).storage?.region).toBe('eu-central-003');
    expect(() => loadConfig({ ...valid, RESEND_API_KEY: 're_x' })).toThrow(/EMAIL_FROM: is required with RESEND_API_KEY/);
    // Impl-2 #70: Brevo sends from one verified address; one sender at a time, and EMAIL_FROM must name an address.
    expect(loadConfig({ ...valid, BREVO_API_KEY: 'xkeysib-x', EMAIL_FROM: 'TEZG <tezg.app@example.com>' }).email)
      .toEqual({ kind: 'brevo', apiKey: 'xkeysib-x', from: 'TEZG <tezg.app@example.com>' });
    expect(loadConfig({ ...valid, BREVO_API_KEY: 'xkeysib-x', EMAIL_FROM: 'tezg.app@example.com' }).email?.kind).toBe('brevo');
    expect(() => loadConfig({ ...valid, BREVO_API_KEY: 'xkeysib-x' })).toThrow(/EMAIL_FROM: is required with BREVO_API_KEY/);
    expect(() => loadConfig({ ...valid, BREVO_API_KEY: 'xkeysib-x', RESEND_API_KEY: 're_x', EMAIL_FROM: 'a@b.co' })).toThrow(/BREVO_API_KEY: cannot be set with RESEND_API_KEY/);
    expect(() => loadConfig({ ...valid, BREVO_API_KEY: 'xkeysib-x', EMAIL_FROM: 'TEZG' })).toThrow(/EMAIL_FROM/);
    expect(() => loadConfig({ ...valid, TEZG_SCANNER: 'clamav', CLAMAV_HOST: 'scan', CLAMAV_PORT: '70000' })).toThrow(/CLAMAV_PORT/);
  });

  it('names every missing or malformed variable in one error', () => {
    const bad = { DATABASE_URL: 'mysql://db/tezg', BETTER_AUTH_SECRET: 'short', IP_HMAC_KEY: 'short', JOBS_SECRET: 'short' };
    expect(() => loadConfig(bad)).toThrow(/Invalid configuration[\s\S]*DATABASE_URL[\s\S]*BETTER_AUTH_SECRET[\s\S]*BETTER_AUTH_URL[\s\S]*IP_HMAC_KEY[\s\S]*JOBS_SECRET/);
  });

  it('accepts the postgres:// scheme as well as postgresql://', () => {
    expect(loadConfig({ ...valid, DATABASE_URL: 'postgres://u:p@db:5432/x' }).databaseUrl).toBe('postgres://u:p@db:5432/x');
  });

  it('counts IP_HMAC_KEY in bytes, not characters', () => {
    expect(() => loadConfig({ ...valid, IP_HMAC_KEY: 'ñ'.repeat(15) })).toThrow(/IP_HMAC_KEY/);
    expect(loadConfig({ ...valid, IP_HMAC_KEY: 'ñ'.repeat(16) }).ipHmacKey).toBe('ñ'.repeat(16));
  });

  // The runtime pool's size (decision log Impl-2 #38): 2 when unset, the minimum a job run needs; 2 to 50 when set.
  describe('TEZG_PG_POOL_MAX', () => {
    const poolMax = (value: string | undefined) => loadConfig({ ...valid, TEZG_PG_POOL_MAX: value }).pgPoolMax;

    it('defaults to 2, the minimum, when unset', () => {
      expect([poolMax(undefined), PG_POOL_MAX]).toEqual([2, { default: 2, min: 2, max: 50 }]);
    });

    it('accepts every whole number from the minimum 2 to the maximum 50', () => {
      expect([poolMax('2'), poolMax('10'), poolMax('50')]).toEqual([2, 10, 50]);
    });

    it.each([['1', 'below the minimum'], ['0', 'zero'], ['51', 'above the maximum'], ['', 'empty'], ['ten', 'not a number'], ['2.5', 'a fraction'], ['-3', 'negative'], [' 10', 'padded']])(
      'stops the app with the variable named when it is %j (%s)',
      (value) => {
        expect(() => poolMax(value)).toThrow(/Invalid configuration[\s\S]*TEZG_PG_POOL_MAX/);
      },
    );
  });
});
