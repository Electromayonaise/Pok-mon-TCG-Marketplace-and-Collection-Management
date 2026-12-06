// Decision log Impl-2 #68. CatServiceV2 keeps the free database small: a reference price is stored when it changes and a
// repeat confirms the stored row (`confirmedAt`), freshness is measured from that confirmation, a completed run thins
// the prices older than 30 days to the chart's resolution, and fetchTrm fills the last 90 days' TRM gaps from the source.
import { describe, expect, it } from 'vitest';
import { at, catalogEntry, DAY, feedRun, fxRate, HOUR, id, observation, rows } from '../../../../test-support/solu2/fixtures.js';
import { FixtureFxRangeSource } from '../../../../test-support/simulated/index.js';
import { useCatSuite } from '../../../../test-support/suites/cat.js';
import { copFromUsd } from '../domain/cat.js';

const { db, setup, card, feedOf, given, continueRun } = useCatSuite();

const entryOf = async (externalKey: string) =>
  (await db.query<{ id: string }>(`SELECT id FROM "CatalogEntry" WHERE "externalKey" = $1`, [externalKey]))[0]!.id;
const pricesOf = (entryId: string) =>
  db.query<{ observedAt: string; confirmedAt: string | null; usdCents: string; cop: string }>(
    `SELECT to_json("observedAt")#>>'{}' AS "observedAt", to_json("confirmedAt")#>>'{}' AS "confirmedAt", "usdCents"::text, cop::text
       FROM "ReferencePriceObservation" WHERE "catalogEntryId" = $1 ORDER BY "observedAt"`, [entryId]);
const iso = (t: string | null) => (t === null ? null : new Date(t).toISOString());

describe('CatServiceV2 — a price is stored when it changes (decision log Impl-2 #68)', () => {
  /** Run 1 reads three cards; run 2 reads them again an hour before now. */
  async function twoRuns() {
    await given();
    await fxRate(db, { id: id('fx0'), copPerUsdCentavos: 398_000, validFrom: '2026-09-10', validTo: '2026-09-19' });
    await fxRate(db, { id: id('fx1'), copPerUsdCentavos: 400_000, validFrom: '2026-09-20', validTo: '2026-09-28' });
    await fxRate(db, { id: id('fx2'), copPerUsdCentavos: 403_000, validFrom: '2026-09-29', validTo: '2026-10-01' });
    await continueRun(setup(feedOf([
      card(1, { usdCents: 1000, observedAt: at(-3 * DAY) }),
      card(2, { usdCents: 1000, observedAt: at(-3 * DAY) }),
      card(3, { usdCents: 1000, observedAt: at(-15 * DAY) }),
    ])).cat);
    await feedRun(db, id('run2'), { status: 'Running', startedAt: at(-HOUR) });
    const { cat } = setup(feedOf([
      card(1, { usdCents: 1000, observedAt: at(-HOUR) }),
      card(2, { usdCents: 1100, observedAt: at(-HOUR) }),
      card(3, { usdCents: 1000, observedAt: at(-HOUR) }),
    ]));
    expect(await cat.continueFeedRun({ actorId: id('admin'), runId: id('run2') })).toMatchObject({ done: true, status: 'Completed' });
    return { cat, pika: await entryOf('sv1-1'), changed: await entryOf('sv1-2'), drifted: await entryOf('sv1-3') };
  }

  it('a repeat moves the stored row\'s confirmation; a changed price, or a COP drift of 1 % or more, is a new row', async () => {
    const { pika, changed, drifted } = await twoRuns();
    // 40 000 → 40 300 COP is a 0.75 % drift at the same US cents: the same price, confirmed an hour ago.
    expect((await pricesOf(pika)).map((p) => [iso(p.observedAt), iso(p.confirmedAt), p.cop])).toEqual([[at(-3 * DAY), at(-HOUR), String(copFromUsd(1000, 400_000))]]);
    expect((await pricesOf(changed)).map((p) => p.usdCents)).toEqual(['1000', '1100']);
    // 39 800 → 40 300 COP is 1.26 %: kept as a new row, so the COP figure never lags the TRM by 1 % or more.
    expect((await pricesOf(drifted)).map((p) => [p.cop, p.confirmedAt])).toEqual([[String(copFromUsd(1000, 398_000)), null], [String(copFromUsd(1000, 403_000)), null]]);
    expect(await rows(db, 'audit_events', `action = 'catalog.feedBatch.applied' AND "aggregateId" = '${id('run2')}'`)).toMatchObject([{ data: { pricesStored: 2, pricesConfirmed: 1 } }]);
  });

  it('freshness reads the confirmation: a price first seen three days ago and repeated an hour ago is fresh', async () => {
    const { cat, pika } = await twoRuns();
    const { items } = await cat.getPriceProvenance({ catalogEntryIds: [pika], period: 7 });
    expect(items[0]).toMatchObject({ freshness: 'fresh', lastTransactionReference: { observedAt: at(-3 * DAY), confirmedAt: at(-HOUR) } });
    const asOf = async (t: string) => (await cat.getReferencePricesAsOf({ catalogEntryIds: [pika], asOf: t })).prices[0]!;
    expect(await asOf(at(0))).toMatchObject({ stale: false, price: { confirmedAt: at(-HOUR) } });
    // Read as of a day before the repeat, the confirmation counts only up to that day: still fresh, not from the future.
    expect((await asOf(at(-2 * DAY))).stale).toBe(false);
    expect((await asOf(at(2 * DAY))).stale).toBe(true);
  });
});

