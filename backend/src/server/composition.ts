// The production composition root (AD-SYS-1, decision log Impl-1 #24): one pg pool → the
// Postgres adapters → the services → the router whose wired resolvers call them. The clock comes
// from app/ (AD-SYS-6) and the session reader from Better Auth, so a test binds both.
import type pg from 'pg';
import { CatServiceV2, PgCatRepository } from '../modules/catalog/index.js';
import { ColServiceV2, PgColRepository, PgValRepository, ValServiceV2 } from '../modules/collections/index.js';
import { ComServiceV2, PgComRepository } from '../modules/commission/index.js';
import { ContactServiceV2, DscServiceV2, InvServiceV2, PgContactRepository, PgDscRepository, PgInvRepository } from '../modules/listings/index.js';
import { MsgServiceV2, PgMsgRepository } from '../modules/messaging/index.js';
import { PgTrdRepository, TrdServiceV2 } from '../modules/trading/index.js';
import { OrdServiceV2, PgOrdRepository } from '../modules/orders/index.js';
import { PgRepRepository, RepServiceV2 } from '../modules/reviews/index.js';
import { IdentityGateV2, IdnServiceV2, PgIdnRepository, PgLegalIdentityRepository, PgVerRepository, VerServiceV2, type SessionReader } from '../modules/identity/index.js';
import { AdminEventsServiceV2 } from '../shared-kernel/admin-events.js';
import { OutboxDispatcherV2, type DeliveryHandler, type SubscriberName } from '../shared-kernel/dispatcher.js';
import { NotImplementedError, UnexpectedError } from '../shared-kernel/errors.js';
import type { EventPayloads } from '../shared-kernel/events.js';
import type { CardRecognizer, CatalogFeedSource, EurRateSource, FxRateSource, MalwareScanner, ObjectStorage } from '../shared-kernel/external.js';
import { CuidIds } from '../shared-kernel/infra/cuid-ids.js';
import { PgAdminEventsRepository } from '../shared-kernel/infra/pg-admin-events.js';
import { PgAuditLog } from '../shared-kernel/infra/pg-audit.js';
import { PgOutboxV2 } from '../shared-kernel/infra/pg-outbox.js';
import { PgTransactionRunner } from '../shared-kernel/infra/pg-transactions.js';
import type { Clock } from '../shared-kernel/ports.js';
import { oneRepository } from '../shared-kernel/repositories.js';
import { addressHmac, requestIpHmac } from './ip-hmac.js';
import { JOB_TRIGGERS, JobRunner, type JobWork } from '../shared-kernel/jobs.js';
import { PgJobLocks, PgJobRunRepository } from '../shared-kernel/infra/pg-jobs.js';
import type { Logger } from '../shared-kernel/regulated.js';
import type { Auth } from './auth.js';
import { serveAuth, type AuthGuard } from './auth-routes.js';
import { serveJob, type JobName } from './jobs.js';
import { buildAppRouter, type Resolvers } from './trpc/router.v2.js';

/**
 * The `collections` subscriber (Story 11.3): each `OrderClosed` delivery runs COL-2 in the handler's transaction, from
 * the envelope's payload only (AD-9).
 */
function collectionsHandler(col: ColServiceV2): DeliveryHandler {
  return async (tx, envelope) => {
    if (envelope.type !== 'OrderClosed') throw new UnexpectedError(`collections has no subscriber for ${envelope.type}`);
    await col.onOrderClosed(tx, envelope.payload as EventPayloads['OrderClosed']);
  };
}

/**
 * The `commission` subscriber (Stories 8.1 and 8.2): each delivery runs S-FR-COM-1 or COM-1 in the handler's transaction,
 * from the envelope's payload only (AD-9).
 */
function commissionHandler(com: ComServiceV2): DeliveryHandler {
  return async (tx, envelope) => {
    switch (envelope.type) {
      case 'BusinessApplicationApproved': {
        const { businessId, approvedAt } = envelope.payload as EventPayloads['BusinessApplicationApproved'];
        await com.openCommissionAccount(tx, { businessId, approvedAt });
        return;
      }
      case 'OrderPaymentConfirmedByBusiness':
      case 'OrderClosed': {
        const { orderId, businessId, totalCop, sellerReceivedConfirmedAt, buyerItemReceivedConfirmedAt } = envelope.payload as EventPayloads['OrderClosed'];
        await com.applyOrderDeduction(tx, { type: envelope.type, orderId, businessId, totalCop, sellerReceivedConfirmedAt, buyerItemReceivedConfirmedAt });
        return;
      }
      default:
        throw new UnexpectedError(`commission has no subscriber for ${envelope.type}`);
    }
  };
}

