// Driven adapter: MalwareScanner without a virus daemon (decision log Impl-2 #58; AD-SYS-8 rules 6–7). The free hosting
// plan has no room for clamd, so instead of looking for known signatures the adapter removes what an upload could carry:
//   - an image (JPEG, PNG) is decoded and re-encoded with sharp. Viewers get the rendition (`sanitized`), so trailing
//     bytes (polyglots), metadata (EXIF, GPS, ICC comments) and malformed segments never reach a readable bucket.
//     Bytes that do not decode as the declared format, or decode to more than `maxPixels`, are refused.
//   - a PDF is kept byte for byte but refused when any of its objects, including the ones packed inside compressed
//     object streams, names an active feature: scripts, automatic actions, launches, embedded files, rich media or XFA
//     forms. An encrypted PDF, or a stream the check cannot decode, is refused too: what cannot be read is not trusted.
// The leading magic must match the declared type before anything is decoded. Every refusal is cause 'scanner'.
import zlib from 'node:zlib';
import sharp from 'sharp';
import type { MalwareScanner } from '../../shared-kernel/external.js';

type Declared = 'image/jpeg' | 'image/png' | 'application/pdf';
type Verdict = { verdict: 'clean'; sanitized: Uint8Array | null } | { verdict: 'rejected'; cause: 'scanner' };

const MAGIC: Record<Declared, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
};

/**
 * PDF names that make a document do something when opened or clicked (decision log Impl-2 #58). `JS` is the key that
 * holds a script, `EmbeddedFiles` the name tree of attachments, `SubmitForm` and `ImportData` the form actions that
 * send or load data. `Encrypt` hides every stream from this check.
 */
export const FORBIDDEN_PDF_NAMES = new Set([
  'JavaScript', 'JS', 'OpenAction', 'AA', 'Launch', 'EmbeddedFile', 'EmbeddedFiles', 'RichMedia', 'XFA',
  'SubmitForm', 'ImportData', 'Encrypt',
]);

/** 40 megapixels: above any phone photo, far below what a decompression bomb unpacks to. */
const MAX_PIXELS = 40_000_000;
/** What all of a PDF's decoded streams may add up to; past it the document is refused as unreadable. */
const MAX_PDF_INFLATED = 64 * 1024 * 1024;

export interface SanitizerOptions {
  maxPixels?: number;
  maxPdfInflatedBytes?: number;
}

export const matchesMagic = (bytes: Uint8Array, declared: Declared) => MAGIC[declared].every((b, i) => bytes[i] === b);

/** A PDF name token with its #xx escapes decoded: `/J#61vaScript` is `JavaScript`. */
// NUL is a PDF delimiter: without it, "/JavaScript\0" would read as another name here and as JavaScript in a viewer.
// eslint-disable-next-line no-control-regex
const NAME = /\/([^\x00\t\n\f\r /<>[\]()%{}]*)/g;
const decodeName = (raw: string) => raw.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

/** The forbidden names `text` carries, in order of appearance. */
export function forbiddenNames(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(NAME)) {
    const name = decodeName(m[1]!);
    if (FORBIDDEN_PDF_NAMES.has(name)) found.push(name);
  }
  return found;
}

/**
 * Checks a PDF: the raw bytes, then every stream decoded. A stream without a filter is already in the raw text; a
 * FlateDecode stream is inflated and checked; any other filter is skipped (images, fonts) unless the stream is an object
 * stream, which a reader would unpack into objects this check could not see, so it is refused.
 */
