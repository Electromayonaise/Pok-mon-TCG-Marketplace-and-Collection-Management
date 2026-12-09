import type { Cop, CuidId, IsoDate, IsoInstant } from '../../../shared-kernel/types.js';
import type { ExplanationDTO } from '../../../shared-kernel/explanation.js';
import type { BreakerState } from '../domain/breaker.js';
import type { CatalogKind, CatalogLanguage, CopDerivation } from '../domain/cat.js';

// Solu-2 DTOs — CAT (contracts.md §3, §15).

// CAT-1 startFeedRun
export interface StartFeedRunRequest { actorId: CuidId }
export interface StartFeedRunResponse { runId: CuidId; startedAt: IsoInstant; decision: ExplanationDTO }

// CAT-2 upsertCatalogEntry (one row of a feed batch)
export interface ValidFeedRow {
  externalKey: string;
  setCode: string;
  number: string;
  name: string;
  kind: CatalogKind;
  eraCode: string;
  pokemon: string | null;
  colour: string | null;
  style: string | null;
  artist: string | null;
  imageUrl: string | null;
  /** The language the card is printed in; absent means English (decision log Impl-2 #53). Insert-only. */
  language?: CatalogLanguage;
  /** The rarity in the source's English wording ("Special illustration rare"); absent means none. */
  rarity?: string | null;
}
export interface UpsertCatalogEntryRequest { row: ValidFeedRow; runId: CuidId; rowNumber: number }
export interface UpsertCatalogEntryResponse {
  catalogEntryId: CuidId;
  outcome: 'created' | 'updated' | 'unchanged' | 'quarantinedKindChanged';
  changedFields: string[];
}

// CAT-3 getPriceProvenance
export interface ObservedPriceDTO {
  usdCents: number | null;
  cop: Cop;
  observedAt: IsoInstant;
  /** Decision log Impl-2 #68: the last time the source gave this same price, `observedAt` when it has not repeated it; freshness is measured from here. Always present on reads. */
  confirmedAt?: IsoInstant;
  source: string;
  copDerivation: CopDerivation;
  fxRateDate: IsoDate | null;
  /** The TRM `fxRateDate` names (COP centavos per USD), so the COP figure is explainable; null for a COP-native price (decision log Impl-2 #57). Always present on reads. */
  copPerUsdCentavos?: number | null;
  /** Decision log Impl-2 #54 and #57: a price read in euros keeps its euros, the ECB rate (USD per EUR in millionths) that made `usdCents`, and that rate's date. Null when the price was not in euros. Always present on reads. */
  eurCents?: number | null;
  usdPerEurMicros?: number | null;
  eurRateDate?: IsoDate | null;
}
export interface GetPriceProvenanceRequest {
  /** @minItems 1 @maxItems 500 */
  catalogEntryIds: CuidId[];
  period: 7 | 30 | 90;
}
export interface PriceProvenanceDTO {
  catalogEntryId: CuidId;
  lastTransactionReference: ObservedPriceDTO | null;
  trend: {
    period: 7 | 30 | 90;
    referencePriceAtStart: ObservedPriceDTO | null;
    /** ADD-§2.2 in hundredths of a percent; null without a baseline (TrendNoBaseline). */
    changePercentHundredths: number | null;
    decision: ExplanationDTO;
  };
  freshness: 'fresh' | 'stale' | null;
  decision: ExplanationDTO;
  /** Decision log Impl-2 #57: each platform's latest observation (TCGplayer, Cardmarket), by source name; empty without prices. Always present on reads. */
  latestBySource?: ObservedPriceDTO[];
}
export interface GetPriceProvenanceResponse { items: PriceProvenanceDTO[] }

// S-FR-CAT-1 browse
export interface CatalogFilters {
  setIds?: CuidId[];
  pokemon?: string;
  colour?: string;
  style?: string;
  artist?: string;
  kind?: CatalogKind;
  /** A prefix of the card's name or of its Pokémon's English name; finish words such as «brillante» narrow by the printing (QA 2026-12, BL-41). */
  nameQuery?: string;
  /** Only cards printed in this language (decision log Impl-2 #53). */
  language?: CatalogLanguage;
}
export interface CatalogEntryDTO {
  catalogEntryId: CuidId;
  setId: CuidId;
  /** The set's code and display name ("SV3.5", "Escarlata y Púrpura—151"), so a client can name the set (decision log Impl-2 #45). Always present on reads; optional so the contract stays additive. */
  setCode?: string;
  setName?: string;
  /** The set's Spanish name, when the source has one (decision log Impl-2 #53); `setName` is the English one. */
  setNameEs?: string | null;
  kind: CatalogKind;
  name: string;
  number: string;
  pokemon: string | null;
  colour: string | null;
  style: string | null;
  artist: string | null;
  imageUrl: string | null;
  /** The language the card is printed in (decision log Impl-2 #53). Always present on reads. */
  language?: CatalogLanguage;
  /** The rarity in the source's English wording; null when unknown. Always present on reads. */
  rarity?: string | null;
  /**
   * Decision log Impl-2 #56: where `imageUrl` comes from. `own`: the card's own printing; `english`: the English printing
   * of a Spanish promo or energy; `twin`: the English twin of a Japanese card the source has no image for (see
   * `imageTwinEntryId`); null without an image. Always present on reads.
   */
  imageSource?: 'own' | 'english' | 'twin' | null;
  /** The English entry whose image a `twin` shows; null otherwise. Always present on reads. */
  imageTwinEntryId?: CuidId | null;
  /**
   * Decision log Impl-2 #64: a Japanese card's English name, shown beside `name`: its image twin's, else the one name the
   * English cards of its Pokémon, name class and regional form share. Null for other languages, Trainers, Energy and an
   * ambiguous match. Always present on reads.
   */
  nameEn?: string | null;
}
export interface BrowseCatalogRequest {
  filters: CatalogFilters;
  /** @minimum 1 */
  page: number;
  /** @minimum 1 @maximum 100 */
  pageSize: number;
}
export interface BrowseCatalogResponse {
  entries: CatalogEntryDTO[];
  total: number;
  facets: { name: string; values: { value: string; count: number }[] }[];
}

