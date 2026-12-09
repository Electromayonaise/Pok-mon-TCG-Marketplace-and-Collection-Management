import type { Cop, CuidId, IsoInstant } from '../../../shared-kernel/types.js';
import type { CardCondition, Condition } from '../../../shared-kernel/types.js';
import type { ExplanationDTO } from '../../../shared-kernel/explanation.js';
import type { ReservationRefDTO } from './inv.dto.js';
import type { ResolveItemRefsRequest, ResolveItemRefsResponse } from '../../catalog/index.js';
import type { GetDisplayNamesRequest, GetDisplayNamesResponse } from '../../identity/index.js';

// Solu-2 DTOs — INV, plus REP's listing moderation hosted in listings (contracts.md §5, §15).

export interface ListingSnapshotDTO {
  title: string;
  itemRef: CuidId | null;
  condition: Condition | null;
  unitPriceCop: Cop;
  components: { catalogEntryId: CuidId; perBundleQty: number }[] | null;
}

// INV-1 reserveForPurchase (called in the caller's tx)
export interface ReserveForPurchaseRequest { listingId: CuidId; qty: number; buyerId: CuidId }
export interface ReserveForPurchaseResponse {
  reservationRef: ReservationRefDTO;
  exhaustedListingIds: CuidId[];
  snapshot: ListingSnapshotDTO;
}

// INV-2 createListing
export interface CreateListingRequest {
  sellerId: CuidId;
  itemRef: CuidId;
  condition: Condition;
  /** @minimum 1000 @maximum 100000000 */
  priceCop: Cop;
  /** @minimum 1 @maximum 999 */
  quantity: number;
  location: { lat: number; lng: number } | null;
  /** @maxLength 1000 */
  description: string;
  openToTrade: boolean;
}
export type ListingState = 'Active' | 'Unverified' | 'Paused';
export interface CreateListingResponse {
  listingId: CuidId;
  inventoryUnitId: CuidId;
  state: ListingState;
  availability: number;
  decision: ExplanationDTO;
}

// INV-3 applyCommissionProjection (subscriber)
export interface ApplyCommissionProjectionRequest {
  type: 'CommissionBalanceExhausted' | 'CommissionBalanceReplenished';
  businessId: CuidId;
  ledgerSeq: number;
  balanceAfter: number;
}
export interface ApplyCommissionProjectionResponse { applied: boolean; listingsChanged: number }

// S-FR-INV-2 createBundle
export interface CreateBundleRequest {
  sellerId: CuidId;
  /** @minLength 1 @maxLength 120 */
  title: string;
  /** @minimum 1000 @maximum 100000000 */
  priceCop: Cop;
  /** @minItems 1 @maxItems 20 */
  components: {
    itemRef: CuidId;
    condition: CardCondition;
    /** @minimum 1 @maximum 4 */
    perBundleQty: number;
    /** @minimum 1 @maximum 999 */
    quantity: number;
  }[];
  location: { lat: number; lng: number } | null;
  /** @maxLength 1000 */
  description: string;
}
// INV-2.scanUpload, INV-2.scan, INV-2.batch — scan to list (decision log Impl-2 #49): photograph up to a 4 × 4 page
// of cards, let a recognizer name them (none is deployed yet), and publish them all in one batch.
export interface CreateScanUploadRequest { sellerId: CuidId }
export interface CreateScanUploadResponse { uploadKey: string; signedUrl: string; token: string }
export interface RecognizeScanRequest {
  sellerId: CuidId;
  uploadKey: string;
  /** @minimum 1 @maximum 4 */
  rows: number;
  /** @minimum 1 @maximum 4 */
  cols: number;
}
export interface ScanCandidateDTO { catalogEntryId: CuidId; confidence: number }
export interface ScanSlotDTO { row: number; col: number; candidates: ScanCandidateDTO[] }
export interface RecognizeScanResponse {
  scanId: CuidId;
  rows: number;
  cols: number;
  recognition: 'unavailable' | 'done';
  model: string | null;
  slots: ScanSlotDTO[];
  decision: ExplanationDTO;
}
export interface ListingBatchItem {
  itemRef: CuidId;
  condition: Condition;
  /** @minimum 1000 @maximum 100000000 */
  priceCop: Cop;
  /** @minimum 1 @maximum 999 */
  quantity: number;
  location: { lat: number; lng: number } | null;
  /** @maxLength 1000 */
  description: string;
  openToTrade: boolean;
}
export interface CreateListingBatchRequest {
  sellerId: CuidId;
  /** @minItems 1 @maxItems 16 */
  items: ListingBatchItem[];
}
export interface ListingBatchResult {
  index: number;
  ok: boolean;
  listingId: CuidId | null;
  state: ListingState | null;
  availability: number | null;
  code: string | null;
  decision: ExplanationDTO | null;
}
export interface CreateListingBatchResponse {
  results: ListingBatchResult[];
  created: number;
  decision: ExplanationDTO;
}
export interface CreateBundleResponse { listingId: CuidId; state: ListingState; availability: number; decision: ExplanationDTO }

