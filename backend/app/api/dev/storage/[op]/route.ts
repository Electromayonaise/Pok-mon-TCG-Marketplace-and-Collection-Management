// The local object storage of the development adapters (BE-2; app/_server/dev-adapters.ts). Two operations, both
// verified by an HMAC the storage issued, and both 404 unless TEZG_DEV_ADAPTERS=1:
//   PUT /api/dev/storage/upload?key&exp&sig   the browser's direct upload into `upload-quarantine` (AD-SYS-8 rule 5.1)
//   GET /api/dev/storage/object?bucket&key&exp&sig   a signed read, as an attachment with nosniff (rule 5.5: never quarantine)
import fs from 'node:fs';
import path from 'node:path';
import { devAdaptersEnabled, objectPath, readPayload, uploadPayload, verifySignature } from '../../../../_server/dev-adapters.js';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 6 * 1024 * 1024;
const READABLE = new Set(['ver-documents', 'order-comprobantes', 'topup-proofs']);
const notFound = () => new Response('Not found', { status: 404 });

export async function PUT(req: Request, { params }: { params: Promise<{ op: string }> }): Promise<Response> {
  if (!devAdaptersEnabled() || (await params).op !== 'upload') return notFound();
  const url = new URL(req.url);
  const key = url.searchParams.get('key') ?? '';
  const exp = Number(url.searchParams.get('exp'));
  if (!(exp > Date.now()) || !verifySignature(uploadPayload(key, exp), url.searchParams.get('sig'))) return new Response('Forbidden', { status: 403 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.byteLength > MAX_BYTES) return new Response('Too large', { status: 413 });
  const file = objectPath('upload-quarantine', key);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, bytes);
  return new Response(null, { status: 204 });
}

export async function GET(req: Request, { params }: { params: Promise<{ op: string }> }): Promise<Response> {
  if (!devAdaptersEnabled() || (await params).op !== 'object') return notFound();
  const url = new URL(req.url);
  const bucket = url.searchParams.get('bucket') ?? '';
  const key = url.searchParams.get('key') ?? '';
  const exp = Number(url.searchParams.get('exp'));
  if (!READABLE.has(bucket) || !(exp > Date.now()) || !verifySignature(readPayload(bucket, key, exp), url.searchParams.get('sig'))) return new Response('Forbidden', { status: 403 });
  const file = objectPath(bucket as 'ver-documents', key);
  const bytes = await fs.promises.readFile(file).catch(() => null);
  if (bytes === null) return notFound();
  const type = await fs.promises.readFile(`${file}.type`, 'utf8').catch(() => 'application/octet-stream');
  return new Response(new Uint8Array(bytes), {
    headers: { 'content-type': type, 'content-disposition': 'attachment', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' },
  });
}