/**
 * The `listings` subscriber (Story 5.5): each delivery runs INV-3 or S-FR-INV-8 in the handler's
 * transaction, from the envelope's payload only (AD-9).
 */
function listingsHandler(inv: InvServiceV2): DeliveryHandler {
  return async (tx, envelope) => {
    switch (envelope.type) {
      case 'CommissionBalanceExhausted':
      case 'CommissionBalanceReplenished': {
        const { businessId, ledgerSeq, balanceAfter } = envelope.payload as EventPayloads['CommissionBalanceExhausted'];
        await inv.applyCommissionProjection(tx, { type: envelope.type, businessId, ledgerSeq, balanceAfter });
        return;
      }
      case 'BusinessApplicationApproved': {
        const { applicationId, businessId, approvedAt } = envelope.payload as EventPayloads['BusinessApplicationApproved'];
        await inv.applyApplicationDecision(tx, { type: envelope.type, applicationId, businessId, decidedAt: approvedAt });
        return;
      }
      case 'BusinessApplicationRejected': {
        const { applicationId, businessId, rejectedAt } = envelope.payload as EventPayloads['BusinessApplicationRejected'];
        await inv.applyApplicationDecision(tx, { type: envelope.type, applicationId, businessId, decidedAt: rejectedAt });
        return;
      }
      default:
        throw new UnexpectedError(`listings has no subscriber for ${envelope.type}`);
    }
  };
}

/**
 * The production object storage and malware scanner need a provider and a dependency approval
 * (deferred-work.md); until then a submit that reaches them fails as NotImplemented, not silently.
 */
const UNWIRED_STORAGE: ObjectStorage = {
  createUploadTicket: async () => { throw new NotImplementedError('storage.createUploadTicket'); },
  get: async () => { throw new NotImplementedError('storage.get'); },
  put: async () => { throw new NotImplementedError('storage.put'); },
  delete: async () => { throw new NotImplementedError('storage.delete'); },
  sign: async () => { throw new NotImplementedError('storage.sign'); },
};
const UNWIRED_SCANNER: MalwareScanner = {
  scan: async () => { throw new NotImplementedError('scanner.scan'); },
};

/**
 * No production catalog feed exists (OQ-9 names a fixture) and the datos.gov.co TRM adapter is not
 * built (deferred-work.md); until they land, a continue or a TRM fetch fails as NotImplemented.
 */
const UNWIRED_FEED: CatalogFeedSource = {
  openRun: async () => { throw new NotImplementedError('feed.openRun'); },
  readRows: async () => { throw new NotImplementedError('feed.readRows'); },
};
const UNWIRED_FX: FxRateSource = {
  getRateCovering: async () => { throw new NotImplementedError('fx.getRateCovering'); },
};

/** zod gives an absent optional key as `undefined`; the DTOs leave it out (exactOptionalPropertyTypes). */
function defined<T extends object>(input: T): { [K in keyof T]: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) as { [K in keyof T]: Exclude<T[K], undefined> };
}

export interface AppDeps {
  pool: pg.Pool;
  clock: Clock;
  sessions: SessionReader;
  /** Overrides per subscriber; each defaults to its real handler. */
  handlers?: Partial<Record<SubscriberName, DeliveryHandler>>;
  storage?: ObjectStorage;
  scanner?: MalwareScanner;
  feed?: CatalogFeedSource;
  fx?: FxRateSource;
  /** Decision log Impl-2 #54: the ECB's EUR/USD rates for Cardmarket's euro prices. Without it those prices wait (deferredNoFx). */
  eurFx?: EurRateSource;
  /** Scan to list (decision log Impl-2 #49): the card model. Absent until one is trained and deployed: scans then name no card. */
  recognizer?: CardRecognizer;
  /** S-7: the key of the caller IP's HMAC; without one no request names an IP, so MSG-2's per-IP limit is skipped. */
  ipHmacKey?: string;
  /** S-9: the `JOBS_SECRET` bearer of `/api/jobs/*` (Story 1.6); without one every job request is refused. */
  jobsSecret?: string;
  /** Where a failed job run is logged (the route's sink); none in tests. */
  log?: Logger;
  /** Better Auth's routes, served behind the AD-IDN-3 guard (Story 2.6); without it `/api/auth/*` is refused. */
  auth?: Pick<Auth, 'handler' | 'emailWired'>;
}

