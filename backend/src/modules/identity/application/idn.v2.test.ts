// IdnServiceV2 (S-FR-IDN-7; AD-IDN-3 rules 2–3): the explained canBuy refusal and allowance,
// and the throttle matrix: under the limit, the window edge, the IP and sign-up limits, the
// latest retryAt when two limits trip, and a citation that never carries a key. Then the
// Story 2.5 edges the bound tests leave out: the trace's decision, input order with duplicates,
// the empty list, unknown ids, and the contact card's refusal. A trace reads the Clock once.
import { describe, expect, it, vi } from 'vitest';
import { useTestDatabase } from '../../../../test-support/db.js';
import { codeOf } from '../../../../test-support/concurrency.js';
import { caught, citedInputs, httpOf } from '../../../../test-support/errors.js';
import { admin, at, business, explainAssert, id, individualSeller, ins, rows, T0, user, wiring } from '../../../../test-support/solu2/fixtures.js';
import { IdnServiceV2 } from './idn.v2.js';

const db = useTestDatabase();
const idn = () => new IdnServiceV2(wiring(db));
const MIN = 60_000;
const IP = 'a'.repeat(64);

async function attempts(n: number, o: { scope?: 'signInFail' | 'signUp'; key: string; atMs?: number; tag?: string }) {
  for (let i = 0; i < n; i++) {
    await ins(db, 'AuthThrottleEvent', { id: id(`${o.tag ?? 'thr'}${i}`), scope: o.scope ?? 'signInFail', key: o.key, createdAt: at(o.atMs ?? 0) }, 'none');
  }
}

describe('IdnServiceV2.requireCanBuy', () => {
  it('an unverified email is EmailNotVerified (403) citing FR-IDN-1 with the facts canBuy derives from', async () => {
    await user(db, { id: id('julian'), emailVerified: false });
    const error = await caught(() => idn().requireCanBuy({ userId: id('julian') }));
    expect(codeOf(error)).toBe('EmailNotVerified');
    expect(httpOf(error)).toBe(403);
    expect(citedInputs(error)).toEqual({ emailVerified: false, signupConsentAt: true });
    expect(await db.counts(['audit_events', 'AuthThrottleEvent'])).toEqual({ audit_events: 0, AuthThrottleEvent: 0 });
  });

  it('a verified email is allowed with BuyerEligible, the same citation, dated by the clock', async () => {
    await user(db, { id: id('camila') });
    const result = await idn().requireCanBuy({ userId: id('camila') });
    expect(result.canBuy).toBe(true);
    explainAssert(result.decision, { code: 'BuyerEligible', outcome: 'allowed', rule: 'FR-IDN-1', inputs: { emailVerified: true, signupConsentAt: true }, occurredAt: T0 });
  });

  it('a session whose User row is gone is NotAuthenticated (401), citing an AD', async () => {
    const error = await caught(() => idn().requireCanBuy({ userId: id('ghost') }));
    expect(httpOf(error)).toBe(401);
    explainAssert(error, { code: 'NotAuthenticated', rule: 'AD-IDN-3', inputs: { account: null } });
  });
});

