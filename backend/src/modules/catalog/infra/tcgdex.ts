// Driven adapter: the catalog feed from TCGdex (decision log Impl-2 #53). It reads every set of the configured series in
// English, Spanish and Japanese and turns each printing into its own feed row: a card printed in Spanish is another card
// to a collector, with its own listings and price, so its externalKey names the language ("tcgdex-es-sv03.5-199").
//
// What each language takes from where:
// - English rows: the card's own record (rarity, types, illustrator, Pokédex number), TCGplayer's market price in USD
//   cents, observed on the date TCGplayer last updated it, and Cardmarket's price in euro cents (decision log Impl-2 #54).
// - Spanish rows: the name and image of the Spanish set listing; the rest from the English record of the same id
//   (TCGdex writes the Spanish rarity translated, the English one is the canonical form the client reads). The price is
//   the English record's Cardmarket one: Cardmarket's figure covers every language of the card, which the client says.
//   No TCGplayer price: TCGdex's Spanish record repeats the English one, not what a Spanish printing sells for. A promo
//   or an Energy the Spanish listing shows without an image takes the English image (the same picture in practice).
// - Japanese rows: the Japanese card's own record (its sets differ from the international ones) and its Cardmarket price.
//   A Japanese card never takes another language's image: Japanese printings often look different.
// Cardmarket quotes euros; the catalog converts them at the ECB's rate, then the TRM (CatServiceV2.storeEurPrice).
// The Pokémon filter is the English species name of the card's first Pokédex number, in every language, so one search
// finds a card whatever language it is printed in.
import { setTimeout as pause } from 'node:timers/promises';
import type { CatalogFeedSource, CatalogProduct, FeedSourceRow, FeedSourceSet } from '../../../shared-kernel/external.js';
import type { CatalogLanguage } from '../domain/cat.js';
import { speciesName } from './pokedex.js';
import { COLOURS, isoDate, numberOf, styleOf } from './pokemontcg.js';

export interface TcgdexFeedOptions {
  /** International series ids, read in English and Spanish ("sv", "me"). */
  series: readonly string[];
  /** Japanese series ids ("SV", "M"). */
  seriesJa: readonly string[];
  /** The languages a run reads; Spanish rows need the English records, which are read whether or not English is listed. */
  languages: readonly CatalogLanguage[];
  /** Optional: only these TCGdex set ids (any case); null or empty reads every set of the series. */
  setIds?: readonly string[] | null;
  fetch?: typeof fetch;
  baseUrl?: string;
  /** Cardmarket's product catalog (decision log Impl-2 #64); tests point it at a fixture. */
  cardmarketCatalogUrl?: string;
  /** Per request; a slower answer fails the run with `FeedUnavailable`. */
  timeoutMs?: number;
  /**
   * The pauses before each retry of a request that failed with a 5xx or no answer; tests pass zeros. The default,
   * 1 s, 3 s, 8 s and 20 s, rides out TCGdex's short 503 spells; the development load failed on a 503 that lasted
   * longer than the old 1 s and 3 s (decision log Impl-2 #53). At most 32 s of waiting stays inside the 90 s lease.
   */
  retryDelaysMs?: readonly number[];
  /** How a pause is waited; injectable so a test never waits on the clock. */
  wait?: (ms: number) => Promise<void>;
  /** Requests in flight at once. TCGdex is a free service: kept small. */
  concurrency?: number;
  /** How long one run's plan (series, sets, listings) and card records are reused across continues. */
  planTtlMs?: number;
  /** Epoch milliseconds, from the composition root's clock (AD-SYS-6: no wall-clock reads in src/). */
  now: () => number;
}

/** The fields of a TCGdex series this adapter reads. */
interface ApiSeries { id: string; sets?: { id: string }[] }
/** The fields of a TCGdex card listing entry. */
interface ApiCardBrief { id: string; localId: string; name: string; image?: string }
/** The fields of a TCGdex set this adapter reads. */
interface ApiSet {
  id: string;
  name: string;
  releaseDate?: string;
  cardCount?: { total?: number; official?: number };
  serie?: { id?: string };
  cards?: ApiCardBrief[];
}
interface TcgplayerVariant { marketPrice?: number | null; midPrice?: number | null }
/** The fields of a TCGdex card this adapter reads. */
interface ApiCard {
  id: string;
  category?: string;
  rarity?: string;
  types?: string[];
  dexId?: number[];
  illustrator?: string;
  image?: string;
  /** The card's product ids at the marketplaces (decision log Impl-2 #64). */
  thirdParty?: { cardmarket?: number | null } | null;
  pricing?: {
    tcgplayer?: ({ updated?: string } & Record<string, TcgplayerVariant | string | undefined>) | null;
    cardmarket?: ({ updated?: string; unit?: string } & Record<string, number | string | null | undefined>) | null;
  } | null;
}

