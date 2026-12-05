// The TCGdex feed adapter (decision log Impl-2 #53, #54) against a fake fetch: codes, the row of each language with its
// TCGplayer and Cardmarket prices and its image, the plan across series and languages, the cursor, the plan's reuse across
// continues, and the failure codes. No network.
import { describe, expect, it } from 'vitest';
import { validateRow } from '../domain/cat.js';
import { speciesName } from './pokedex.js';
import { cardmarketIdOf, cardmarketPriceOf, englishProductName, eraOf, jaSetCodeOf, observedInstant, setCodeOf, TcgdexFeed, tcgplayerPriceOf } from './tcgdex.js';

interface FakeCard { id: string; localId: string; name: string; image?: string; category?: string; rarity?: string; types?: string[]; dexId?: number[]; illustrator?: string; pricing?: unknown }
interface FakeSet { id: string; name: string; serie: string; releaseDate?: string; cards: FakeCard[] }

const charizard = (lang: string): FakeCard => ({
  id: 'sv03.5-199', localId: '199', name: lang === 'ja' ? 'リザードンex' : 'Charizard ex',
  image: `https://assets.tcgdex.net/${lang}/sv/sv03.5/199`,
  category: lang === 'es' ? 'Pokémon' : 'Pokemon', rarity: lang === 'es' ? 'Rara Ilustración Especial' : 'Special illustration rare',
  types: [lang === 'es' ? 'Fuego' : 'Fire'], dexId: [6], illustrator: 'miki kudo',
  pricing: {
    tcgplayer: { unit: 'USD', updated: '2026-12-03T15:42:25.147Z', holofoil: { marketPrice: 292.78, midPrice: 335.13 } },
    cardmarket: { unit: 'EUR', updated: '2026-12-04T01:02:03.000Z', idProduct: 735_000, avg: 250, low: 200, trend: 268.4, avg30: 260 },
  },
});
const bulbasaur = (lang: string): FakeCard => ({
  id: 'sv03.5-001', localId: '001', name: lang === 'es' ? 'Bulbasaur' : 'Bulbasaur', image: `https://assets.tcgdex.net/${lang}/sv/sv03.5/001`,
  category: 'Pokemon', rarity: 'Common', types: ['Grass'], dexId: [1], illustrator: 'Yuu Nishida',
  pricing: { tcgplayer: { updated: '2026-12-03T00:00:00Z', 'reverse-holofoil': { marketPrice: 0.38 }, normal: { marketPrice: 0.2 } } },
});
const trainer = (lang: string): FakeCard => ({
  id: 'me01-170', localId: '170', name: lang === 'es' ? 'Investigación de Profesores' : "Professor's Research",
  category: lang === 'es' ? 'Entrenador' : 'Trainer', rarity: 'Uncommon', illustrator: 'Sanosuke Sakuma',
});

