// The pure CAT core: ADD-§8.1 row validation (rules 1–5), the number sort key, the ADD-§2.1 USD →
// COP conversion, the Bogotá date, the CAT-2 attribute diff and the runs cursor; the ADD-§2.2
// change percentage, the FR-CAT-7 staleness boundary and the ADD-§6 TRM parse.
import { describe, expect, it } from 'vitest';
import { bogotaDate, changePercent, confirmedAsOf, copFromUsd, isStale, repeatsPrice, observedAtOf, parseTrm, parseUsdPerEur, usdFromEur, decodeQuarantineCursor, decodeRunCursor, encodeQuarantineCursor, diffAttributes, encodeRunCursor, numberSort, validateRow, type RawFeedRow } from './domain/cat.js';

const NOW = '2026-10-01T15:00:00.000Z';
const row = (o: RawFeedRow = {}): RawFeedRow => ({ externalKey: 'sv1-025', setCode: 'SV1', number: '025', name: 'Pikachu', kind: 'card', eraCode: 'SV', ...o });
const check = (raw: RawFeedRow, rate: number | null = 400_000) => validateRow(raw, { knownSetCodes: new Set(['SV1']), now: NOW, copPerUsdCentavos: () => rate });

describe('validateRow (ADD-§8.1)', () => {
  it('accepts a complete row, with no price, and fills the optional fields with null', () => {
    expect(check(row())).toEqual({ ok: true, price: null, row: expect.objectContaining({ externalKey: 'sv1-025', pokemon: null, imageUrl: null }) });
  });

  it.each([
    ['MissingRequiredField', row({ name: '' })],
    ['MissingRequiredField', row({ kind: 'booster' })],
    ['UnknownSet', row({ setCode: 'XX9' })],
    ['BadNumberFormat', row({ number: 'twenty' })],
    ['InvalidPrice', row({ usdCents: -150 })],
    ['InvalidPrice', row({ usdCents: 12.5 })],
    ['InvalidPrice', row({ cop: '9.000' })],
    ['InvalidPrice', row({ cop: 9000, observedAt: 'ayer' })],
    ['CurrencyPairInconsistent', row({ usdCents: 1000, cop: 90_000 })],
    ['MissingRequiredField', row({ name: 'x'.repeat(201) })],
    ['BadNumberFormat', row({ number: '1234567890' })],
    ['InvalidPrice', row({ cop: 9000, observedAt: '10/01/2026' })],
    ['InvalidPrice', row({ cop: 9000, observedAt: '2026-10-01 10:00' })],
    ['InvalidPrice', row({ cop: 9000, observedAt: '2026-10-01T15:00:00.001Z' })],
  ] as const)('refuses %s', (reason, raw) => {
    expect(check(raw)).toEqual({ ok: false, reason });
  });

  it('trims every value and counts a 200-character name, in code points, as valid', () => {
    expect(check(row({ externalKey: ' sv1-025 ', setCode: ' SV1', name: `${'é'.repeat(200)} ` }))).toMatchObject({ ok: true, row: { externalKey: 'sv1-025', setCode: 'SV1', name: 'é'.repeat(200) } });
  });

  it('accepts the numbering patterns of rule 3', () => {
    for (const number of ['025', '025/165', 'TG05', 'SWSH001', '12a']) expect(check(row({ number })).ok).toBe(true);
  });

  it('accepts a currency pair within ±1 peso, and keeps an unverifiable pair when no TRM is stored', () => {
    expect(check(row({ usdCents: 1000, cop: 40_001 }))).toMatchObject({ ok: true, price: { usdCents: 1000, cop: 40_001, observedAt: NOW } });
    expect(check(row({ usdCents: 1000, cop: 90_000 }), null).ok).toBe(true);
  });

  it("uses the row's own observedAt, normalized to ISO", () => {
    expect(check(row({ cop: 9000, observedAt: '2026-09-30T10:00:00Z' }))).toMatchObject({ price: { observedAt: '2026-09-30T10:00:00.000Z' } });
  });
});