export function inspectPdf(bytes: Uint8Array, maxInflated = MAX_PDF_INFLATED): { ok: true } | { ok: false; reason: string } {
  const text = Buffer.from(bytes).toString('latin1');
  const raw = forbiddenNames(text);
  if (raw.length) return { ok: false, reason: `names /${raw[0]}` };
  let budget = maxInflated;
  const STREAM = /stream\r?\n/g;
  for (let m = STREAM.exec(text); m; m = STREAM.exec(text)) {
    // `endstream` also contains "stream"; only a stream keyword right after a dictionary opens one.
    const before = text.slice(Math.max(0, m.index - 4096), m.index);
    if (!/>>\s*$/.test(before)) continue;
    const dict = before.slice(before.lastIndexOf('obj') + 3);
    const start = m.index + m[0].length;
    const end = text.indexOf('endstream', start);
    if (end < 0) return { ok: false, reason: 'unterminated stream' };
    STREAM.lastIndex = end + 'endstream'.length;
    // eslint-disable-next-line no-control-regex -- NUL delimits names, as in NAME
    const filter = /\/Filter\s*(\[[^\]]*\]|\/[^\x00\t\n\f\r /<>[\]()%{}]+)/.exec(dict)?.[1] ?? '';
    const filters = [...filter.matchAll(NAME)].map((n) => decodeName(n[1]!));
    const objectStream = [...dict.matchAll(NAME)].some((n) => decodeName(n[1]!) === 'ObjStm');
    if (filters.length === 0) continue;
    if (filters.length === 1 && filters[0] === 'FlateDecode') {
      const body = Buffer.from(bytes.subarray(start, end));
      const tooLarge = (error: unknown) => error instanceof RangeError || (error as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE';
      let inflated: Buffer;
      try {
        inflated = zlib.inflateSync(body, { maxOutputLength: budget });
      } catch (error) {
        if (tooLarge(error)) return { ok: false, reason: 'decoded streams too large' };
        // A truncated deflate stream: a reader shows what it recovers, so the check reads that much too, or refuses.
        try {
          inflated = zlib.inflateSync(body, { maxOutputLength: budget, finishFlush: zlib.constants.Z_SYNC_FLUSH });
        } catch (retryError) {
          return { ok: false, reason: tooLarge(retryError) ? 'decoded streams too large' : 'a stream that does not decode' };
        }
      }
      budget -= inflated.length;
      if (budget <= 0) return { ok: false, reason: 'decoded streams too large' };
      const hidden = forbiddenNames(inflated.toString('latin1'));
      if (hidden.length) return { ok: false, reason: `a compressed stream names /${hidden[0]}` };
      continue;
    }
    if (objectStream) return { ok: false, reason: `an object stream filtered with ${filters.join(', ')}` };
  }
  return { ok: true };
}

export class SanitizingScanner implements MalwareScanner {
  constructor(private readonly options: SanitizerOptions = {}) {}

  async scan(bytes: Uint8Array, declared: Declared): Promise<Verdict> {
    if (!matchesMagic(bytes, declared)) return { verdict: 'rejected', cause: 'scanner' };
    if (declared === 'application/pdf') {
      return inspectPdf(bytes, this.options.maxPdfInflatedBytes).ok ? { verdict: 'clean', sanitized: null } : { verdict: 'rejected', cause: 'scanner' };
    }
    const sanitized = await this.reencode(bytes, declared);
    return sanitized ? { verdict: 'clean', sanitized } : { verdict: 'rejected', cause: 'scanner' };
  }

  /** The image decoded and written again in its own format, upright and without metadata; null when it does not decode. */
  private async reencode(bytes: Uint8Array, declared: 'image/jpeg' | 'image/png'): Promise<Uint8Array | null> {
    const format = declared === 'image/jpeg' ? 'jpeg' : 'png';
    try {
      const image = sharp(bytes, { limitInputPixels: this.options.maxPixels ?? MAX_PIXELS, failOn: 'error', sequentialRead: true });
      const { format: actual } = await image.metadata();
      if (actual !== format) return null;
      // rotate() applies the EXIF orientation before the metadata is dropped (sharp writes none unless asked).
      const out = image.rotate();
      const encoded = format === 'jpeg' ? await out.jpeg({ quality: 90, mozjpeg: true }).toBuffer() : await out.png({ compressionLevel: 9 }).toBuffer();
      return new Uint8Array(encoded);
    } catch {
      return null;
    }
  }
}
