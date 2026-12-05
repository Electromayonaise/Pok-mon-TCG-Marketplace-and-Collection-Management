// Driven adapter: the catalog feed from pokemontcg.io v2 (decision log Impl-2 #51). It reads the configured sets and
// their cards, and turns each card into one feed row in the ADD-§8.1 shape; validateRow still judges every row.
// Prices are TCGplayer's market price in USD cents, observed on the date TCGplayer last updated them.
import { setTimeout as pause } from 'node:timers/promises';
import type { CatalogFeedSource, FeedSourceRow, FeedSourceSet } from '../../../shared-kernel/external.js';

export interface PokemonTcgFeedOptions {
  /** pokemontcg.io set ids, in the order the run reads them ("sv3pt5", "swsh12pt5"). */
  setIds: readonly string[];
  /** Optional `X-Api-Key`: a higher daily limit. Sent as a header only, never logged. */
  apiKey?: string | null;
  fetch?: typeof fetch;
  baseUrl?: string;
  /** Per request; a slower answer fails the run with `FeedUnavailable`. */
  timeoutMs?: number;
  /**
   * The pauses before each retry of a request that failed with a 5xx or no answer (decision log Impl-2 #51: the search
   * endpoint answers 500 or 502 intermittently). Its length is the number of retries; tests pass zeros.
   */
  retryDelaysMs?: readonly number[];
  /** How a pause is waited; injectable so a test never waits on the clock. */
  wait?: (ms: number) => Promise<void>;
}

/** The fields of a pokemontcg.io v2 set this adapter reads. */
interface ApiSet {
  id: string;
  name: string;
  releaseDate?: string;
  total?: number;
}

/** The fields of a pokemontcg.io v2 card this adapter reads. */
interface ApiCard {
  id: string;
  name: string;
  supertype?: string;
  number: string;
  artist?: string;
  rarity?: string;
  types?: string[];
  images?: { large?: string; small?: string };
  tcgplayer?: { updatedAt?: string; prices?: Record<string, { market?: number | null; mid?: number | null } | undefined> };
}

const PAGE_SIZE = 250;
const SOURCE_NAME = 'pokemontcg.io';
/** The TCGplayer variant read first: the one a plain listing of the card most likely is. */
const VARIANTS = ['holofoil', 'normal', 'reverseHolofoil', '1stEditionHolofoil', 'unlimitedHolofoil', '1stEditionNormal', 'unlimitedNormal'];
/** The energy type a card prints, as the catalog's colour filter names it. */
export const COLOURS: Readonly<Record<string, string>> = {
  Grass: 'green', Fire: 'red', Water: 'blue', Lightning: 'yellow', Psychic: 'purple', Fighting: 'brown',
  Darkness: 'black', Metal: 'grey', Fairy: 'pink', Colorless: 'white', Dragon: 'gold',
};
/** Rarities a collector calls plain; the rest keep their printed name, lower-cased, as the style filter. */
const REGULAR = new Set(['common', 'uncommon', 'rare', 'promo']);
const HOLO = new Set(['rare holo', 'double rare', 'rare holo ex', 'rare holo v', 'rare holo vmax', 'rare holo vstar', 'rare holo gx']);
/** Name suffixes that are a card mechanic, not part of the Pokémon's name ("Venusaur ex" → Venusaur). */
const MECHANIC = /\s+(?:ex|EX|GX|V|VMAX|VSTAR|V-UNION|BREAK|LV\.X|Prime|LEGEND|δ|☆|Star)$/;

/**
 * The catalog's set code for a pokemontcg.io id: upper-cased, with "pt" written as the decimal point a collector
 * reads ("sv3pt5" → "SV3.5", "swsh12pt5" → "SWSH12.5").
 */
export function setCodeOf(id: string): string {
  return id.toUpperCase().replace(/PT(\d+)/, '.$1');
}