/** One language of one set: the run reads its cards in listing order, sorted by number. */
interface Segment { language: CatalogLanguage; setCode: string; era: string; cards: ApiCardBrief[] }
interface Plan { at: number; sets: FeedSourceSet[]; segments: Segment[]; totalRows: number }

const SOURCE_NAME = 'tcgdex';
const PRICE_SOURCE = 'tcgplayer';
const EUR_PRICE_SOURCE = 'cardmarket';
/** Decision log Impl-2 #64: Cardmarket's public product catalog of Pokémon singles (category 6), free and keyless. */
const CARDMARKET_CATALOG_URL = 'https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_6.json';
/** Cardmarket's symbol for a type, as it writes it inside an Energy's name ("Nitro [R] Energy"). */
const ENERGY_SYMBOLS: Record<string, string> = {
  G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal', Y: 'Fairy', N: 'Dragon', C: 'Colorless',
};
/** Cardmarket's figures read first to last: the trend, then the 30-day and all-time averages; the holo ones after. */
const CARDMARKET_FIELDS = ['trend', 'avg30', 'avg', 'trend-holo', 'avg30-holo', 'avg-holo'];
/** International promo sets ("SVP", "MEP"), whose Spanish listing often has no image. */
const PROMO_SET = /^[A-Z]+P$/;
/** The TCGplayer variant read first: the one a plain listing of the card most likely is. */
const VARIANTS = ['holofoil', 'normal', 'reverse-holofoil'];
/** A series id as the catalog's era: Japanese "M" is the international Mega Evolution era. */
const ERAS: Record<string, string> = { sv: 'SV', me: 'ME', m: 'ME' };

/**
 * The catalog's set code for a TCGdex international set id: upper-cased, without the number's leading zeros, as a
 * collector writes it ("sv03.5" → "SV3.5", "sv10.5w" → "SV10.5W", "me02.5" → "ME2.5", "svp" → "SVP").
 */
export function setCodeOf(id: string): string {
  return id.toUpperCase().replace(/^([A-Z]+)0+(?=\d)/, '$1');
}

/** A Japanese set's code: its own id behind "JA-", so it never meets an international code ("SV2a" → "JA-SV2A"). */
export function jaSetCodeOf(id: string): string {
  return `JA-${id.toUpperCase()}`;
}

export function eraOf(seriesId: string): string {
  return ERAS[seriesId.toLowerCase()] ?? seriesId.toUpperCase();
}

/** The card image TCGdex serves at its base URL plus a quality and format; null when the listing has none. */
export function imageOf(base: string | undefined): string | null {
  return base ? `${base}/high.webp` : null;
}

