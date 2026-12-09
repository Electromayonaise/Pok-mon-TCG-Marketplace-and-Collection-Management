import type { CuidId, IsoInstant } from '../../../shared-kernel/types.js';
import type { ExplanationDTO } from '../../../shared-kernel/explanation.js';
import type { ApplicationStatus } from '../domain/idn.js';
import type { AccountType } from '../domain/ver.js';

// Solu-2 DTOs — VER, plus MSG-3 (identity offers it) (contracts.md §2, §9, §15).

// VER-1 decideApplication
export type ApplicationDecisionInput = { kind: 'approve' } | { kind: 'reject'; reasonCode: string; note: string | null };
export interface DecideApplicationRequest { applicationId: CuidId; decision: ApplicationDecisionInput; adminId: CuidId }
export interface DecideApplicationResponse {
  applicationId: CuidId;
  status: 'Approved' | 'Rejected';
  decidedAt: IsoInstant;
  decidedBy: CuidId;
  decision: ExplanationDTO;
}

// VER-2 submitApplication
export interface PaymentInstructionsInput {
  bankName: string;
  accountType: AccountType;
  /** @pattern ^[0-9]{6,20}$ */
  accountNumber: string;
  /** @minLength 2 @maxLength 80 */
  holderName: string;
  qrUploadKey: string | null;
}
export interface SubmitApplicationRequest {
  businessId: CuidId;
  /** @minLength 2 @maxLength 80 */
  businessName: string;
  /** Regulated: travels only into legalIdentityRepository (AD-VER-2). */
  legalIdentity: {
    type: 'NIT' | 'CC';
    /** CC 6–10 digits; NIT 6–10 digits + check digit (ADD-§2.5). @pattern ^[0-9]{6,11}$ */
    number: string;
  };
  /** @minItems 1 @maxItems 3 */
  documentUploadKeys: string[];
  /** @pattern ^https:// @maxLength 2048 */
  externalPresenceUrl: string;
  /** @minLength 2 @maxLength 60 */
  city: string;
  paymentInstructions: PaymentInstructionsInput;
  consentAccepted: true;
  consentVersion: string;
}
export interface SubmitApplicationResponse {
  applicationId: CuidId;
  status: 'Pending';
  submittedAt: IsoInstant;
  decision: ExplanationDTO;
}

// VER-2.upload createDocumentUpload (frontend enabler BE-2, decision log Impl-2 #48): the signed direct-upload ticket for
// one business document, keyed `business-document/<businessId>/<cuid2>` so VER-2 P3 accepts only the caller's own uploads.
export interface CreateDocumentUploadRequest { businessId: CuidId }
export interface CreateDocumentUploadResponse { uploadKey: string; signedUrl: string; token: string }

// VER-3 getApplicationForReview
export interface GetApplicationForReviewRequest { applicationId: CuidId; actorId: CuidId }
export interface GetApplicationForReviewResponse {
  applicationId: CuidId;
  businessId: CuidId;
  businessName: string;
  city: string;
  externalPresenceUrl: string;
  submittedAt: IsoInstant;
  status: ApplicationStatus;
  /** Regulated (AD-13). This DTO is its only carrier. */
  legalIdentity: { type: 'NIT' | 'CC'; number: string };
  /** Signed for 600 s (AD-14). */
  documents: { url: string; expiresAt: IsoInstant }[];
  /** Who decided, when and why; null while Pending (QA 2026-12, BL-80). */
  decision: ApplicationReviewDecisionDTO | null;
}
/**
 * A decided application's record (QA 2026-12, BL-80): the admin's display name (null for an account that no longer
 * exists), the reason's code and current text, and the note as written; the three are null for an approval.
 */
export interface ApplicationReviewDecisionDTO {
  decidedAt: IsoInstant;
  decidedBy: CuidId;
  decidedByName: string | null;
  reasonCode: string | null;
  reasonText: string | null;
  note: string | null;
}

// S-FR-VER-2 queue
export interface ListReviewQueueRequest { adminId: CuidId; cursor: string | null }
export interface ListReviewQueueResponse {
  items: { applicationId: CuidId; businessName: string; city: string; submittedAt: IsoInstant }[];
  nextCursor: string | null;
}

