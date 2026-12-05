// The S3/R2 storage adapter (decision log Impl-2 #52): the SigV4 presigner against AWS's published example, the key
// layout under one store bucket, and each call's method and answer handling against a fake fetch. No network.
import { describe, expect, it } from 'vitest';
import { presign, S3ObjectStorage } from './s3-storage.js';

const AWS_EXAMPLE = { accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' };

describe('presign', () => {
  it('matches the signature of AWS\'s query-string authentication example', () => {
    const url = presign({
      method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', region: 'us-east-1',
      credentials: AWS_EXAMPLE, now: new Date('2013-05-24T00:00:00Z'), expiresSeconds: 86400,
    });
    expect(url).toBe(
      'https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256'
      + '&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z'
      + '&X-Amz-Expires=86400&X-Amz-SignedHeaders=host'
      + '&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });

  it('signs extra query parameters in canonical order and encodes the path', () => {
    const url = new URL(presign({
      method: 'GET', url: 'https://x.r2.cloudflarestorage.com/b/ver-documents/a b.pdf', region: 'auto',
      credentials: AWS_EXAMPLE, now: new Date('2026-12-04T15:00:00Z'), expiresSeconds: 600, query: { 'response-content-disposition': 'attachment' },
    }));
    expect(url.pathname).toBe('/b/ver-documents/a%20b.pdf');
    expect(url.searchParams.get('response-content-disposition')).toBe('attachment');
    expect(url.searchParams.get('X-Amz-Credential')).toBe('AKIAIOSFODNN7EXAMPLE/20261204/auto/s3/aws4_request');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
  });
});

function fakeStore(statuses: Record<string, number> = {}) {
  const calls: { method: string; url: URL; body: unknown; type: string | null }[] = [];
  const objects = new Map<string, Uint8Array>();
  const fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    calls.push({ method, url, body: init?.body, type: new Headers(init?.headers).get('content-type') });
    const forced = statuses[method];
    if (forced) return new Response(null, { status: forced });
    if (method === 'PUT') { objects.set(url.pathname, init!.body as Uint8Array); return new Response(null, { status: 200 }); }
    if (method === 'DELETE') { objects.delete(url.pathname); return new Response(null, { status: 204 }); }
    const bytes = objects.get(url.pathname);
    return bytes ? new Response(new Uint8Array(bytes)) : new Response('<Error><Code>NoSuchKey</Code></Error>', { status: 404 });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const storage = (fetch: typeof globalThis.fetch) => new S3ObjectStorage({
  endpoint: 'https://acct.r2.cloudflarestorage.com/', bucket: 'tezg', credentials: AWS_EXAMPLE,
  now: () => new Date('2026-12-04T15:00:00Z'), fetch,
});

describe('S3ObjectStorage', () => {
  it('issues a 2 h presigned PUT into the quarantine prefix; the token is its signature', async () => {
    const ticket = await storage(fakeStore().fetch).createUploadTicket('business-document/b1/k1');
    const url = new URL(ticket.signedUrl);
    expect(url.host).toBe('acct.r2.cloudflarestorage.com');
    expect(url.pathname).toBe('/tezg/upload-quarantine/business-document/b1/k1');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('7200');
    expect(ticket.token).toBe(url.searchParams.get('X-Amz-Signature'));
    expect(ticket.expiresAt).toBe('2026-12-04T17:00:00.000Z');
  });

  it('puts, gets and deletes under the logical bucket prefix; a missing object reads as null', async () => {
    const store = fakeStore();
    const s = storage(store.fetch);
    const bytes = new Uint8Array([1, 2, 3]);
    await s.put('ver-documents', 'd1', bytes, 'application/pdf');
    expect(store.calls[0]).toMatchObject({ method: 'PUT', type: 'application/pdf' });
    expect(store.calls[0]!.url.pathname).toBe('/tezg/ver-documents/d1');
    expect(await s.get('ver-documents', 'd1')).toEqual(bytes);
    await s.delete('ver-documents', 'd1');
    expect(await s.get('ver-documents', 'd1')).toBeNull();
    expect(store.calls.map((c) => c.method)).toEqual(['PUT', 'GET', 'DELETE', 'GET']);
  });

  it('signs a 10-minute read as an attachment, and never for quarantine', async () => {
    const s = storage(fakeStore().fetch);
    const signed = await s.sign('topup-proofs', 'p1', 600);
    const url = new URL(signed.url);
    expect(url.searchParams.get('response-content-disposition')).toBe('attachment');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('600');
    expect(signed.expiresAt).toBe('2026-12-04T15:10:00.000Z');
    await expect(s.sign('upload-quarantine' as 'topup-proofs', 'p1', 600)).rejects.toThrow(/never readable/);
  });

  it('refuses a key that escapes its prefix, and reports a failed call by its status', async () => {
    const s = storage(fakeStore({ PUT: 403, GET: 500 }).fetch);
    await expect(s.createUploadTicket('../ver-documents/x')).rejects.toThrow(/invalid key/);
    await expect(s.get('ver-documents', '/abs')).rejects.toThrow(/invalid key/);
    await expect(s.put('ver-documents', 'd1', new Uint8Array(), 'image/png')).rejects.toThrow('s3 storage: PUT answered 403');
    await expect(s.get('ver-documents', 'd1')).rejects.toThrow('s3 storage: GET answered 500');
  });
});
