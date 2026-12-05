// Driven adapter: MalwareScanner without a virus daemon (decision log Impl-2 #58; AD-SYS-8 rules 6–7). The free hosting
// plan has no room for clamd, so instead of looking for known signatures the adapter removes what an upload could carry:
//   - an image (JPEG, PNG) is decoded and re-encoded with sharp. Viewers get the rendition (`sanitized`), so trailing
//     bytes (polyglots), metadata (EXIF, GPS, ICC comments) and malformed segments never reach a readable bucket.
//     Bytes that do not decode as the declared format, or decode to more than `maxPixels`, are refused.
//   - a PDF is kept byte for byte but refused when any of its objects, including the ones packed inside compressed
//     object streams, names an active feature: scripts, automatic actions, launches, jumps to other files, embedded
//     files, media or XFA forms. The file is read in one pass the way a reader parses it (#60); an encrypted PDF, or a
//     stream the check cannot place or decode whole, is refused too: what cannot be read is not trusted.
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
 * PDF names that make a document do something when opened or clicked (decision log Impl-2 #58, #60). `JS` is the key that
 * holds a script, `EmbeddedFiles` the name tree of attachments, `SubmitForm` and `ImportData` the form actions that
 * send or load data, `GoToR` and `GoToE` the jumps into another file, `Filespec` the reference to one, `Rendition`,
 * `Movie` and `Sound` the media players. `Encrypt` hides every stream from this check. Links (`URI`) and plain
 * form fields stay allowed: bank receipts carry them, and neither runs anything without a click.
 */
export const FORBIDDEN_PDF_NAMES = new Set([
  'JavaScript', 'JS', 'OpenAction', 'AA', 'Launch', 'EmbeddedFile', 'EmbeddedFiles', 'RichMedia', 'XFA',
  'SubmitForm', 'ImportData', 'Encrypt', 'GoToR', 'GoToE', 'GoTo3DView', 'Filespec', 'Rendition', 'Movie', 'Sound',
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

type Token =
  | { t: 'name'; v: string }
  | { t: 'num'; v: number }
  | { t: 'kw'; v: string }
  | { t: 'str' }
  | { t: '<<' | '>>' | '[' | ']' };
type Value = Token | { t: 'ref'; n: number; g: number } | { t: 'array'; items: Value[] } | { t: 'dict'; entries: Map<string, Value> };
type StreamFound = { dict: Map<string, Value>; start: number; end: number };

const isSpace = (c: string) => c === ' ' || c === '\n' || c === '\r' || c === '\t' || c === '\f' || c === '\0';
const isDelimiter = (c: string) => '()<>[]{}/%'.includes(c);
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;

class Unreadable extends Error {}

/** The value at `tokens[i]` of a dictionary's inside, and where the next one starts. */
function parseValue(tokens: Token[], i: number): [Value, number] {
  const token = tokens[i];
  if (!token) throw new Unreadable('a stream dictionary that does not parse');
  if (token.t === '<<') {
    const entries = new Map<string, Value>();
    let j = i + 1;
    while (tokens[j] && tokens[j]!.t !== '>>') {
      const key = tokens[j]!;
      if (key.t !== 'name') throw new Unreadable('a stream dictionary that does not parse');
      const [value, next] = parseValue(tokens, j + 1);
      entries.set(key.v, value);
      j = next;
    }
    if (!tokens[j]) throw new Unreadable('a stream dictionary that does not parse');
    return [{ t: 'dict', entries }, j + 1];
  }
  if (token.t === '[') {
    const items: Value[] = [];
    let j = i + 1;
    while (tokens[j] && tokens[j]!.t !== ']') {
      const [value, next] = parseValue(tokens, j);
      items.push(value);
      j = next;
    }
    if (!tokens[j]) throw new Unreadable('a stream dictionary that does not parse');
    return [{ t: 'array', items }, j + 1];
  }
  const g = tokens[i + 1], r = tokens[i + 2];
  if (token.t === 'num' && g?.t === 'num' && r?.t === 'kw' && r.v === 'R') return [{ t: 'ref', n: token.v, g: g.v }, i + 3];
  return [token, i + 1];
}

/** The integer an indirect object holds, when it sits in the file's own text (not inside an object stream). */
function resolveInteger(text: string, n: number, g: number): number | null {
  let found: number | null = null;
  // A later definition (an incremental update) replaces an earlier one, as in a reader.
  for (const m of text.matchAll(new RegExp(`(?<![0-9])${n}[\\0\\t\\n\\f\\r ]+${g}[\\0\\t\\n\\f\\r ]+obj[\\0\\t\\n\\f\\r ]*(\\d+)[\\0\\t\\n\\f\\r ]*endobj`, 'g'))) found = Number(m[1]);
  return found;
}

/**
 * Every stream of the file, found the way a reader parses it: one pass from the first byte that knows strings, comments,
 * hex strings and nested dictionaries, so a string that contains "obj", ">>" or "stream" cannot pass for syntax. A
 * stream's dictionary is the one that closes right before its keyword; its body is `/Length` bytes after the end of
 * line, followed by `endstream`. Whatever this pass cannot read is refused rather than skipped.
 */
function findStreams(text: string): StreamFound[] {
  const streams: StreamFound[] = [];
  const keywords = new Set<number>();
  let depth = 0;
  let tokens: Token[] = [];
  let closed: Map<string, Value> | null = null;
  let i = 0;
  while (i < text.length) {
    const c = text[i]!;
    if (isSpace(c)) { i++; continue; }
    if (c === '%') {
      while (i < text.length && text[i] !== '\n' && text[i] !== '\r') i++;
      continue;
    }
    let justClosed: Map<string, Value> | null = null;
    const push = (token: Token) => { if (depth > 0) tokens.push(token); };
    if (c === '(') {
      let nesting = 1;
      i++;
      while (i < text.length && nesting > 0) {
        const s = text[i]!;
        if (s === '\\') i += 2;
        else { if (s === '(') nesting++; else if (s === ')') nesting--; i++; }
      }
      if (nesting > 0) throw new Unreadable('an unterminated string');
      push({ t: 'str' });
    } else if (c === '<' && text[i + 1] === '<') {
      if (depth === 0) tokens = [];
      tokens.push({ t: '<<' });
      depth++;
      i += 2;
    } else if (c === '>' && text[i + 1] === '>') {
      if (depth === 0) throw new Unreadable('an unbalanced dictionary');
      tokens.push({ t: '>>' });
      depth--;
      if (depth === 0) {
        const [value] = parseValue(tokens, 0);
        justClosed = (value as { entries: Map<string, Value> }).entries;
      }
      i += 2;
    } else if (c === '<') {
      const close = text.indexOf('>', i);
      if (close < 0) throw new Unreadable('an unterminated string');
      push({ t: 'str' });
      i = close + 1;
    } else if (c === '[' || c === ']') {
      push({ t: c });
      i++;
    } else if (c === '{' || c === '}') {
      i++;
    } else if (c === ')' || c === '>') {
      throw new Unreadable('a stray delimiter');
    } else if (c === '/') {
      let j = i + 1;
      while (j < text.length && !isSpace(text[j]!) && !isDelimiter(text[j]!)) j++;
      push({ t: 'name', v: decodeName(text.slice(i + 1, j)) });
      i = j;
    } else {
      let j = i;
      while (j < text.length && !isSpace(text[j]!) && !isDelimiter(text[j]!)) j++;
      const word = text.slice(i, j);
      if (word === 'stream') {
        if (!closed || depth > 0) throw new Unreadable('a stream keyword without its dictionary');
        // ISO 32000 §7.3.8.1: the keyword ends with CRLF or LF. A lenient reader may start the body elsewhere, so any
        // other ending is refused instead of guessed.
        const eol = text.startsWith('\r\n', j) ? 2 : text[j] === '\n' ? 1 : 0;
        if (eol === 0) throw new Unreadable('a stream keyword not followed by an end of line');
        keywords.add(i);
        const start = j + eol;
        const length = closed.get('Length');
        let declared: number | null = null;
        if (length?.t === 'num') declared = length.v;
        else if (length?.t === 'ref') declared = resolveInteger(text, length.n, length.g);
        let end: number;
        let after: number;
        if (declared !== null) {
          if (!Number.isInteger(declared) || declared < 0) throw new Unreadable('a stream whose /Length does not match');
          end = start + declared;
          const tail = /^[\0\t\n\f\r ]*endstream/.exec(text.slice(end, end + 64));
          if (!tail) throw new Unreadable('a stream whose /Length does not match');
          after = end + tail[0].length;
        } else {
          // A length kept inside an object stream: the body runs to the first `endstream`. If the data itself held
          // those bytes the body comes out cut, and a cut body does not decode, so it is refused below.
          const found = text.indexOf('endstream', start);
          if (found < 0) throw new Unreadable('an unterminated stream');
          end = text.startsWith('\r\n', found - 2) ? found - 2 : text[found - 1] === '\n' || text[found - 1] === '\r' ? found - 1 : found;
          after = found + 'endstream'.length;
        }
        streams.push({ dict: closed, start, end });
        i = after;
        closed = null;
        continue;
      }
      push(NUMBER.test(word) ? { t: 'num', v: Number(word) } : { t: 'kw', v: word });
      i = j;
    }
    closed = justClosed;
  }
  if (depth > 0) throw new Unreadable('an unbalanced dictionary');
  // A stream this pass did not open (inside another stream's body, a string or a comment) is one a reader could still
  // reach through the cross-reference table, so it is refused.
  for (const m of text.matchAll(/\bstream\b/g)) if (!keywords.has(m.index)) throw new Unreadable('a stream the check could not place');
  return streams;
}

const SHORT_OR_EXTERNAL = ['F', 'DP', 'FFilter', 'FDecodeParms'] as const;
const names = (value: Value | undefined): string[] | null => {
  if (value === undefined) return [];
  if (value.t === 'name') return [value.v];
  if (value.t === 'array' && value.items.every((v) => v.t === 'name')) return value.items.map((v) => (v as { v: string }).v);
  return null;
};
// Parameters in another object cannot be read here, so they count as a predictor: the check fails closed.
const usesPredictor = (value: Value | undefined): boolean => {
  if (value?.t === 'ref') return true;
  if (value?.t === 'array') return value.items.some(usesPredictor);
  if (value?.t !== 'dict') return false;
  const predictor = value.entries.get('Predictor');
  return predictor !== undefined && (predictor.t !== 'num' || predictor.v > 1);
};

/**
 * Checks a PDF: the raw bytes, then every stream decoded. A stream without a filter is already in the raw text; a
 * FlateDecode stream is inflated whole and checked. Only an object stream can hold the dictionaries that name actions,
 * and readers find one by its `/First` key, so a stream with `/First`, `/Extends` or `/Type /ObjStm` that is not plain
 * FlateDecode without a predictor is refused, and so is any stream keyed /F, /DP, /FFilter or /FDecodeParms. An
 * object stream with no filter is plain in the raw text, which is checked first. Any other filter is skipped: images,
 * fonts and page content cannot carry actions.
 */
export function inspectPdf(bytes: Uint8Array, maxInflated = MAX_PDF_INFLATED): { ok: true } | { ok: false; reason: string } {
  const text = Buffer.from(bytes).toString('latin1');
  const raw = forbiddenNames(text);
  if (raw.length) return { ok: false, reason: `names /${raw[0]}` };
  let streams: StreamFound[];
  try {
    streams = findStreams(text);
  } catch (error) {
    if (error instanceof Unreadable) return { ok: false, reason: error.message };
    throw error;
  }
  let budget = maxInflated;
  for (const { dict, start, end } of streams) {
    // Lenient readers take /F and /DP as /Filter and /DecodeParms in a stream too, and /FFilter names how an external
    // file decodes; ordinary documents use none of them, so any one is refused rather than read two ways (#62).
    if (SHORT_OR_EXTERNAL.some((key) => dict.has(key))) return { ok: false, reason: 'a stream with /F, /DP, /FFilter or /FDecodeParms' };
    const filters = names(dict.get('Filter'));
    if (filters === null) return { ok: false, reason: 'a stream whose filter is not a name' };
    const type = dict.get('Type');
    const objectStream = dict.has('First') || dict.has('Extends') || (type?.t === 'name' && type.v === 'ObjStm');
    if (filters.length === 0) continue;
    const flate = filters.length === 1 && filters[0] === 'FlateDecode';
    if (objectStream && (!flate || usesPredictor(dict.get('DecodeParms')))) {
      return { ok: false, reason: `an object stream filtered with ${filters.join(', ')}${flate ? ' and a predictor' : ''}` };
    }
    if (!flate) continue;
    const inflated = inflateWhole(Buffer.from(bytes.subarray(start, end)), budget);
    if (inflated === 'too large') return { ok: false, reason: 'decoded streams too large' };
    if (inflated === null) return { ok: false, reason: 'a stream that does not decode' };
    budget -= inflated.length;
    if (budget <= 0) return { ok: false, reason: 'decoded streams too large' };
    const hidden = forbiddenNames(inflated.toString('latin1'));
    if (hidden.length) return { ok: false, reason: `a compressed stream names /${hidden[0]}` };
  }
  return { ok: true };
}

/**
 * A FlateDecode body inflated to its end. Data complete but for its final checksum, which some producers leave out,
 * still reads; a truncated stream does not, because the check would only see the part it recovered.
 */
function inflateWhole(body: Buffer, budget: number): Buffer | 'too large' | null {
  const tooLarge = (error: unknown) => error instanceof RangeError || (error as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE';
  try {
    return zlib.inflateSync(body, { maxOutputLength: budget });
  } catch (error) {
    if (tooLarge(error)) return 'too large';
  }
  try {
    return zlib.inflateRawSync(body.subarray(2), { maxOutputLength: budget });
  } catch (error) {
    return tooLarge(error) ? 'too large' : null;
  }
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
