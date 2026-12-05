// Decision log Impl-2 #54. CatServiceV2's euro prices: a Cardmarket price converted EUR → USD at the ECB rate of its
// date (else the latest earlier one), then USD → COP at the TRM, both rates kept, deferred without either; the headline
// price that prefers a direct USD observation. refreshCatalog (CAT-1.refresh): the scheduler's daily load as the system
// actor, a run started once a Bogotá day, retried after a failure up to three attempts, continued while live, busy while
// another caller holds the lease, and the ECB's rates stored before a run starts. upsert keeps a stored image.
import { describe, expect, it } from 'vitest';
import type { EurRateSource } from '../../../shared-kernel/external.js';
import { at, feedRun, fxRate, HOUR, id, ins, rows } from '../../../../test-support/solu2/fixtures.js';
import { FixtureFxRateSource } from '../../../../test-support/simulated/index.js';
import { useCatSuite } from '../../../../test-support/suites/cat.js';
import type { ValidFeedRow } from '../dto/cat.v2.dto.js';
import { copFromUsd, usdFromEur } from '../domain/cat.js';
import { CatServiceV2 } from './cat.v2.js';
import { wiring } from '../../../../test-support/solu2/fixtures.js';
import type { CatalogFeedSource } from '../../../shared-kernel/external.js';

const { db, setup, card, feedOf, given, continueRun } = useCatSuite();

const eurRate = (rateDate: string, usdPerEurMicros: number) =>
  ins(db, 'EurUsdRate', { rateDate, usdPerEurMicros, source: 'fixture', fetchedAt: at(-HOUR) }, 'created');
const ecb = (rates: { rateDate: string; usdPerEur: string }[]): EurRateSource => ({ getRecentRates: async () => ({ sourceName: 'ecb-fixture', rates }) });
const ecbDown: EurRateSource = { getRecentRates: async () => { throw Object.assign(new Error('down'), { code: 'EurRateSourceUnavailable' }); } };

function withEur(feed: CatalogFeedSource, eurFx: EurRateSource | undefined) {
  const w = wiring(db);
  return { w, cat: new CatServiceV2({ ...w, feed, fx: new FixtureFxRateSource([]), ...(eurFx ? { eurFx } : {}) }) };
}

describe('CatServiceV2 — a euro price (decision log Impl-2 #54)', () => {
  it('converts at the ECB rate of its date or the latest earlier one, then the TRM, keeps both rates, and defers without either', async () => {
    await given();
    await fxRate(db, { id: id('fx1'), copPerUsdCentavos: 401_237, validFrom: '2026-09-30' });
    await fxRate(db, { id: id('fx2'), copPerUsdCentavos: 402_000, validFrom: '2026-10-01' });
    await eurRate('2026-09-29', 1_080_100);
    const eur = { eurPriceSource: 'cardmarket' };
    const feed = feedOf([
      card(1, { eurCents: 850, eurObservedAt: '2026-09-30T12:00:00Z', ...eur }),
      card(2, { usdCents: 1000, observedAt: at(-HOUR), eurCents: 900, eurObservedAt: at(-HOUR), ...eur }),
      card(3, { eurCents: 100, eurObservedAt: '2026-09-28T12:00:00Z', ...eur }),
    ]);
    expect(await continueRun(setup(feed).cat)).toEqual({ done: true, status: 'Completed', cursor: 3 });
    expect(await rows(db, 'FeedIngestionRun')).toMatchObject([{ created: 3, deferredNoFx: 1 }]);
    const stored = await db.query<{ externalKey: string; source: string; usdCents: string; cop: string; fxRateDate: string; eurCents: string | null; usdPerEurMicros: string | null; eurRateDate: string | null }>(
      `SELECT e."externalKey", o.source, o."usdCents"::text, o.cop::text, o."fxRateDate"::text, o."eurCents"::text, o."usdPerEurMicros"::text, o."eurRateDate"::text
         FROM "ReferencePriceObservation" o JOIN "CatalogEntry" e ON e.id = o."catalogEntryId" ORDER BY e."externalKey", o."eurCents" NULLS FIRST`);
    const usd1 = usdFromEur(850, 1_080_100);
    const usd2 = usdFromEur(900, 1_080_100);
    expect(stored).toEqual([
      { externalKey: 'sv1-1', source: 'cardmarket', usdCents: String(usd1), cop: String(copFromUsd(usd1, 401_237)), fxRateDate: '2026-09-30', eurCents: '850', usdPerEurMicros: '1080100', eurRateDate: '2026-09-29' },
      { externalKey: 'sv1-2', source: 'fixture-feed', usdCents: '1000', cop: String(copFromUsd(1000, 402_000)), fxRateDate: '2026-10-01', eurCents: null, usdPerEurMicros: null, eurRateDate: null },
      { externalKey: 'sv1-2', source: 'cardmarket', usdCents: String(usd2), cop: String(copFromUsd(usd2, 402_000)), fxRateDate: '2026-10-01', eurCents: '900', usdPerEurMicros: '1080100', eurRateDate: '2026-09-29' },
    ]);
    expect(usd1).toBe(918);
  });

  it('the headline price prefers the direct USD observation, and a euro-only entry reads its converted price', async () => {
    await given();
    await fxRate(db, { id: id('fx2'), copPerUsdCentavos: 400_000, validFrom: '2026-10-01' });
    await eurRate('2026-10-01', 1_100_000);
    const feed = feedOf([
      card(1, { usdCents: 1000, observedAt: at(-HOUR), eurCents: 2000, eurObservedAt: at(-HOUR), eurPriceSource: 'cardmarket' }),
      card(2, { eurCents: 2000, eurObservedAt: at(-HOUR), eurPriceSource: 'cardmarket' }),
    ]);
    const { cat, w } = setup(feed);
    await continueRun(cat);
    const entries = await db.query<{ id: string; externalKey: string }>(`SELECT id, "externalKey" FROM "CatalogEntry" ORDER BY "externalKey"`);
    const latest = await db.transactions.run((tx) => w.repo.latestObservations(tx, entries.map((e) => e.id), at(1)));
    expect(entries.map((e) => latest.get(e.id)?.usdCents)).toEqual([1000, 2200]);
  });
});