// S-FR-VER-7 my status
export interface GetMyApplicationStatusRequest { businessId: CuidId }
export interface GetMyApplicationStatusResponse {
  status: ApplicationStatus | 'none';
  applicationId: CuidId | null;
  reapplyNotBefore: IsoInstant | null;
  barred: boolean;
  decision: ExplanationDTO;
  /**
   * The latest application's public fields, so a new application starts from them (QA 2026-12, BL-76); null with no
   * application. The legal identity and the documents are never echoed (AD-VER-2).
   */
  previous: PreviousApplicationDTO | null;
}
export interface PreviousApplicationDTO { businessName: string; externalPresenceUrl: string; city: string }

// S-FR-VER-8 rejection reasons
export interface UpsertRejectionReasonRequest {
  adminId: CuidId;
  /** @pattern ^[A-Z][A-Za-z]+$ */
  code: string;
  /** @minLength 10 @maxLength 300 */
  textEsCo: string;
  policy: { barred: true } | { barred: false; cooldownDays: number };
}
export interface UpsertRejectionReasonResponse { code: string; changed: boolean }
export interface SetRejectionReasonActiveRequest { adminId: CuidId; code: string; active: boolean }
export interface SetRejectionReasonActiveResponse { code: string; active: boolean; changed: boolean }

// S-FR-VER-9 payment instructions
export interface UpdatePaymentInstructionsRequest { businessId: CuidId; instructions: PaymentInstructionsInput }
export interface UpdatePaymentInstructionsResponse { updatedAt: IsoInstant }
export interface GetBusinessPaymentInstructionsRequest { businessId: CuidId }
export type GetBusinessPaymentInstructionsResponse = {
  bankName: string;
  accountType: AccountType;
  accountNumber: string;
  holderName: string;
  qrObjectKey: string | null;
} | null;

// MSG-3 requireMessagingEligibility (offered by identity, consumed by messaging)
export interface RequireMessagingEligibilityRequest { businessId: CuidId }
export interface RequireMessagingEligibilityResponse {
  status: 'Approved' | 'Pending';
  verified: boolean;
  decision: ExplanationDTO;
}

// VER-1 wire inputs (verification.approve / verification.reject)
export interface ApproveApplicationInput { applicationId: CuidId }
export interface RejectApplicationInput {
  applicationId: CuidId;
  reasonCode: string;
  /** @maxLength 500 */
  note: string | null;
}

// Offered port (contracts.md §15.11)
export interface GetBusinessNameRequest { businessId: CuidId }
export interface GetBusinessNameResponse { businessName: string | null }

// Read models found by the UI-state check (contracts.md §15.12)
export interface ListRejectionReasonsRequest { adminId: CuidId }
export interface RejectionReasonDTO { code: string; textEsCo: string; barred: boolean; cooldownDays: number | null; active: boolean }
export interface ListRejectionReasonsResponse { reasons: RejectionReasonDTO[] }
export interface ListLegalIdentityAccessRequest { adminId: CuidId; cursor: string | null; applicationId?: CuidId }
export interface LegalIdentityAccessRowDTO {
  logId: CuidId;
  actorId: CuidId | null;
  /** The actor's display name; null when there is no actor or the account no longer exists (QA 2026-12, BL-83). */
  actorName: string | null;
  applicationId: CuidId;
  /** The application's business name (QA 2026-12, BL-83). */
  businessName: string;
  fieldsRead: string[];
  outcome: 'granted' | 'denied';
  procedure: string;
  at: IsoInstant;
}
export interface ListLegalIdentityAccessResponse { rows: LegalIdentityAccessRowDTO[]; nextCursor: string | null }
// S-FR-VER-5.decisions (QA 2026-12, BL-80): every decided application, newest first.
export interface ListApplicationDecisionsRequest { adminId: CuidId; cursor: string | null }
export interface ApplicationDecisionRowDTO {
  logId: CuidId;
  applicationId: CuidId;
  businessId: CuidId;
  businessName: string;
  decision: 'Approved' | 'Rejected';
  reasonCode: string | null;
  reasonText: string | null;
  note: string | null;
  adminId: CuidId;
  /** Null for an account that no longer exists. */
  adminName: string | null;
  at: IsoInstant;
}
export interface ListApplicationDecisionsResponse { rows: ApplicationDecisionRowDTO[]; nextCursor: string | null }
