// Development adapters (frontend/docs/FRONTEND_PLAN.md §4, BE-2; decision log Impl-2 #48). With TEZG_DEV_ADAPTERS=1,
// and never when NODE_ENV is production, the composition binds working stand-ins for the four ports that have no
// provider yet, so every screen can be exercised end to end on a laptop:
//   - object storage on the local disk (TEZG_DEV_STORAGE_DIR, default `.dev-storage/`), with signed upload and read
//     URLs served by app/api/dev/storage/[op]/route.ts and verified by HMAC under BETTER_AUTH_SECRET;
//   - a scanner that accepts a file whose bytes match its declared type (no re-encoding);
//   - a mail sender that prints the verification link to the server console, so sign-up works;
//   - the catalog feed of assets/dev/catalog-feed.json, and a TRM near 4.100 COP per USD for any date.
// It lives in app/_server, beside the runtime's other adapters, outside the src/ purity and wall-clock scans.
import { createHmac, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Bucket, CatalogFeedSource, EmailSender, EurRateSource, FeedSourceRow, FeedSourceSet, FxRateSource, MalwareScanner, ObjectStorage } from '../../src/shared-kernel/external.js';

export function devAdaptersEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.TEZG_DEV_ADAPTERS !== '1') return false;
  if (env.NODE_ENV === 'production') throw new Error('TEZG_DEV_ADAPTERS=1 is refused when NODE_ENV is production');
  return true;
}

const root = () => path.resolve(process.env.TEZG_DEV_STORAGE_DIR ?? path.join(process.cwd(), '.dev-storage'));
const secret = () => process.env.BETTER_AUTH_SECRET ?? 'dev-only-secret';
const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('hex');

/** The file of an object; a key never escapes the storage root (no `..`, no absolute path). */
export function objectPath(bucket: Bucket, key: string): string {
  if (!/^[\w./-]+$/.test(key) || key.includes('..') || key.startsWith('/')) throw new Error('dev storage: invalid key');
  return path.join(root(), bucket, key);
}

export function verifySignature(payload: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = Buffer.from(sign(payload), 'hex');
  const given = Buffer.from(signature, 'hex');
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export const uploadPayload = (key: string, exp: number) => `upload|${key}|${exp}`;
export const readPayload = (bucket: string, key: string, exp: number) => `read|${bucket}|${key}|${exp}`;

export class LocalObjectStorage implements ObjectStorage {
  async createUploadTicket(key: string) {
    const exp = Date.now() + 2 * 3_600_000;
    const token = sign(uploadPayload(key, exp));
    const signedUrl = `/api/dev/storage/upload?key=${encodeURIComponent(key)}&exp=${exp}&sig=${token}`;
    return { signedUrl, token, expiresAt: new Date(exp).toISOString() };
  }

  async get(bucket: Bucket, key: string) {
    try {
      return new Uint8Array(await fs.promises.readFile(objectPath(bucket, key)));
    } catch {
      return null;
    }
  }

  async put(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, bytes: Uint8Array, contentType: string) {
    const file = objectPath(bucket, key);
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file, bytes);
    await fs.promises.writeFile(`${file}.type`, contentType);
  }

  async delete(bucket: Bucket, key: string) {
    await fs.promises.rm(objectPath(bucket, key), { force: true });
    await fs.promises.rm(`${objectPath(bucket, key)}.type`, { force: true });
  }

  async sign(bucket: Exclude<Bucket, 'upload-quarantine'>, key: string, ttlSeconds: 600) {
    const exp = Date.now() + ttlSeconds * 1000;
    const url = `/api/dev/storage/object?bucket=${bucket}&key=${encodeURIComponent(key)}&exp=${exp}&sig=${sign(readPayload(bucket, key, exp))}`;
    return { url, expiresAt: new Date(exp).toISOString() };
  }
}

const MAGIC: Record<'image/jpeg' | 'image/png' | 'application/pdf', number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
};

/** Clean when the bytes start with the declared type's magic; no rendition. Never a real malware scan. */
export const passThroughScanner: MalwareScanner = {
  scan: async (bytes, declared) => (MAGIC[declared].every((b, i) => bytes[i] === b) ? { verdict: 'clean', sanitized: null } : { verdict: 'rejected', cause: 'scanner' }),
};

/** Prints the verification and password reset links to the server console instead of sending mail. Development only. */
export const consoleEmailSender: EmailSender = {
  sendVerificationEmail: async ({ to, url }) => {
    console.log(`[dev-mail] Verification link for ${to}: ${url}`);
  },
  sendPasswordResetEmail: async ({ to, url }) => {
    console.log(`[dev-mail] Password reset link for ${to}: ${url}`);
  },
};

/** The rows of assets/dev/catalog-feed.json, read on each run so an edit shows up without a restart. */
export const fileCatalogFeed: CatalogFeedSource = {
  // The file's sets travel with the run, so a fresh database needs no seed before a load (decision log Impl-2 #51).
  openRun: async () => {
    const { rows, sets } = readFeed();
    return { sourceName: 'dev-feed', totalRows: rows.length, sets };
  },
  readRows: async (cursor, limit) => {
    const { rows } = readFeed();
    return { rows: rows.slice(cursor, cursor + limit).map((row, i) => ({ rowNumber: cursor + i + 1, row })), done: cursor + limit >= rows.length };
  },
};

function readFeed(): { rows: FeedSourceRow[]; sets: FeedSourceSet[] } {
  const file = path.join(process.cwd(), 'assets/dev/catalog-feed.json');
  const feed = JSON.parse(fs.readFileSync(file, 'utf8')) as { rows: FeedSourceRow[]; sets?: FeedSourceSet[] };
  return { rows: feed.rows, sets: feed.sets ?? [] };
}

/**
 * Decision log Impl-2 #54: an ECB-like EUR/USD rate near 1.08 for each weekday of the last 90 days before `now`, moving
 * slowly, so Cardmarket's euro prices convert without the network.
 */
export function fixtureEur(now: () => Date): EurRateSource {
  return {
    getRecentRates: async () => {
      const today = Math.floor(now().getTime() / 86_400_000);
      const rates = Array.from({ length: 90 }, (_, i) => today - i)
        .filter((day) => ![0, 6].includes(new Date(day * 86_400_000).getUTCDay()))
        .map((day) => ({ rateDate: new Date(day * 86_400_000).toISOString().slice(0, 10), usdPerEur: (1.08 + 0.01 * Math.sin(day / 11)).toFixed(4) }));
      return { sourceName: 'ecb.europa.eu/eurofxref (dev)', rates };
    },
  };
}

/** A TRM near 4.100 COP per USD for any date, moving slowly, as the demo seed uses. */
export const fixtureFx: FxRateSource = {
  getRateCovering: async (date) => {
    const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
    return { valor: (4100 + 60 * Math.sin(day / 9) + (day % 7) * 3).toFixed(2), validFrom: date, validTo: date, source: 'datos.gov.co/32sa-8pi3 (dev)' };
  },
};