// CAT-3.history (decision log Impl-2 #57): one card's observations from every platform, for the card page's chart
export interface GetCardPriceHistoryRequest {
  catalogEntryId: CuidId;
  days: 30 | 90 | 365;
}
/** Oldest first, every platform's own observations (never only the headline's), plus each platform's last one before the window. */
export interface GetCardPriceHistoryResponse { catalogEntryId: CuidId; observations: ObservedPriceDTO[] }

// CAT-1.refresh (decision log Impl-2 #54): the scheduled catalog refresh
export interface RefreshCatalogRequest { trigger: 'tick' | 'daily-morning' }
/**
 * `started`: today's first run; `retried`: a new run after today's failed ones; `continued`: the live run advanced; `busy`:
 * another caller holds the live run's lease; `idle`: today's run completed, or today's attempts ran out. `done` is false
 * while the run it touched is still Running, so the scheduler calls again. `eurRatesStored` counts the ECB rates stored
 * by this call, null when it did not read the ECB or the ECB failed.
 */
export interface RefreshCatalogResponse {
  action: 'started' | 'retried' | 'continued' | 'busy' | 'idle';
  runId: CuidId | null;
  status: 'Running' | 'Completed' | 'Failed' | null;
  cursor: number | null;
  done: boolean;
  eurRatesStored: number | null;
}

// S-FR-CAT-8 TRM
export interface FetchTrmRequest { trigger: 'tick' | 'daily-morning' | 'admin' }
/** `circuitOpen` (Story 4.6): the breaker short-circuited the call; no source call, nothing written, the last stored rate stays in use. */
export interface FetchTrmResponse { outcome: 'stored' | 'alreadyCovered' | 'sourceUnavailable' | 'mismatchKept' | 'circuitOpen'; decision: ExplanationDTO }
export interface GetFxRateRequest { date: IsoDate }
export interface GetFxRateResponse {
  copPerUsdCentavos: number;
  validFrom: IsoDate;
  validTo: IsoDate;
  stale: boolean;
  decision: ExplanationDTO;
}

// S-FR-CAT-8.breaker (Story 4.6): the TRM source's circuit breaker, as page 2.3 shows it
export interface GetFxSourceBreakerRequest { actorId: CuidId }
export interface GetFxSourceBreakerResponse {
  state: BreakerState;
  /** Failed fetches in a row since the last success. */
  consecutiveFailures: number;
  /** Failures in a row that open the breaker. */
  failureThreshold: number;
  openedAt: IsoInstant | null;
  /** open: when the next fetch may probe the source; halfOpen: when the probe's lease ends; closed: null. */
  retryAt: IsoInstant | null;
  decision: ExplanationDTO;
}

// CAT-2 ingress: catalog.feed.continue (runs batches of CAT-2 under the lease)
export interface ContinueFeedRunRequest { actorId: CuidId; runId: CuidId }
export interface ContinueFeedRunResponse { done: boolean; status: 'Running' | 'Completed' | 'Failed'; cursor: number }

// Offered ports (contracts.md §15.11)
export interface GetEntryRequest { catalogEntryId: CuidId }
export type GetEntryResponse = CatalogEntryDTO;
export interface GetEntriesRequest { catalogEntryIds: CuidId[] }
export interface GetEntriesResponse { entries: CatalogEntryDTO[]; missing: CuidId[] }
export interface MatchEntryIdsRequest { filters: CatalogFilters }
export type MatchEntryIdsResponse = { ids: CuidId[]; tooBroad: false } | { ids: []; tooBroad: true };
export interface ResolveItemRefsRequest { refs: CuidId[] }
export interface ResolveItemRefsResponse { resolved: { ref: CuidId; kind: CatalogKind }[]; missing: CuidId[] }
export interface GetReferencePricesAsOfRequest { catalogEntryIds: CuidId[]; asOf: IsoInstant }
export interface GetReferencePricesAsOfResponse { prices: { catalogEntryId: CuidId; price: ObservedPriceDTO | null; stale: boolean }[] }
export interface GetPriceHistoryRequest { catalogEntryIds: CuidId[]; from: IsoInstant; to: IsoInstant }
export interface GetPriceHistoryResponse { series: { catalogEntryId: CuidId; observations: ObservedPriceDTO[] }[] }
export interface GetSetSummariesRequest { setIds: CuidId[] }
export interface GetSetSummariesResponse { sets: { setId: CuidId; name: string; nameEs?: string | null; cardEntryCount: number }[] }

// Read models found by the UI-state check (contracts.md §15.12)
export interface ListFeedRunsRequest { actorId: CuidId; cursor: string | null }
export interface FeedRunDTO {
  runId: CuidId;
  status: 'Running' | 'Completed' | 'Failed';
  cursor: number;
  created: number;
  updated: number;
  unchanged: number;
  quarantined: number;
  deferredNoFx: number;
  startedAt: IsoInstant;
  endedAt: IsoInstant | null;
}
export interface ListFeedRunsResponse { runs: FeedRunDTO[]; nextCursor: string | null }
export interface ListQuarantinedRowsRequest { actorId: CuidId; runId: CuidId; reasonCode?: string; cursor: string | null }
export interface ListQuarantinedRowsResponse {
  rows: { rowNumber: number; externalKey: string | null; reasonCode: string }[];
  nextCursor: string | null;
}