describe('IdnServiceV2.checkAuthThrottle', () => {
  const signIn = { scope: 'signInFail', accountId: id('camila'), ipHmac: IP } as const;

  it('nine failed sign-ins in the window are allowed, and the check writes nothing', async () => {
    await attempts(9, { key: id('camila') });
    expect(await idn().checkAuthThrottle(signIn)).toEqual({ allowed: true });
    expect(await db.counts(['AuthThrottleEvent'])).toEqual({ AuthThrottleEvent: 9 });
  });

  it('a row exactly 15 minutes old is outside the window', async () => {
    await attempts(9, { key: id('camila') });
    await attempts(1, { key: id('camila'), atMs: -15 * MIN, tag: 'old' });
    expect(await idn().checkAuthThrottle(signIn)).toEqual({ allowed: true });
  });

  it('ten rows exactly 15 minutes old are all outside the window', async () => {
    await attempts(10, { key: id('camila'), atMs: -15 * MIN });
    expect(await idn().checkAuthThrottle(signIn)).toEqual({ allowed: true });
  });

  it('the 11th failed sign-in at T0 is refused until T0 + 15 min', async () => {
    await attempts(10, { key: id('camila') });
    const error = await caught(() => idn().checkAuthThrottle(signIn));
    expect(citedInputs(error)).toMatchObject({ limit: 10, retryAt: at(15 * MIN) });
  });

  it('ten rows refuse until the tenth newest leaves the window, citing the limit and never the keys', async () => {
    await attempts(10, { key: id('camila'), atMs: -14 * MIN });
    const error = await caught(() => idn().checkAuthThrottle(signIn));
    expect(codeOf(error)).toBe('AuthRateLimited');
    expect(httpOf(error)).toBe(429);
    expect(citedInputs(error)).toEqual({ scope: 'signInFail', limit: 10, windowMinutes: 15, retryAt: at(MIN) });
    expect(JSON.stringify(error)).not.toContain(IP);
  });

  it('rows of the other scope do not count', async () => {
    await attempts(10, { scope: 'signUp', key: id('camila') });
    expect(await idn().checkAuthThrottle(signIn)).toEqual({ allowed: true });
  });

  it('thirty failures from one IP refuse a sign-in with no known account', async () => {
    await attempts(30, { key: IP });
    const error = await caught(() => idn().checkAuthThrottle({ ...signIn, accountId: null }));
    expect(citedInputs(error)).toMatchObject({ limit: 30, windowMinutes: 15, retryAt: at(15 * MIN) });
  });

  it('five sign-ups from one IP in the hour refuse the sixth', async () => {
    await attempts(4, { scope: 'signUp', key: IP });
    expect(await idn().checkAuthThrottle({ scope: 'signUp', accountId: null, ipHmac: IP })).toEqual({ allowed: true });
    await attempts(1, { scope: 'signUp', key: IP, atMs: -59 * MIN, tag: 'early' });
    const error = await caught(() => idn().checkAuthThrottle({ scope: 'signUp', accountId: null, ipHmac: IP }));
    expect(citedInputs(error)).toEqual({ scope: 'signUp', limit: 5, windowMinutes: 60, retryAt: at(MIN) });
  });

  it('when both limits trip, the latest retryAt wins', async () => {
    await attempts(10, { key: id('camila'), atMs: -10 * MIN, tag: 'acc' });
    await attempts(30, { key: IP, tag: 'ip' });
    const error = await caught(() => idn().checkAuthThrottle(signIn));
    expect(citedInputs(error)).toMatchObject({ limit: 30, retryAt: at(15 * MIN) });
  });
});

describe('IdnServiceV2.traceCapabilities', () => {
  it('the decision is CapabilitiesTraced citing FR-IDN-5 with the target and six lines, dated by the clock', async () => {
    await admin(db);
    await user(db, { id: id('camila') });
    const result = await idn().traceCapabilities({ targetUserId: id('camila'), adminId: id('admin') });
    expect(result).toMatchObject({ targetUserId: id('camila'), sellerKind: 'none' });
    explainAssert(result.decision, { code: 'CapabilitiesTraced', outcome: 'allowed', rule: 'FR-IDN-5', inputs: { targetUserId: id('camila'), capabilityCount: 6 }, occurredAt: T0 });
    expect(await rows(db, 'CapabilityAuditRead')).toMatchObject([{ createdAt: new Date(T0) }]);
  });

  it('an unknown target cites the same inputs for every id', async () => {
    await admin(db);
    const one = await caught(() => idn().traceCapabilities({ targetUserId: id('nobody'), adminId: id('admin') }));
    const two = await caught(() => idn().traceCapabilities({ targetUserId: id('ghost'), adminId: id('admin') }));
    expect(citedInputs(one)).toEqual({ account: null });
    expect(citedInputs(two)).toEqual(citedInputs(one));
    expect(await db.counts(['CapabilityAuditRead', 'audit_events'])).toEqual({ CapabilityAuditRead: 0, audit_events: 0 });
  });

  it('a trace reads the Clock once for both of its rows', async () => {
    await admin(db);
    await user(db, { id: id('camila') });
    const w = wiring(db);
    const now = vi.spyOn(w.clock, 'now');
    await new IdnServiceV2(w).traceCapabilities({ targetUserId: id('camila'), adminId: id('admin') });
    expect(now).toHaveBeenCalledTimes(1);
  });

  it('two traces write two audit pairs (not idempotent)', async () => {
    await admin(db);
    await user(db, { id: id('camila') });
    await idn().traceCapabilities({ targetUserId: id('camila'), adminId: id('admin') });
    await idn().traceCapabilities({ targetUserId: id('camila'), adminId: id('admin') });
    expect(await db.counts(['CapabilityAuditRead', 'audit_events'])).toEqual({ CapabilityAuditRead: 2, audit_events: 2 });
  });
});

