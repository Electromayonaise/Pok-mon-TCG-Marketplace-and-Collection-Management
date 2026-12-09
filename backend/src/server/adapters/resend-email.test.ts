// The Resend email sender (decision log Impl-2 #52): the request it sends and how it fails, against a fake fetch.
import { describe, expect, it } from 'vitest';
import { ResendEmailSender, verificationMessage } from './resend-email.js';

describe('ResendEmailSender', () => {
  it('posts the es-CO verification message from the configured sender, with the key as a bearer', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = (async (url: string | URL, init?: RequestInit) => {
      calls.push({ url: String(url), init: init! });
      return Response.json({ id: 'e1' });
    }) as typeof globalThis.fetch;
    await new ResendEmailSender({ apiKey: 're_test', from: 'TEZG <no-responder@tezg.co>', fetch })
      .sendVerificationEmail({ to: 'camila@example.com', url: 'https://tezg.co/api/auth/verify-email?token=t&x=1' });
    expect(calls[0]!.url).toBe('https://api.resend.com/emails');
    expect(new Headers(calls[0]!.init.headers).get('authorization')).toBe('Bearer re_test');
    const body = JSON.parse(String(calls[0]!.init.body));
    expect(body).toMatchObject({ from: 'TEZG <no-responder@tezg.co>', to: ['camila@example.com'], subject: 'Confirma tu correo en TEZG' });
    expect(body.text).toContain('https://tezg.co/api/auth/verify-email?token=t&x=1');
    expect(body.html).toContain('href="https://tezg.co/api/auth/verify-email?token=t&#38;x=1"');
  });

  it('fails with the status only, never the address or link', async () => {
    const rejected = (async () => new Response('{"message":"invalid"}', { status: 422 })) as typeof fetch;
    const error = await new ResendEmailSender({ apiKey: 'k', from: 'f', fetch: rejected }).sendVerificationEmail({ to: 'a@b.co', url: 'https://t/x?token=secret' }).catch((e: Error) => e);
    expect((error as Error).message).toBe('resend answered 422');
    const offline = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    await expect(new ResendEmailSender({ apiKey: 'k', from: 'f', fetch: offline }).sendVerificationEmail({ to: 'a@b.co', url: 'u' })).rejects.toThrow('resend unreachable');
  });

  it('escapes the link in the HTML body', () => {
    expect(verificationMessage('https://x/"><script>').html).not.toContain('<script>');
  });

  it('posts the es-CO password reset message, which says the link works once for an hour (QA 2026-12, BL-32)', async () => {
    const bodies: Record<string, string>[] = [];
    const fetch = (async (_url: string | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init!.body)));
      return Response.json({}, { status: 201 });
    }) as typeof globalThis.fetch;
    await new ResendEmailSender({ apiKey: 're_test', from: 'TEZG <no-responder@tezg.co>', fetch }).sendPasswordResetEmail({ to: 'camila@example.com', url: 'https://tezg.co/api/auth/reset-password/t?callbackURL=x' });
    expect(bodies[0]!['subject']).toBe('Cambia tu contraseña de TEZG');
    expect(bodies[0]!['text']).toContain('https://tezg.co/api/auth/reset-password/t?callbackURL=x');
    expect(bodies[0]!['text']).toContain('una sola vez durante una hora');
  });
});
