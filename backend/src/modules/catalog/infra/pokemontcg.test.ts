// The pokemontcg.io feed adapter (decision log Impl-2 #51) against a fake fetch: the set and card mapping, the paging
// and cursor across sets, and the failure codes a run records. No network.
import { describe, expect, it } from 'vitest';
import { validateRow } from '../domain/cat.js';
import { eraOf, numberOf, PokemonTcgFeed, rowOf, setCodeOf } from './pokemontcg.js';

type Card = Parameters<typeof rowOf>[0];

const card = (setId: string, n: string, o: Partial<Card> = {}): Card => ({
  id: `${setId}-${n}`, name: `Carta ${n}`, supertype: 'Pokémon', number: n, artist: 'Ken Sugimori', rarity: 'Common', types: ['Fire'],
  images: { large: `https://images.pokemontcg.io/${setId}/${n}_hires.png` },
  tcgplayer: { updatedAt: '2026/12/03', prices: { normal: { market: 0.37 } } }, ...o,
});

/**
 * A fake pokemontcg.io: sets by id and cards by set, paged as the API pages; records every URL and header asked for.
 * `statuses` are answered first, one per call, before the fake answers normally.
 */
function fakeApi(sets: Record<string, { name: string; total: number; cards: Card[] }>, ...statuses: number[]) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  const fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const status = statuses.shift();
    if (status !== undefined) return new Response('error code: 502', { status });
    const q = url.searchParams.get('q') ?? '';
    const setPath = /\/sets\/([a-z0-9]+)$/.exec(url.pathname);
    if (setPath) {
      const s = sets[setPath[1]!];
      return s ? Response.json({ data: { id: setPath[1], name: s.name, releaseDate: '2023/09/22', total: s.total } }) : Response.json({ error: { code: 404 } }, { status: 404 });
    }
    const setId = /set\.id:([a-z0-9]+)/.exec(q)![1]!;
    const page = Number(url.searchParams.get('page'));
    const size = Number(url.searchParams.get('pageSize'));
    const all = sets[setId]?.cards ?? [];
    return Response.json({ data: all.slice((page - 1) * size, page * size), totalCount: all.length });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

describe('pokemontcg.io codes', () => {
  it('writes the set code as a collector reads it, the era as the id letters, and pads a plain number', () => {
    expect([setCodeOf('sv3pt5'), setCodeOf('swsh12pt5'), setCodeOf('sv8'), setCodeOf('svp')]).toEqual(['SV3.5', 'SWSH12.5', 'SV8', 'SVP']);
    expect([eraOf('sv3pt5'), eraOf('swsh12pt5'), eraOf('base1')]).toEqual(['SV', 'SWSH', 'BASE']);
    expect([numberOf('1'), numberOf('25'), numberOf('165'), numberOf('TG05'), numberOf('SV001')]).toEqual(['001', '025', '165', 'TG05', 'SV001']);
  });
});

describe('rowOf', () => {
  it('maps a priced Pokémon card to a row validateRow accepts, with its USD market price and TCGplayer date', () => {
    const row = rowOf(card('sv3pt5', '6', { name: 'Charizard ex', rarity: 'Double Rare', tcgplayer: { updatedAt: '2026/12/03', prices: { holofoil: { market: 12.345 }, normal: { market: 1 } } } }), 'sv3pt5');
    expect(row).toEqual({
      externalKey: 'ptcg-sv3pt5-6', setCode: 'SV3.5', number: '006', name: 'Charizard ex', kind: 'card', eraCode: 'SV',
      pokemon: 'Charizard', colour: 'red', style: 'holo', artist: 'Ken Sugimori', imageUrl: 'https://images.pokemontcg.io/sv3pt5/6_hires.png',
      usdCents: 1235, observedAt: '2026-12-03T00:00:00Z',
    });
    const verdict = validateRow(row, { knownSetCodes: new Set(['SV3.5']), now: '2026-12-04T15:00:00Z', copPerUsdCentavos: () => null });
    expect(verdict).toMatchObject({ ok: true, price: { usdCents: 1235, cop: null, observedAt: '2026-12-03T00:00:00.000Z' } });
  });

  it('a trainer has no Pokémon or colour; an unpriced card has no price or date; a rare keeps its printed rarity', () => {
    const trainer = rowOf(card('sv1', '180', { name: 'Professor\'s Research', supertype: 'Trainer', types: [], rarity: 'Special Illustration Rare', tcgplayer: {} }), 'sv1');
    expect(trainer).toMatchObject({ pokemon: null, colour: null, style: 'special illustration rare', usdCents: null, observedAt: null });
  });

  it('falls back to the mid price when no variant has a market price', () => {
    expect(rowOf(card('sv1', '1', { tcgplayer: { updatedAt: '2026/12/01', prices: { reverseHolofoil: { market: null, mid: 0.5 } } } }), 'sv1')).toMatchObject({ usdCents: 50 });
  });
});