/**
 * The procedures whose contracts the done stories implement: IDN-1.ingress (Story 2.1),
 * IDN-3 (Story 2.5), S-SYS.replay (Story 1.3), S-SYS.tick, .deliveries, .health
 * (Story 1.5), VER-2 (Story 3.1), VER-1 (Story 3.2), VER-3 and S-FR-VER-5.audit (Story 3.4) and
 * S-FR-VER-2, -7, -8, -9 (Story 3.5), CAT-1, CAT-2.ingress and CAT-1.runs (Story 4.1) CAT-2.quarantine (Story 4.2), CAT-3 and S-FR-CAT-8.fetch (Story 4.4), S-FR-CAT-1 (Story 4.5), S-FR-CAT-8.breaker (Story 4.6), INV-2 (Story 5.1), S-FR-INV-2, -9 and -10 (Story 5.6), DSC-1 (Story 6.2), DSC-2 (Story 6.3), ORD-1 and S-FR-ORD-2 (Story 7.1), ORD-2, -3 and -4 (Story 7.2), S-FR-ORD-6, -7, -9 and -10 (Story 7.5; S-FR-ORD-8 through the `expiry-materialize` job, Story 1.6), S-FR-COM-2 and -9 (Story 8.1, with the commission subscriber, which runs COM-1 for Story 8.2), COM-2, COM-2.reject and COM-2.queue (Story 8.3), COM-3 and COM-3.last (Story 8.5; COM-3 also through the `commission-reconcile` job), S-FR-COM-7, S-FR-COM-7.list and S-FR-COM-8.ledger (Story 8.6), MSG-1 (Story 9.2), MSG-2 (Story 9.3), S-FR-MSG-7 and S-FR-MSG-8 (Story 9.6: the inbox, the thread, the read mark and mute), and TRD's ten: S-FR-TRD-1, -2w and -3.get/.mine (Story 10.1), TRD-2 (Story 10.2), TRD-1 and S-FR-TRD-3.handoff (Story 10.3), TRD-3 and S-FR-TRD-7 (Story 10.5; S-FR-TRD-9 through the `expiry-materialize` job, Story 1.6), S-FR-COL-1 and its list (Story 11.1), COL-3 (Story 11.2), COL-1, COL-1.dismiss and COL-1.list (Story 11.3, with the collections subscriber, which runs COL-2), S-FR-COL-3, -4 (move and copy), -5 (binder, layout, reorder) and -6 (the wishlist) (Story 11.5), VAL-1 (Story 12.1), VAL-2 and VAL-3 (Story 12.2), REP-1, REP-1.edit and REP-1.check (Story 13.1), REP-2 and REP-2.unhide (Story 13.2), and S-FR-REP-5 (the listing hide and unhide), S-FR-REP-6 (the review search and both moderation logs, which `moderation-log.ts` merges) and S-FR-REP-7 (the public profile) (Story 13.5). With them every procedure of the registry is wired.
 */
