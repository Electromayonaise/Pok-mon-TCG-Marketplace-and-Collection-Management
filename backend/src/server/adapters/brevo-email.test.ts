// The Brevo email sender (decision log Impl-2 #70): the request it sends and how it fails, against a fake fetch.
import { describe, expect, it } from 'vitest';
import { BrevoEmailSender, parseSender } from './brevo-email.js';

describe('BrevoEmailSender', () => {
  it('posts the es-CO verification message from the verified sender, with the key in the api-key header', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = (async (url: string | URL, init?: RequestInit) => {
      calls.push({ url: String(url), init: init! });
      return Response.json({ messageId: '<m1@smtp-relay.mailin.fr>' }, { status: 201 });
    }) as typeof globalThis.fetch;
    await new BrevoEmailSender({ apiKey: 'xkeysib-test', from: 'TEZG <tezg.app@example.com>', fetch })
      .sendVerificationEmail({ to: 'camila@example.com', url: 'https://tezg.co/api/auth/verify-email?token=t&x=1' });
    expect(calls[0]!.url).toBe('https://api.brevo.com/v3/smtp/email');
    const headers = new Headers(calls[0]!.init.headers);
    expect(headers.get('api-key')).toBe('xkeysib-test');
    expect(headers.get('authorization')).toBeNull();
    const body = JSON.parse(String(calls[0]!.init.body));
    expect(body).toMatchObject({
      sender: { name: 'TEZG', email: 'tezg.app@example.com' },
      to: [{ email: 'camila@example.com' }],
      subject: 'Confirma tu correo en TEZG',
    });
    expect(body.textContent).toContain('https://tezg.co/api/auth/verify-email?token=t&x=1');
    expect(body.htmlContent).toContain('href="https://tezg.co/api/auth/verify-email?token=t&#38;x=1"');
  });

  it('fails with the status only, never the address or link', async () => {
    const rejected = (async () => new Response('{"code":"unauthorized"}', { status: 401 })) as typeof fetch;
    const error = await new BrevoEmailSender({ apiKey: 'k', from: 'a@b.co', fetch: rejected })
      .sendVerificationEmail({ to: 'a@b.co', url: 'https://t/x?token=secret' }).catch((e: Error) => e);
    expect((error as Error).message).toBe('brevo answered 401');
    const offline = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    await expect(new BrevoEmailSender({ apiKey: 'k', from: 'a@b.co', fetch: offline }).sendVerificationEmail({ to: 'a@b.co', url: 'u' }))
      .rejects.toThrow('brevo unreachable');
  });

  it('reads the sender as "Name <address>" or a bare address, and refuses anything else', () => {
    expect(parseSender('TEZG <tezg.app@example.com>')).toEqual({ name: 'TEZG', email: 'tezg.app@example.com' });
    expect(parseSender('  tezg.app@example.com ')).toEqual({ email: 'tezg.app@example.com' });
    expect(parseSender('<tezg.app@example.com>')).toEqual({ email: 'tezg.app@example.com' });
    expect(parseSender('TEZG')).toBeNull();
    expect(() => new BrevoEmailSender({ apiKey: 'k', from: 'TEZG' })).toThrow(/brevo sender/);
  });

  it('posts the es-CO password reset message, which says the link works once for an hour (QA 2026-12, BL-32)', async () => {
    const bodies: Record<string, string>[] = [];
    const fetch = (async (_url: string | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init!.body)));
      return Response.json({}, { status: 201 });
    }) as typeof globalThis.fetch;
    await new BrevoEmailSender({ apiKey: 'xkeysib-test', from: 'TEZG <tezg.app@example.com>', fetch }).sendPasswordResetEmail({ to: 'camila@example.com', url: 'https://tezg.co/api/auth/reset-password/t?callbackURL=x' });
    expect(bodies[0]!['subject']).toBe('Cambia tu contraseña de TEZG');
    expect(bodies[0]!['textContent']).toContain('https://tezg.co/api/auth/reset-password/t?callbackURL=x');
    expect(bodies[0]!['textContent']).toContain('una sola vez durante una hora');
  });
});