const categoryOf = (card: ApiCard | null) => (card?.category ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** TCGdex writes the category "Pokemon" in English and Japanese and "Pokémon" in Spanish. */
function isPokemon(card: ApiCard | null): boolean {
  return categoryOf(card) === 'pokemon';
}

/** The catalog filters a card record gives: its Pokémon (English species name), colour, style and rarity. */
export function attributesOf(card: ApiCard | null): { pokemon: string | null; colour: string | null; style: string | null; rarity: string | null; artist: string | null } {
  const pokemon = isPokemon(card) && card!.dexId?.[0] !== undefined ? speciesName(card!.dexId[0]) : null;
  const type = isPokemon(card) ? card!.types?.[0] : undefined;
  return {
    pokemon,
    colour: type ? COLOURS[type] ?? null : null,
    style: styleOf(card?.rarity),
    rarity: card?.rarity?.trim() || null,
    artist: card?.illustrator?.trim() || null,
  };
}

const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;

/**
 * When a platform last updated a price (decision log Impl-2 #54): its own instant when it writes one, capped at `nowMs`
 * since a price is never observed in the future; a bare date reads as noon in Bogotá (17:00 UTC). Cutting an instant to
 * midnight UTC would put it on the day before in Colombia, both on the page and in the ECB and TRM rate it converts at.
 */
export function observedInstant(updated: unknown, nowMs = Number.POSITIVE_INFINITY): string | null {
  if (typeof updated !== 'string') return null;
  const ms = INSTANT.test(updated) ? Date.parse(updated) : Number.NaN;
  if (Number.isFinite(ms)) return new Date(Math.min(ms, nowMs)).toISOString();
  const day = isoDate(updated);
  return day ? `${day}T17:00:00.000Z` : null;
}

/** TCGplayer's market price (else mid) of the first variant that has one, in USD cents, and when it was updated. */
export function tcgplayerPriceOf(card: ApiCard | null, nowMs = Number.POSITIVE_INFINITY): { usdCents: number; observedAt: string | null } | null {
  const tcgplayer = card?.pricing?.tcgplayer;
  if (!tcgplayer) return null;
  const variants = VARIANTS.map((v) => tcgplayer[v]).filter((p): p is TcgplayerVariant => typeof p === 'object' && p !== null);
  const usd = variants.map((p) => p.marketPrice).find((p) => typeof p === 'number' && p >= 0)
    ?? variants.map((p) => p.midPrice).find((p) => typeof p === 'number' && p >= 0);
  if (typeof usd !== 'number') return null;
  return { usdCents: Math.round(usd * 100), observedAt: observedInstant(tcgplayer.updated, nowMs) };
}

/**
 * Cardmarket's price of the card in euro cents (decision log Impl-2 #54): the first positive figure of CARDMARKET_FIELDS,
 * observed when Cardmarket last updated it. Null without a euro figure.
 */
export function cardmarketPriceOf(card: ApiCard | null, nowMs = Number.POSITIVE_INFINITY): { eurCents: number; observedAt: string | null } | null {
  const cardmarket = card?.pricing?.cardmarket;
  if (!cardmarket || (cardmarket.unit !== undefined && cardmarket.unit !== 'EUR')) return null;
  const eur = CARDMARKET_FIELDS.map((f) => cardmarket[f]).find((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  if (eur === undefined) return null;
  return { eurCents: Math.round(eur * 100), observedAt: observedInstant(cardmarket.updated, nowMs) };
}

/** A row's image: its own listing's; a Spanish promo or Energy without one takes the English record's (never a Japanese row). */
function imageFor(segment: Segment, brief: ApiCardBrief, record: ApiCard | null): string | null {
  const own = imageOf(brief.image);
  if (own !== null || segment.language !== 'es') return own;
  return PROMO_SET.test(segment.setCode) || categoryOf(record) === 'energy' ? imageOf(record?.image) : null;
}

/**
 * Decision log Impl-2 #64: the card's Cardmarket product, from TCGdex's third-party ids, else its Cardmarket price block.
 * A Spanish row reads the English record, so it names the English product.
 */
export function cardmarketIdOf(card: ApiCard | null): number | null {
  return cardmarketId(card?.thirdParty?.cardmarket ?? card?.pricing?.cardmarket?.idProduct);
}

/** The largest id the `INT` columns hold: a larger one would abort the statement that stores it, and with it the batch. */
export const MAX_CARDMARKET_ID = 2_147_483_647;
/** A Cardmarket product or metacard id the catalog can store, else null. */
export function cardmarketId(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_CARDMARKET_ID ? value : null;
}

const TRAILING_TAG = /\s*\[[^\]]{3,}\]$/;
// eslint-disable-next-line no-control-regex -- removing control characters is the point.
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
/** The catalog's name limit (`char_length(name) BETWEEN 1 AND 200`): a longer product name is not kept. */
const MAX_PRODUCT_NAME = 200;
/** About four times today's file (about 14 MB): a larger answer is refused, not parsed. */
const MAX_CATALOG_BYTES = 64 * 1024 * 1024;
/**
 * A Cardmarket product name as a card name (decision log Impl-2 #64). Cardmarket tells printings apart with a trailing
 * bracket of attacks or a promo code ("Wigglytuff [Round | Seismic Toss]", "Fukuoka's Pikachu [SV-P]"), dropped here;
 * a short tag stays ("Unown [A]"). Inside an Energy's name a type is a symbol ("Nitro [R] Energy" is Nitro Fire Energy),
 * and Nidoran's sex is [M] or [F].
 */
export function englishProductName(raw: string): string {
  // Control and bidirectional-override characters never belong in a card name: dropped before anything else.
  let name = raw.replace(CONTROL_CHARS, '').trim();
  while (TRAILING_TAG.test(name)) name = name.replace(TRAILING_TAG, '');
  name = name.replace(/\[([A-Z])\](?= Energy\b)/g, (whole, s: string) => ENERGY_SYMBOLS[s] ?? whole);
  name = name.replace(/^(.*Nidoran) \[([MF])\]/, (_, n: string, s: string) => `${n} ${s === 'M' ? '♂' : '♀'}`);
  return name.replace(/\s+/g, ' ').trim();
}

/** One printing as a feed row. `record` is the card record its attributes come from (English for a Spanish row). */
export function rowOf(segment: Segment, brief: ApiCardBrief, record: ApiCard | null, nowMs = Number.POSITIVE_INFINITY): FeedSourceRow {
  const price = segment.language === 'en' ? tcgplayerPriceOf(record, nowMs) : null;
  const eur = cardmarketPriceOf(record, nowMs);
  return {
    externalKey: `tcgdex-${segment.language}-${brief.id}`,
    language: segment.language,
    setCode: segment.setCode,
    number: numberOf(brief.localId),
    name: brief.name,
    kind: 'card',
    eraCode: segment.era,
    ...attributesOf(record),
    imageUrl: imageFor(segment, brief, record),
    usdCents: price?.usdCents ?? null,
    // A price without its platform's date is observed at the batch's now (validateRow).
    observedAt: price?.observedAt ?? null,
    priceSource: price ? PRICE_SOURCE : null,
    eurCents: eur?.eurCents ?? null,
    eurObservedAt: eur?.observedAt ?? null,
    eurPriceSource: eur ? EUR_PRICE_SOURCE : null,
    cardmarketProductId: cardmarketIdOf(record),
  };
}

/** The sort of a card within its set: its number's digits, then the number, then the id, so every read agrees. */
function byNumber(a: ApiCardBrief, b: ApiCardBrief): number {
  const n = (c: ApiCardBrief) => Number.parseInt(/\d+/.exec(c.localId)?.[0] ?? '0', 10);
  return n(a) - n(b) || a.localId.localeCompare(b.localId) || a.id.localeCompare(b.id);
}

/** `fn` over `items`, at most `limit` at once, results in order. */
async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * The feed. A run reads, for each international set, its English cards then its Spanish ones, then each Japanese set,
 * every set's cards sorted by number, so a cursor names the same printing on every continue. The plan (series, sets and
 * their listings) and the card records fetched are kept for `planTtlMs`, so the continues of one run neither repeat a
 * hundred requests nor see the listing change under their cursor.
 */
export class TcgdexFeed implements CatalogFeedSource {
  private readonly fetch: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly wait: (ms: number) => Promise<void>;
  private readonly concurrency: number;
  private readonly planTtlMs: number;
  private readonly now: () => number;
  private plan: Plan | null = null;
  private records = new Map<string, ApiCard | null>();

  constructor(private readonly options: TcgdexFeedOptions) {
    if (options.languages.length === 0) throw new Error('TcgdexFeed: no languages');
    this.fetch = options.fetch ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? 'https://api.tcgdex.net/v2').replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.wait = options.wait ?? ((ms) => pause(ms));
    this.concurrency = Math.max(1, options.concurrency ?? 4);
    this.planTtlMs = options.planTtlMs ?? 30 * 60_000;
    this.now = options.now;
  }

  async openRun(): Promise<{ sourceName: string; totalRows: number; sets: FeedSourceSet[] }> {
    if (!this.plan || this.now() - this.plan.at >= this.planTtlMs) {
      this.records = new Map();
      this.plan = await this.buildPlan();
    }
    return { sourceName: SOURCE_NAME, totalRows: this.plan.totalRows, sets: this.plan.sets };
  }

  async readRows(cursor: number, limit: number): Promise<{ rows: { rowNumber: number; row: FeedSourceRow }[]; done: boolean }> {
    const plan = this.plan ?? (await this.openRun(), this.plan!);
    const picked: { rowNumber: number; segment: Segment; brief: ApiCardBrief }[] = [];
    let offset = 0;
    for (const segment of plan.segments) {
      const from = Math.max(cursor - offset, 0);
      for (let i = from; i < segment.cards.length && picked.length < limit; i++) {
        picked.push({ rowNumber: offset + i + 1, segment, brief: segment.cards[i]! });
      }
      offset += segment.cards.length;
      if (picked.length === limit) break;
    }
    // A Spanish printing reads the English record of its id; the others their own.
    const recordKey = (p: (typeof picked)[number]) => `${p.segment.language === 'ja' ? 'ja' : 'en'}/${p.brief.id}`;
    await mapLimit([...new Set(picked.map(recordKey))], this.concurrency, (key) => this.record(key));
    const rows = picked.map((p) => ({ rowNumber: p.rowNumber, row: rowOf(p.segment, p.brief, this.records.get(recordKey(p)) ?? null, this.now()) }));
    const last = picked.at(-1)?.rowNumber ?? cursor;
    return { rows, done: last >= plan.totalRows };
  }

  private async buildPlan(): Promise<Plan> {
    const { languages } = this.options;
    const wanted = this.options.setIds?.length ? new Set(this.options.setIds.map((id) => id.toLowerCase())) : null;
    const keep = (id: string) => !wanted || wanted.has(id.toLowerCase());
    const international = languages.includes('en') || languages.includes('es');

    const seriesOf = async (language: 'en' | 'ja', ids: readonly string[]) => {
      const all = await mapLimit(ids, this.concurrency, async (id) => {
        const s = await this.get<ApiSeries>(`/${language}/series/${encodeURIComponent(id)}`, { missingIsNull: true });
        if (!s) throw Object.assign(new Error(`TCGdex has no ${language} series ${id}`), { code: 'FeedUnknownSet' });
        return (s.sets ?? []).map((set) => ({ id: set.id, series: id }));
      });
      return all.flat().filter((s) => keep(s.id));
    };
    const intlSets = international ? await seriesOf('en', this.options.series) : [];
    const jaSets = languages.includes('ja') ? await seriesOf('ja', this.options.seriesJa) : [];
    if (wanted) {
      const found = new Set([...intlSets, ...jaSets].map((s) => s.id.toLowerCase()));
      const missing = [...wanted].filter((id) => !found.has(id));
      if (missing.length) throw Object.assign(new Error(`TCGdex has no set ${missing.join(', ')} in the configured series`), { code: 'FeedUnknownSet' });
    }

    const intl = await mapLimit(intlSets, this.concurrency, async ({ id, series }) => {
      const en = await this.get<ApiSet>(`/en/sets/${encodeURIComponent(id)}`);
      const es = languages.includes('es') ? await this.get<ApiSet>(`/es/sets/${encodeURIComponent(id)}`, { missingIsNull: true }) : null;
      return { id, series, en, es };
    });
    const ja = await mapLimit(jaSets, this.concurrency, async ({ id, series }) => ({ id, series, set: await this.get<ApiSet>(`/ja/sets/${encodeURIComponent(id)}`) }));

    const sets: FeedSourceSet[] = [];
    const segments: Segment[] = [];
    const cardCount = (s: ApiSet) => (Number.isSafeInteger(s.cardCount?.total) && s.cardCount!.total! >= 0 ? s.cardCount!.total! : null);
    const sorted = (s: ApiSet | null) => [...(s?.cards ?? [])].sort(byNumber);
    for (const { id, series, en, es } of intl) {
      const setCode = setCodeOf(id);
      const era = eraOf(en.serie?.id ?? series);
      sets.push({ code: setCode, name: en.name, nameEs: es?.name?.trim() || null, era, releaseDate: isoDate(en.releaseDate), cardCount: cardCount(en) });
      if (languages.includes('en')) segments.push({ language: 'en', setCode, era, cards: sorted(en) });
      if (es) segments.push({ language: 'es', setCode, era, cards: sorted(es) });
    }
    for (const { id, series, set } of ja) {
      const setCode = jaSetCodeOf(id);
      const era = eraOf(set.serie?.id ?? series);
      sets.push({ code: setCode, name: set.name, nameEs: null, era, releaseDate: isoDate(set.releaseDate), cardCount: cardCount(set) });
      segments.push({ language: 'ja', setCode, era, cards: sorted(set) });
    }
    return { at: this.now(), sets, segments, totalRows: segments.reduce((n, s) => n + s.cards.length, 0) };
  }

  /**
   * Decision log Impl-2 #64: Cardmarket's product catalog, each product with its metacard and English name. One download
   * of about 14 MB after a completed run; a malformed entry is skipped, a failed download throws `FeedUnavailable`.
   */
  async productCatalog(): Promise<CatalogProduct[]> {
    let response: Response;
    try {
      response = await this.fetch(this.options.cardmarketCatalogUrl ?? CARDMARKET_CATALOG_URL, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(this.timeoutMs * 4) });
    } catch (error) {
      throw Object.assign(new Error(`Cardmarket catalog unreachable (${error instanceof Error ? error.name : 'unknown'})`, { cause: error }), { code: 'FeedUnavailable' });
    }
    if (!response.ok) throw Object.assign(new Error(`Cardmarket catalog answered ${response.status}`), { code: 'FeedUnavailable' });
    let body: { products?: unknown };
    try {
      body = JSON.parse(await boundedText(response, MAX_CATALOG_BYTES)) as typeof body;
    } catch (error) {
      throw Object.assign(new Error(`Cardmarket catalog unreadable (${error instanceof Error ? error.message : 'unknown'})`, { cause: error }), { code: 'FeedUnavailable' });
    }
    const products = (Array.isArray(body?.products) ? body.products : []) as ({ idProduct?: unknown; idMetacard?: unknown; name?: unknown } | null)[];
    return products.flatMap((p) => {
      const productId = cardmarketId(p?.idProduct);
      const name = typeof p?.name === 'string' ? englishProductName(p.name) : '';
      return productId !== null && name !== '' && [...name].length <= MAX_PRODUCT_NAME
        ? [{ productId, metacardId: cardmarketId(p!.idMetacard), name }]
        : [];
    });
  }

  /** One card record by "{language}/{id}", fetched once per plan; null when TCGdex has none (the row keeps its listing). */
  private async record(key: string): Promise<ApiCard | null> {
    if (this.records.has(key)) return this.records.get(key)!;
    const [language, id] = key.split('/') as [string, string];
    const card = await this.get<ApiCard>(`/${language}/cards/${encodeURIComponent(id)}`, { missingIsNull: true });
    this.records.set(key, card);
    return card;
  }

  /**
   * One GET, retried after each pause of `retryDelaysMs` while the answer is a 5xx or none. A failure throws with the
   * `code` the run records: `FeedRateLimited` on 429, else `FeedUnavailable`.
   */
  private async get<T>(path: string, options: { missingIsNull: true }): Promise<T | null>;
  private async get<T>(path: string): Promise<T>;
  private async get<T>(path: string, options?: { missingIsNull: true }): Promise<T | null> {
    const delays = this.options.retryDelaysMs ?? [1_000, 3_000, 8_000, 20_000];
    for (let attempt = 0; ; attempt++) {
      let failure: Error;
      let response: Response | null = null;
      try {
        response = await this.fetch(`${this.baseUrl}${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(this.timeoutMs) });
      } catch (error) {
        failure = new Error(`TCGdex unreachable for ${path} (${error instanceof Error ? error.name : 'unknown'})`, { cause: error });
      }
      if (response !== null) {
        if (response.ok) return (await response.json()) as T;
        if (response.status === 404 && options?.missingIsNull) return null;
        failure = new Error(`TCGdex answered ${response.status} for ${path}`);
        if (response.status < 500) throw Object.assign(failure, { code: response.status === 429 ? 'FeedRateLimited' : 'FeedUnavailable' });
      }
      if (attempt >= delays.length) throw Object.assign(failure!, { code: 'FeedUnavailable' });
      await this.wait(delays[attempt]!);
    }
  }
}

/** A response's body as text, refused once it passes `maxBytes` (by its declared length, else while reading). */
async function boundedText(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new Error(`answer of ${declared} bytes is over ${maxBytes}`);
  if (response.body === null) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error(`answer is over ${maxBytes} bytes`);
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
