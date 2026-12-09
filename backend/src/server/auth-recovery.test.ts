// QA 2026-12 (decision log Impl-2 #77): getting back into an account. BL-33: opening the verification link signs the
// person in. BL-32: a forgotten password is reset by a one-time link by email, which ends the account's other sessions.
// Both kinds of mail request pass the `mailRequest` throttle, per address HMAC and per IP, and answer the same whether
// or not the account exists. Requests go through `compose().auth` over a real Better Auth on the test database.
import { PrismaPg } from '@prisma/adapter-pg';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaClient } from '../../generated/prisma/client.js';
import { VirtualClock } from '../../test-support/clock.js';
import { useTestDatabase } from '../../test-support/db.js';
import { CapturingEmailSender } from '../../test-support/simulated/index.js';
import { T0 } from '../../test-support/solu2/fixtures.js';
import { createAuth } from './auth.js';
import { compose } from './composition.js';
import { betterAuthSessions } from './sessions.js';

const db = useTestDatabase();
const BASE = 'http://localhost:3000';
const SECRET = 'auth-test-secret-0123456789abcdef0123456789';
const IP_KEY = 'auth-test-ip-hmac-key-0123456789abcdef0123';
const IP = '203.0.113.9';
const EMAIL = 'mateo@example.co';
const PASSWORD = 'una-clave-larga-1';
const clock = new VirtualClock();
const email = new CapturingEmailSender();
let app: ReturnType<typeof compose>;

beforeAll(() => {
  const auth = createAuth({ prisma: new PrismaClient({ adapter: new PrismaPg(db.pool) }), secret: SECRET, baseUrl: BASE, clock, email });
  app = compose({ pool: db.pool, clock, sessions: betterAuthSessions(auth), ipHmacKey: IP_KEY, auth });
});
beforeEach(() => {
  email.sent.length = 0;
  email.resets.length = 0;
  clock.set(Date.parse(T0));
});

type Answer = { status: number; body: null | { error?: { code: string; decision: { citations: { inputs: Record<string, unknown> }[] } } } & Record<string, unknown>; cookie: string | null; location: string | null };
async function call(path: string, o: { body?: Record<string, unknown>; cookie?: string | null; ip?: string } = {}): Promise<Answer> {
  const headers: Record<string, string> = { origin: BASE, 'x-real-ip': o.ip ?? IP };
  if (o.body) headers['content-type'] = 'application/json';
  if (o.cookie) headers['cookie'] = o.cookie;
  const url = path.startsWith('http') ? path : `${BASE}/api/auth/${path}`;
  const res = await app.auth(new Request(url, { method: o.body ? 'POST' : 'GET', headers, ...(o.body ? { body: JSON.stringify(o.body) } : {}), redirect: 'manual' }));
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : {}, cookie: res.headers.get('set-cookie'), location: res.headers.get('location') };
}
/** The session cookie a Better Auth answer sets, as a request `cookie` header. */
const sessionCookie = (setCookie: string | null) => setCookie?.split(/,(?=\s*[\w.-]+=)/).map((c) => c.split(';')[0]!.trim()).filter((c) => c.includes('session_token')).join('; ') ?? null;
const signUp = (address = EMAIL) => call('sign-up/email', { body: { name: 'Mateo Rubio', email: address, password: PASSWORD, consentAccepted: true, consentVersion: 'privacy-v1' } });
const signIn = (password: string) => call('sign-in/email', { body: { email: EMAIL, password } });
const askReset = (address = EMAIL, ip = IP) => call('request-password-reset', { body: { email: address, redirectTo: `${BASE}/restablecer` }, ip });
const throttleRows = () => db.query<{ scope: string; key: string }>(`SELECT scope, key FROM "AuthThrottleEvent" WHERE scope = 'mailRequest' ORDER BY key`);

