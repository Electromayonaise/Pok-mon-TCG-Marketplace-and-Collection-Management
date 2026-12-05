// Decision log Impl-2 #56 and #57. CAT-1.twins: after a completed load, a Japanese entry without an image borrows its
// English twin's (the narrowest unique match by Pokémon, artist and name class, in the mapped set first, narrowed by
// rarity, never across regular, full-art and gold printings); its own image always wins, and an ambiguous match links nothing. The
// read says where the image came from. CAT-3 latestBySource and CAT-3.history: each source's latest price with both
// rates, and every source's series over 30, 90 or 365 days with the observation each source carries in.
import { describe, expect, it } from 'vitest';
import { codeOf } from '../../../../test-support/concurrency.js';
import { caught } from '../../../../test-support/errors.js';
import { at, catalogEntry, catalogSet, DAY, explainAssert, feedRun, fxRate, HOUR, id, ins, observation, rows } from '../../../../test-support/solu2/fixtures.js';
import { useCatSuite } from '../../../../test-support/suites/cat.js';

const { db, setup, feedOf, given, continueRun } = useCatSuite();

type Card = { setId: string; name: string; number: string; pokemon: string; artist: string; rarity?: string | null; image?: boolean; language?: 'en' | 'es' | 'ja' };
let serial = 0;
async function card(key: string, c: Card): Promise<string> {
  const language = c.language ?? 'en';
  const imageUrl = c.image === false ? null : `https://assets.tcgdex.net/${language}/sv/${c.setId.slice(0, 4)}/${c.number}/high.webp`;
  await ins(db, 'CatalogEntry', {
    id: id(key), externalKey: `tcgdex-${language}-${key}`, setId: id(c.setId), kind: 'card', name: c.name, number: c.number,
    numberSort: ++serial, pokemon: c.pokemon, artist: c.artist, language, rarity: c.rarity ?? null, imageUrl,
  });
  return id(key);
}

/** An English set and its Japanese counterpart sharing three cards, so the Japanese set maps to the English one. */
async function mappedSets(): Promise<void> {
  await catalogSet(db, { id: id('enset'), code: 'SV3PT5' });
  await catalogSet(db, { id: id('jaset'), code: 'JA-SV2A' });
  for (const [n, pokemon, artist] of [['001', 'Bulbasaur', 'Mitsuhiro Arita'], ['004', 'Charmander', 'Kagemaru Himeno'], ['007', 'Squirtle', 'Kouki Saitou']] as const) {
    await card(`en${n}`, { setId: 'enset', name: pokemon, number: n, pokemon, artist, rarity: 'Common' });
    await card(`ja${n}`, { setId: 'jaset', name: `ja-${pokemon}`, number: n, pokemon, artist, rarity: 'Common', language: 'ja' });
  }
}

const twinOf = async (key: string) => (await db.query<{ t: string | null }>(`SELECT "imageTwinEntryId" AS t FROM "CatalogEntry" WHERE id = $1`, [id(key)]))[0]!.t;
async function completeRun(runKey = 'run1'): Promise<void> {
  if (runKey !== 'run1') await feedRun(db, id(runKey), { status: 'Running', startedAt: at(-HOUR) });
  const { cat } = setup(feedOf([]));
  const state = runKey === 'run1' ? await continueRun(cat) : await cat.continueFeedRun({ actorId: id('admin'), runId: id(runKey) });
  expect(state).toMatchObject({ done: true, status: 'Completed' });
}

