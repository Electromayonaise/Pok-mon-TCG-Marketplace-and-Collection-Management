// Driven adapter: the catalog feed from Scrydex's Pokémon API (decision log Impl-2 #52), the paid source that replaces
// pokemontcg.io's prices, which stopped updating on 2026-10-15. Same run shape as PokemonTcgFeed: the configured
// expansions in order, each one's cards sorted by number, one feed row per card.
//   - Auth: `X-Api-Key` and `X-Team-ID` on every call, never logged. One request costs one credit; a 200-card set is
//     three requests (the expansion and two pages of 100).
//   - Price: the near-mint raw market price in USD (`include=prices`), from the first variant a listing most likely
//     is. Scrydex gives no per-price date, so validateRow observes it at the batch's now.
//   - Keys: Scrydex card ids follow pokemontcg.io's `<set>-<number>` (sv3pt5-6), so rows keep the `ptcg-` external
//     key and a switch of source updates the same catalog entries instead of duplicating them.
import { setTimeout as pause } from 'node:timers/promises';
import type { CatalogFeedSource, FeedSourceRow, FeedSourceSet } from '../../../shared-kernel/external.js';
import { attributesOf, eraOf, isoDate, numberOf, setCodeOf } from './pokemontcg.js';

export interface ScrydexFeedOptions {
  /** Scrydex expansion ids, in the order the run reads them ("sv3pt5", "zsv10pt5"). */
  expansionIds: readonly string[];
  apiKey: string;
  teamId: string;
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
  /** Pauses before each retry of a 5xx or missing answer; its length is the number of retries. */
  retryDelaysMs?: readonly number[];
  wait?: (ms: number) => Promise<void>;
}

interface ApiExpansion {
  id: string;
  name: string;
  release_date?: string;
  total?: number;
}

interface ApiPrice {
  type?: string;
  condition?: string;
  market?: number | null;
  low?: number | null;
  currency?: string;
}

export interface ScrydexCard {
  id: string;
  name: string;
  supertype?: string;
  number: string;
  artist?: string;
  rarity?: string;
  types?: string[];
  images?: { type?: string; small?: string; medium?: string; large?: string }[];
  variants?: { name: string; prices?: ApiPrice[] }[];
}

const PAGE_SIZE = 100;
const SOURCE_NAME = 'scrydex';
/** The variant read first: the one a plain listing of the card most likely is. */
const VARIANTS = ['holofoil', 'normal', 'reverseHolofoil', 'unlimitedHolofoil', 'unlimited', 'firstEditionHolofoil', 'firstEdition'];

/** The near-mint raw USD price of a variant: its market price, else its low. */
function nearMint(prices: readonly ApiPrice[] | undefined): number | null {
  const p = prices?.find((x) => x.type === 'raw' && (x.condition ?? 'NM') === 'NM' && (x.currency ?? 'USD') === 'USD');
  const value = p ? (typeof p.market === 'number' ? p.market : p.low) : null;
  return typeof value === 'number' && value >= 0 ? value : null;
}

/** One Scrydex card as a feed row; its price, when Scrydex has one, in USD cents. */
export function scrydexRowOf(card: ScrydexCard, expansionId: string): FeedSourceRow {
  const variants = [...(card.variants ?? [])].sort((a, b) => rank(a.name) - rank(b.name));
  const usd = variants.map((v) => nearMint(v.prices)).find((x) => x !== null) ?? null;
  const front = card.images?.find((i) => (i.type ?? 'front') === 'front');
  return {
    externalKey: `ptcg-${card.id}`,
    setCode: setCodeOf(expansionId),
    number: numberOf(card.number),
    name: card.name,
    kind: 'card',
    eraCode: eraOf(expansionId),
    ...attributesOf(card),
    artist: card.artist ?? null,
    imageUrl: front?.large ?? front?.medium ?? front?.small ?? null,
    usdCents: usd === null ? null : Math.round(usd * 100),
    observedAt: null,
  };
}

function rank(name: string): number {
  const i = VARIANTS.indexOf(name);
  return i === -1 ? VARIANTS.length : i;
}

function byNumber(a: ScrydexCard, b: ScrydexCard): number {
  const n = (c: ScrydexCard) => Number.parseInt(/\d+/.exec(c.number)?.[0] ?? '0', 10);
  return n(a) - n(b) || a.number.localeCompare(b.number) || a.id.localeCompare(b.id);
}