// S-FR-INV-4 / S-FR-INV-10 listing detail and owner view
export interface ListingDetailDTO {
  listingId: CuidId;
  sellerId: CuidId;
  kind: 'single' | 'bundle';
  title: string;
  priceCop: Cop;
  availability: number;
  openToTrade: boolean;
  state: ListingState | 'Hidden' | 'Withdrawn' | 'Deactivated';
  /** The listing's version, which `inventory.update` takes as `expectedVersion` (decision log Impl-2 #47). */
  version?: number;
  /** A single listing's catalog entry, so a client can show the card; null for a bundle (decision log Impl-2 #47). */
  catalogEntryId?: CuidId | null;
  /**
   * What the buyer decides on (QA 2026-12, LST-15, LST-07, BL-57; decision log Impl-2 #77): a single listing's condition
   * (null for a bundle), the seller's description, and a bundle's cards with their names (null for a single listing).
   * Always present on reads.
   */
  condition?: Condition | null;
  description?: string;
  components?: { catalogEntryId: CuidId; name: string; condition: Condition; perBundleQty: number }[] | null;
  /** Why an admin hid the listing, which only its owner can read (LST-02, BL-54); null when it is not hidden. Always present on reads. */
  hiddenReason?: ListingHideReason | null;
  /** Who sells and since when, and whether the business is verified (DSC-03, BL-86). Always present on reads. */
  sellerName?: string | null;
  sellerVerified?: boolean;
  sellerSince?: IsoInstant | null;
  decision: ExplanationDTO;
}
export interface GetListingRequest { listingId: CuidId; actorId: CuidId | null }
export type GetListingResponse = ListingDetailDTO;
export interface ListMyListingsRequest { sellerId: CuidId; cursor: string | null }
export interface ListMyListingsResponse { items: ListingDetailDTO[]; nextCursor: string | null }

// S-FR-INV-5 releaseReservation (called in the caller's tx)
export interface ReleaseReservationRequest { reservationRef: ReservationRefDTO }
export interface ReleaseReservationResponse { releasedUnits: number }

// S-FR-INV-8 application-decision subscriber
export interface ApplyApplicationDecisionRequest {
  type: 'BusinessApplicationApproved' | 'BusinessApplicationRejected';
  applicationId: CuidId;
  businessId: CuidId;
  decidedAt: IsoInstant;
}
export interface ApplyApplicationDecisionResponse { applied: boolean; ignored: boolean; listingsChanged: number }

// S-FR-INV-9 edit / restock / deactivate / reactivate
export interface UpdateListingRequest {
  actorId: CuidId;
  listingId: CuidId;
  expectedVersion: number;
  changes: { priceCop?: Cop; description?: string; openToTrade?: boolean };
}
export interface RestockListingRequest { actorId: CuidId; listingId: CuidId; delta: number }
export interface SetListingActiveRequest { actorId: CuidId; listingId: CuidId; active: boolean }
export interface ListingChangeResponse { listingId: CuidId; version: number; availability: number; decision: ExplanationDTO }

// S-FR-REP-5 listing hide / unhide (listings host)
export type ListingHideReason = 'Counterfeit' | 'ProhibitedItem' | 'MisleadingListing' | 'PersonalData' | 'Spam' | 'Other';
export interface SetListingHiddenRequest {
  adminId: CuidId;
  listingId: CuidId;
  hidden: boolean;
  reasonCode: ListingHideReason;
  /** Required, 10–500 characters, when the reason is Other (ADD-§9.2). @maxLength 500 */
  note: string | null;
}
export interface SetListingHiddenResponse { decision: ExplanationDTO }

// S-FR-REP-6 listing moderation log
export interface ListListingModerationLogRequest { adminId: CuidId; cursor: string | null; reasonCode?: ListingHideReason }
export interface ListingModerationLogRow {
  logId: CuidId;
  listingId: CuidId;
  action: 'hide' | 'unhide';
  reasonCode: ListingHideReason;
  /** The note written with the reason, if any (QA 2026-12, BL-83). */
  note: string | null;
  adminId: CuidId;
  /** From P-IDN.names; null for an account it does not know (QA 2026-12, BL-83). */
  adminName: string | null;
  titleSnapshot: string;
  at: IsoInstant;
}
export interface ListListingModerationLogResponse { rows: ListingModerationLogRow[]; nextCursor: string | null }

// Offered ports (contracts.md §15.11)
export interface GetListingForPurchaseRequest { listingId: CuidId }
export interface GetListingForPurchaseResponse { sellerId: CuidId; kind: 'single' | 'bundle'; visible: true }
export interface ReserveForTradeRequest { listingId: CuidId; qty: 1 }
export interface ReserveForTradeResponse { reservationRef: ReservationRefDTO; exhaustedListingIds: CuidId[] }
export interface GetTradeabilityRequest { listingId: CuidId }
export interface GetTradeabilityResponse { sellerId: CuidId; availability: number; decision: ExplanationDTO }
export interface GetInventoryUnitIdsRequest { listingId: CuidId }
export interface GetInventoryUnitIdsResponse { unitIds: CuidId[] }
export interface GetAvailabilitySummaryRequest { catalogEntryIds: CuidId[]; area: { lat: number; lng: number; radiusKm: number } | null }
export interface GetAvailabilitySummaryResponse { items: { catalogEntryId: CuidId; lowestPriceCop: Cop | null; availableCount: number }[] }

// P-INV.refs: listings re-offers catalog's answer under its own names, so `trading` never imports
// `catalog` (AD-1; OQ-6, AD-TRD-3 rule 5). Proven by fitness › [SYS-AD1].
export type ItemRefsRequest = ResolveItemRefsRequest;
export type ItemRefsResponse = ResolveItemRefsResponse;
/** P-INV.names (AD-1, R-15): identity's display names under listings' name, so trading never imports identity
 *  (QA 2026-12, BL-64: an offer names who gives what). */
export type PartyNamesRequest = GetDisplayNamesRequest;
export type PartyNamesResponse = GetDisplayNamesResponse;
