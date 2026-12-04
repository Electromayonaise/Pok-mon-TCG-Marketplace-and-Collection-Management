import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import { getSession, signIn, signOut } from './auth';
import { TransportError } from './errors';
import { refusal } from './mocks/contract';

describe('Better Auth session', () => {
  it('signs in, reads the session and signs out', async () => {
    await expect(getSession()).resolves.toBeNull();
    await expect(signIn('julian.e2e@tezg.test', 'clave-segura-de-julian')).resolves.toEqual({ ok: true });
    await expect(getSession()).resolves.toMatchObject({ user: { name: 'Julián', emailVerified: true } });
    await signOut();
    await expect(getSession()).resolves.toBeNull();
  });

  it('reports a wrong password as a result, not an error', async () => {
    await expect(signIn('julian.e2e@tezg.test', 'otra')).resolves.toEqual({ ok: false, reason: 'credentials' });
  });

  it('reads the retry instant of the throttle', async () => {
    server.use(http.post('*/api/auth/sign-in/email', () => refusal('AuthRateLimited', 429, 'Demasiados intentos.', { inputs: { retryAt: '2026-11-18T15:30:00.000Z' } })));
    await expect(signIn('a@b.co', 'x')).resolves.toEqual({ ok: false, reason: 'throttled', retryAt: '2026-11-18T15:30:00.000Z' });
  });

  it('throws on a lost connection, so the page can say it does not know', async () => {
    server.use(http.post('*/api/auth/sign-in/email', () => HttpResponse.error()));
    await expect(signIn('a@b.co', 'x')).rejects.toBeInstanceOf(TransportError);
  });
});
