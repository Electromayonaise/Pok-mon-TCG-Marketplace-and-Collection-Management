// Decision log Impl-2 #56, #57 and #64. CAT-1.twins: after a completed load, a Japanese entry without an image borrows its
// English twin's (the narrowest unique match by Cardmarket metacard and artist, or by Pokémon, artist and name class, in
// the mapped set first, narrowed by rarity, never across regular, full-art and gold printings; across sets, a regular-art
// reprint takes its first English printing); its own image always wins, and an ambiguous match links nothing. The
// read says where the image came from. CAT-3 latestBySource and CAT-3.history: each source's latest price with both
// rates, and every source's series over 30, 90 or 365 days with the observation each source carries in.
import { describe, expect, it } from 'vitest';
import { codeOf } from '../../../../test-support/concurrency.js';
import { caught } from '../../../../test-support/errors.js';
import { at, catalogEntry, catalogSet, DAY, explainAssert, feedRun, fxRate, HOUR, id, ins, observation, rows } from '../../../../test-support/solu2/fixtures.js';
import { useCatSuite } from '../../../../test-support/suites/cat.js';
import type { CatalogFeedSource, CatalogProduct } from '../../../shared-kernel/external.js';

const { db, setup, feedOf, given, continueRun, card: feedRow } = useCatSuite();

type Card = {
  setId: string; name: string; number: string; pokemon: string | null; artist: string | null; rarity?: string | null; image?: boolean; language?: 'en' | 'es' | 'ja';
  /** Decision log Impl-2 #64: the Cardmarket product the feed linked, and a metacard already stored from an earlier catalog. */
  product?: number; meta?: number;
};
let serial = 0;
async function card(key: string, c: Card): Promise<string> {
  const language = c.language ?? 'en';
  const imageUrl = c.image === false ? null : `https://assets.tcgdex.net/${language}/sv/${c.setId.slice(0, 4)}/${c.number}/high.webp`;
  await ins(db, 'CatalogEntry', {
    id: id(key), externalKey: `tcgdex-${language}-${key}`, setId: id(c.setId), kind: 'card', name: c.name, number: c.number,
    numberSort: ++serial, pokemon: c.pokemon, artist: c.artist, language, rarity: c.rarity ?? null, imageUrl,
    cardmarketProductId: c.product ?? null, cardmarketMetacardId: c.meta ?? null,
  });
  return id(key);
}

