// Driven adapter: ObjectStorage on an S3-compatible store (decision log Impl-2 #52). Built for Cloudflare R2 (region
// `auto`, path-style URLs), and it works with any S3 API (AWS, MinIO). It needs no SDK: every call is a SigV4
// presigned URL (node:crypto), so the browser's direct upload and the server's own reads use one signer.
//   - The logical buckets of AD-SYS-8 rule 5 are key prefixes in one store bucket: `<bucket>/<key>`.
//   - createUploadTicket presigns a PUT into `upload-quarantine/`, valid 2 h (rule 5.1).
//   - sign presigns a GET that answers with `Content-Disposition: attachment`; never for quarantine (rule 5.5). S3 has
//     no query override for `X-Content-Type-Options`, so nosniff comes from a store-level header rule (docs/DEPLOY.md).
// The store bucket needs a CORS rule allowing PUT from the frontend's origin (docs/DEPLOY.md).
import { createHash, createHmac } from 'node:crypto';
import type { Bucket, ObjectStorage } from '../../shared-kernel/external.js';
import type { IsoInstant } from '../../shared-kernel/types.js';

export interface S3Credentials {
  accessKeyId: string;
  secretAccessKey: string;
}

export interface PresignInput {
  method: 'GET' | 'PUT' | 'DELETE';
  /** The full object URL, e.g. https://<account>.r2.cloudflarestorage.com/<bucket>/<key>. */
  url: string;
  region: string;
  credentials: S3Credentials;
  now: Date;
  expiresSeconds: number;
  /** Extra signed query parameters (`response-content-disposition`…). */
  query?: Record<string, string>;
}

/** RFC 3986 encoding, as SigV4 canonicalises: everything but unreserved characters. */
const rfc3986 = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const hmac = (key: Buffer | string, s: string) => createHmac('sha256', key).update(s, 'utf8').digest();

/** "20130524T000000Z" */
const amzDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * A SigV4 query-string presigned URL (AWS "Authenticating Requests: Using Query Parameters"). Only `host` is signed,
 * and the payload is UNSIGNED-PAYLOAD, so a browser may PUT any body with any content type.
 */
export function presign(input: PresignInput): string {
  const url = new URL(input.url);
  const stamp = amzDate(input.now);
  const day = stamp.slice(0, 8);
  const scope = `${day}/${input.region}/s3/aws4_request`;
  const params: Record<string, string> = {
    ...input.query,
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${input.credentials.accessKeyId}/${scope}`,
    'X-Amz-Date': stamp,
    'X-Amz-Expires': String(input.expiresSeconds),
    'X-Amz-SignedHeaders': 'host',
  };
  const query = Object.keys(params).sort().map((k) => `${rfc3986(k)}=${rfc3986(params[k]!)}`).join('&');
  // The path as given, each segment decoded then re-encoded the SigV4 way, slashes kept.
  const path = url.pathname.split('/').map((seg) => rfc3986(decodeURIComponent(seg))).join('/');
  const canonical = [input.method, path, query, `host:${url.host}`, '', 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha256(canonical)].join('\n');
  let key: Buffer = hmac(`AWS4${input.credentials.secretAccessKey}`, day);
  for (const part of [input.region, 's3', 'aws4_request']) key = hmac(key, part);
  const signature = createHmac('sha256', key).update(toSign, 'utf8').digest('hex');
  return `${url.origin}${path}?${query}&X-Amz-Signature=${signature}`;
}

export interface S3ObjectStorageOptions {
  /** The S3 endpoint, e.g. https://<account-id>.r2.cloudflarestorage.com. */
  endpoint: string;
  /** The one store bucket; the logical buckets are prefixes inside it. */
  bucket: string;
  region?: string;
  credentials: S3Credentials;
  now: () => Date;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

const UPLOAD_TTL_SECONDS = 2 * 3600;
/** Server-side calls use a short-lived URL of their own. */
const CALL_TTL_SECONDS = 60;

/** A key never escapes its prefix: no empty, absolute or `..` segment. */
function checkKey(key: string): void {
  if (!/^[\w.\-/]+$/.test(key) || key.startsWith('/') || key.split('/').some((s) => s === '' || s === '..' || s === '.')) {
    throw new Error('s3 storage: invalid key');
  }
}

export class S3ObjectStorage implements ObjectStorage {
  private readonly fetch: typeof fetch;
  private readonly region: string;
  private readonly base: string;

  constructor(private readonly options: S3ObjectStorageOptions) {
    this.fetch = options.fetch ?? globalThis.fetch;
    this.region = options.region ?? 'auto';
    this.base = `${options.endpoint.replace(/\/$/, '')}/${options.bucket}`;
  }

  private url(method: PresignInput['method'], bucket: Bucket, key: string, expiresSeconds: number, query?: Record<string, string>): string {
    checkKey(key);
    return presign({
      method, url: `${this.base}/${bucket}/${key}`, region: this.region, credentials: this.options.credentials,
      now: this.options.now(), expiresSeconds, ...(query ? { query } : {}),
    });
  }

  private expiry(seconds: number): IsoInstant {
    return new Date(this.options.now().getTime() + seconds * 1000).toISOString() as IsoInstant;
  }

  private async call(method: PresignInput['method'], bucket: Bucket, key: string, init: RequestInit = {}): Promise<Response> {
    return this.fetch(this.url(method, bucket, key, CALL_TTL_SECONDS), {
      ...init, method, signal: AbortSignal.timeout(this.options.timeoutMs ?? 30_000),
    });
  }

  async createUploadTicket(key: string) {
    const signedUrl = this.url('PUT', 'upload-quarantine', key, UPLOAD_TTL_SECONDS);
    // The token is the URL's own signature: the presigned URL is the whole credential.
    const token = new URL(signedUrl).searchParams.get('X-Amz-Signature')!;
    return { signedUrl, token, expiresAt: this.expiry(UPLOAD_TTL_SECONDS) };
  }

  async get(bucket: Bucket, key: string): Promise<Uint8Array | null> {
    const response = await this.call('GET', bucket, key);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`s3 storage: GET answered ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }

  async put(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, bytes: Uint8Array, contentType: string): Promise<void> {
    const response = await this.call('PUT', bucket, key, { body: new Uint8Array(bytes), headers: { 'content-type': contentType } });
    if (!response.ok) throw new Error(`s3 storage: PUT answered ${response.status}`);
  }

  async delete(bucket: Bucket, key: string): Promise<void> {
    const response = await this.call('DELETE', bucket, key);
    // S3 answers 204 whether or not the object existed.
    if (!response.ok && response.status !== 404) throw new Error(`s3 storage: DELETE answered ${response.status}`);
  }

  async sign(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, ttlSeconds: 600) {
    if ((bucket as Bucket) === 'upload-quarantine') throw new Error('s3 storage: quarantine is never readable');
    // Rule 5.5: the object downloads as an attachment, never renders inline from the store's origin.
    const url = this.url('GET', bucket, key, ttlSeconds, { 'response-content-disposition': 'attachment' });
    return { url, expiresAt: this.expiry(ttlSeconds) };
  }
}