function resolvers(s: { idn: IdnServiceV2; ver: VerServiceV2; cat: CatServiceV2; inv: InvServiceV2; dsc: DscServiceV2; ord: OrdServiceV2; com: ComServiceV2; msg: MsgServiceV2; contact: ContactServiceV2; trd: TrdServiceV2; col: ColServiceV2; val: ValServiceV2; rep: RepServiceV2; adminEvents: AdminEventsServiceV2 }): Resolvers {
  return {
    'access.completeIndividualProfile': (input, userId) => s.idn.completeIndividualProfile({ ...input, userId }),
    'access.individualProfile': (_input, userId) => s.idn.getIndividualProfile({ userId }),
    'access.updateIndividualProfile': (input, userId) => s.idn.updateIndividualProfile({ ...input, userId }),
    'access.traceCapabilities': (input, adminId) => s.idn.traceCapabilities({ ...input, adminId }),
    'access.me': (_input, userId) => s.idn.getMe({ userId }),
    'access.setPreferences': (input, userId) => s.idn.setPreferences({ ...input, userId }),
    'verification.submit': (input, businessId) => s.ver.submitApplication({ ...input, businessId }),
    'verification.createDocumentUpload': (_input, businessId) => s.ver.createDocumentUpload({ businessId }),
    'verification.approve': ({ applicationId }, adminId) => s.ver.decideApplication({ applicationId, decision: { kind: 'approve' }, adminId }),
    'verification.reject': ({ applicationId, reasonCode, note }, adminId) =>
      s.ver.decideApplication({ applicationId, decision: { kind: 'reject', reasonCode, note }, adminId }),
    // An authed builder, not admin: a non-admin's attempt must reach the service to be logged (AD-VER-2).
    'verification.getApplicationForReview': ({ applicationId }, actorId) => s.ver.getApplicationForReview({ applicationId, actorId }),
    'verification.legalIdentityAudit': ({ cursor, applicationId }, adminId) =>
      s.ver.listLegalIdentityAccess({ cursor, adminId, ...(applicationId ? { applicationId } : {}) }),
    'verification.queue': ({ cursor }, adminId) => s.ver.listReviewQueue({ cursor, adminId }),
    'verification.decisions': ({ cursor }, adminId) => s.ver.listApplicationDecisions({ cursor, adminId }),
    'verification.myStatus': (_input, businessId) => s.ver.getMyApplicationStatus({ businessId }),
    'verification.reasons.list': (_input, adminId) => s.ver.listRejectionReasons({ adminId }),
    'verification.reasons.upsert': (input, adminId) => s.ver.upsertRejectionReason({ ...input, adminId }),
    'verification.reasons.setActive': (input, adminId) => s.ver.setRejectionReasonActive({ ...input, adminId }),
    'verification.updatePaymentInstructions': ({ instructions }, businessId) => s.ver.updatePaymentInstructions({ instructions, businessId }),
    'catalog.feed.start': (_input, actorId) => s.cat.startFeedRun({ actorId }),
    'catalog.feed.continue': ({ runId }, actorId) => s.cat.continueFeedRun({ actorId, runId }),
    'catalog.feed.runs': ({ cursor }, actorId) => s.cat.listFeedRuns({ actorId, cursor }),
    'catalog.provenance': (input) => s.cat.getPriceProvenance(input),
    'catalog.history': (input) => s.cat.getCardPriceHistory(input),
    'catalog.browse': ({ filters, page, pageSize }) => s.cat.browseCatalog({ filters: defined(filters), page, pageSize }),
    'catalog.fx.retry': () => s.cat.fetchTrm({ trigger: 'admin' }),
    'catalog.fx.breaker': (_input, actorId) => s.cat.getFxSourceBreaker({ actorId }),
    'catalog.feed.quarantine': ({ runId, reasonCode, cursor }, actorId) => s.cat.listQuarantinedRows({ actorId, runId, cursor, ...(reasonCode ? { reasonCode } : {}) }),
    'inventory.create': (input, sellerId) => s.inv.createListing({ ...input, sellerId }),
    'inventory.createBundle': (input, sellerId) => s.inv.createBundle({ ...input, sellerId }),
    // Scan to list (decision log Impl-2 #49).
    'inventory.scan.createUpload': (_input, sellerId) => s.inv.createScanUpload({ sellerId }),
    'inventory.scan.recognize': (input, sellerId) => s.inv.recognizeScan({ ...input, sellerId }),
    'inventory.createBatch': (input, sellerId) => s.inv.createListingBatch({ ...input, sellerId }),
    // A public procedure has no session actor: a reader is never the owner here (the owner reads through `inventory.mine`).
    'inventory.get': ({ listingId }) => s.inv.getListing({ listingId, actorId: null }),
    'inventory.mine': ({ cursor }, sellerId) => s.inv.listMyListings({ sellerId, cursor }),
    'inventory.update': ({ listingId, expectedVersion, changes }, actorId) => s.inv.updateListing({ actorId, listingId, expectedVersion, changes: defined(changes) }),
    'inventory.restock': ({ listingId, delta }, actorId) => s.inv.restockListing({ actorId, listingId, delta }),
    'inventory.deactivate': ({ listingId }, actorId) => s.inv.setListingActive({ actorId, listingId, active: false }),
    'inventory.reactivate': ({ listingId }, actorId) => s.inv.setListingActive({ actorId, listingId, active: true }),
    'discovery.search': ({ catalogFilters, area, ...rest }) => s.dsc.search({ ...defined(rest), ...(catalogFilters ? { catalogFilters: defined(catalogFilters) } : {}), ...(area ? { area } : {}) }),
    'discovery.cardDetail': ({ catalogEntryId, area }) => s.dsc.getCardDetail({ catalogEntryId, area }),
    'orders.create': ({ listingId, qty }, buyerId) => s.ord.createOrder({ listingId, qty, buyerId }),
    'orders.createComprobanteUpload': ({ orderId }, buyerId) => s.ord.createComprobanteUpload({ orderId, buyerId }),
    'orders.uploadComprobante': ({ orderId, uploadKey }, buyerId) => s.ord.uploadComprobante({ orderId, buyerId, uploadKey }),
    'orders.comprobanteUrl': ({ orderId }, actorId) => s.ord.getComprobanteUrl({ orderId, actorId }),
    'orders.confirmPaid': ({ orderId }, buyerId) => s.ord.confirmPaid({ orderId, buyerId }),
    'orders.confirmPaymentReceived': ({ orderId }, businessId) => s.ord.confirmPaymentReceived({ orderId, businessId }),
    'orders.confirmItemReceived': ({ orderId }, buyerId) => s.ord.confirmItemReceived({ orderId, buyerId }),
    'orders.get': ({ orderId }, actorId) => s.ord.getOrder({ orderId, actorId }),
    'orders.mine': ({ cursor }, actorId) => s.ord.listOrders({ actorId, side: 'purchases', cursor }),
    'orders.sales': ({ cursor }, actorId) => s.ord.listOrders({ actorId, side: 'sales', cursor }),
    'orders.cancel': ({ orderId }, buyerId) => s.ord.cancelOrder({ orderId, buyerId }),
    'orders.adminLookup': ({ query }, adminId) => s.ord.adminLookupOrders({ adminId, query: defined(query) }),
    'orders.supportContact.get': () => s.ord.getSupportContact(),
    'orders.supportContact.set': ({ contact }, adminId) => s.ord.setSupportContact({ adminId, contact }),
    'commission.createTopUpProofUpload': (_input, businessId) => s.com.createTopUpProofUpload({ businessId }),
    'commission.requestTopUp': (input, businessId) => s.com.requestTopUp({ ...input, businessId }),
    'commission.myAccount': (_input, businessId) => s.com.getMyCommissionAccount({ businessId }),
    'commission.myTopUps': ({ cursor }, businessId) => s.com.listMyTopUps({ businessId, cursor }),
    'commission.topUpProofUrl': ({ topUpRequestId }, actorId) => s.com.getTopUpProofUrl({ topUpRequestId, actorId }),
    'commission.admin.confirmTopUp': ({ topUpRequestId }, adminId) => s.com.confirmTopUp({ topUpRequestId, adminId }),
    'commission.admin.rejectTopUp': ({ topUpRequestId, reason }, adminId) => s.com.rejectTopUp({ topUpRequestId, reason, adminId }),
    'commission.admin.topUpQueue': ({ cursor }, adminId) => s.com.listTopUpQueue({ adminId, cursor }),
    'commission.reconcile': ({ businessId }, adminId) => s.com.reconcile({ businessId, actor: { kind: 'admin', adminId } }),
    'commission.admin.lastReconciliation': (_input, adminId) => s.com.getLastReconciliation({ adminId }),
    'commission.admin.setRate': ({ rateBps, effectiveFrom }, adminId) => s.com.setCommissionRate({ adminId, rateBps, effectiveFrom }),
    'commission.admin.rates': (_input, adminId) => s.com.listCommissionRates({ adminId }),
    'commission.admin.ledger': ({ businessId, trigger, cursor }, adminId) => s.com.getAccountLedger({ adminId, businessId, cursor, ...(trigger ? { trigger } : {}) }),
    'inventory.contact': ({ listingId }, requesterId, { ipHmac }) => s.contact.generateContactMessage({ kind: 'purchase', listingId, requesterId, tradeSummary: null, ipHmac }),
    'messaging.send': ({ target, body, clientMessageId }, senderId) => s.msg.sendMessage({ target, body, clientMessageId, senderId }),
    'messaging.inbox': ({ cursor }, actorId) => s.msg.listInbox({ actorId, cursor }),
    'messaging.thread': ({ conversationId, afterSeq }, actorId) => s.msg.getThread({ actorId, conversationId, afterSeq }),
    'messaging.markRead': ({ conversationId, seq }, actorId) => s.msg.markRead({ actorId, conversationId, seq }),
    'messaging.setMuted': ({ conversationId, muted }, actorId) => s.msg.setMuted({ actorId, conversationId, muted }),
    'trading.offer': ({ listingId, terms }, proposerId) => s.trd.makeOffer({ listingId, terms, proposerId }),
    'trading.counter': ({ offerId, terms, expectedVersion }, actorId) => s.trd.counterOffer({ offerId, terms, expectedVersion, actorId }),
    'trading.accept': ({ offerId, expectedVersion }, sellerId) => s.trd.acceptOffer({ offerId, expectedVersion, sellerId }),
    'trading.handoff': ({ offerId }, actorId) => s.trd.getHandoff({ offerId, actorId }),
    'trading.cancel': ({ offerId }, actorId) => s.trd.cancelTrade({ offerId, actorId }),
    'trading.confirmCompletion': ({ offerId }, actorId) => s.trd.confirmCompletion({ offerId, actorId }),
    'trading.reject': ({ offerId, expectedVersion }, actorId) => s.trd.resolveOffer({ offerId, expectedVersion, actorId, action: 'reject' }),
    'trading.withdraw': ({ offerId, expectedVersion }, actorId) => s.trd.resolveOffer({ offerId, expectedVersion, actorId, action: 'withdraw' }),
    'trading.get': ({ offerId }, actorId) => s.trd.getOffer({ offerId, actorId }),
    'trading.mine': ({ side, status, cursor }, actorId) => s.trd.listMyOffers({ actorId, side, cursor, ...(status ? { status } : {}) }),
    'collections.create': ({ name }, ownerId) => s.col.createCollection({ name, ownerId }),
    'collections.rename': ({ collectionId, name }, ownerId) => s.col.renameCollection({ collectionId, name, ownerId }),
    'collections.delete': ({ collectionId, confirm }, ownerId) => s.col.deleteCollection({ collectionId, confirm, ownerId }),
    'collections.list': (_input, ownerId) => s.col.listCollections({ ownerId }),
    'collections.addEntry': (input, ownerId) => s.col.addEntry({ ...input, ownerId }),
    'collections.addExternal': (input, ownerId) => s.col.addExternalEntry({ ...input, ownerId }),
    'collections.moveEntry': ({ entryId, targetCollectionId }, ownerId) => s.col.moveOrCopyEntry({ entryId, targetCollectionId, ownerId, mode: 'move' }),
    'collections.copyEntry': ({ entryId, targetCollectionId }, ownerId) => s.col.moveOrCopyEntry({ entryId, targetCollectionId, ownerId, mode: 'copy' }),
    'collections.binder': ({ collectionId, sort, setId }, ownerId) => s.col.getBinder({ collectionId, sort, setId, ownerId }),
    'collections.setLayout': ({ collectionId, rows, cols }, ownerId) => s.col.setBinderLayout({ collectionId, rows, cols, ownerId }),
    'collections.reorder': ({ collectionId, orderedEntryIds }, ownerId) => s.col.reorderEntries({ collectionId, orderedEntryIds, ownerId }),
    'collections.wishlist.add': ({ catalogEntryId, maxPriceCop, note }, ownerId) => s.col.addWishlist({ catalogEntryId, maxPriceCop, note, ownerId }),
    'collections.wishlist.remove': ({ catalogEntryId }, ownerId) => s.col.removeWishlist({ catalogEntryId, ownerId }),
    'collections.wishlist.list': (_input, ownerId) => s.col.listWishlist({ ownerId }),
    'collections.prompts.accept': ({ promptId, collectionId }, actorId) => s.col.acceptPrompt({ promptId, collectionId, actorId }),
    'collections.prompts.dismiss': ({ promptId }, actorId) => s.col.dismissPrompt({ promptId, actorId }),
    'collections.prompts.list': ({ status }, buyerId) => s.col.listPrompts({ buyerId, ...(status ? { status } : {}) }),
    'valuation.current': ({ collectionId }, actorId) => s.val.valueCollection({ collectionId, actorId }),
    'valuation.trend': ({ collectionId, period }, actorId) => s.val.valuationTrend({ collectionId, period, actorId }),
    'valuation.history': ({ collectionId, days }, actorId) => s.val.valuationHistory({ collectionId, days, actorId }),
    'reputation.write': (input, reviewerId) => s.rep.writeReview({ ...input, reviewerId }),
    'reputation.edit': (input, reviewerId) => s.rep.editReview({ ...input, reviewerId }),
    'reputation.eligibility': ({ targetUserId }, reviewerId) => s.rep.getReviewEligibility({ targetUserId, reviewerId }),
    'reputation.admin.hide': (input, adminId) => s.rep.hideReview({ ...input, adminId }),
    'reputation.admin.unhide': (input, adminId) => s.rep.unhideReview({ ...input, adminId }),
    'reputation.admin.search': ({ query, cursor }, adminId) => s.rep.searchReviews({ query, cursor, adminId }),
    'reputation.admin.log': ({ cursor, reasonCode }, adminId) => s.rep.listReviewModerationLog({ cursor, adminId, ...(reasonCode ? { reasonCode } : {}) }),
    // Public (S-FR-REP-7): a reader is never asked who they are; hidden reviews are absent for everyone here.
    'reputation.profile': ({ userId, page }) => s.rep.getProfile({ userId, page }),
    'inventory.admin.hide': ({ listingId, reasonCode, note }, adminId) => s.inv.setListingHidden({ listingId, reasonCode, note, adminId, hidden: true }),
    'inventory.admin.unhide': ({ listingId, reasonCode, note }, adminId) => s.inv.setListingHidden({ listingId, reasonCode, note, adminId, hidden: false }),
    'inventory.admin.log': ({ cursor, reasonCode }, adminId) => s.inv.listListingModerationLog({ cursor, adminId, ...(reasonCode ? { reasonCode } : {}) }),
    'admin.events.replay': (input, adminId) => s.adminEvents.replayEventDelivery({ ...input, adminId }),
    'admin.jobs.tickHealth': (_input, adminId) => s.adminEvents.getTickHealth({ adminId }),
    'admin.events.deliveries': (input, adminId) => s.adminEvents.listDeliveries({ ...input, adminId }),
    'admin.events.deliveryHealth': (_input, adminId) => s.adminEvents.getDeliveryHealth({ adminId }),
  };
}