describe('CatServiceV2 — a completed run thins old prices to the chart\'s resolution (decision log Impl-2 #68)', () => {
  // The clock reads 2026-10-01T15:00Z: daily from 2026-09-01T15:00Z, weekly from 2026-07-03T15:00Z, monthly before.
  it('keeps the first price, the last of each month, and the last of each week (of each month where a week spans two)', async () => {
    await given();
    const pika = await catalogEntry(db, id('pika'));
    const price = (n: number, observedAt: string, confirmedAt?: string) =>
      observation(db, { id: id(`o${n}`), catalogEntryId: pika, cop: 40_000 + n, observedAt, runId: id('run1'), ...(confirmedAt ? { confirmedAt } : {}) });
    await price(1, '2026-06-10T15:00:00.000Z'); // the first price: kept
    await price(2, '2026-06-20T15:00:00.000Z', '2026-06-22T15:00:00.000Z'); // dropped: its confirmation moves to 1
    await price(3, '2026-06-25T15:00:00.000Z'); // June's last: kept
    await price(4, '2026-08-26T15:00:00.000Z'); // Wednesday, not its week's last: dropped, confirmation moves to 3
    await price(5, '2026-08-28T15:00:00.000Z'); // the week of 24 August's last: kept
    await price(6, '2026-08-31T15:00:00.000Z'); // Monday 31 August: the week's last in August, kept
    await price(7, '2026-09-01T10:00:00.000Z'); // the same week in September (05:00 in Bogotá), before the daily window: kept
    await price(8, '2026-09-15T15:00:00.000Z'); // in the daily window: kept
    await observation(db, { id: id('cm1'), catalogEntryId: pika, cop: 50_000, observedAt: '2026-06-15T15:00:00.000Z', runId: id('run1'), source: 'cardmarket' });

    expect(await continueRun(setup().cat)).toMatchObject({ done: true, status: 'Completed' });

    const kept = await db.query<{ id: string; confirmedAt: string | null }>(
      `SELECT id, to_json("confirmedAt")#>>'{}' AS "confirmedAt" FROM "ReferencePriceObservation" ORDER BY "observedAt"`);
    expect(kept.map((r) => [r.id, iso(r.confirmedAt)])).toEqual([
      [id('o1'), '2026-06-22T15:00:00.000Z'], [id('cm1'), null], [id('o3'), '2026-08-26T15:00:00.000Z'],
      [id('o5'), null], [id('o6'), null], [id('o7'), null], [id('o8'), null],
    ]);
    expect(await rows(db, 'audit_events', `action = 'catalog.referencePrices.pruned'`)).toMatchObject([
      { aggregateId: id('run1'), data: { deleted: 2, extended: 2, dailyUntil: '2026-09-01T15:00:00.000Z', weeklyUntil: '2026-07-03T15:00:00.000Z' } },
    ]);
  });

  it('a second run over the same prices deletes nothing more', async () => {
    await given();
    const pika = await catalogEntry(db, id('pika'));
    for (const [n, t] of [[1, '2026-06-10'], [2, '2026-06-20'], [3, '2026-06-25']] as const) {
      await observation(db, { id: id(`o${n}`), catalogEntryId: pika, cop: 40_000, observedAt: `${t}T15:00:00.000Z`, runId: id('run1') });
    }
    await continueRun(setup().cat);
    await feedRun(db, id('run2'), { status: 'Running', startedAt: at(-HOUR) });
    await setup().cat.continueFeedRun({ actorId: id('admin'), runId: id('run2') });
    expect((await rows(db, 'audit_events', `action = 'catalog.referencePrices.pruned'`)).map((r) => (r as { data: { deleted: number } }).data.deleted)).toEqual([1, 0]);
    expect(await rows(db, 'ReferencePriceObservation')).toHaveLength(2);
  });
});

