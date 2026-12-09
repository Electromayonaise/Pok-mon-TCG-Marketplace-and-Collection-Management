import type { CuidId, IsoDate, IsoInstant } from './types.js';

// Outbound ports to everything outside the deployment (AD-SYS-6; Solu-2 hard rule 3: "every
// external interaction is behind an outbound port with a simulated adapter"). Production
// adapters live in modules/*/infra/ (lint tezg/no-direct-io); simulated ones in test-support/simulated/.

/** Buckets of AD-SYS-8 rule 5. `upload-quarantine` has no read path, ever. */
export type Bucket = 'upload-quarantine' | 'ver-documents' | 'order-comprobantes' | 'topup-proofs' | 'card-scans';

export interface ObjectStorage {
  /** A signed direct-upload ticket into `upload-quarantine`, valid 2 h (AD-SYS-8 rule 5.1). */
  createUploadTicket(key: string): Promise<{ signedUrl: string; token: string; expiresAt: IsoInstant }>;
  /** Raw bytes, or null when the object does not exist. Used only by promotion. */
  get(bucket: Bucket, key: string): Promise<Uint8Array | null>;
  put(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  delete(bucket: Bucket, key: string): Promise<void>;
  /** A signed read URL with `attachment` and `nosniff`. Never issued for quarantine (rule 5.5). */
  sign(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, ttlSeconds: 600): Promise<{ url: string; expiresAt: IsoInstant }>;
}

/** AD-SYS-8 rules 6–7. `sanitized` is the rendition viewers show (re-encoded image). */
export interface MalwareScanner {
  scan(bytes: Uint8Array, declared: 'image/jpeg' | 'image/png' | 'application/pdf'): Promise<
    { verdict: 'clean'; sanitized: Uint8Array | null } | { verdict: 'rejected'; cause: 'scanner' }
  >;
}

/** One raw row of the catalog feed (ADD-§8.1 validates it). */
export type FeedSourceRow = Record<string, string | number | null>;

/**
 * One set the feed's rows may name (decision log Impl-2 #51). `code` is what a row's `setCode` carries; `releaseDate`
 * is a calendar date. A run registers the sets it does not know yet and refreshes the others before reading rows.
 */
export interface FeedSourceSet {
  code: string;
  name: string;
  /** The set's Spanish name, when the source has one (decision log Impl-2 #53); `name` is the English one. */
  nameEs?: string | null;
  era: string;
  releaseDate: IsoDate | null;
  cardCount: number | null;
}

/**
 * One Cardmarket product (decision log Impl-2 #64): the card it files the product under (`metacardId`, shared by every
 * printing of one card in every language) and the product's English name, already cleaned for display.
 */
export interface CatalogProduct {
  productId: number;
  metacardId: number | null;
  name: string;
}

/** The catalog feed (OQ-9: a fixture in V1). Fault switches of ADD-§8.3 live in the simulated adapter. */
export interface CatalogFeedSource {
  openRun(): Promise<{ sourceName: string; totalRows: number; sets?: FeedSourceSet[] }>;
  readRows(cursor: number, limit: number): Promise<{ rows: { rowNumber: number; row: FeedSourceRow }[]; done: boolean }>;
  /**
   * Decision log Impl-2 #64: the products that rows name in `cardmarketProductId`, read after a completed run. Optional:
   * a source without it leaves the stored metacards as they are, and a failure throws like any outbound read.
   */
  productCatalog?(): Promise<CatalogProduct[]>;
}

/** datos.gov.co dataset 32sa-8pi3 (ADD-§6). `valor` stays a decimal string (AD-CAT-3 rule 3). */
export interface FxRateSource {
  getRateCovering(date: IsoDate): Promise<{ valor: string; validFrom: IsoDate; validTo: IsoDate; source: string } | null>;
  /**
   * Decision log Impl-2 #68: every rate still in force on or after `from`, oldest first, so fetchTrm can fill the days of
   * the last 90 a fresh or interrupted database lacks. Optional: a source without it is only asked for today's rate.
   */
  getRatesSince?(from: IsoDate): Promise<{ valor: string; validFrom: IsoDate; validTo: IsoDate; source: string }[]>;
}

/**
 * The European Central Bank's EUR/USD reference rates (decision log Impl-2 #54): the business days of about the last
 * 90 days, each as the ECB writes it ("1.0823" USD per EUR), so the rate stays a decimal string until it is parsed once.
 */
export interface EurRateSource {
  getRecentRates(): Promise<{ sourceName: string; rates: { rateDate: IsoDate; usdPerEur: string }[] }>;
}

/**
 * AD-IDN-3 (Story 2.6, decision log Impl-2 #11): Better Auth's verification email. The address is the
 * account's own; the URL carries the one-time token, so neither is ever logged.
 */
export interface EmailSender {
  sendVerificationEmail(message: { to: string; url: string }): Promise<void>;
  /** The link that sets a new password (QA 2026-12, BL-32). It carries a one-time token: never logged. */
  sendPasswordResetEmail(message: { to: string; url: string }): Promise<void>;
}

/** ADD-§7: the one domain path for top-up decisions. V1 binds the admin action; v2 a webhook. */
export interface TopUpConfirmationPort {
  confirm(topUpRequestId: CuidId, actorId: CuidId): Promise<void>;
  reject(topUpRequestId: CuidId, reason: string, actorId: CuidId): Promise<void>;
}

/**
 * Card recognition for scan to list (decision log Impl-2 #49): which catalog card sits in each pocket of a photographed
 * page of up to 4 × 4 cards. No model exists yet; until one is trained and deployed the composition binds a recognizer
 * that answers `null` ("not available"), and the seller names each card by hand. A model's slots are zero-based
 * (row, col) pockets with candidate catalog ids and a confidence between 0 and 1.
 */
export interface CardRecognizer {
  recognize(input: { image: Uint8Array; contentType: 'image/jpeg' | 'image/png'; rows: number; cols: number }): Promise<
    { model: string; slots: { row: number; col: number; candidates: { catalogEntryId: string; confidence: number }[] }[] } | null
  >;
}
