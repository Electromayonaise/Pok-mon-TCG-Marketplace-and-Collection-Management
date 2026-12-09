import type { CuidId, IsoInstant } from '../../../shared-kernel/types.js';
import type { ExplanationDTO } from '../../../shared-kernel/explanation.js';
import type { SellerKind, SellerTrack } from '../domain/idn.js';

// Solu-2 DTOs — IDN (_bmad-output/planning-artifacts/detailed-design/contracts.md §1, §15). Primitive fields only.

// IDN-1 claimSellerTrack
export interface ClaimSellerTrackRequest { userId: CuidId; track: SellerTrack }
export interface ClaimSellerTrackResponse { claimed: SellerTrack }

// IDN-2 requireListingEligibility
export interface RequireListingEligibilityRequest { userId: CuidId }
export interface RequireListingEligibilityResponse {
  listingKind: 'business' | 'individual';
  verified: boolean;
  decision: ExplanationDTO;
  /** The individual seller's meeting point, which INV-2 P5 uses when `location` is null (decision log Impl-1 #31); null for a business. */
  meetingPoint?: { lat: number; lng: number } | null;
}

// IDN-3 traceCapabilities
export type CapabilityName =
  | 'canBuy' | 'canListAsIndividual' | 'canListAsBusiness'
  | 'isVerifiedBusiness' | 'canReceiveInAppMessages' | 'canModerate';
export interface TraceCapabilitiesRequest { targetUserId: CuidId; adminId: CuidId }
export interface CapabilityTraceLine {
  name: CapabilityName;
  value: boolean;
  derivedFrom: { fact: string; value: string | boolean | null; at: IsoInstant | null }[];
}
export interface TraceCapabilitiesResponse {
  targetUserId: CuidId;
  sellerKind: SellerKind;
  /** One line per CapabilityName, in the fixed order of the type. */
  capabilities: CapabilityTraceLine[];
  decision: ExplanationDTO;
}

// IDN-3.me getMe (frontend/docs/FRONTEND_PLAN.md §4, BE-1): the signed-in caller's own capabilities, for
// navigation and route guards. The same derivation as IDN-3, for the caller only, so it needs no admin and no audit row.
export interface GetMeRequest { userId: CuidId }
export interface GetMeResponse {
  userId: CuidId;
  /** The name other people see: the profile's display name for an individual seller, else the account name. */
  displayName: string;
  emailVerified: boolean;
  isAdmin: boolean;
  sellerKind: SellerKind;
  /** The latest business application's status, or 'none'. */
  verification: 'none' | 'Pending' | 'Approved' | 'Rejected';
  /** One entry per CapabilityName. */
  capabilities: Record<CapabilityName, boolean>;
  /** The account's languages (decision log Impl-2 #67). */
  preferences: UserPreferences;
}

// IDN-3.preferences setPreferences (decision log Impl-2 #67): the language of the interface, and the language a set's
// name is shown in apart from the page's. The browser keeps both too; signed in, the account's values win.
export type UiLanguage = 'es' | 'en';
export type SetNameLanguage = 'en' | 'es';
export interface UserPreferences { uiLanguage: UiLanguage; setNameLanguage: SetNameLanguage }
export interface SetPreferencesRequest { userId: CuidId; uiLanguage: UiLanguage; setNameLanguage: SetNameLanguage }
export interface SetPreferencesResponse { preferences: UserPreferences }

// S-FR-IDN-6 getSellerKinds / getReviewTarget
export interface GetSellerKindsRequest { userIds: CuidId[] }
/** `displayName` and `memberSince` (the account's creation) let a listing say who sells and since when (QA 2026-12, BL-86; decision log Impl-2 #77). */
export interface GetSellerKindsResponse { sellers: { userId: CuidId; sellerKind: SellerKind; verified: boolean; displayName: string; memberSince: IsoInstant }[] }
export interface GetReviewTargetRequest { userId: CuidId }
export interface GetReviewTargetResponse { kind: 'business' | 'individual' | 'none'; verified: boolean }