describe('CatServiceV2.fetchTrm — the last 90 days\' gaps (decision log Impl-2 #68)', () => {
  // Today is 2026-10-01 in Bogotá; the 90 days start on 2026-07-04.
  const rate = (validFrom: string, valor = '4000', validTo = validFrom) => ({ valor, validFrom, validTo });
  const storedRates = () => db.query<{ f: string; c: string }>(`SELECT "validFrom"::text AS f, "copPerUsdCentavos"::text AS c FROM "FxRate" ORDER BY "validFrom"`);

  it('stores the days no stored rate covers, skips the ones it already holds, and audits the fill once', async () => {
    await fxRate(db, { id: id('fx29'), copPerUsdCentavos: 400_000, validFrom: '2026-09-29' });
    const fx = new FixtureFxRangeSource([rate('2026-07-01', '3900', '2026-07-03'), rate('2026-09-28'), rate('2026-09-29'), rate('2026-09-30'), rate('2026-10-01', '4100')]);
    expect((await setup(undefined, fx).cat.fetchTrm({ trigger: 'daily-morning' })).outcome).toBe('stored');
    expect(fx.rangeCalls).toEqual(['2026-07-04']);
    expect(await storedRates()).toEqual([{ f: '2026-09-28', c: '400000' }, { f: '2026-09-29', c: '400000' }, { f: '2026-09-30', c: '400000' }, { f: '2026-10-01', c: '410000' }]);
    expect(await rows(db, 'audit_events', `action = 'catalog.fxRate.backfilled'`)).toMatchObject([
      { aggregateId: '2026-10-01', data: { from: '2026-07-04', to: '2026-10-01', delivered: 4, stored: 2, mismatches: 0, trigger: 'daily-morning' } },
    ]);
  });

  it('a range value that differs from a stored day keeps the stored row and is audited as a backfill mismatch', async () => {
    await fxRate(db, { id: id('fx20'), copPerUsdCentavos: 400_000, validFrom: '2026-09-20' });
    const fx = new FixtureFxRangeSource([rate('2026-09-20'), rate('2026-10-01', '4100')]);
    fx.fault = 'mismatch';
    expect((await setup(undefined, fx).cat.fetchTrm({ trigger: 'admin' })).outcome).toBe('stored');
    expect(await storedRates()).toEqual([{ f: '2026-09-20', c: '400000' }, { f: '2026-10-01', c: '410100' }]);
    expect(await rows(db, 'audit_events', `action = 'catalog.fxRate.sourceMismatch'`)).toMatchObject([{ aggregateId: id('fx20'), data: { copPerUsdCentavos: 400_100, backfill: true } }]);
    expect(await rows(db, 'audit_events', `action = 'catalog.fxRate.backfilled'`)).toMatchObject([{ data: { stored: 0, mismatches: 1 } }]);
  });

  it('a tick fills only when it stored today\'s rate; covered days and a failed range read cost nothing', async () => {
    const fx = new FixtureFxRangeSource([rate('2026-09-30'), rate('2026-10-01')]);
    const { cat } = setup(undefined, fx);
    fx.rangeFault = 'down';
    expect((await cat.fetchTrm({ trigger: 'tick' })).outcome).toBe('stored');
    expect(fx.rangeCalls).toEqual(['2026-07-04']);
    expect(await rows(db, 'audit_events', `action = 'catalog.fxRate.backfilled'`)).toEqual([]);
    // The range read is best effort: it never counts against today's source breaker.
    expect(await db.query(`SELECT state, "consecutiveFailures" FROM "FxSourceBreaker"`)).toEqual([{ state: 'closed', consecutiveFailures: 0 }]);
    fx.rangeFault = 'none';
    expect((await cat.fetchTrm({ trigger: 'tick' })).outcome).toBe('alreadyCovered');
    expect(fx.rangeCalls).toHaveLength(1);
    await db.query(`DELETE FROM "FxRate"`);
    await fxRate(db, { id: id('fxall'), copPerUsdCentavos: 400_000, validFrom: '2026-07-04', validTo: '2026-10-01' });
    expect((await cat.fetchTrm({ trigger: 'daily-morning' })).outcome).toBe('alreadyCovered');
    expect(fx.rangeCalls).toHaveLength(1);
  });
});