/**
 * The procedures `resolvers` wires, read without building a service: each entry is a closure that touches its service
 * only when called. Since Story 13.5 it is the whole registry (composition-access.test.ts proves it).
 */
export const WIRED_PROCEDURES: readonly string[] = Object.keys(resolvers({} as Parameters<typeof resolvers>[0]));

export function compose({
  pool, clock, sessions, handlers = {}, storage = UNWIRED_STORAGE, scanner = UNWIRED_SCANNER, feed = UNWIRED_FEED, fx = UNWIRED_FX, eurFx, recognizer, ipHmacKey, jobsSecret, log, auth,
}: AppDeps) {
  const ids = new CuidIds();
  const transactions = new PgTransactionRunner(pool);
  const outbox = new PgOutboxV2(ids, clock);
  const audit = new PgAuditLog(ids, clock);
  // The one repository object every service receives (R-14).
  const repo = oneRepository(new PgAdminEventsRepository(), new PgIdnRepository(), new PgVerRepository(), new PgLegalIdentityRepository(), new PgCatRepository(), new PgInvRepository(), new PgDscRepository(), new PgContactRepository(), new PgOrdRepository(), new PgComRepository(), new PgMsgRepository(), new PgTrdRepository(), new PgColRepository(), new PgValRepository(), new PgRepRepository());
  const idn = new IdnServiceV2({ repo, transactions, clock, ids, outbox, audit });
  const ver = new VerServiceV2({ repo, transactions, clock, ids, outbox, audit, storage, scanner });
  const cat = new CatServiceV2({ repo, transactions, clock, ids, outbox, audit, feed, fx, ...(eurFx ? { eurFx } : {}) });
  const inv = new InvServiceV2({ repo, transactions, clock, ids, outbox, audit, storage, scanner, ...(recognizer ? { recognizer } : {}), catalog: cat, identity: idn });
  const dsc = new DscServiceV2({ repo, transactions, clock, ids, outbox, audit, catalog: cat, identity: idn });
  const ord = new OrdServiceV2({ repo, transactions, clock, ids, outbox, audit, storage, scanner, listings: inv, identity: ver });
  // COM's identity port spans IDN (P-IDN.capabilities) and VER (P-VER.name).
  const com = new ComServiceV2({
    repo, transactions, clock, ids, outbox, audit, storage, scanner,
    identity: { getCapabilities: (input) => idn.getCapabilities(input), getBusinessName: (input) => ver.getBusinessName(input) },
  });
  const contact = new ContactServiceV2({ repo, transactions, clock, ids, outbox, audit, catalog: cat, identity: idn });
  // MSG's identity port spans IDN (P-IDN.names) and VER (P-VER.name, MSG-3).
  const msg = new MsgServiceV2({
    repo, transactions, clock, ids, outbox, audit,
    identity: {
      getDisplayNames: (input) => idn.getDisplayNames(input),
      getBusinessName: (input) => ver.getBusinessName(input),
      requireMessagingEligibility: (input) => ver.requireMessagingEligibility(input),
    },
  });
  // TRD's listings port spans INV (P-INV.trade surface) and the contact service (MSG-2's trade path).
  const trd = new TrdServiceV2({
    repo, transactions, clock, ids, outbox, audit,
    listings: {
      getTradeability: (tx, input) => inv.getTradeability(tx, input),
      reserveForTrade: (tx, input) => inv.reserveForTrade(tx, input),
      releaseReservation: (tx, input) => inv.releaseReservation(tx, input),
      resolveItemRefs: (input) => inv.resolveItemRefs(input),
      getPartyNames: (input) => inv.getPartyNames(input),
      generateContactMessage: (input) => contact.generateContactMessage(input),
    },
  });
  const col = new ColServiceV2({ repo, transactions, clock, ids, outbox, audit, catalog: cat, listings: inv });
  const val = new ValServiceV2({ repo, transactions, clock, ids, outbox, audit, catalog: cat });
  // REP's identity port spans IDN (S-FR-IDN-6.target, P-IDN.names); its orders port is S-FR-ORD-9.
  const rep = new RepServiceV2({
    repo, transactions, clock, ids, outbox, audit,
    identity: { getReviewTarget: (input) => idn.getReviewTarget(input), getDisplayNames: (input) => idn.getDisplayNames(input) },
    orders: { hasClosedPurchase: (input) => ord.hasClosedPurchase(input) },
  });
  const dispatcher = new OutboxDispatcherV2({ transactions, clock }, { collections: collectionsHandler(col), listings: listingsHandler(inv), commission: commissionHandler(com), ...handlers });
  const adminEvents = new AdminEventsServiceV2({ repo, transactions, clock, ids, outbox, audit, dispatcher });
  // The five job routes (Story 1.6, ARCH §13; catalog-refresh: decision log Impl-2 #54). `commission-reconcile` single-flights inside COM-3 (P2).
  const work: Record<JobName, JobWork> = {
    'trm-fetch': { singleFlight: 'runner', triggers: ['tick', 'daily-morning'], run: async (trigger) => ({ skipped: false, result: await cat.fetchTrm({ trigger: trigger === 'daily-morning' ? 'daily-morning' : 'tick' }) }) },
    // The daily catalog load: started once a Bogotá day, continued tick after tick, retried after a failure.
    'catalog-refresh': { singleFlight: 'runner', triggers: ['tick', 'daily-morning'], run: async (trigger) => ({ skipped: false, result: await cat.refreshCatalog({ trigger: trigger === 'daily-morning' ? 'daily-morning' : 'tick' }) }) },
    'expiry-materialize': {
      singleFlight: 'runner', triggers: JOB_TRIGGERS,
      run: async (trigger) => ({ skipped: false, result: { orders: await ord.expireDueOrders({ scope: 'all', trigger }), offers: await trd.expireDueOffers({ trigger }) } }),
    },
    'commission-reconcile': {
      singleFlight: 'work', triggers: ['daily-night'],
      run: async () => {
        const result = await com.reconcile({ businessId: null, actor: { kind: 'job' } });
        return { skipped: 'skipped' in result, result };
      },
    },
    'outbox-sweep': { singleFlight: 'runner', triggers: JOB_TRIGGERS, run: async (trigger) => ({ skipped: false, result: await adminEvents.sweep({ trigger }) }) },
  };
  const runner = new JobRunner({ repo: new PgJobRunRepository(), locks: new PgJobLocks(pool), transactions, clock, ids, ...(log ? { log } : {}) });
  const identity = new IdentityGateV2({ sessions, repo, transactions, idn });
  const ipHmac = ipHmacKey ? requestIpHmac(ipHmacKey) : () => null;
  const addressHmacOf = ipHmacKey ? addressHmac(ipHmacKey) : () => null;
  const authGuard: AuthGuard = {
    checkAuthThrottle: (input) => idn.checkAuthThrottle(input),
    recordAuthThrottleEvent: (input) => idn.recordAuthThrottleEvent(input),
    accountIdForEmail: (email) => idn.accountIdForEmail(email),
  };
  return {
    identity,
    ipHmac,
    router: buildAppRouter(resolvers({ idn, ver, cat, inv, dsc, ord, com, msg, contact, trd, col, val, rep, adminEvents })),
    /** `/api/auth/*` (Story 2.6). */
    auth: (req: Request) => {
      if (!auth) throw new UnexpectedError('compose: no Better Auth instance for /api/auth');
      return serveAuth(req, { auth, guard: authGuard, clock, ipHmacOf: ipHmac, addressHmacOf });
    },
    /** `/api/jobs/<job>` (Story 1.6). */
    jobs: (req: Request) => serveJob(req, { secret: jobsSecret ?? '', clock, identity, runner, work, ...(log ? { log } : {}) }),
  };
}
