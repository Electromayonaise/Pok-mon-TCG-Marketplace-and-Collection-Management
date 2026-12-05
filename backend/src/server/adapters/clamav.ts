// Driven adapter: MalwareScanner on a clamd daemon over TCP (decision log Impl-2 #52; AD-SYS-8 rules 6–7). It streams
// the bytes with clamd's INSTREAM command and reads one verdict line:
//   "stream: OK"                  → clean
//   "stream: <signature> FOUND"   → rejected, cause 'scanner'
//   anything else, or no answer   → throws, so the promotion fails and nothing reaches a readable bucket.
// It also refuses bytes whose leading magic is not the declared type's. It never re-encodes: `sanitized` is null and
// viewers get the original bytes, served as an attachment (ObjectStorage.sign).
import net from 'node:net';
import type { MalwareScanner } from '../../shared-kernel/external.js';

type Declared = 'image/jpeg' | 'image/png' | 'application/pdf';

const MAGIC: Record<Declared, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
};

/** clamd's default StreamMaxLength is 25 MB; chunks stay well under it. */
const CHUNK = 64 * 1024;

export interface ClamAvOptions {
  host: string;
  port?: number;
  /** Socket inactivity limit; a slower clamd fails the scan. */
  timeoutMs?: number;
  /** Injectable for tests: opens the socket. */
  connect?: (port: number, host: string) => net.Socket;
}

export const matchesMagic = (bytes: Uint8Array, declared: Declared) => MAGIC[declared].every((b, i) => bytes[i] === b);

/** The INSTREAM request: the command, then length-prefixed chunks, then a zero length. */
export function instreamFrames(bytes: Uint8Array): Buffer {
  const parts: Buffer[] = [Buffer.from('zINSTREAM\0', 'latin1')];
  for (let at = 0; at < bytes.length; at += CHUNK) {
    const chunk = bytes.subarray(at, Math.min(at + CHUNK, bytes.length));
    const size = Buffer.alloc(4);
    size.writeUInt32BE(chunk.length);
    parts.push(size, Buffer.from(chunk));
  }
  parts.push(Buffer.alloc(4));
  return Buffer.concat(parts);
}

/** One clamd verdict line, null-terminated or not. */
export function parseVerdict(line: string): 'clean' | 'infected' {
  const text = line.replace(/\0+$/, '').trim();
  if (/^stream: OK$/.test(text)) return 'clean';
  if (/^stream: .+ FOUND$/.test(text)) return 'infected';
  throw new Error(`clamd: unexpected answer (${text.slice(0, 80)})`);
}

export class ClamAvScanner implements MalwareScanner {
  constructor(private readonly options: ClamAvOptions) {}

  async scan(bytes: Uint8Array, declared: Declared): Promise<{ verdict: 'clean'; sanitized: null } | { verdict: 'rejected'; cause: 'scanner' }> {
    if (!matchesMagic(bytes, declared)) return { verdict: 'rejected', cause: 'scanner' };
    const verdict = parseVerdict(await this.exchange(instreamFrames(bytes)));
    return verdict === 'clean' ? { verdict: 'clean', sanitized: null } : { verdict: 'rejected', cause: 'scanner' };
  }

  /** Writes the request and resolves with everything clamd answers before it closes the connection. */
  private exchange(request: Buffer): Promise<string> {
    const { host, port = 3310, timeoutMs = 30_000 } = this.options;
    return new Promise((resolve, reject) => {
      const socket = (this.options.connect ?? ((p, h) => net.connect(p, h)))(port, host);
      const received: Buffer[] = [];
      socket.setTimeout(timeoutMs);
      socket.on('connect', () => socket.end(request));
      socket.on('data', (d: Buffer) => received.push(d));
      socket.on('timeout', () => socket.destroy(new Error('clamd: timed out')));
      socket.on('error', (error) => reject(new Error('clamd unreachable', { cause: error })));
      socket.on('close', (hadError) => {
        if (!hadError) resolve(Buffer.concat(received).toString('latin1'));
      });
    });
  }
}