describe('a euro price (decision log Impl-2 #54)', () => {
  it('rides beside the dollar price, with its own instant and source', () => {
    expect(check(row({ usdCents: 1000, eurCents: 850, eurObservedAt: '2026-09-30T00:00:00Z', eurPriceSource: 'cardmarket' }))).toMatchObject({
      ok: true, price: { usdCents: 1000 }, eurPrice: { eurCents: 850, observedAt: '2026-09-30T00:00:00.000Z', source: 'cardmarket' },
    });
    expect(check(row({ eurCents: 850, eurPriceSource: 'cardmarket' }))).toMatchObject({ ok: true, price: null, eurPrice: { observedAt: NOW } });
    expect(check(row())).not.toHaveProperty('eurPrice');
  });

  it.each([
    row({ eurCents: -1, eurPriceSource: 'cardmarket' }),
    row({ eurCents: 850 }),
    row({ eurCents: 850, eurPriceSource: 'Card Market' }),
    row({ eurCents: 850, eurPriceSource: 'cardmarket', eurObservedAt: '2026-10-02T00:00:00Z' }),
  ])('refuses an invalid one as InvalidPrice', (raw) => {
    expect(check(raw)).toEqual({ ok: false, reason: 'InvalidPrice' });
  });

  it('parses an ECB rate in millionths and converts euro cents to dollar cents, rounding once', () => {
    expect([parseUsdPerEur('1.0801'), parseUsdPerEur('1.08015'), parseUsdPerEur('1.08012345'), parseUsdPerEur('1.08012355')]).toEqual([1_080_100, 1_080_150, 1_080_123, 1_080_124]);
    for (const rate of ['', '0', '-1.08', '1,08', 'n/a']) expect(parseUsdPerEur(rate)).toBeNull();
    expect([usdFromEur(850, 1_080_100), usdFromEur(1000, 1_080_500), usdFromEur(0, 1_080_100)]).toEqual([918, 1081, 0]);
  });
});

describe('copFromUsd (ADD-§2.1)', () => {
  it('USD 12.34 at TRM 4,012.37 is COP 49,513', () => {
    expect(copFromUsd(1234, 401_237)).toBe(49_513);
  });
});

describe('numberSort, bogotaDate, diffAttributes', () => {
  it('reads the first run of digits', () => {
    expect([numberSort('025/165'), numberSort('TG05'), numberSort('SWSH001'), numberSort('promo')]).toEqual([25, 5, 1, 0]);
  });

  it('dates an instant in Bogotá (UTC−5)', () => {
    expect([bogotaDate('2026-10-01T04:59:59.000Z'), bogotaDate('2026-10-01T05:00:00.000Z')]).toEqual(['2026-09-30', '2026-10-01']);
  });

  it('names only the ten updatable attributes that differ', () => {
    expect(diffAttributes({ name: 'Pikachu', artist: null, kind: 'card' }, { name: 'Pikachu ex', artist: undefined, kind: 'sealedProduct' })).toEqual(['name']);
  });
});

describe('the runs cursor', () => {
  it('round-trips and refuses a foreign or malformed cursor', () => {
    const key = { startedAt: NOW, id: 'r00000000000000000000001' };
    expect(decodeRunCursor(encodeRunCursor(key))).toEqual(key);
    expect(decodeRunCursor(Buffer.from(JSON.stringify(['queue', NOW, key.id])).toString('base64url'))).toBeNull();
    expect(decodeRunCursor('not-a-cursor')).toBeNull();
  });
});

describe('the quarantine cursor', () => {
  it('round-trips and carries its run', () => {
    const key = { runId: 'r00000000000000000000001', reasonCode: null, rowNumber: 50 };
    expect(decodeQuarantineCursor(encodeQuarantineCursor(key))).toEqual(key);
    expect(decodeQuarantineCursor(encodeQuarantineCursor({ ...key, reasonCode: 'KindChanged' }))).toEqual({ ...key, reasonCode: 'KindChanged' });
    expect(decodeQuarantineCursor(encodeRunCursor({ startedAt: NOW, id: key.runId }))).toBeNull();
  });
});

describe('changePercent (ADD-§2.2)', () => {
  it.each([[40_000, 45_000, 1250], [30_000, 29_999, 0], [3, 4, 3333], [3, 2, -3333], [8, 7, -1250], [0, 5, null], [null, 5, null]] as const)(
    'base %s, now %s → %s hundredths', (base, now, expected) => {
      expect(changePercent(base, now)).toBe(expected);
    });

  it('rounds half away from zero on both signs', () => {
    expect([changePercent(20_000, 20_001), changePercent(20_000, 19_999), changePercent(200_000, 200_001)]).toEqual([1, -1, 0]);
  });
});

describe('isStale (FR-CAT-7)', () => {
  it('is stale strictly past 36 h', () => {
    expect(isStale('2026-09-30T03:00:00.000Z', NOW, 36)).toBe(false);
    expect(isStale('2026-09-30T02:59:59.999Z', NOW, 36)).toBe(true);
  });
});

