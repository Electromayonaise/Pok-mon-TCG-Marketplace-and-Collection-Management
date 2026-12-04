// Better Auth's cookie session at /api/auth/* (FRONTEND_PLAN.md §2). The cookie is first-party because the
// frontend's origin proxies /api/* to the backend (BE-4). The app stores nothing about the session itself.
//
// Better Auth answers in its own JSON, not the tRPC envelope. The backend's guard in front of sign-in adds
// the platform's ErrorBody for the throttle (429); a wrong password is Better Auth's bare 401.
import { send } from './client';
import { Refusal, TransportError } from './errors';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface Session {
  user: SessionUser;
  session: { id: string; expiresAt: string };
}

const anyBody = (): boolean => true;

/** The current session, or null when signed out. */
export async function getSession(signal?: AbortSignal): Promise<Session | null> {
  const body = await send('/api/auth/get-session', { method: 'GET', cache: 'no-store', credentials: 'same-origin' }, signal, anyBody);
  return isSession(body) ? body : null;
}

export type SignInResult =
  | { ok: true }
  | { ok: false; reason: 'credentials' }
  | { ok: false; reason: 'throttled'; retryAt: string | null };

/** Signs in. A wrong password or a throttle is a result; a lost connection or a 5xx throws a TransportError. */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  try {
    await send('/api/auth/sign-in/email', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }, undefined, anyBody);
    return { ok: true };
  } catch (error) {
    if (error instanceof Refusal && error.code === 'AuthRateLimited') {
      const retryAt = error.decision.citations[0]?.inputs['retryAt'];
      return { ok: false, reason: 'throttled', retryAt: typeof retryAt === 'string' ? retryAt : null };
    }
    if (error instanceof Refusal && error.code === 'RequestValidationFailed') return { ok: false, reason: 'credentials' };
    // Better Auth's 401 (wrong password) and 400 (malformed email) carry no ErrorBody.
    if (error instanceof TransportError && error.failure === 'malformed' && (error.status === 401 || error.status === 400)) {
      return { ok: false, reason: 'credentials' };
    }
    throw error;
  }
}

export async function signOut(): Promise<void> {
  await send('/api/auth/sign-out', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  }, undefined, anyBody);
}

function isSession(body: unknown): body is Session {
  const user = (body as { user?: Partial<SessionUser> } | null)?.user;
  return typeof user?.id === 'string' && typeof user.email === 'string';
}

/** The privacy notice version the sign-up consent refers to (backend CURRENT_CONSENT_VERSION). */
export const CONSENT_VERSION = 'privacy-v1';

export type SignUpResult = { ok: true } | { ok: false; reason: 'exists' | 'unavailable' | 'throttled'; retryAt?: string | null } | { ok: false; reason: 'invalid'; issues: { field: string; issue: string }[] };

/**
 * Creates an account; Better Auth then sends the verification link. Sign-up needs a mail sender: without one the
 * server answers 500 before it writes anything (backend Story 2.6), which is reported as `unavailable`.
 */
export async function signUp(input: { name: string; email: string; password: string }): Promise<SignUpResult> {
  try {
    await send('/api/auth/sign-up/email', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...input, consentAccepted: true, consentVersion: CONSENT_VERSION, callbackURL: '/verificar-correo?listo=1' }),
    }, undefined, anyBody);
    return { ok: true };
  } catch (error) {
    if (error instanceof Refusal && error.code === 'AuthRateLimited') {
      const retryAt = error.decision.citations[0]?.inputs['retryAt'];
      return { ok: false, reason: 'throttled', retryAt: typeof retryAt === 'string' ? retryAt : null };
    }
    if (error instanceof Refusal && error.code === 'RequestValidationFailed') return { ok: false, reason: 'invalid', issues: error.issues };
    // Better Auth's 422 for an email already registered carries no ErrorBody.
    if (error instanceof TransportError && error.failure === 'malformed' && (error.status === 422 || error.status === 400)) return { ok: false, reason: 'exists' };
    if (error instanceof TransportError && error.failure === 'server') return { ok: false, reason: 'unavailable' };
    throw error;
  }
}

/** Confirms an email from the link's token. */
export async function verifyEmail(token: string): Promise<boolean> {
  try {
    await send(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, { method: 'GET', credentials: 'same-origin', cache: 'no-store' }, undefined, anyBody);
    return true;
  } catch {
    return false;
  }
}