/** A fake TCGdex: series, sets and cards by language; `statuses` are answered first, one per call. */
function fakeApi(data: { series: Record<string, Record<string, string[]>>; sets: Record<string, Record<string, FakeSet>> }, ...statuses: number[]) {
  const calls: string[] = [];
  const fetch = (async (input: string | URL) => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    const status = statuses.shift();
    if (status !== undefined) return new Response('error', { status });
    const [, , lang, kind, id] = url.pathname.split('/').map(decodeURIComponent);
    const missing = () => Response.json({ status: 404 }, { status: 404 });
    if (kind === 'series') {
      const ids = data.series[lang!]?.[id!];
      return ids ? Response.json({ id, sets: ids.map((s) => ({ id: s })) }) : missing();
    }
    if (kind === 'sets') {
      const s = data.sets[lang!]?.[id!];
      if (!s) return missing();
      return Response.json({
        id: s.id, name: s.name, releaseDate: s.releaseDate ?? '2023-09-22', serie: { id: s.serie }, cardCount: { total: s.cards.length },
        cards: s.cards.map(({ id: cid, localId, name, image }) => ({ id: cid, localId, name, ...(image ? { image } : {}) })),
      });
    }
    const card = Object.values(data.sets[lang!] ?? {}).flatMap((s) => s.cards).find((c) => c.id === id);
    return card ? Response.json(card) : missing();
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const world = () => ({
  series: { en: { sv: ['sv03.5'], me: ['me01'] }, ja: { SV: ['SV2a'], M: [] as string[] } },
  sets: {
    en: {
      'sv03.5': { id: 'sv03.5', name: '151', serie: 'sv', cards: [charizard('en'), bulbasaur('en')] },
      me01: { id: 'me01', name: 'Mega Evolution', serie: 'me', releaseDate: '2025-09-26', cards: [trainer('en')] },
    },
    es: {
      'sv03.5': { id: 'sv03.5', name: '151', serie: 'sv', cards: [charizard('es'), bulbasaur('es')] },
      me01: { id: 'me01', name: 'Megaevolución', serie: 'me', cards: [trainer('es')] },
    },
    ja: { SV2a: { id: 'SV2a', name: 'ポケモンカード151', serie: 'SV', releaseDate: '2023-06-16', cards: [{ ...charizard('ja'), id: 'SV2a-201', localId: '201', pricing: { cardmarket: { unit: 'EUR', trend: 312.82 } } }] } },
  },
});

const feedOver = (api: ReturnType<typeof fakeApi>, o: Partial<ConstructorParameters<typeof TcgdexFeed>[0]> = {}) =>
  new TcgdexFeed({ series: ['sv', 'me'], seriesJa: ['SV', 'M'], languages: ['en', 'es', 'ja'], fetch: api.fetch, retryDelaysMs: [0, 0], concurrency: 3, now: () => Date.parse('2026-12-05T00:00:00Z'), ...o });

const context = (codes: string[]) => ({ knownSetCodes: new Set(codes), now: '2026-12-04T15:00:00Z', copPerUsdCentavos: () => null });

describe('TCGdex codes', () => {
  it('writes international set codes without leading zeros, Japanese ones behind JA-, and the era of each series', () => {
    expect(['sv01', 'sv03.5', 'sv10.5w', 'sve', 'svp', 'me02.5', 'mee', '30th-c'].map(setCodeOf))
      .toEqual(['SV1', 'SV3.5', 'SV10.5W', 'SVE', 'SVP', 'ME2.5', 'MEE', '30TH-C']);
    expect([jaSetCodeOf('SV2a'), jaSetCodeOf('M1L')]).toEqual(['JA-SV2A', 'JA-M1L']);
    expect([eraOf('sv'), eraOf('SV'), eraOf('me'), eraOf('M')]).toEqual(['SV', 'SV', 'ME', 'ME']);
  });

  it('names every Pokédex number in English, apostrophes included, and nothing outside it', () => {
    expect([speciesName(1), speciesName(6), speciesName(83), speciesName(865), speciesName(1025)]).toEqual(['Bulbasaur', 'Charizard', "Farfetch'd", "Sirfetch'd", 'Pecharunt']);
    expect([speciesName(0), speciesName(1026), speciesName(1.5)]).toEqual([null, null, null]);
  });

  it('reads the holofoil market price first, then normal, then reverse, and the mid price when no market one', () => {
    expect(tcgplayerPriceOf({ id: 'x', pricing: { tcgplayer: { updated: '2026-12-03T15:00:00Z', normal: { marketPrice: 1 }, holofoil: { marketPrice: 12.345 } } } }))
      .toEqual({ usdCents: 1235, observedAt: '2026-12-03T15:00:00.000Z' });
    expect(tcgplayerPriceOf({ id: 'x', pricing: { tcgplayer: { 'reverse-holofoil': { marketPrice: 0.38 }, normal: { marketPrice: 0.2 } } } }))
      .toEqual({ usdCents: 20, observedAt: null });
    expect(tcgplayerPriceOf({ id: 'x', pricing: { tcgplayer: { normal: { marketPrice: null, midPrice: 0.5 } } } })).toEqual({ usdCents: 50, observedAt: null });
    expect(tcgplayerPriceOf({ id: 'x', pricing: { tcgplayer: null } })).toBeNull();
    expect(tcgplayerPriceOf(null)).toBeNull();
  });

  it("reads Cardmarket's trend first, then the 30-day and all-time averages, then the holo ones, in euro cents", () => {
    const cm = (cardmarket: Record<string, unknown> | null) => cardmarketPriceOf({ id: 'x', pricing: { cardmarket } as never });
    expect(cm({ unit: 'EUR', updated: '2026-12-04T09:00:00Z', avg: 3, avg30: 2.5, trend: 2.345 })).toEqual({ eurCents: 235, observedAt: '2026-12-04T09:00:00.000Z' });
    expect(cm({ unit: 'EUR', trend: 0, avg30: null, avg: 1.1 })).toEqual({ eurCents: 110, observedAt: null });
    expect(cm({ unit: 'EUR', trend: 0, avg: 0, 'trend-holo': 7.5 })).toEqual({ eurCents: 750, observedAt: null });
    expect(cm({ unit: 'EUR', trend: 0, avg: 0 })).toBeNull();
    expect(cm({ unit: 'USD', trend: 5 })).toBeNull();
    expect(cm(null)).toBeNull();
    expect(cardmarketPriceOf(null)).toBeNull();
  });

  it("reads the card's Cardmarket product from its third-party ids, else from its Cardmarket price, and nothing invalid (decision log Impl-2 #64)", () => {
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: 850584 }, pricing: { cardmarket: { idProduct: 1 } } } as never)).toBe(850584);
    expect(cardmarketIdOf({ id: 'x', pricing: { cardmarket: { idProduct: 857665 } } } as never)).toBe(857665);
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: null } } as never)).toBeNull();
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: -3 } } as never)).toBeNull();
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: '850584' } } as never)).toBeNull();
    expect(cardmarketIdOf(null)).toBeNull();
    // Security review of #64: an id past the INT column would abort the batch that stores it.
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: 2_147_483_647 } } as never)).toBe(2_147_483_647);
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: 2_147_483_648 } } as never)).toBeNull();
    expect(cardmarketIdOf({ id: 'x', thirdParty: { cardmarket: 1.5 } } as never)).toBeNull();
  });

  it("cleans Cardmarket's product names for display: attack and promo tags off, Energy symbols and Nidoran's sex spelled, short tags kept", () => {
    expect(englishProductName('Wigglytuff [Round | Seismic Toss]')).toBe('Wigglytuff');
    expect(englishProductName("Fukuoka's Pikachu [SV-P]")).toBe("Fukuoka's Pikachu");
    expect(englishProductName('Nitro [R] Energy')).toBe('Nitro Fire Energy');
    expect(englishProductName('Nidoran [M] [Peck | Horn Attack]')).toBe('Nidoran ♂');
    expect(englishProductName('Nidoran [F]')).toBe('Nidoran ♀');
    expect(englishProductName('Unown [A]')).toBe('Unown [A]');
    expect(englishProductName("  Grimsley's   Move ")).toBe("Grimsley's Move");
    // Control and bidirectional-override characters are dropped (security review of #64).
    expect(englishProductName('Pika'+'\u202e'+'chu'+'\u0000')).toBe('Pikachu');
  });

  it("keeps the platform's own instant, caps one in the future at now, and reads a bare date as noon in Bogotá", () => {
    const now = Date.parse('2026-12-05T00:00:00Z');
    expect(observedInstant('2026-12-04T15:42:06.736Z', now)).toBe('2026-12-04T15:42:06.736Z');
    expect(observedInstant('2026-12-04T10:42:06-05:00', now)).toBe('2026-12-04T15:42:06.000Z');
    expect(observedInstant('2026-12-06T08:00:00Z', now)).toBe('2026-12-05T00:00:00.000Z');
    expect(observedInstant('2026-12-04', now)).toBe('2026-12-04T17:00:00.000Z');
    expect([observedInstant('yesterday', now), observedInstant(null, now), observedInstant(1_733_000_000, now)]).toEqual([null, null, null]);
  });
});