describe('parseTrm (ADD-§6)', () => {
  it.each([['4012.37', 401_237], ['4012.3', 401_230], ['4012', 401_200], ['4012.375', 401_238], ['4012.374', 401_237], [' 4123.37 ', 412_337]] as const)(
    '%s is %i centavos', (valor, centavos) => {
      expect(parseTrm(valor)).toBe(centavos);
    });

  it('refuses anything that is not a positive decimal', () => {
    for (const valor of ['', '4.012,37', '-4012', '0', 'abc', '4012.']) expect(parseTrm(valor)).toBeNull();
  });
});

describe('observedAtOf (AD-CAT-2 rule 1)', () => {
  it('a row with no instant is observed now; a past instant is kept, normalized to UTC milliseconds', () => {
    expect(observedAtOf(row(), NOW)).toBe(NOW);
    expect(observedAtOf(row({ observedAt: '' }), NOW)).toBe(NOW);
    expect(observedAtOf(row({ observedAt: '2026-09-30T10:00:00Z' }), NOW)).toBe('2026-09-30T10:00:00.000Z');
    expect(observedAtOf(row({ observedAt: NOW }), NOW)).toBe(NOW);
  });

  it('an instant in the future or that is not an ISO instant is no observation (null), never a guessed date', () => {
    expect([observedAtOf(row({ observedAt: '2026-10-01T15:00:00.001Z' }), NOW), observedAtOf(row({ observedAt: 'ayer' }), NOW), observedAtOf(row({ observedAt: '2026-09-30' }), NOW)])
      .toEqual([null, null, null]);
  });
});

describe('repeatsPrice and confirmedAsOf (decision log Impl-2 #68)', () => {
  const stored = { observedAt: '2026-09-28T15:00:00.000Z', usdCents: 1000, cop: 40_000, eurCents: null, copDerivation: 'fxDerived' as const };
  const later = { ...stored, observedAt: '2026-09-29T15:00:00.000Z' };

  it('a newer reading of the same US cents repeats while its COP moved under 1 %', () => {
    expect(repeatsPrice(stored, { ...later, cop: 40_399 })).toBe(true);
    expect(repeatsPrice(stored, { ...later, cop: 39_601 })).toBe(true);
    expect(repeatsPrice(stored, { ...later, cop: 40_400 })).toBe(false);
    expect(repeatsPrice(stored, { ...later, usdCents: 1001 })).toBe(false);
  });

  it('a reading no newer than the stored one, or of another derivation, never repeats', () => {
    expect(repeatsPrice(stored, { ...stored })).toBe(false);
    expect(repeatsPrice(stored, { ...later, observedAt: '2026-09-27T15:00:00.000Z' })).toBe(false);
    expect(repeatsPrice(stored, { ...later, copDerivation: 'sourceNative' })).toBe(false);
  });

  it('a euro price compares its euros, not the US cents the ECB rate makes; a COP-native price compares its COP exactly', () => {
    const eur = { ...stored, eurCents: 900, usdCents: 975 };
    expect(repeatsPrice(eur, { ...later, eurCents: 900, usdCents: 980, cop: 40_100 })).toBe(true);
    expect(repeatsPrice(eur, { ...later, eurCents: 901, usdCents: 975 })).toBe(false);
    expect(repeatsPrice(eur, { ...later, eurCents: null, usdCents: 975 })).toBe(false);
    const native = { ...stored, usdCents: null, copDerivation: 'sourceNative' as const };
    expect(repeatsPrice(native, { ...later, usdCents: null, copDerivation: 'sourceNative' })).toBe(true);
    expect(repeatsPrice(native, { ...later, usdCents: null, copDerivation: 'sourceNative', cop: 40_001 })).toBe(false);
  });

  it('confirmedAsOf reads the confirmation, else the observation, never past the instant asked about', () => {
    expect(confirmedAsOf({ observedAt: stored.observedAt }, NOW)).toBe(stored.observedAt);
    expect(confirmedAsOf({ observedAt: stored.observedAt, confirmedAt: null }, NOW)).toBe(stored.observedAt);
    expect(confirmedAsOf({ observedAt: stored.observedAt, confirmedAt: '2026-09-30T15:00:00.000Z' }, NOW)).toBe('2026-09-30T15:00:00.000Z');
    expect(confirmedAsOf({ observedAt: stored.observedAt, confirmedAt: '2026-10-02T15:00:00.000Z' }, NOW)).toBe(NOW);
  });
});