export class ScrydexFeed implements CatalogFeedSource {
  private readonly fetch: typeof fetch;
  private readonly baseUrl: string;
  private readonly wait: (ms: number) => Promise<void>;
  private cards = new Map<string, ScrydexCard[]>();

  constructor(private readonly options: ScrydexFeedOptions) {
    if (options.expansionIds.length === 0) throw new Error('ScrydexFeed: no expansion ids');
    this.fetch = options.fetch ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? 'https://api.scrydex.com/pokemon/v1').replace(/\/$/, '');
    this.wait = options.wait ?? ((ms) => pause(ms));
  }

  async openRun(): Promise<{ sourceName: string; totalRows: number; sets: FeedSourceSet[] }> {
    this.cards = new Map();
    const sets: FeedSourceSet[] = [];
    for (const id of this.options.expansionIds) {
      const e = (await this.get<{ data: ApiExpansion }>(`/expansions/${encodeURIComponent(id)}`, true))?.data;
      if (!e) throw Object.assign(new Error(`scrydex has no expansion ${id}`), { code: 'FeedUnknownSet' });
      const cardCount = Number.isSafeInteger(e.total) && e.total! >= 0 ? e.total! : null;
      sets.push({ code: setCodeOf(id), name: e.name, era: eraOf(id), releaseDate: isoDate(e.release_date), cardCount });
    }
    return { sourceName: SOURCE_NAME, totalRows: sets.reduce((n, s) => n + (s.cardCount ?? 0), 0), sets };
  }

  async readRows(cursor: number, limit: number): Promise<{ rows: { rowNumber: number; row: FeedSourceRow }[]; done: boolean }> {
    const rows: { rowNumber: number; row: FeedSourceRow }[] = [];
    let offset = 0;
    for (const id of this.options.expansionIds) {
      const cards = await this.cardsOf(id);
      for (let i = Math.max(cursor - offset, 0); i < cards.length && rows.length < limit; i++) {
        rows.push({ rowNumber: offset + i + 1, row: scrydexRowOf(cards[i]!, id) });
      }
      offset += cards.length;
      if (rows.length === limit) return { rows, done: id === this.options.expansionIds.at(-1) && cursor + limit >= offset };
    }
    return { rows, done: true };
  }

  private async cardsOf(id: string): Promise<ScrydexCard[]> {
    const cached = this.cards.get(id);
    if (cached) return cached;
    const cards: ScrydexCard[] = [];
    for (let page = 1; ; page++) {
      const body = await this.get<{ data: ScrydexCard[]; totalCount?: number }>(`/expansions/${encodeURIComponent(id)}/cards?include=prices&page=${page}&page_size=${PAGE_SIZE}`);
      cards.push(...body.data);
      if (body.data.length < PAGE_SIZE || (body.totalCount !== undefined && cards.length >= body.totalCount)) break;
    }
    cards.sort(byNumber);
    this.cards.set(id, cards);
    return cards;
  }

  /** One GET with the run's failure codes: `FeedRateLimited` on 429, `FeedUnavailable` on any other failure. */
  private async get<T>(path: string, missingIsNull: true): Promise<T | null>;
  private async get<T>(path: string): Promise<T>;
  private async get<T>(path: string, missingIsNull = false): Promise<T | null> {
    const headers = { accept: 'application/json', 'X-Api-Key': this.options.apiKey, 'X-Team-ID': this.options.teamId };
    const delays = this.options.retryDelaysMs ?? [1_000, 3_000];
    for (let attempt = 0; ; attempt++) {
      let failure: Error;
      let response: Response | null = null;
      try {
        response = await this.fetch(`${this.baseUrl}${path}`, { headers, signal: AbortSignal.timeout(this.options.timeoutMs ?? 30_000) });
      } catch (error) {
        failure = new Error('scrydex unreachable', { cause: error });
      }
      if (response !== null) {
        if (response.ok) return (await response.json()) as T;
        if (response.status === 404 && missingIsNull) return null;
        failure = new Error(`scrydex answered ${response.status}`);
        if (response.status < 500) throw Object.assign(failure, { code: response.status === 429 ? 'FeedRateLimited' : 'FeedUnavailable' });
      }
      if (attempt >= delays.length) throw Object.assign(failure!, { code: 'FeedUnavailable' });
      await this.wait(delays[attempt]!);
    }
  }
}