describe('CatServiceV2.upsertCatalogEntry — the image (decision log Impl-2 #54)', () => {
  const valid = (o: Partial<ValidFeedRow> = {}): ValidFeedRow => ({
    externalKey: 'sv1-025', setCode: 'SV1', number: '025', name: 'Pikachu', kind: 'card', eraCode: 'SV', pokemon: 'Pikachu', colour: null, style: null, artist: null, imageUrl: null, ...o,
  });

  it('a row without an image keeps the stored one; a row with another image replaces it', async () => {
    await given();
    const { cat } = setup();
    await db.transactions.run((tx) => cat.upsertCatalogEntry(tx, { row: valid({ imageUrl: 'https://img/a.webp' }), runId: id('run1'), rowNumber: 1 }));
    expect(await db.transactions.run((tx) => cat.upsertCatalogEntry(tx, { row: valid(), runId: id('run1'), rowNumber: 1 }))).toMatchObject({ outcome: 'unchanged' });
    expect(await rows(db, 'CatalogEntry')).toMatchObject([{ imageUrl: 'https://img/a.webp' }]);
    await db.transactions.run((tx) => cat.upsertCatalogEntry(tx, { row: valid({ imageUrl: 'https://img/b.webp' }), runId: id('run1'), rowNumber: 1 }));
    expect(await rows(db, 'CatalogEntry')).toMatchObject([{ imageUrl: 'https://img/b.webp' }]);
  });
});

describe('CatServiceV2.refreshCatalog (CAT-1.refresh, decision log Impl-2 #54)', () => {
  const setUp = async () => {
    await given();
    await db.query(`DELETE FROM "FeedIngestionRun"`);
  };

  it('starts the day\'s run as the system actor after storing the ECB rates once each, then is idle for the rest of the day', async () => {
    await setUp();
    const rates = [{ rateDate: '2026-09-30', usdPerEur: '1.0801' }, { rateDate: '2026-09-29', usdPerEur: '1.07795' }, { rateDate: 'nonsense', usdPerEur: '1.1' }];
    const { cat } = withEur(feedOf([card(1), card(2)]), ecb(rates));
    expect(await cat.refreshCatalog({ trigger: 'daily-morning' })).toMatchObject({ action: 'started', status: 'Completed', cursor: 2, done: true, eurRatesStored: 2 });
    expect(await rows(db, 'EurUsdRate', 'TRUE ORDER BY "rateDate"')).toMatchObject([{ usdPerEurMicros: '1077950' }, { usdPerEurMicros: '1080100' }]);
    expect(await rows(db, 'audit_events', `action IN ('catalog.feedRun.started', 'catalog.feedBatch.applied')`)).toMatchObject([
      { actorId: null, actorKind: 'system' }, { actorId: null, actorKind: 'system' },
    ]);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toEqual({ action: 'idle', runId: expect.any(String), status: 'Completed', cursor: 2, done: true, eurRatesStored: null });
    expect(await rows(db, 'FeedIngestionRun')).toHaveLength(1);
  });

  it('retries after a failed run today, stops after three attempts, and starts again the next Bogotá day', async () => {
    await setUp();
    await feedRun(db, id('f1'), { status: 'Failed', startedAt: at(-HOUR) });
    const { w, cat } = withEur(feedOf([card(1)]), undefined);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'retried', status: 'Completed', eurRatesStored: null });
    await db.query(`DELETE FROM "FeedIngestionRun"`);
    for (const k of [1, 2, 3]) await feedRun(db, id(`f${k}`), { status: 'Failed', startedAt: at(-k * HOUR) });
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'idle', status: 'Failed', done: true });
    w.clock.advance(24 * HOUR);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'started', status: 'Completed' });
  });

  it('continues a live run, answers busy while another caller holds its lease, and an ECB failure only defers euros', async () => {
    await setUp();
    await feedRun(db, id('live'), { status: 'Running', startedAt: at(-HOUR) });
    const { cat } = withEur(feedOf([card(1)]), ecbDown);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toEqual({ action: 'continued', runId: id('live'), status: 'Completed', cursor: 1, done: true, eurRatesStored: null });

    await db.query(`DELETE FROM "FeedIngestionRun"`);
    await feedRun(db, id('held'), { status: 'Running', startedAt: at(-HOUR), leaseUntil: at(HOUR) });
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'busy', runId: id('held'), status: 'Running', done: false });

    await db.query(`DELETE FROM "FeedIngestionRun"`);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'started', status: 'Completed', eurRatesStored: null });
  });

  it('a source with nothing more yet hands the run back once instead of spinning for the budget', async () => {
    await setUp();
    let reads = 0;
    const empty: CatalogFeedSource = { openRun: async () => ({ sourceName: 'f', totalRows: 0 }), readRows: async () => { reads++; return { rows: [], done: false }; } };
    const { cat } = withEur(empty, undefined);
    expect(await cat.refreshCatalog({ trigger: 'tick' })).toMatchObject({ action: 'started', status: 'Running', cursor: 0, done: false });
    expect(reads).toBe(1);
  });
});