describe('BL-33 — the verification link signs the person in', () => {
  it('opening the link confirms the email, sets a session cookie that names the account, and goes on to the callback', async () => {
    await signUp();
    const verified = await call(email.sent[0]!.url);
    expect(verified.status).toBe(302);
    const cookie = sessionCookie(verified.cookie);
    expect(cookie).toContain('session_token');
    const session = await call('get-session', { cookie });
    expect(session.body).toMatchObject({ user: { email: EMAIL, emailVerified: true } });
  });

  it('asking for the link again sends one more, through the mail request throttle', async () => {
    await signUp();
    const again = await call('send-verification-email', { body: { email: EMAIL, callbackURL: '/verificar-correo?listo=1' } });
    expect(again.status).toBe(200);
    expect(email.sent).toHaveLength(2);
    expect(await throttleRows()).toHaveLength(2);
  });
});

describe('BL-32 — a forgotten password is reset by a one-time link', () => {
  it('the link leads to /restablecer with a token; the new password signs in, the old one and the old session no longer work, and the link works once', async () => {
    await signUp();
    const before = sessionCookie((await signIn(PASSWORD)).cookie);
    expect((await call('get-session', { cookie: before })).body).toMatchObject({ user: { email: EMAIL } });

    expect((await askReset()).status).toBe(200);
    expect(email.resets).toEqual([{ to: EMAIL, url: expect.stringContaining('/api/auth/reset-password/') }]);
    const landing = await call(email.resets[0]!.url);
    expect(landing.status).toBe(302);
    const target = new URL(landing.location!, BASE);
    expect(target.pathname).toBe('/restablecer');
    const token = target.searchParams.get('token')!;
    expect(token).toMatch(/\w{10,}/);

    expect((await call('reset-password', { body: { token, newPassword: 'otra-clave-larga-2' } })).status).toBe(200);
    expect((await signIn('otra-clave-larga-2')).status).toBe(200);
    expect((await signIn(PASSWORD)).status).toBe(401);
    expect((await call('get-session', { cookie: before })).body).toBeNull();
    expect((await call('reset-password', { body: { token, newPassword: 'tercera-clave-3' } })).status).toBe(400);
  });

  it('a password shorter than 10 characters is refused and the link still works', async () => {
    await signUp();
    await askReset();
    const token = new URL((await call(email.resets[0]!.url)).location!, BASE).searchParams.get('token')!;
    expect((await call('reset-password', { body: { token, newPassword: 'corta' } })).status).toBe(400);
    expect((await call('reset-password', { body: { token, newPassword: 'otra-clave-larga-2' } })).status).toBe(200);
  });

  it('an address with no account gets the same answer, no mail, and the same throttle rows', async () => {
    const known = await (async () => { await signUp(); return askReset(); })();
    const unknown = await askReset('nadie@example.co');
    expect(unknown.status).toBe(known.status);
    expect(unknown.body).toEqual(known.body);
    expect(email.resets.map((m) => m.to)).toEqual([EMAIL]);
    const rows = await throttleRows();
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => /^[0-9a-f]{64}$/.test(r.key))).toBe(true);
    expect(JSON.stringify(rows)).not.toContain('example.co');
  });

  it('the 4th request for one address within an hour is AuthRateLimited citing retryAt, known account or not, from any IP; an hour later it is allowed', async () => {
    await signUp();
    for (const address of [EMAIL, 'nadie@example.co']) {
      for (let i = 0; i < 3; i += 1) expect((await askReset(address, `198.51.100.${i + 1}`)).status).toBe(200);
      const refused = await askReset(address, '198.51.100.99');
      expect(refused.status).toBe(429);
      expect(refused.body?.error?.code).toBe('AuthRateLimited');
      expect(refused.body?.error?.decision.citations[0]?.inputs['retryAt']).toEqual(expect.any(String));
    }
    expect(email.resets).toHaveLength(3);
    clock.set(Date.parse(T0) + 60 * 60_000 + 1);
    expect((await askReset()).status).toBe(200);
  });

  it('the 11th mail request from one IP within an hour is refused, whatever the address', async () => {
    for (let i = 0; i < 10; i += 1) expect((await askReset(`persona${i}@example.co`)).status).toBe(200);
    expect((await askReset('otra@example.co')).status).toBe(429);
  });
});
