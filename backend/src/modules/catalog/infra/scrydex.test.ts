// The Scrydex feed adapter (decision log Impl-2 #52) against a fake fetch: the card and price mapping, the paging and
// cursor across expansions, the auth headers, and the failure codes a run records. No network.
import { describe, expect, it } from 'vitest';
import { validateRow } from '../domain/cat.js';
import { ScrydexFeed, scrydexRowOf, type ScrydexCard } from './scrydex.js';

const card = (exp: string, n: string, o: Partial<ScrydexCard> = {}): ScrydexCard => ({
  id: `${exp}-${n}`, name: `Carta ${n}`, supertype: 'Pokémon', number: n, artist: 'Ken Sugimori', rarity: 'Common', types: ['Fire'],
  images: [{ type: 'front', small: `https://images.scrydex.com/pokemon/${exp}-${n}/small`, large: `https://images.scrydex.com/pokemon/${exp}-${n}/large` }],
  variants: [{ name: 'normal', prices: [{ type: 'raw', condition: 'NM', market: 0.37, low: 0.2, currency: 'USD' }] }], ...o,
});

function fakeApi(exps: Record<string, { name: string; total: number; cards: ScrydexCard[] }>, ...statuses: number[]) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  const fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const status = statuses.shift();
    if (status !== undefined) return new Response('error', { status });
    const one = /\/expansions\/([a-z0-9]+)$/.exec(url.pathname);
    if (one) {
      const e = exps[one[1]!];
      return e ? Response.json({ data: { id: one[1], name: e.name, release_date: '2023/09/22', total: e.total } }) : Response.json({ error: 'not found' }, { status: 404 });
    }
    const id = /\/expansions\/([a-z0-9]+)\/cards$/.exec(url.pathname)![1]!;
    const page = Number(url.searchParams.get('page'));
    const size = Number(url.searchParams.get('page_size'));
    const all = exps[id]?.cards ?? [];
    return Response.json({ status: 'success', data: all.slice((page - 1) * size, page * size), page, pageSize: size, totalCount: all.length });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const auth = { apiKey: 'llave', teamId: 'equipo' };

describe('scrydexRowOf', () => {
  it('maps a card to a row validateRow accepts, keyed as pokemontcg.io keys it, with the NM raw USD market price', () => {
    const row = scrydexRowOf(card('sv3pt5', '6', {
      name: 'Charizard ex', rarity: 'Double Rare',
      variants: [
        { name: 'reverseHolofoil', prices: [{ type: 'raw', condition: 'NM', market: 99, currency: 'USD' }] },
        { name: 'holofoil', prices: [{ type: 'graded', market: 500, currency: 'USD' }, { type: 'raw', condition: 'LP', market: 10, currency: 'USD' }, { type: 'raw', condition: 'NM', market: 12.345, currency: 'USD' }] },
      ],
    }), 'sv3pt5');
    expect(row).toEqual({
      externalKey: 'ptcg-sv3pt5-6', setCode: 'SV3.5', number: '006', name: 'Charizard ex', kind: 'card', eraCode: 'SV',
      pokemon: 'Charizard', colour: 'red', style: 'holo', artist: 'Ken Sugimori', imageUrl: 'https://images.scrydex.com/pokemon/sv3pt5-6/large',
      usdCents: 1235, observedAt: null,
    });
    expect(validateRow(row, { knownSetCodes: new Set(['SV3.5']), now: '2026-12-04T15:00:00Z', copPerUsdCentavos: () => null })).toMatchObject({ ok: true });
  });

  it('falls back to the low price, ignores JPY, and leaves an unpriced card without a price', () => {
    expect(scrydexRowOf(card('sv1', '1', { variants: [{ name: 'normal', prices: [{ type: 'raw', condition: 'NM', market: null, low: 0.5, currency: 'USD' }] }] }), 'sv1')).toMatchObject({ usdCents: 50 });
    expect(scrydexRowOf(card('sv1', '2', { variants: [{ name: 'normal', prices: [{ type: 'raw', condition: 'NM', market: 300, currency: 'JPY' }] }] }), 'sv1')).toMatchObject({ usdCents: null });
    expect(scrydexRowOf(card('sv1', '3', { variants: [] }), 'sv1')).toMatchObject({ usdCents: null, observedAt: null });
  });
});