/** A feed without rows whose Cardmarket catalog answers `products`, or fails like an unreachable download. */
const withCatalog = (products: CatalogProduct[] | 'down'): CatalogFeedSource => Object.assign(feedOf([]), {
  productCatalog: async () => {
    if (products === 'down') throw Object.assign(new Error('Cardmarket catalog answered 503'), { code: 'FeedUnavailable' });
    return products;
  },
});
const productOf = (key: string) => db.query<{ p: number | null; m: number | null; n: string | null }>(
  `SELECT "cardmarketProductId" AS p, "cardmarketMetacardId" AS m, "cardmarketName" AS n FROM "CatalogEntry" WHERE "externalKey" = $1`, [key]);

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
async function completeRun(runKey = 'run1', feed: CatalogFeedSource = feedOf([])): Promise<void> {
  if (runKey !== 'run1') await feedRun(db, id(runKey), { status: 'Running', startedAt: at(-HOUR) });
  const { cat } = setup(feed);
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

  it("names each Japanese card in English: its twin's name, else the one name English cards of its Pokémon, class and region share (decision log Impl-2 #64)", async () => {
    await given();
    await mappedSets();
    await catalogSet(db, { id: id('meset'), code: 'ME01' });
    await card('enluc', { setId: 'meset', name: 'Mega Lucario ex', number: '188', pokemon: 'Lucario', artist: '5ban Graphics', rarity: 'Mega Hyper Rare' });
    await card('jaluc', { setId: 'jaset', name: 'メガルカリオex', number: '092', pokemon: 'Lucario', artist: '5ban Graphics', rarity: 'Mega Hyper Rare', language: 'ja', image: false });
    // With its own image and another artist: no twin, but every English plain Pikachu is called "Pikachu".
    await card('enpika', { setId: 'enset', name: 'Pikachu', number: '025', pokemon: 'Pikachu', artist: 'Atsuko Nishida', rarity: 'Common' });
    await card('japika', { setId: 'jaset', name: 'ピカチュウ', number: '060', pokemon: 'Pikachu', artist: 'Naoki Saito', rarity: 'Common', language: 'ja' });
    // A regional form is its own name: "Paldean Tauros" does not make the plain Tauros ambiguous.
    await card('entauros', { setId: 'enset', name: 'Tauros', number: '128', pokemon: 'Tauros', artist: 'Kagemaru Himeno' });
    await card('enptauros', { setId: 'enset', name: 'Paldean Tauros', number: '129', pokemon: 'Tauros', artist: 'Kagemaru Himeno' });
    await card('jatauros', { setId: 'jaset', name: 'ケンタロス', number: '128', pokemon: 'Tauros', artist: 'Yuka Morii', language: 'ja' });
    await card('japtauros', { setId: 'jaset', name: 'パルデア ケンタロス', number: '129', pokemon: 'Tauros', artist: 'Yuka Morii', language: 'ja' });
    // Two English names for one Pokémon and class: no guess.
    await card('enheat', { setId: 'enset', name: 'Heat Rotom', number: '040', pokemon: 'Rotom', artist: 'sowsow' });
    await card('enwash', { setId: 'enset', name: 'Wash Rotom', number: '041', pokemon: 'Rotom', artist: 'sowsow' });
    await card('jaheat', { setId: 'jaset', name: 'ヒートロトム', number: '040', pokemon: 'Rotom', artist: 'Yuka Morii', language: 'ja' });
    await completeRun();
    const { entries } = await setup().cat.getEntries({ catalogEntryIds: ['jaluc', 'japika', 'jatauros', 'japtauros', 'jaheat', 'ja001', 'enpika'].map(id) });
    expect(entries.map((e) => e.nameEn ?? null)).toEqual(['Mega Lucario ex', 'Pikachu', 'Tauros', 'Paldean Tauros', null, 'Bulbasaur', null]);
    // Seven named: the four above and mappedSets' three twinned Japanese cards; Rotom stays unnamed.
    expect(await rows(db, 'audit_events', `action = 'catalog.imageTwins.assigned'`)).toMatchObject([{ data: { named: 7 } }]);
  });

  it('twins by Cardmarket metacard: trainers, the artist in any case, an English twin without its own image, never another card (decision log Impl-2 #64)', async () => {
    await given();
    await mappedSets();
    await catalogSet(db, { id: id('mepset'), code: 'MEP' });
    // Grimsley's Move has no Pokémon: before the metacard, no trainer ever had a twin.
    const grims = await card('engrims', { setId: 'enset', name: "Grimsley's Move", number: '090', pokemon: null, artist: 'GIDORA', rarity: 'Uncommon', product: 857665 });
    await card('jagrims', { setId: 'jaset', name: 'ギーマの一手', number: '076', pokemon: null, artist: 'GIDORA', rarity: 'Uncommon', language: 'ja', image: false, product: 850584 });
    // Two trainers by one artist at one rarity: only the metacard tells Blowtorch from Sacred Charm.
    const torch = await card('entorch', { setId: 'enset', name: 'Blowtorch', number: '086', pokemon: null, artist: 'Toyste Beach', rarity: 'Uncommon', product: 857700 });
    const charm = await card('encharm', { setId: 'enset', name: 'Sacred Charm', number: '093', pokemon: null, artist: 'Toyste Beach', rarity: 'Uncommon', product: 857701 });
    await card('jacharm', { setId: 'jaset', name: 'セイクリッドチャーム', number: '075', pokemon: null, artist: 'Toyste Beach', rarity: 'Uncommon', language: 'ja', image: false, product: 850601 });
    await card('jatorch', { setId: 'jaset', name: 'ヒートバーナー', number: '074', pokemon: null, artist: 'Toyste Beach', rarity: 'Uncommon', language: 'ja', image: false, product: 850600 });
    // TCGdex writes the artist "Takuyoa" in English and "takuyoa" in Japanese.
    const mcx = await card('enmcx', { setId: 'enset', name: 'Mega Charizard X ex', number: '130', pokemon: 'Charizard', artist: 'Takuyoa', rarity: 'Mega Hyper Rare', product: 857800 });
    await card('jamcx', { setId: 'jaset', name: 'メガリザードンXex', number: '116', pokemon: 'Charizard', artist: 'takuyoa', rarity: 'Mega Hyper Rare', language: 'ja', image: false, product: 850700 });
    // The English promo has no image yet: still the twin, so the card says whose image it waits for.
    const cott = await card('encott', { setId: 'mepset', name: 'Cottonee', number: '018', pokemon: 'Cottonee', artist: 'Kariya', rarity: 'Promo', image: false, product: 857900 });
    await card('jacott', { setId: 'jaset', name: 'モンメン', number: '037', pokemon: 'Cottonee', artist: 'Kariya', rarity: 'Promo', language: 'ja', image: false, product: 850800 });
    // An Energy without artist or English printing here: no twin, but Cardmarket's English name.
    await card('jaign', { setId: 'jaset', name: 'イグニッションエネルギー', number: '109', pokemon: null, artist: null, language: 'ja', image: false, product: 850900 });
    // Two metacards are two cards, whatever Pokémon, artist and class they share.
    await card('enpika', { setId: 'enset', name: 'Pikachu', number: '025', pokemon: 'Pikachu', artist: 'Atsuko Nishida', rarity: 'Common', product: 858000 });
    await card('japika', { setId: 'jaset', name: 'ピカチュウ', number: '025', pokemon: 'Pikachu', artist: 'Atsuko Nishida', rarity: 'Common', language: 'ja', image: false, product: 851000 });
    await completeRun('run1', withCatalog([
      { productId: 857665, metacardId: 454817, name: "Grimsley's Move" }, { productId: 850584, metacardId: 454817, name: "Grimsley's Move" },
      { productId: 857700, metacardId: 2, name: 'Blowtorch' }, { productId: 850600, metacardId: 2, name: 'Blowtorch' },
      { productId: 857701, metacardId: 3, name: 'Sacred Charm' }, { productId: 850601, metacardId: 3, name: 'Sacred Charm' },
      { productId: 857800, metacardId: 10, name: 'Mega Charizard X ex' }, { productId: 850700, metacardId: 10, name: 'Mega Charizard X ex' },
      { productId: 857900, metacardId: 20, name: 'Cottonee' }, { productId: 850800, metacardId: 20, name: 'Cottonee' },
      { productId: 850900, metacardId: 30, name: 'Ignition Energy' },
      { productId: 858000, metacardId: 40, name: 'Pikachu' }, { productId: 851000, metacardId: 41, name: 'Pikachu' },
      { productId: 999999, metacardId: 50, name: 'Not in this catalog' },
    ]));
    expect(await twinOf('jagrims')).toBe(grims);
    expect(await twinOf('jatorch')).toBe(torch);
    expect(await twinOf('jacharm')).toBe(charm);
    expect(await twinOf('jamcx')).toBe(mcx);
    expect(await twinOf('jacott')).toBe(cott);
    expect(await twinOf('jaign')).toBeNull();
    expect(await twinOf('japika')).toBeNull();
    expect(await productOf('tcgdex-ja-jagrims')).toEqual([{ p: 850584, m: 454817, n: "Grimsley's Move" }]);
    const { entries } = await setup().cat.getEntries({ catalogEntryIds: ['jagrims', 'jaign', 'jacott'].map(id) });
    expect(entries.map((e) => [e.nameEn, e.imageUrl])).toEqual([["Grimsley's Move", expect.stringContaining('/en/')], ['Ignition Energy', null], ['Cottonee', null]]);
    // Thirteen entries carry a product of the catalog; the fourteenth product names none.
    expect(await rows(db, 'audit_events', `action = 'catalog.imageTwins.assigned'`)).toMatchObject([{ data: { products: 13 } }]);
  });

  it("twins a reprint with its first English printing, an illustration rare with the English promo that reprints it, and a collection's 'None' with an illustration rare (decision log Impl-2 #64)", async () => {
    await given();
    // The Japanese set maps to the English one of mappedSets: every card below is matched across sets.
    await mappedSets();
    for (const [key, code, releaseDate] of [['sv7', 'SV7', '2024-05-24'], ['sv85', 'SV8PT5', '2025-01-17'], ['me25', 'ME2PT5', '2026-01-30'], ['mep', 'MEP', null]] as const) {
      await ins(db, 'CatalogSet', { id: id(key), code, name: code, era: 'SV', releaseDate });
    }
    // Applin by one artist in two English sets, the Japanese deck card in a third: the picture both reprints repeat.
    await card('enapplin85', { setId: 'sv85', name: 'Applin', number: '009', pokemon: 'Applin', artist: 'Yoriyuki Ikegami', rarity: 'Common', meta: 437392 });
    const applin = await card('enapplin7', { setId: 'sv7', name: 'Applin', number: '012', pokemon: 'Applin', artist: 'Yoriyuki Ikegami', rarity: 'Common', meta: 437392 });
    await card('jaapplin', { setId: 'jaset', name: 'カジッチュ', number: '062', pokemon: 'Applin', artist: 'Yoriyuki Ikegami', rarity: 'None', language: 'ja', image: false, meta: 437392 });
    // A Japanese illustration rare reprinted as an English promo: a promo's art is unknown, so it does not refuse it.
    await card('encharc', { setId: 'sv7', name: 'Charcadet', number: '019', pokemon: 'Charcadet', artist: 'Tomokazu Komiya', rarity: 'Common', meta: 454760 });
    const promo = await card('encharcp', { setId: 'mep', name: 'Charcadet', number: '022', pokemon: 'Charcadet', artist: 'Teeziro', rarity: 'Promo', meta: 454760 });
    await card('jacharc', { setId: 'jaset', name: 'カルボウ', number: '083', pokemon: 'Charcadet', artist: 'Teeziro', rarity: 'Illustration rare', language: 'ja', image: false, meta: 454760 });
    // A collection card the source leaves at rarity 'None' reprints an illustration rare: by metacard and artist, its own.
    await card('enscor', { setId: 'sv7', name: 'Scorbunny', number: '026', pokemon: 'Scorbunny', artist: 'Cona Nitanda', rarity: 'Common', meta: 437407 });
    const scorIr = await card('enscorir', { setId: 'me25', name: 'Scorbunny', number: '225', pokemon: 'Scorbunny', artist: 'Yuu Nishida', rarity: 'Illustration rare', meta: 437407 });
    await card('jascor', { setId: 'jaset', name: 'ヒバニー', number: '745', pokemon: 'Scorbunny', artist: 'Yuu Nishida', rarity: 'None', language: 'ja', image: false, meta: 437407 });
    // A deck trainer at 'None' is still regular art when the mapped set has both: the uncommon, not the full-art Ultra Rare.
    const trumpet = await card('entrumpet', { setId: 'enset', name: 'Glass Trumpet', number: '189', pokemon: null, artist: 'Toyste Beach', rarity: 'Common', meta: 437479 });
    await card('entrumpetur', { setId: 'enset', name: 'Glass Trumpet', number: '260', pokemon: null, artist: 'Toyste Beach', rarity: 'Ultra Rare', meta: 437479 });
    await card('jatrumpet', { setId: 'jaset', name: 'ガラスのラッパ', number: '149', pokemon: null, artist: 'Toyste Beach', rarity: 'None', language: 'ja', image: false, meta: 437479 });
    // A full art never takes a reprint's picture, and without a metacard two printings stay ambiguous.
    await card('enoge', { setId: 'sv7', name: 'Teal Mask Ogerpon ex', number: '025', pokemon: 'Ogerpon', artist: '5ban Graphics', rarity: 'Double rare', meta: 433705 });
    await card('enoge85', { setId: 'sv85', name: 'Teal Mask Ogerpon ex', number: '012', pokemon: 'Ogerpon', artist: '5ban Graphics', rarity: 'Double rare', meta: 433705 });
    await card('jaoge', { setId: 'jaset', name: 'オーガポン みどりのめんex', number: '017', pokemon: 'Ogerpon', artist: '5ban Graphics', rarity: 'Ultra Rare', language: 'ja', image: false, meta: 433705 });
    await card('enduskull', { setId: 'mep', name: 'Duskull', number: '018', pokemon: 'Duskull', artist: 'IKEDA Saki', rarity: 'Common' });
    await card('enduskull85', { setId: 'me25', name: 'Duskull', number: '035', pokemon: 'Duskull', artist: 'IKEDA Saki', rarity: 'Common' });
    await card('jaduskull', { setId: 'jaset', name: 'ヨマワル', number: '072', pokemon: 'Duskull', artist: 'IKEDA Saki', rarity: 'None', language: 'ja', image: false });
    await completeRun();
    expect(await twinOf('jaapplin')).toBe(applin);
    expect(await twinOf('jacharc')).toBe(promo);
    expect(await twinOf('jascor')).toBe(scorIr);
    expect(await twinOf('jatrumpet')).toBe(trumpet);
    expect(await twinOf('jaoge')).toBeNull();
    expect(await twinOf('jaduskull')).toBeNull();
  });

  it('keeps the stored metacards when the Cardmarket catalog cannot be read, completes the run and audits why (decision log Impl-2 #64)', async () => {
    await given();
    await mappedSets();
    const grims = await card('engrims', { setId: 'enset', name: "Grimsley's Move", number: '090', pokemon: null, artist: 'GIDORA', rarity: 'Uncommon', product: 857665, meta: 454817 });
    await card('jagrims', { setId: 'jaset', name: 'ギーマの一手', number: '076', pokemon: null, artist: 'GIDORA', rarity: 'Uncommon', language: 'ja', image: false, product: 850584, meta: 454817 });
    await completeRun('run1', withCatalog('down'));
    expect(await twinOf('jagrims')).toBe(grims);
    expect(await rows(db, 'audit_events', `action = 'catalog.imageTwins.assigned'`)).toMatchObject([{ data: { products: null, productCatalogError: 'FeedUnavailable' } }]);
  });

  it("links each row's Cardmarket product by its key, on insert and on change, without a revision (decision log Impl-2 #64)", async () => {
    await given();
    await completeRun('run1', feedOf([feedRow(1, { cardmarketProductId: 735000 }), feedRow(2)]));
    expect(await productOf('sv1-1')).toEqual([{ p: 735000, m: null, n: null }]);
    expect(await productOf('sv1-2')).toEqual([{ p: null, m: null, n: null }]);
    await completeRun('run2', feedOf([feedRow(1, { cardmarketProductId: 735001 }), feedRow(2)]));
    expect(await productOf('sv1-1')).toEqual([{ p: 735001, m: null, n: null }]);
    // Security review of #64: an id past the INT column is not linked, and the batch still applies.
    await completeRun('run3', feedOf([feedRow(1, { cardmarketProductId: 2_147_483_648 }), feedRow(2, { cardmarketProductId: 735002 })]));
    expect(await productOf('sv1-1')).toEqual([{ p: 735001, m: null, n: null }]);
    expect(await productOf('sv1-2')).toEqual([{ p: 735002, m: null, n: null }]);
    expect(await rows(db, 'CatalogEntryRevision')).toEqual([]);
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
      { source: 'cardmarket', observedAt: at(-DAY), confirmedAt: at(-DAY), cop: 44_702, usdCents: 1_085, copDerivation: 'fxDerived', fxRateDate: at(-5 * DAY).slice(0, 10), copPerUsdCentavos: 412_000, eurCents: 1_000, usdPerEurMicros: 1_085_000, eurRateDate: at(-2 * DAY).slice(0, 10) },
      { source: 'tcgplayer', observedAt: at(-2 * DAY), confirmedAt: at(-2 * DAY), cop: 41_200, usdCents: 1_000, copDerivation: 'fxDerived', fxRateDate: at(-5 * DAY).slice(0, 10), copPerUsdCentavos: 412_000, eurCents: null, usdPerEurMicros: null, eurRateDate: null },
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
