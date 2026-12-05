// The sanitizing scanner (decision log Impl-2 #58): images come back re-encoded without what they carried, PDFs that
// name an active feature are refused wherever the name hides, and bytes that are not the declared type never decode.
import zlib from 'node:zlib';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { forbiddenNames, inspectPdf, SanitizingScanner } from './sanitizer.js';

const scanner = new SanitizingScanner();

const png = (width = 8, height = 8) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 30, b: 30 } } }).png().toBuffer();
const jpegWithExif = () =>
  sharp({ create: { width: 16, height: 8, channels: 3, background: { r: 10, g: 120, b: 200 } } })
    .withExif({ IFD0: { Artist: 'tracked-owner', ImageDescription: 'gps hidden here' } })
    .jpeg()
    .toBuffer();

/** A minimal PDF around `objects` (each "N 0 obj ... endobj"); the xref is omitted, as readers rebuild it. */
const pdf = (...objects: (string | Buffer)[]) =>
  Buffer.concat([Buffer.from('%PDF-1.7\n', 'latin1'), ...objects.map((o) => Buffer.concat([Buffer.from(o as never), Buffer.from('\n')])), Buffer.from('trailer << /Root 1 0 R >>\n%%EOF\n')]);
const CATALOG = '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj';
const PAGES = '2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj';
const stream = (n: number, dict: string, body: Buffer) =>
  Buffer.concat([Buffer.from(`${n} 0 obj << ${dict} /Length ${body.length} >> stream\n`, 'latin1'), body, Buffer.from('\nendstream endobj', 'latin1')]);

describe('images', () => {
  it('re-encodes a PNG and drops bytes appended after it (a polyglot)', async () => {
    const polyglot = Buffer.concat([await png(), Buffer.from('PK\x03\x04<script>alert(1)</script>', 'latin1')]);
    const result = await scanner.scan(new Uint8Array(polyglot), 'image/png');
    expect(result.verdict).toBe('clean');
    const sanitized = Buffer.from((result as { sanitized: Uint8Array }).sanitized);
    expect(sanitized.includes('<script>')).toBe(false);
    expect(await sharp(sanitized).metadata()).toMatchObject({ format: 'png', width: 8, height: 8 });
  });

  it('re-encodes a JPEG without its EXIF metadata', async () => {
    const original = await jpegWithExif();
    expect(original.includes('tracked-owner')).toBe(true);
    const result = await scanner.scan(new Uint8Array(original), 'image/jpeg');
    expect(result.verdict).toBe('clean');
    const sanitized = Buffer.from((result as { sanitized: Uint8Array }).sanitized);
    expect(sanitized.includes('tracked-owner')).toBe(false);
    const meta = await sharp(sanitized).metadata();
    expect(meta).toMatchObject({ format: 'jpeg', width: 16, height: 8 });
    expect(meta.exif).toBeUndefined();
  });

  it('refuses bytes whose magic is not the declared type, or that decode as another format', async () => {
    expect(await scanner.scan(new Uint8Array(await png()), 'image/jpeg')).toEqual({ verdict: 'rejected', cause: 'scanner' });
    // A JPEG signature over garbage: the magic passes, the decoder does not.
    const fake = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(await scanner.scan(fake, 'image/jpeg')).toEqual({ verdict: 'rejected', cause: 'scanner' });
  });

  it('refuses an image that decodes to more pixels than the limit (a decompression bomb)', async () => {
    const small = new SanitizingScanner({ maxPixels: 100 });
    expect(await small.scan(new Uint8Array(await png(20, 20)), 'image/png')).toEqual({ verdict: 'rejected', cause: 'scanner' });
    expect((await small.scan(new Uint8Array(await png(10, 10)), 'image/png')).verdict).toBe('clean');
  });

  it('refuses a truncated image', async () => {
    const whole = await jpegWithExif();
    const cut = new Uint8Array(whole.subarray(0, Math.floor(whole.length / 2)));
    expect(await scanner.scan(cut, 'image/jpeg')).toEqual({ verdict: 'rejected', cause: 'scanner' });
  });
});