describe('ScrydexFeed', () => {
  const two = () => fakeApi({
    sv3pt5: { name: '151', total: 3, cards: [card('sv3pt5', '10'), card('sv3pt5', '2'), card('sv3pt5', '1')] },
    sv8: { name: 'Surging Sparks', total: 2, cards: [card('sv8', '5'), card('sv8', 'TG01')] },
  });

  it('opens a run with the expansions in order, sending both auth headers', async () => {
    const api = two();
    const run = await new ScrydexFeed({ expansionIds: ['sv8', 'sv3pt5'], ...auth, fetch: api.fetch }).openRun();
    expect(run).toEqual({
      sourceName: 'scrydex', totalRows: 5,
      sets: [
        { code: 'SV8', name: 'Surging Sparks', era: 'SV', releaseDate: '2023-09-22', cardCount: 2 },
        { code: 'SV3.5', name: '151', era: 'SV', releaseDate: '2023-09-22', cardCount: 3 },
      ],
    });
    expect(api.calls[0]!.headers).toMatchObject({ 'X-Api-Key': 'llave', 'X-Team-ID': 'equipo' });
  });

  it('reads every card once, set by set and sorted by number, asking for prices, across pages', async () => {
    const big = Array.from({ length: 101 }, (_, k) => card('sv1', String(k + 1)));
    const api = fakeApi({ ...{ sv1: { name: 'SV', total: 101, cards: big } } });
    const feed = new ScrydexFeed({ expansionIds: ['sv1'], ...auth, fetch: api.fetch });
    await feed.openRun();
    const batch = await feed.readRows(0, 500);
    expect(batch.rows).toHaveLength(101);
    expect(batch.done).toBe(true);
    const pages = api.calls.filter((c) => c.url.pathname.endsWith('/cards'));
    expect(pages.map((c) => c.url.searchParams.get('page'))).toEqual(['1', '2']);
    expect(pages[0]!.url.searchParams.get('include')).toBe('prices');

    const feed2 = new ScrydexFeed({ expansionIds: ['sv3pt5', 'sv8'], ...auth, fetch: two().fetch });
    await feed2.openRun();
    const first = await feed2.readRows(0, 3);
    expect(first.rows.map((r) => r.row.externalKey)).toEqual(['ptcg-sv3pt5-1', 'ptcg-sv3pt5-2', 'ptcg-sv3pt5-10']);
    expect(first.done).toBe(false);
    const rest = await feed2.readRows(3, 3);
    expect(rest.rows.map((r) => [r.rowNumber, r.row.externalKey])).toEqual([[4, 'ptcg-sv8-TG01'], [5, 'ptcg-sv8-5']]);
    expect(rest.done).toBe(true);
  });

  it('refuses an unknown expansion and records why a call failed', async () => {
    const noWait = { retryDelaysMs: [0, 0], wait: async () => {} };
    await expect(new ScrydexFeed({ expansionIds: ['zz9'], ...auth, fetch: two().fetch }).openRun()).rejects.toMatchObject({ code: 'FeedUnknownSet' });
    await expect(new ScrydexFeed({ expansionIds: ['sv8'], ...auth, fetch: fakeApi({}, 429).fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedRateLimited' });
    await expect(new ScrydexFeed({ expansionIds: ['sv8'], ...auth, fetch: fakeApi({}, 401).fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable', message: 'scrydex answered 401' });
    const down = fakeApi({}, 503, 503, 503);
    await expect(new ScrydexFeed({ expansionIds: ['sv8'], ...auth, fetch: down.fetch, ...noWait }).openRun()).rejects.toMatchObject({ code: 'FeedUnavailable' });
    expect(down.calls).toHaveLength(3);
    expect(() => new ScrydexFeed({ expansionIds: [], ...auth })).toThrow(/no expansion ids/);
  });
});