/** The era a pokemontcg.io id belongs to: its leading letters ("sv3pt5" → "SV", "swsh12pt5" → "SWSH"). */
export function eraOf(id: string): string {
  return (/^[a-z]+/i.exec(id)?.[0] ?? id).toUpperCase();
}

/** A plain number padded to three digits, as printed ("1" → "001"); a lettered one ("TG05") as it comes. */
export function numberOf(number: string): string {
  return /^\d{1,2}$/.test(number) ? number.padStart(3, '0') : number;
}

/** "2023/09/22" → "2023-09-22"; null when it is no such date. */
export function isoDate(value: string | undefined): string | null {
  const m = value ? /^(\d{4})[/-](\d{2})[/-](\d{2})/.exec(value) : null;
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function styleOf(rarity: string | undefined): string | null {
  if (!rarity) return null;
  const r = rarity.toLowerCase();
  if (REGULAR.has(r)) return 'regular';
  if (HOLO.has(r)) return 'holo';
  return r;
}

/** The catalog filters a card's printed fields give: its Pokémon (name without the mechanic), colour and style. */
export function attributesOf(card: { name: string; supertype?: string; types?: string[]; rarity?: string }): { pokemon: string | null; colour: string | null; style: string | null } {
  const isPokemon = card.supertype === 'Pokémon';
  return {
    pokemon: isPokemon ? card.name.replace(MECHANIC, '') : null,
    colour: isPokemon && card.types?.[0] ? COLOURS[card.types[0]] ?? null : null,
    style: styleOf(card.rarity),
  };
}

/** One card as a feed row; its price, when TCGplayer has one, in USD cents. */
export function rowOf(card: ApiCard, setId: string): FeedSourceRow {
  const prices = card.tcgplayer?.prices ?? {};
  const variant = VARIANTS.map((v) => prices[v]).find((p) => typeof p?.market === 'number')
    ?? VARIANTS.map((v) => prices[v]).find((p) => typeof p?.mid === 'number');
  const usd = variant ? (variant.market ?? variant.mid)! : null;
  const observed = isoDate(card.tcgplayer?.updatedAt);
  return {
    externalKey: `ptcg-${card.id}`,
    setCode: setCodeOf(setId),
    number: numberOf(card.number),
    name: card.name,
    kind: 'card',
    eraCode: eraOf(setId),
    ...attributesOf(card),
    artist: card.artist ?? null,
    imageUrl: card.images?.large ?? card.images?.small ?? null,
    usdCents: usd === null || usd < 0 ? null : Math.round(usd * 100),
    // A price without TCGplayer's date is observed at the batch's now (validateRow).
    observedAt: usd !== null && observed ? `${observed}T00:00:00Z` : null,
  };
}

/** The sort of a card within its set: its number's digits, then the number, then the id, so every read agrees. */
function byNumber(a: ApiCard, b: ApiCard): number {
  const n = (c: ApiCard) => Number.parseInt(/\d+/.exec(c.number)?.[0] ?? '0', 10);
  return n(a) - n(b) || a.number.localeCompare(b.number) || a.id.localeCompare(b.id);
}

/**
 * The feed. A run reads the sets in configuration order and each set's cards sorted by number, so a cursor names the
 * same card on every continue. Each `openRun` starts a fresh read: cards are fetched per set when first needed and
 * kept until the next `openRun`, which one continue calls once.
 */
export class PokemonTcgFeed implements CatalogFeedSource {
  private readonly fetch: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly wait: (ms: number) => Promise<void>;
  private cards = new Map<string, ApiCard[]>();

  constructor(private readonly options: PokemonTcgFeedOptions) {
    if (options.setIds.length === 0) throw new Error('PokemonTcgFeed: no set ids');
    this.fetch = options.fetch ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? 'https://api.pokemontcg.io/v2').replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.wait = options.wait ?? ((ms) => pause(ms));
  }

  async openRun(): Promise<{ sourceName: string; totalRows: number; sets: FeedSourceSet[] }> {
    this.cards = new Map();
    // One set per request: /sets/{id} answers steadily where the search (/sets?q=) intermittently does not.
    const sets: FeedSourceSet[] = [];
    for (const id of this.options.setIds) {
      const s = (await this.get<{ data: ApiSet }>(`/sets/${encodeURIComponent(id)}`, { missingIsNull: true }))?.data;
      if (!s) throw Object.assign(new Error(`pokemontcg.io has no set ${id}`), { code: 'FeedUnknownSet' });
      const cardCount = Number.isSafeInteger(s.total) && s.total! >= 0 ? s.total! : null;
      sets.push({ code: setCodeOf(id), name: s.name, era: eraOf(id), releaseDate: isoDate(s.releaseDate), cardCount });
    }
    return { sourceName: SOURCE_NAME, totalRows: sets.reduce((n, s) => n + (s.cardCount ?? 0), 0), sets };
  }

  async readRows(cursor: number, limit: number): Promise<{ rows: { rowNumber: number; row: FeedSourceRow }[]; done: boolean }> {
    const rows: { rowNumber: number; row: FeedSourceRow }[] = [];
    let offset = 0;
    for (const setId of this.options.setIds) {
      const cards = await this.cardsOf(setId);
      const from = Math.max(cursor - offset, 0);
      for (let i = from; i < cards.length && rows.length < limit; i++) {
        rows.push({ rowNumber: offset + i + 1, row: rowOf(cards[i]!, setId) });
      }
      offset += cards.length;
      if (rows.length === limit) {
        // Done only when nothing follows the last row read: the rest of this set, or a later set.
        const last = setId === this.options.setIds.at(-1);
        return { rows, done: last && cursor + limit >= offset };
      }
    }
    return { rows, done: true };
  }

  private async cardsOf(setId: string): Promise<ApiCard[]> {
    const cached = this.cards.get(setId);
    if (cached) return cached;
    const cards: ApiCard[] = [];
    for (let page = 1; ; page++) {
      const q = encodeURIComponent(`set.id:${setId}`);
      const body = await this.get<{ data: ApiCard[]; totalCount?: number }>(`/cards?q=${q}&page=${page}&pageSize=${PAGE_SIZE}`);
      cards.push(...body.data);
      if (body.data.length < PAGE_SIZE || (body.totalCount !== undefined && cards.length >= body.totalCount)) break;
    }
    cards.sort(byNumber);
    this.cards.set(setId, cards);
    return cards;
  }

  /**
   * One GET, retried after each pause of `retryDelaysMs` while the answer is a 5xx or none. A failure throws with the
   * `code` the run records: `FeedRateLimited` on 429 (the daily quota; a retry would not help), else `FeedUnavailable`.
   */
  private async get<T>(path: string, options: { missingIsNull: true }): Promise<T | null>;
  private async get<T>(path: string): Promise<T>;
  private async get<T>(path: string, options?: { missingIsNull: true }): Promise<T | null> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (this.options.apiKey) headers['X-Api-Key'] = this.options.apiKey;
    const delays = this.options.retryDelaysMs ?? [1_000, 3_000];
    for (let attempt = 0; ; attempt++) {
      let failure: Error;
      let response: Response | null = null;
      try {
        response = await this.fetch(`${this.baseUrl}${path}`, { headers, signal: AbortSignal.timeout(this.timeoutMs) });
      } catch (error) {
        failure = new Error('pokemontcg.io unreachable', { cause: error });
      }
      if (response !== null) {
        if (response.ok) return (await response.json()) as T;
        if (response.status === 404 && options?.missingIsNull) return null;
        failure = new Error(`pokemontcg.io answered ${response.status}`);
        if (response.status < 500) throw Object.assign(failure, { code: response.status === 429 ? 'FeedRateLimited' : 'FeedUnavailable' });
      }
      if (attempt >= delays.length) throw Object.assign(failure!, { code: 'FeedUnavailable' });
      await this.wait(delays[attempt]!);
    }
  }
}