describe('PokemonTcgFeed', () => {
  const twoSets = () => fakeApi({
    sv3pt5: { name: 'Scarlet & Violet—151', total: 3, cards: [card('sv3pt5', '10'), card('sv3pt5', '2'), card('sv3pt5', '1')] },
    sv8: { name: 'Surging Sparks', total: 2, cards: [card('sv8', '5'), card('sv8', 'TG01')] },
  });

  it('opens a run with the configured sets in order, and sends the API key as a header', async () => {
    const api = twoSets();
    const feed = new PokemonTcgFeed({ setIds: ['sv8', 'sv3pt5'], apiKey: 'secreto', fetch: api.fetch });
    expect(await feed.openRun()).toEqual({
      sourceName: 'pokemontcg.io', totalRows: 5,
      sets: [
        { code: 'SV8', name: 'Surging Sparks', era: 'SV', releaseDate: '2023-09-22', cardCount: 2 },
        { code: 'SV3.5', name: 'Scarlet & Violet—151', era: 'SV', releaseDate: '2023-09-22', cardCount: 3 },
      ],
    });
    expect(api.calls[0]!.headers['X-Api-Key']).toBe('secreto');
  });

  it('reads every card once, set by set and sorted by number, whatever the batch size', async () => {
    const feed = new PokemonTcgFeed({ setIds: ['sv3pt5', 'sv8'], fetch: twoSets().fetch });
    await feed.openRun();
    const read: { rowNumber: number; key: unknown }[] = [];
    let cursor = 0;
    for (;;) {
      const batch = await feed.readRows(cursor, 2);
      read.push(...batch.rows.map((r) => ({ rowNumber: r.rowNumber, key: r.row.externalKey })));
      cursor += batch.rows.length;
      if (batch.done) break;
    }
    expect(read).toEqual([
      { rowNumber: 1, key: 'ptcg-sv3pt5-1' }, { rowNumber: 2, key: 'ptcg-sv3pt5-2' }, { rowNumber: 3, key: 'ptcg-sv3pt5-10' },
      { rowNumber: 4, key: 'ptcg-sv8-TG01' }, { rowNumber: 5, key: 'ptcg-sv8-5' },
    ]);
    expect(await feed.readRows(5, 2)).toEqual({ rows: [], done: true });
  });

  it('marks the batch that ends exactly on the last card done', async () => {
    const feed = new PokemonTcgFeed({ setIds: ['sv3pt5', 'sv8'], fetch: twoSets().fetch });
    await feed.openRun();
    expect((await feed.readRows(0, 5)).done).toBe(true);
    expect((await feed.readRows(0, 3)).done).toBe(false);
  });

  it('pages a set larger than one page', async () => {
    const big = Array.from({ length: 251 }, (_, k) => card('sv1', String(k + 1)));
    const api = fakeApi({ sv1: { name: 'Scarlet & Violet', total: 251, cards: big } });
    const feed = new PokemonTcgFeed({ setIds: ['sv1'], fetch: api.fetch });
    await feed.openRun();
    const batch = await feed.readRows(0, 500);
    expect(batch.rows).toHaveLength(251);
    expect(batch.done).toBe(true);
    expect(api.calls.filter((c) => c.url.pathname.endsWith('/cards')).map((c) => c.url.searchParams.get('page'))).toEqual(['1', '2']);
  });

  it('retries a 5xx or a missing answer after each pause, then reads on', async () => {
    const waits: number[] = [];
    const api = fakeApi({ sv1: { name: 'Scarlet & Violet', total: 1, cards: [card('sv1', '1')] } }, 502, 500);
    const feed = new PokemonTcgFeed({ setIds: ['sv1'], fetch: api.fetch, retryDelaysMs: [10, 20], wait: async (ms) => { waits.push(ms); } });
    expect((await feed.openRun()).sets).toHaveLength(1);
    expect(waits).toEqual([10, 20]);
    expect((await feed.readRows(0, 10)).rows).toHaveLength(1);
    expect(api.calls).toHaveLength(4);
  });

  it('refuses a set the API does not know, and records why a call failed', async () => {
    const noWait = { retryDelaysMs: [0, 0], wait: async () => {} };
    await expect(new PokemonTcgFeed({ setIds: ['sv3pt5', 'zz9'], fetch: twoSets().fetch }).openRun()).rejects.toMatchObject({ code: 'FeedUnknownSet' });
    // A 429 is the daily quota: no retry.
    const limited = fakeApi({}, 429);
    await expect(new PokemonTcgFeed({ setIds: ['sv1'], fetch: limited.fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedRateLimited' });
    expect(limited.calls).toHaveLength(1);
    await expect(new PokemonTcgFeed({ setIds: ['sv1'], fetch: fakeApi({}, 403).fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    const down = fakeApi({}, 503, 503, 503);
    await expect(new PokemonTcgFeed({ setIds: ['sv1'], fetch: down.fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable', message: 'pokemontcg.io answered 503' });
    expect(down.calls).toHaveLength(3);
    const offline = (async () => { throw new DOMException('timed out', 'TimeoutError'); }) as typeof fetch;
    await expect(new PokemonTcgFeed({ setIds: ['sv1'], fetch: offline, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable', message: 'pokemontcg.io unreachable' });
    expect(() => new PokemonTcgFeed({ setIds: [] })).toThrow(/no set ids/);
  });
});