describe('IdnServiceV2.getSellerKinds / getReviewTarget', () => {
  it('one row per known id in input order: duplicates collapse and unknown ids drop', async () => {
    await business(db, id('andres'), 'Approved');
    await individualSeller(db, id('valentina'));
    await user(db, { id: id('camila') });
    const { sellers } = await idn().getSellerKinds({ userIds: [id('valentina'), id('nobody'), id('andres'), id('valentina'), id('camila')] });
    expect(sellers).toEqual([
      { userId: id('valentina'), sellerKind: 'individual', verified: false },
      { userId: id('andres'), sellerKind: 'business', verified: true },
      { userId: id('camila'), sellerKind: 'none', verified: false },
    ]);
  });

  it('an empty list returns no rows and opens no transaction', async () => {
    const service = new IdnServiceV2({ ...wiring(db), transactions: { run: () => { throw new Error('no query expected'); } } });
    expect(await service.getSellerKinds({ userIds: [] })).toEqual({ sellers: [] });
    expect(await service.getDisplayNames({ userIds: [] })).toEqual({ names: [] });
  });

  it('an unknown review target reads kind none, and a pending business is unverified', async () => {
    await business(db, id('andres'), 'Pending');
    expect(await idn().getReviewTarget({ userId: id('nobody') })).toEqual({ kind: 'none', verified: false });
    expect(await idn().getReviewTarget({ userId: id('andres') })).toEqual({ kind: 'business', verified: false });
  });
});

describe('IdnServiceV2.getContactCard / getDisplayNames', () => {
  it('a seller with no individual profile is IndividualSellerProfileIncomplete (409)', async () => {
    await business(db, id('andres'), 'Approved');
    const error = await caught(() => idn().getContactCard({ sellerId: id('andres') }));
    expect(httpOf(error)).toBe(409);
    explainAssert(error, { code: 'IndividualSellerProfileIncomplete', rule: 'AD-SYS-8 rule 3', inputs: { individualProfile: false } });
  });

  it('names take the profile display name, else the account name, in input order without duplicates', async () => {
    await individualSeller(db, id('valentina'));
    await user(db, { id: id('camila') });
    const { names } = await idn().getDisplayNames({ userIds: [id('camila'), id('nobody'), id('valentina'), id('camila')] });
    expect(names).toEqual([
      { userId: id('camila'), displayName: id('camila') },
      { userId: id('valentina'), displayName: `Vendedor ${id('valentina').slice(0, 6)}` },
    ]);
  });
});

describe('IdnServiceV2.setPreferences (decision log Impl-2 #67)', () => {
  it('writes both languages and stamps updatedAt from the clock', async () => {
    await user(db, { id: id('camila') });
    expect(await idn().setPreferences({ userId: id('camila'), uiLanguage: 'en', setNameLanguage: 'es' })).toEqual({ preferences: { uiLanguage: 'en', setNameLanguage: 'es' } });
    const [row] = await rows(db, 'User', 'id = $1', [id('camila')]);
    expect(row).toMatchObject({ uiLanguage: 'en', setNameLanguage: 'es' });
    expect(new Date(row!.updatedAt as string).toISOString()).toBe(T0);
  });

  it('a session whose User row is gone is NotAuthenticated (401), citing an AD', async () => {
    const error = await caught(() => idn().setPreferences({ userId: id('ghost'), uiLanguage: 'en', setNameLanguage: 'en' }));
    explainAssert(error, { code: 'NotAuthenticated', rule: 'AD-IDN-3', inputs: { account: null } });
  });
});

describe('completeIndividualProfile — free text (contracts.md §0.3, decision log Impl-1 #38)', () => {
  it('a display name of spaces and a city with a NUL are one RequestValidationFailed, and no track is claimed', async () => {
    await user(db, { id: id('valentina') });
    const error = await caught(() => idn().completeIndividualProfile({
      userId: id('valentina'), displayName: '   ', contactPhone: '+573001234567', phoneSharingConsent: true, phoneSharingConsentVersion: 'phone-v1',
      defaultMeetingPoint: { lat: 4.711, lng: -74.0721, city: 'Bogo\u0000tá' },
    }));
    expect(codeOf(error)).toBe('RequestValidationFailed');
    expect((error as { citations: { inputs: { field: string } }[] }).citations.map((c) => c.inputs.field)).toEqual(['displayName', 'defaultMeetingPoint.city']);
    expect(await rows(db, 'User', `"sellerTrack" IS NOT NULL`)).toEqual([]);
  });
});