describe('PDFs', () => {
  it('keeps a plain PDF byte for byte, compressed page content included', async () => {
    const content = zlib.deflateSync(Buffer.from('BT /F1 12 Tf (Comprobante 123) Tj ET'));
    const doc = pdf(CATALOG, PAGES, stream(3, '/Filter /FlateDecode', content));
    expect(await scanner.scan(new Uint8Array(doc), 'application/pdf')).toEqual({ verdict: 'clean', sanitized: null });
  });

  it.each([
    ['an OpenAction', '1 0 obj << /Type /Catalog /Pages 2 0 R /OpenAction 3 0 R >> endobj', 'OpenAction'],
    ['a JavaScript action', '3 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj', 'JavaScript'],
    ['a Launch action', '3 0 obj << /S /Launch /F (cmd.exe) >> endobj', 'Launch'],
    ['an embedded file', '3 0 obj << /Type /EmbeddedFile /Length 0 >> endobj', 'EmbeddedFile'],
    ['additional actions', '3 0 obj << /Type /Page /AA << /O 4 0 R >> >> endobj', 'AA'],
    ['rich media', '3 0 obj << /Subtype /RichMedia >> endobj', 'RichMedia'],
    ['an XFA form', '3 0 obj << /Fields [] /XFA 4 0 R >> endobj', 'XFA'],
    ['encryption', 'trailer << /Encrypt 5 0 R >>', 'Encrypt'],
    ['a name ended by NUL', '3 0 obj << /S /JavaScript\0/JS (x) >> endobj', 'JavaScript'],
    ['a hex-escaped name', '3 0 obj << /S /J#61vaScript /JS (x) >> endobj', 'JavaScript'],
  ])('refuses %s', async (_, object, name) => {
    const doc = pdf(CATALOG, PAGES, object);
    expect(await scanner.scan(new Uint8Array(doc), 'application/pdf')).toEqual({ verdict: 'rejected', cause: 'scanner' });
    expect(inspectPdf(doc)).toEqual({ ok: false, reason: `names /${name}` });
  });

  it('finds a script packed inside a compressed object stream', () => {
    const packed = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript /JS (app.alert(1)) >>'));
    const doc = pdf(CATALOG, PAGES, stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode', packed));
    expect(inspectPdf(doc)).toEqual({ ok: false, reason: 'a compressed stream names /JavaScript' });
  });

  it('refuses an object stream it cannot decode, and a stream that is not valid deflate', () => {
    const lzw = pdf(CATALOG, stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /LZWDecode', Buffer.from([0x80, 0x0b, 0x60])));
    expect(inspectPdf(lzw)).toEqual({ ok: false, reason: 'an object stream filtered with LZWDecode' });
    const unfiltered = pdf(CATALOG, stream(4, '/Filter 7 0 R', Buffer.from('x')));
    expect(inspectPdf(unfiltered)).toEqual({ ok: false, reason: 'a stream whose filter is not a name' });
    const corrupt = pdf(CATALOG, stream(4, '/Filter /FlateDecode', Buffer.from('not deflate at all')));
    expect(inspectPdf(corrupt)).toEqual({ ok: false, reason: 'a stream that does not decode' });
  });

  it('skips image streams in their own filters, and refuses decoded streams past the budget', () => {
    const photo = pdf(CATALOG, stream(4, '/Subtype /Image /Filter /DCTDecode', Buffer.from([0xff, 0xd8, 0xff, 0xd9])));
    expect(inspectPdf(photo)).toEqual({ ok: true });
    const bomb = pdf(CATALOG, stream(4, '/Filter /FlateDecode', zlib.deflateSync(Buffer.alloc(1024 * 1024))));
    expect(inspectPdf(bomb, 64 * 1024)).toEqual({ ok: false, reason: 'decoded streams too large' });
  });

  it.each([
    ['a jump into another file', '3 0 obj << /S /GoToR /F 4 0 R >> endobj', 'GoToR'],
    ['a jump into an embedded file', '3 0 obj << /S /GoToE /T << /R /C >> >> endobj', 'GoToE'],
    ['a file reference', '4 0 obj << /Type /Filespec /F (payload.exe) >> endobj', 'Filespec'],
    ['a media rendition', '3 0 obj << /S /Rendition /OP 0 >> endobj', 'Rendition'],
  ])('refuses %s (#60)', (_, object, name) => {
    expect(inspectPdf(pdf(CATALOG, PAGES, object))).toEqual({ ok: false, reason: `names /${name}` });
  });

  it('keeps a link and a form field: receipts carry them and neither runs on its own', () => {
    const link = '3 0 obj << /Type /Annot /Subtype /Link /A << /S /URI /URI (https://banco.example) >> >> endobj';
    const field = '4 0 obj << /Type /Annot /Subtype /Widget /FT /Tx /T (referencia) >> endobj';
    expect(inspectPdf(pdf(CATALOG, PAGES, link, field))).toEqual({ ok: true });
  });

  describe('reading streams the way a reader does (#60)', () => {
    const hex = (s: string) => Buffer.from(Buffer.from(s).toString('hex') + '>', 'latin1');

    it('is not fooled by a string in the dictionary that looks like the end of another one', () => {
      // A heuristic that cut the dictionary at the last "obj" read "<< /Subtype /Image %)" and skipped the stream.
      const trick = pdf(CATALOG, stream(4, '/N 1 /First 4 /Filter /ASCIIHexDecode /Junk (obj << /Subtype /Image %)\n', hex('3 0 << /S /Launch >>')));
      expect(inspectPdf(trick)).toEqual({ ok: false, reason: 'an object stream filtered with ASCIIHexDecode' });
    });

    it('treats a stream with /First as an object stream even without /Type /ObjStm', () => {
      const untyped = pdf(CATALOG, stream(4, '/N 1 /First 4 /Filter /ASCIIHexDecode', hex('3 0 << /S /Launch >>')));
      expect(inspectPdf(untyped)).toEqual({ ok: false, reason: 'an object stream filtered with ASCIIHexDecode' });
      const predicted = pdf(CATALOG, stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /DecodeParms << /Predictor 12 /Columns 4 >>', zlib.deflateSync(Buffer.from('xxxx'))));
      expect(inspectPdf(predicted)).toEqual({ ok: false, reason: 'an object stream filtered with FlateDecode and a predictor' });
    });

    it('refuses an object stream whose decode parameters sit in another object (decision log Impl-2 #62)', () => {
      const packed = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript /JS (app.alert(1)) >>'));
      const doc = pdf(CATALOG, '9 0 obj << /Predictor 12 /Columns 4 >> endobj', stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /DecodeParms 9 0 R', packed));
      expect(inspectPdf(doc)).toEqual({ ok: false, reason: 'an object stream filtered with FlateDecode and a predictor' });
    });

    it('refuses the short spellings /F and /DP that lenient readers take as /Filter and /DecodeParms (decision log Impl-2 #62)', () => {
      const packed = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript /JS (app.alert(1)) >>'));
      const short = pdf(CATALOG, stream(4, '/Type /ObjStm /N 1 /First 4 /F /FlateDecode', packed));
      expect(inspectPdf(short)).toEqual({ ok: false, reason: 'a stream with /F, /DP, /FFilter or /FDecodeParms' });
      const dp = pdf(CATALOG, stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /DP << /Predictor 12 /Columns 4 >>', packed));
      expect(inspectPdf(dp)).toEqual({ ok: false, reason: 'a stream with /F, /DP, /FFilter or /FDecodeParms' });
    });

    it('refuses a stream keyword not followed by CRLF or LF', () => {
      const body = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript >>'));
      for (const eol of ['\r', ' ', '\t']) {
        const doc = Buffer.concat([pdf(CATALOG), Buffer.from(`4 0 obj << /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length ${body.length} >> stream${eol}`, 'latin1'), body, Buffer.from('\nendstream endobj\n')]);
        expect(inspectPdf(doc)).toEqual({ ok: false, reason: 'a stream keyword not followed by an end of line' });
      }
    });

    it('bounds the body by /Length, resolving an indirect one, and refuses a length that does not match', () => {
      const body = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript >>'));
      const indirect = Buffer.concat([pdf(CATALOG, `9 0 obj ${body.length} endobj`), Buffer.from('4 0 obj << /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length 9 0 R >> stream\n'), body, Buffer.from('\nendstream endobj\n')]);
      expect(inspectPdf(indirect)).toEqual({ ok: false, reason: 'a compressed stream names /JavaScript' });
      const wrong = Buffer.concat([pdf(CATALOG), Buffer.from(`4 0 obj << /Filter /FlateDecode /Length ${body.length - 3} >> stream\n`), body, Buffer.from('\nendstream endobj\n')]);
      expect(inspectPdf(wrong)).toEqual({ ok: false, reason: 'a stream whose /Length does not match' });
    });

    it('refuses a truncated deflate stream instead of checking the part it recovers', () => {
      const whole = zlib.deflateSync(Buffer.from('3 0 << /Type /Font >> 4 0 << /S /JavaScript >>'.repeat(20)));
      const cut = pdf(CATALOG, stream(4, '/Type /ObjStm /N 2 /First 8 /Filter /FlateDecode', whole.subarray(0, whole.length - 12)));
      expect(inspectPdf(cut)).toEqual({ ok: false, reason: 'a stream that does not decode' });
    });

    it('reads deflate data that only lacks its final checksum', () => {
      const whole = zlib.deflateSync(Buffer.from('3 0 << /S /JavaScript >>'));
      const unchecked = pdf(CATALOG, stream(4, '/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode', whole.subarray(0, whole.length - 4)));
      expect(inspectPdf(unchecked)).toEqual({ ok: false, reason: 'a compressed stream names /JavaScript' });
    });

    it('refuses a stream hidden inside another stream body, where only the cross-reference table reaches it', () => {
      const inner = Buffer.from(`9 0 obj << /Type /ObjStm /N 1 /First 4 /Filter /ASCIIHexDecode /Length 4 >> stream\n4142\nendstream endobj`);
      expect(inspectPdf(pdf(CATALOG, stream(4, '', inner)))).toEqual({ ok: false, reason: 'a stream the check could not place' });
    });

    it('refuses syntax it cannot read: an unterminated string, an unbalanced dictionary', () => {
      expect(inspectPdf(pdf(CATALOG, '3 0 obj << /Title (open >> endobj'))).toEqual({ ok: false, reason: 'an unterminated string' });
      expect(inspectPdf(pdf(CATALOG, '3 0 obj << /Kids [] endobj'))).toEqual({ ok: false, reason: 'an unbalanced dictionary' });
    });
  });

  it('matches whole names only: a font called /AAPL is not /AA', () => {
    expect(forbiddenNames('<< /Font << /AAPL 5 0 R /JSX 6 0 R >> >>')).toEqual([]);
    expect(forbiddenNames('/AA<</O 1 0 R>>/JS(x)')).toEqual(['AA', 'JS']);
  });

  it('refuses bytes that do not start with %PDF-', async () => {
    expect(await scanner.scan(new Uint8Array(Buffer.from('<html>%PDF-1.7')), 'application/pdf')).toEqual({ verdict: 'rejected', cause: 'scanner' });
  });
});