describe('TcgdexFeed', () => {
  it('opens a run with each international set in English and Spanish names, then the Japanese sets', async () => {
    const feed = feedOver(fakeApi(world()));
    expect(await feed.openRun()).toEqual({
      sourceName: 'tcgdex', totalRows: 7,
      sets: [
        { code: 'SV3.5', name: '151', nameEs: '151', era: 'SV', releaseDate: '2023-09-22', cardCount: 2 },
        { code: 'ME1', name: 'Mega Evolution', nameEs: 'Megaevolución', era: 'ME', releaseDate: '2025-09-26', cardCount: 1 },
        { code: 'JA-SV2A', name: 'ポケモンカード151', nameEs: null, era: 'SV', releaseDate: '2023-06-16', cardCount: 1 },
      ],
    });
  });

  it('reads English then Spanish per set, then Japanese, each sorted by number; only English carries TCGplayer, every language Cardmarket', async () => {
    const feed = feedOver(fakeApi(world()));
    await feed.openRun();
    const { rows, done } = await feed.readRows(0, 10);
    expect(done).toBe(true);
    expect(rows.map((r) => [r.rowNumber, r.row.externalKey, r.row.usdCents])).toEqual([
      [1, 'tcgdex-en-sv03.5-001', 20], [2, 'tcgdex-en-sv03.5-199', 29278],
      [3, 'tcgdex-es-sv03.5-001', null], [4, 'tcgdex-es-sv03.5-199', null],
      [5, 'tcgdex-en-me01-170', null], [6, 'tcgdex-es-me01-170', null],
      [7, 'tcgdex-ja-SV2a-201', null],
    ]);
    const byKey = new Map(rows.map((r) => [r.row.externalKey, r.row]));
    expect(byKey.get('tcgdex-en-sv03.5-199')).toEqual({
      externalKey: 'tcgdex-en-sv03.5-199', language: 'en', setCode: 'SV3.5', number: '199', name: 'Charizard ex', kind: 'card', eraCode: 'SV',
      pokemon: 'Charizard', colour: 'red', style: 'special illustration rare', rarity: 'Special illustration rare', artist: 'miki kudo',
      imageUrl: 'https://assets.tcgdex.net/en/sv/sv03.5/199/high.webp', usdCents: 29278, observedAt: '2026-12-03T15:42:25.147Z', priceSource: 'tcgplayer',
      eurCents: 26840, eurObservedAt: '2026-12-04T01:02:03.000Z', eurPriceSource: 'cardmarket', cardmarketProductId: 735000,
    });
    // Spanish: its own name and image, the English record's rarity, filters and Cardmarket price (every language), no TCGplayer.
    expect(byKey.get('tcgdex-es-sv03.5-199')).toMatchObject({
      language: 'es', name: 'Charizard ex', imageUrl: 'https://assets.tcgdex.net/es/sv/sv03.5/199/high.webp',
      pokemon: 'Charizard', colour: 'red', rarity: 'Special illustration rare', usdCents: null, observedAt: null, priceSource: null,
      eurCents: 26840, eurPriceSource: 'cardmarket',
    });
    expect(byKey.get('tcgdex-es-me01-170')).toMatchObject({ name: 'Investigación de Profesores', pokemon: null, colour: null, style: 'regular', imageUrl: null });
    expect(byKey.get('tcgdex-ja-SV2a-201')).toMatchObject({
      language: 'ja', setCode: 'JA-SV2A', number: '201', name: 'リザードンex', pokemon: 'Charizard', usdCents: null, eurCents: 31282, eurObservedAt: null, eurPriceSource: 'cardmarket',
      cardmarketProductId: null,
    });
    expect(byKey.get('tcgdex-en-me01-170')).toMatchObject({ usdCents: null, eurCents: null, eurPriceSource: null });

    const codes = ['SV3.5', 'ME1', 'JA-SV2A'];
    for (const { row } of rows) expect(validateRow(row, context(codes))).toMatchObject({ ok: true });
    expect(validateRow(byKey.get('tcgdex-en-sv03.5-199')!, context(codes))).toMatchObject({
      row: { language: 'en', rarity: 'Special illustration rare' }, price: { usdCents: 29278, source: 'tcgplayer', observedAt: '2026-12-03T15:42:25.147Z' },
    });
    expect(validateRow(byKey.get('tcgdex-es-sv03.5-199')!, context(codes))).toMatchObject({
      row: { language: 'es' }, price: null, eurPrice: { eurCents: 26840, source: 'cardmarket', observedAt: '2026-12-04T01:02:03.000Z' },
    });
    // A Japanese price without Cardmarket's date is observed at the batch's now.
    expect(validateRow(byKey.get('tcgdex-ja-SV2a-201')!, context(codes))).toMatchObject({ price: null, eurPrice: { eurCents: 31282, observedAt: '2026-12-04T15:00:00Z' } });
  });

  it('reads every printing once whatever the batch size, and marks the batch ending on the last one done', async () => {
    const feed = feedOver(fakeApi(world()));
    await feed.openRun();
    const seen: number[] = [];
    let cursor = 0;
    for (let guard = 0; guard < 10; guard++) {
      const { rows, done } = await feed.readRows(cursor, 3);
      seen.push(...rows.map((r) => r.rowNumber));
      cursor += rows.length;
      if (done) break;
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect((await feed.readRows(4, 3)).done).toBe(true);
    expect((await feed.readRows(3, 3)).done).toBe(false);
  });

  it('fetches each card record once per plan, the English one serving its Spanish printing, and reuses the plan', async () => {
    let clock = 0;
    const api = fakeApi(world());
    const feed = feedOver(api, { now: () => clock, planTtlMs: 1000 });
    await feed.openRun();
    await feed.readRows(0, 10);
    const first = api.calls.length;
    expect(api.calls.filter((p) => p.includes('/cards/')).sort()).toEqual([
      '/v2/en/cards/me01-170', '/v2/en/cards/sv03.5-001', '/v2/en/cards/sv03.5-199', '/v2/ja/cards/SV2a-201',
    ]);
    clock = 999;
    await feed.openRun();
    await feed.readRows(0, 10);
    expect(api.calls.length).toBe(first);
    clock = 1000;
    await feed.openRun();
    expect(api.calls.length).toBeGreaterThan(first);
  });

  it('reads only the listed languages and sets', async () => {
    const api = fakeApi(world());
    const feed = feedOver(api, { languages: ['en'], setIds: ['SV03.5'] });
    expect((await feed.openRun()).sets.map((s) => s.code)).toEqual(['SV3.5']);
    expect((await feed.readRows(0, 10)).rows.map((r) => r.row.externalKey)).toEqual(['tcgdex-en-sv03.5-001', 'tcgdex-en-sv03.5-199']);
    expect(api.calls.some((p) => p.startsWith('/v2/es/') || p.startsWith('/v2/ja/'))).toBe(false);
  });

  it('gives a Spanish promo or Energy without an image the English one, never a Spanish Trainer or a Japanese card', async () => {
    const w = world();
    const promo = (lang: string): FakeCard => ({ id: 'svp-085', localId: '085', name: 'Pikachu', category: 'Pokemon', ...(lang === 'en' ? { image: 'https://assets.tcgdex.net/en/sv/svp/085' } : {}) });
    const energy = (lang: string): FakeCard => ({
      id: 'sve-001', localId: '001', name: lang === 'es' ? 'Energía Planta Básica' : 'Basic Grass Energy', category: lang === 'es' ? 'Energía' : 'Energy',
      ...(lang === 'en' ? { image: 'https://assets.tcgdex.net/en/sv/sve/001' } : {}),
    });
    Object.assign(w.series.en, { sv: ['sv03.5', 'svp', 'sve'] });
    Object.assign(w.sets.en, { svp: { id: 'svp', name: 'Promos', serie: 'sv', cards: [promo('en')] }, sve: { id: 'sve', name: 'Energies', serie: 'sv', cards: [energy('en')] } });
    Object.assign(w.sets.es, { svp: { id: 'svp', name: 'Promos', serie: 'sv', cards: [promo('es')] }, sve: { id: 'sve', name: 'Energías', serie: 'sv', cards: [energy('es')] } });
    const { image: _image, ...imageless } = w.sets.ja.SV2a.cards[0]!;
    w.sets.ja.SV2a.cards = [imageless];
    const feed = feedOver(fakeApi(w));
    await feed.openRun();
    const byKey = new Map((await feed.readRows(0, 50)).rows.map((r) => [r.row.externalKey, r.row]));
    expect(byKey.get('tcgdex-es-svp-085')?.imageUrl).toBe('https://assets.tcgdex.net/en/sv/svp/085/high.webp');
    expect(byKey.get('tcgdex-es-sve-001')?.imageUrl).toBe('https://assets.tcgdex.net/en/sv/sve/001/high.webp');
    expect(byKey.get('tcgdex-es-me01-170')?.imageUrl).toBeNull();
    expect(byKey.get('tcgdex-ja-SV2a-201')?.imageUrl).toBeNull();
  });

  it('keeps a printing whose card record is missing, with its listing fields only', async () => {
    const w = world();
    w.sets.en['sv03.5'].cards = [bulbasaur('en')];
    w.sets.es['sv03.5'].cards.push({ id: 'sv03.5-210', localId: '210', name: 'Solo en español' });
    const feed = feedOver(fakeApi(w), { languages: ['es'] });
    await feed.openRun();
    const row = (await feed.readRows(0, 10)).rows.find((r) => r.row.externalKey === 'tcgdex-es-sv03.5-210')!.row;
    expect(row).toMatchObject({ name: 'Solo en español', number: '210', rarity: null, pokemon: null, style: null, imageUrl: null });
  });

  it("reads Cardmarket's public product catalog: each product's metacard and cleaned name, invalid ones skipped (decision log Impl-2 #64)", async () => {
    const asked: string[] = [];
    const products = [
      { idProduct: 850584, name: "Grimsley's Move", idMetacard: 454817 },
      { idProduct: 857665, name: "Grimsley's Move", idMetacard: 454817 },
      { idProduct: 900001, name: 'Nitro [R] Energy', idMetacard: null },
      { idProduct: 0, name: 'Broken', idMetacard: 1 },
      { idProduct: 900002, name: '', idMetacard: 2 },
      { idProduct: 2_147_483_648, name: 'Too big', idMetacard: 3 },
      { idProduct: 900003, name: 'x'.repeat(201), idMetacard: 4 },
      { idProduct: 900004, name: 'Metacard too big', idMetacard: 2_147_483_648 },
      null,
    ];
    const feed = feedOver({ fetch: (async (input: string | URL) => { asked.push(String(input)); return Response.json({ version: 1, products }); }) as typeof fetch, calls: [] });
    expect(await feed.productCatalog()).toEqual([
      { productId: 850584, metacardId: 454817, name: "Grimsley's Move" },
      { productId: 857665, metacardId: 454817, name: "Grimsley's Move" },
      { productId: 900001, metacardId: null, name: 'Nitro Fire Energy' },
      { productId: 900004, metacardId: null, name: 'Metacard too big' },
    ]);
    expect(asked).toEqual(['https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_6.json']);
    const down = feedOver({ fetch: (async () => new Response('no', { status: 503 })) as typeof fetch, calls: [] });
    await expect(down.productCatalog()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    const unreachable = feedOver({ fetch: (async () => { throw new TypeError('fetch failed'); }) as typeof fetch, calls: [] });
    await expect(unreachable.productCatalog()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    // Security review of #64: an answer over 64 MB is refused, by its declared length or while it is read; so is one that is not JSON.
    const declared = feedOver({ fetch: (async () => new Response('{}', { headers: { 'content-length': String(65 * 1024 * 1024) } })) as typeof fetch, calls: [] });
    await expect(declared.productCatalog()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    const chunk = new Uint8Array(1024 * 1024);
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({ pull(controller) { sent++; controller.enqueue(chunk); } });
    const streamed = feedOver({ fetch: (async () => new Response(endless)) as typeof fetch, calls: [] });
    await expect(streamed.productCatalog()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    expect(sent).toBeLessThan(70);
    const garbled = feedOver({ fetch: (async () => new Response('<html>')) as typeof fetch, calls: [] });
    await expect(garbled.productCatalog()).rejects.toMatchObject({ code: 'FeedUnavailable' });
  });

  it('retries a 5xx after each pause; refuses an unknown series or set; records why a call failed', async () => {
    const retried = feedOver(fakeApi(world(), 502, 503));
    expect((await retried.openRun()).totalRows).toBe(7);

    await expect(feedOver(fakeApi(world()), { series: ['xy'] }).openRun()).rejects.toMatchObject({ code: 'FeedUnknownSet' });
    await expect(feedOver(fakeApi(world()), { setIds: ['sv99'] }).openRun()).rejects.toMatchObject({ code: 'FeedUnknownSet' });
    await expect(feedOver(fakeApi(world(), 429)).openRun()).rejects.toMatchObject({ code: 'FeedRateLimited' });
    // One series in one language: the first request is the only one in flight, so it takes all three 500s.
    await expect(feedOver(fakeApi(world(), 500, 500, 500), { series: ['sv'], languages: ['en'] }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable' });
  });
});