// S-FR-IDN-7 requireCanBuy / auth throttle
export interface RequireCanBuyRequest { userId: CuidId }
export interface RequireCanBuyResponse { canBuy: true; decision: ExplanationDTO }
export interface CheckAuthThrottleRequest {
  scope: 'signInFail' | 'signUp' | 'mailRequest';
  accountId: CuidId | null;
  /** HMAC-SHA256 of the caller IP (S-7), 64 hex chars, or null when the request names no IP (its limit is then skipped). Never a raw IP, never `''`. */
  ipHmac: string | null;
  /** `mailRequest` only (decision log Impl-2 #77): HMAC-SHA256 of the lower-cased email the request names, 64 hex chars. */
  addressHmac?: string | null;
}
export interface CheckAuthThrottleResponse { allowed: true }

// IDN-1 ingress: access.completeIndividualProfile (claims 'individual', then inserts the profile)
export interface CompleteIndividualProfileRequest {
  userId: CuidId;
  /** FR-IDN-2: 2–40 grapheme clusters (parser); code-point bounds here. @minLength 2 @maxLength 400 */
  displayName: string;
  /**
   * Regulated (AD-SYS-8): a Colombian mobile as typed (decision log Impl-2 #77, BL-59): 300 123 4567, 3001234567 or
   * +57 300 123 4567. The service keeps the ten digits that start with 3 and stores +573XXXXXXXXX.
   */
  /** @pattern ^[+0-9\s().-]{10,20}$ */
  contactPhone: string;
  phoneSharingConsent: true;
  phoneSharingConsentVersion: string;
  defaultMeetingPoint: {
    /** ADD-§2.4 @minimum -4.23 @maximum 13.39 */
    lat: number;
    /** @minimum -81.73 @maximum -66.85 */
    lng: number;
    /** @minLength 2 @maxLength 60 */
    city: string;
  };
}
export interface CompleteIndividualProfileResponse { sellerKind: 'individual'; completedAt: IsoInstant; decision: ExplanationDTO }

// IDN-1.profile and IDN-1.edit (decision log Impl-2 #77, BL-53): the caller reads and edits their own individual
// seller profile. The phone is the owner's own, so it comes back whole.
export interface IndividualProfileView {
  displayName: string;
  /** Regulated (AD-SYS-8): +573XXXXXXXXX. */
  contactPhoneE164: string;
  phoneSharingConsentVersion: string;
  defaultMeetingPoint: { lat: number; lng: number; city: string };
  completedAt: IsoInstant;
  updatedAt: IsoInstant;
}
export interface GetIndividualProfileRequest { userId: CuidId }
/** null when the caller has no individual profile. */
export interface GetIndividualProfileResponse { profile: IndividualProfileView | null }
export interface UpdateIndividualProfileRequest {
  userId: CuidId;
  /** As IDN-1.ingress. @minLength 2 @maxLength 400 */
  displayName: string;
  /** Regulated (AD-SYS-8), as IDN-1.ingress. @pattern ^[+0-9\s().-]{10,20}$ */
  contactPhone: string;
  /** Saving the form consents again: the consent instant moves to the update. */
  phoneSharingConsent: true;
  phoneSharingConsentVersion: string;
  defaultMeetingPoint: {
    /** ADD-§2.4 @minimum -4.23 @maximum 13.39 */
    lat: number;
    /** @minimum -81.73 @maximum -66.85 */
    lng: number;
    /** @minLength 2 @maxLength 60 */
    city: string;
  };
}
export interface UpdateIndividualProfileResponse { profile: IndividualProfileView }

// Offered ports (contracts.md §15.11)
export interface GetCapabilitiesRequest { userId: CuidId }
export interface GetCapabilitiesResponse {
  capabilities: Record<CapabilityName, boolean>;
  sellerKind: SellerKind;
  derivedFrom: { fact: string; value: string | boolean | null }[];
}
export interface GetSellerVerificationRequest { sellerId: CuidId }
export interface GetSellerVerificationResponse { status: 'Approved' | 'Pending' | 'Rejected' | 'none' }
export interface GetContactCardRequest { sellerId: CuidId }
/** contactPhoneE164 is regulated; only listings' contact service receives it. */
export interface GetContactCardResponse { displayName: string; contactPhoneE164: string }
export interface GetDisplayNamesRequest { userIds: CuidId[] }
/** `memberSince` is the account's creation, for a public profile's «En TEZG desde» (QA 2026-12, BL-86). */
export interface GetDisplayNamesResponse { names: { userId: CuidId; displayName: string; memberSince: IsoInstant }[] }