describe('CatServiceV2 image twins (CAT-1.twins, decision log Impl-2 #56)', () => {
  it('links the unique in-set match, narrows by rarity, and audits the pass once per completed run', async () => {
    await given();
    await mappedSets();
    const charizard = await card('enchar', { setId: 'enset', name: 'Charizard ex', number: '199', pokemon: 'Charizard', artist: 'mingo', rarity: 'Special illustration rare' });
    await card('jachar', { setId: 'jaset', name: 'リザードンex', number: '201', pokemon: 'Charizard', artist: 'mingo', rarity: 'Special illustration rare', language: 'ja', image: false });
    await card('enmew2dr', { setId: 'enset', name: 'Mewtwo ex', number: '150', pokemon: 'Mewtwo', artist: '5ban Graphics', rarity: 'Double rare' });
    const ur = await card('enmew2ur', { setId: 'enset', name: 'Mewtwo ex', number: '193', pokemon: 'Mewtwo', artist: '5ban Graphics', rarity: 'Ultra Rare' });
    await card('jamew2', { setId: 'jaset', name: 'ミュウツーex', number: '183', pokemon: 'Mewtwo', artist: '5ban Graphics', rarity: 'Ultra Rare', language: 'ja', image: false });
    // The English Mewtwo without "ex" is another name class: never a candidate for the Japanese ex.
    await card('enmew2plain', { setId: 'enset', name: 'Mewtwo', number: '151', pokemon: 'Mewtwo', artist: '5ban Graphics', rarity: 'Ultra Rare' });
    await completeRun();
    expect(await twinOf('jachar')).toBe(charizard);
    expect(await twinOf('jamew2')).toBe(ur);
    expect(await rows(db, 'audit_events', `action = 'catalog.imageTwins.assigned'`)).toMatchObject([{ aggregateId: id('run1') }]);
  });

  it('refuses full art against regular art, links nothing when the match stays ambiguous, and never twins an entry with its own image', async () => {
    await given();
    await mappedSets();
    await card('enmew', { setId: 'enset', name: 'Mew', number: '151', pokemon: 'Mew', artist: 'Yuka Morii', rarity: 'Common' });
    await card('jamew', { setId: 'jaset', name: 'ミュウ', number: '205', pokemon: 'Mew', artist: 'Yuka Morii', rarity: 'Illustration rare', language: 'ja', image: false });
    await catalogSet(db, { id: id('other1'), code: 'SV1X' });
    await catalogSet(db, { id: id('other2'), code: 'SV2X' });
    await card('eneevee1', { setId: 'other1', name: 'Eevee', number: '133', pokemon: 'Eevee', artist: 'sowsow', rarity: 'Common' });
    await card('eneevee2', { setId: 'other2', name: 'Eevee', number: '074', pokemon: 'Eevee', artist: 'sowsow', rarity: 'Common' });
    await card('jaeevee', { setId: 'jaset', name: 'イーブイ', number: '133', pokemon: 'Eevee', artist: 'sowsow', rarity: 'None', language: 'ja', image: false });
    await card('enpika', { setId: 'enset', name: 'Pikachu', number: '025', pokemon: 'Pikachu', artist: 'Atsuko Nishida', rarity: 'Common' });
    await card('japika', { setId: 'jaset', name: 'ピカチュウ', number: '025', pokemon: 'Pikachu', artist: 'Atsuko Nishida', rarity: 'Common', language: 'ja' });
    await completeRun();
    expect(await twinOf('jamew')).toBeNull();
    expect(await twinOf('jaeevee')).toBeNull();
    expect(await twinOf('japika')).toBeNull();
  });

  it('refuses a gold printing for a silver full art, and still twins gold with gold (decision log Impl-2 #61)', async () => {
    await given();
    await mappedSets();
    // The real case: the Japanese MEGA Dream ex SR Mega Lucario ex (M2a-228) by 5ban Graphics, whose only English
    // candidate by Pokémon, artist and name class is the gold Mega Hyper Rare of another set.
    await catalogSet(db, { id: id('meset'), code: 'ME01' });
    await catalogSet(db, { id: id('m2aset'), code: 'JA-M2A' });
    const gold = await card('enluc', { setId: 'meset', name: 'Mega Lucario ex', number: '188', pokemon: 'Lucario', artist: '5ban Graphics', rarity: 'Mega Hyper Rare' });
    await card('jalucsr', { setId: 'm2aset', name: 'メガルカリオex', number: '228', pokemon: 'Lucario', artist: '5ban Graphics', rarity: 'Ultra Rare', language: 'ja', image: false });
    await card('jalucgold', { setId: 'jaset', name: 'メガルカリオex', number: '092', pokemon: 'Lucario', artist: '5ban Graphics', rarity: 'Mega Hyper Rare', language: 'ja', image: false });
    await completeRun();
    expect(await twinOf('jalucsr')).toBeNull();
    expect(await twinOf('jalucgold')).toBe(gold);
  });

  it("unlinks a twin the day the source sends the entry's own image", async () => {
    await given();
    await mappedSets();
    const twin = await card('enchar', { setId: 'enset', name: 'Charizard ex', number: '006', pokemon: 'Charizard', artist: 'PLANETA Mochizuki', rarity: 'Double rare' });
    await card('jachar', { setId: 'jaset', name: 'リザードンex', number: '006', pokemon: 'Charizard', artist: 'PLANETA Mochizuki', rarity: 'Double rare', language: 'ja', image: false });
    await completeRun();
    expect(await twinOf('jachar')).toBe(twin);
    await db.query(`UPDATE "CatalogEntry" SET "imageUrl" = 'https://assets.tcgdex.net/ja/SV/SV2a/006/high.webp' WHERE id = $1`, [id('jachar')]);
    await completeRun('run2');
    expect(await twinOf('jachar')).toBeNull();
  });

  it("reads the image's provenance: own, the twin's, the English one a Spanish card shows, or none", async () => {
    await given();
    await mappedSets();
    const twin = await card('enchar', { setId: 'enset', name: 'Charizard ex', number: '199', pokemon: 'Charizard', artist: 'mingo', rarity: 'Special illustration rare' });
    await card('jachar', { setId: 'jaset', name: 'リザードンex', number: '201', pokemon: 'Charizard', artist: 'mingo', rarity: 'Special illustration rare', language: 'ja', image: false });
    await card('jalone', { setId: 'jaset', name: 'ロトム', number: '090', pokemon: 'Rotom', artist: 'nobody', language: 'ja', image: false });
    await card('escard', { setId: 'enset', name: 'Charizard ex', number: '199', pokemon: 'Charizard', artist: 'mingo', language: 'es', image: false });
    await db.query(`UPDATE "CatalogEntry" SET "imageUrl" = 'https://assets.tcgdex.net/en/sv/sv03.5/199/high.webp' WHERE id = $1`, [id('escard')]);
    await completeRun();
    const { entries } = await setup().cat.getEntries({ catalogEntryIds: [id('jachar'), id('ja001'), id('escard'), id('jalone')] });
    expect(entries.map((e) => [e.imageSource, e.imageTwinEntryId ?? null])).toEqual([['twin', twin], ['own', null], ['english', null], [null, null]]);
    expect(entries[0]!.imageUrl).toBe('https://assets.tcgdex.net/en/sv/ense/199/high.webp');
    const { entries: browsed } = await setup().cat.browseCatalog({ filters: { language: 'ja', pokemon: 'Charizard' }, page: 1, pageSize: 10 });
    expect(browsed).toMatchObject([{ catalogEntryId: id('jachar'), imageSource: 'twin', imageTwinEntryId: twin }]);
  });
});

