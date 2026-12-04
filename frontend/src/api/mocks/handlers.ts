// The mock backend for `npm run dev:mock` and the component tests. It knows the two E2E demo accounts, keeps
// one session in memory, answers the health probes, and refuses every procedure it does not mock with the
// server's own "Unexpected" shape, so a screen built against it meets the same states as the real thing.
// Each phase adds the procedures its screens read, through `procedure()`, typed from the contract.
import { http, HttpResponse } from 'msw/http';
import { procedure, refusal } from './contract';

export interface MockAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  emailVerified: boolean;
  isAdmin: boolean;
  sellerKind: 'none' | 'individual' | 'business';
  verification: 'none' | 'Pending' | 'Approved' | 'Rejected';
}

export const DEMO_ACCOUNTS: readonly MockAccount[] = [
  { id: 'cjulian00000000000000000', name: 'Julián', email: 'julian.e2e@tezg.test', password: 'clave-segura-de-julian', emailVerified: true, isAdmin: false, sellerKind: 'none', verification: 'none' },
  { id: 'ccamila00000000000000000', name: 'Camila', email: 'camila.e2e@tezg.test', password: 'clave-segura-de-camila', emailVerified: true, isAdmin: false, sellerKind: 'none', verification: 'none' },
  { id: 'csebastian00000000000000', name: 'Sebastián', email: 'admin.demo@tezg.test', password: 'clave-demo-admin', emailVerified: true, isAdmin: true, sellerKind: 'none', verification: 'none' },
  { id: 'candres00000000000000000', name: 'Cartas Andrés', email: 'andres.demo@tezg.test', password: 'clave-demo-andres', emailVerified: true, isAdmin: false, sellerKind: 'business', verification: 'Approved' },
];

type Account = MockAccount;

/** The signed-in account of the mock, shared by all handlers. Tests reset it through `resetMockSession`. */
let current: Account | null = null;

export function resetMockSession(signedIn: Account | null = null): void {
  current = signedIn;
}

function sessionBody(account: Account) {
  return {
    user: { id: account.id, name: account.name, email: account.email, emailVerified: account.emailVerified },
    session: { id: `s-${account.id}`, expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString() },
  };
}

export const authHandlers = [
  http.get('*/api/auth/get-session', () => HttpResponse.json(current ? sessionBody(current) : null)),
  http.post('*/api/auth/sign-in/email', async ({ request }) => {
    const { email, password } = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
    const account = DEMO_ACCOUNTS.find((a) => a.email === email?.trim().toLowerCase() && a.password === password);
    if (!account) return HttpResponse.json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' }, { status: 401 });
    current = account;
    return HttpResponse.json({ redirect: false, token: 'mock', user: sessionBody(account).user });
  }),
  http.post('*/api/auth/sign-out', () => {
    current = null;
    return HttpResponse.json({ success: true });
  }),
];

/** BE-1: the caller's own capabilities, derived as the server does (FR-IDN-1). */
export const accessHandlers = [
  procedure('access.me', () => {
    if (!current) return refusal('NotAuthenticated', 401, 'Inicia sesión para continuar. Te traeremos de vuelta a esta página.');
    const live = current.verification === 'Pending' || current.verification === 'Approved';
    return {
      userId: current.id, displayName: current.name, emailVerified: current.emailVerified, isAdmin: current.isAdmin,
      sellerKind: current.sellerKind, verification: current.verification,
      capabilities: {
        canBuy: current.emailVerified, canListAsIndividual: current.sellerKind === 'individual', canListAsBusiness: live,
        isVerifiedBusiness: current.verification === 'Approved', canReceiveInAppMessages: live, canModerate: current.isAdmin,
      },
    };
  }),
];

/**
 * Scan to list (backend decision log Impl-2 #49): an upload ticket into a mock bucket, recognition as the server answers
 * it while no card model is deployed (every pocket empty, explained), and a batch that publishes every item.
 */
const SIGNED_OUT = () => refusal('NotAuthenticated', 401, 'Inicia sesión para continuar. Te traeremos de vuelta a esta página.');
const explained = (outcome: 'allowed' | 'allowedWithNotice', reasonCode: string, humanMessage: string, inputs: Record<string, unknown>) =>
  ({ outcome, reasonCode, humanMessage, citations: [{ rule: 'Impl-2 #49', inputs }], occurredAt: new Date().toISOString() }) as never;
let scans = 0;
export const scanHandlers = [
  procedure('inventory.scan.createUpload', () => {
    if (!current) return SIGNED_OUT();
    const uploadKey = `card-scan/${current.id}/scan${++scans}`;
    return { uploadKey, signedUrl: `/mock-storage/${encodeURIComponent(uploadKey)}`, token: 'mock' };
  }),
  http.put('*/mock-storage/:key', () => new HttpResponse(null, { status: 200 })),
  procedure('inventory.scan.recognize', ({ rows, cols }) => {
    if (!current) return SIGNED_OUT();
    const slots = Array.from({ length: rows * cols }, (_, i) => ({ row: Math.floor(i / cols), col: i % cols, candidates: [] }));
    return {
      scanId: `scan${scans}`, rows, cols, recognition: 'unavailable' as const, model: null, slots,
      decision: explained('allowedWithNotice', 'ScanRecognitionUnavailable', 'El reconocimiento automático de cartas aún no está disponible. Guardamos tu foto; elige cada carta para publicarla.', { slots: slots.length }),
    };
  }),
  procedure('inventory.createBatch', ({ items }) => {
    if (!current) return SIGNED_OUT();
    const results = items.map((_, index) => ({ index, ok: true, listingId: `listing${index}`, state: 'Active' as const, availability: 1, code: null, decision: null }));
    return { results, created: results.length, decision: explained('allowed', 'ListingBatchCreated', `Publicaste ${results.length} de ${items.length} cartas.`, { created: results.length, requested: items.length }) };
  }),
];

export const healthHandlers = [
  http.get('*/api/health/live', () => HttpResponse.json({ status: 'ok' })),
  http.get('*/api/health/ready', () => HttpResponse.json({ ready: true, checks: { database: 'ok', migrations: 'current' }, pending: [] })),
];

/** Every procedure no handler above answers: the server's 500, as an unwired backend port would give. */
export const fallbackHandlers = [
  http.all('*/api/trpc/:procedure', () => refusal('Unexpected', 500, 'No pudimos completar la solicitud.')),
];

export const handlers = [...authHandlers, ...accessHandlers, ...scanHandlers, ...healthHandlers, ...fallbackHandlers];
