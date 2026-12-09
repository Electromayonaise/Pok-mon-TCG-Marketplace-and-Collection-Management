import type { Cop, CuidId, IsoInstant } from '../../../shared-kernel/types.js';
import type { Condition } from '../../../shared-kernel/types.js';
import type { ExplanationDTO } from '../../../shared-kernel/explanation.js';
import type { CatalogEntryDTO, CatalogFilters, PriceProvenanceDTO } from '../../catalog/index.js';

// Solu-2 DTOs — DSC (contracts.md §4). listings consumes catalog's public types (AD-1).

export interface SearchArea { lat: number; lng: number; radiusKm: number }

// DSC-3 assertSearchArea (pure)
export interface AssertSearchAreaRequest { area: SearchArea }

// DSC-1 search
export interface SearchRequest {
  view: 'listings';
  catalogFilters?: CatalogFilters;
  area?: SearchArea;
  maxPriceCop?: Cop;
  condition?: Condition[];
  purchasableOnly?: boolean;
  includeSoldOut?: boolean;
  /** Only listings open to trade (QA 2026-12, BL-66; decision log Impl-2 #77). */
  openToTradeOnly?: boolean;
  /** Bounds the OFFSET (Solu-1 review E-19). @minimum 1 @maximum 417 */
  page: number;
  pageSize: 24;
}
export interface SearchRow {
  listingId: CuidId;
  catalogEntryIds: CuidId[];
  priceCop: Cop;
  distanceKm: number | null;
  sellerKind: 'business' | 'individual';
  verified: boolean;
  pickupAvailable: boolean;
  purchasable: boolean;
  /** Who sells and since when, for the listing card (QA 2026-12, BL-86; decision log Impl-2 #77). Always present on reads. */
  sellerName?: string | null;
  sellerSince?: IsoInstant | null;
  /** Open to trade offers (BL-66). Always present on reads. */
  openToTrade?: boolean;
  /** A business listing paused while its commission balance is topped up: listed, but not counted as active nor as the lowest price (DSC-05, BL-58). Always present on reads. */
  paused?: boolean;
  explanation: ExplanationDTO;
}
export interface SearchResponse {
  results: SearchRow[];
  excluded: { unusableLocation: number };
  decision: ExplanationDTO;
}

// DSC-2 getCardDetail
export interface GetCardDetailRequest { catalogEntryId: CuidId; area: SearchArea | null }
export interface GetCardDetailResponse {
  entry: CatalogEntryDTO;
  provenance: PriceProvenanceDTO;
  /** The lowest price over the active listings in the area; a paused listing is left out (BL-58). */
  listingPriceCop: Cop | null;
  /** Some listing is active, not paused (BL-58). */
  hasActiveListings: boolean;
  listings: SearchRow[];
  excluded: { unusableLocation: number };
}