describe('CatServiceV2 prices by source and history (CAT-3, CAT-3.history, decision log Impl-2 #57)', () => {
  async function givenPrices(): Promise<void> {
    await catalogEntry(db, id('pika'));
    await feedRun(db, id('run1'));
    await fxRate(db, { id: id('fx1'), copPerUsdCentavos: 412_000, validFrom: at(-5 * DAY).slice(0, 10) });
    await observation(db, { id: id('t1'), catalogEntryId: id('pika'), source: 'tcgplayer', cop: 40_000, usdCents: 970, fxRateDate: at(-5 * DAY).slice(0, 10), observedAt: at(-40 * DAY), runId: id('run1') });
    await observation(db, { id: id('t2'), catalogEntryId: id('pika'), source: 'tcgplayer', cop: 41_200, usdCents: 1_000, fxRateDate: at(-5 * DAY).slice(0, 10), observedAt: at(-2 * DAY), runId: id('run1') });
    await ins(db, 'ReferencePriceObservation', {
      id: id('c1'), catalogEntryId: id('pika'), source: 'cardmarket', observedAt: at(-DAY), usdCents: 1_085, cop: 44_702, copDerivation: 'fxDerived',
      fxRateDate: at(-5 * DAY).slice(0, 10), runId: id('run1'), eurCents: 1_000, usdPerEurMicros: 1_085_000, eurRateDate: at(-2 * DAY).slice(0, 10),
    }, 'created');
    // Observed after now: no read at now sees it.
    await observation(db, { id: id('t3'), catalogEntryId: id('pika'), source: 'tcgplayer', cop: 50_000, observedAt: at(HOUR), runId: id('run1') });
  }

  it("answers each source's latest price at now with both rates, sources in order", async () => {
    await givenPrices();
    const { items } = await setup().cat.getPriceProvenance({ catalogEntryIds: [id('pika')], period: 30 });
    expect(items[0]!.latestBySource).toEqual([
      { source: 'cardmarket', observedAt: at(-DAY), cop: 44_702, usdCents: 1_085, copDerivation: 'fxDerived', fxRateDate: at(-5 * DAY).slice(0, 10), copPerUsdCentavos: 412_000, eurCents: 1_000, usdPerEurMicros: 1_085_000, eurRateDate: at(-2 * DAY).slice(0, 10) },
      { source: 'tcgplayer', observedAt: at(-2 * DAY), cop: 41_200, usdCents: 1_000, copDerivation: 'fxDerived', fxRateDate: at(-5 * DAY).slice(0, 10), copPerUsdCentavos: 412_000, eurCents: null, usdPerEurMicros: null, eurRateDate: null },
    ]);
  });

  it("reads every source's series over the window, with the observation each source carries in from before it", async () => {
    await givenPrices();
    const { cat } = setup();
    const { observations } = await cat.getCardPriceHistory({ catalogEntryId: id('pika'), days: 30 });
    expect(observations.map((o) => [o.source, o.observedAt, o.cop])).toEqual([
      ['tcgplayer', at(-40 * DAY), 40_000], ['tcgplayer', at(-2 * DAY), 41_200], ['cardmarket', at(-DAY), 44_702],
    ]);
    expect((await cat.getCardPriceHistory({ catalogEntryId: id('pika'), days: 90 })).observations).toHaveLength(3);
  });

  it('refuses a window other than 30, 90 or 365 days, and an unknown entry', async () => {
    await catalogEntry(db, id('pika'));
    const { cat } = setup();
    expect(codeOf(await caught(() => cat.getCardPriceHistory({ catalogEntryId: id('pika'), days: 7 as 30 })))).toBe('RequestValidationFailed');
    explainAssert(await caught(() => cat.getCardPriceHistory({ catalogEntryId: id('ghost'), days: 30 })), { code: 'CatalogEntryNotFound', rule: 'FR-CAT-5', inputs: { missingIds: id('ghost') } });
    expect((await cat.getCardPriceHistory({ catalogEntryId: id('pika'), days: 365 })).observations).toEqual([]);
  });
});
