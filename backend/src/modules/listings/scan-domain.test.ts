import { describe, expect, it } from 'vitest';
import { gridSlots, isScanUploadKey, recognizedCount, scanUploadPrefix, sniffScanType } from './domain/scan.js';

const SELLER = 'sellerx00000000000000000';

describe('scan upload keys (AD-SYS-8 rules 5.1, 5.3)', () => {
  it('accepts exactly the seller\'s prefix and one id segment', () => {
    expect(scanUploadPrefix(SELLER)).toBe(`card-scan/${SELLER}/`);
    expect(isScanUploadKey(`card-scan/${SELLER}/abc123`, SELLER)).toBe(true);
  });

  it.each([
    ['another seller', `card-scan/otherx000000000000000000/abc`],
    ['a nested path', `card-scan/${SELLER}/a/b`],
    ['an empty id', `card-scan/${SELLER}/`],
    ['another purpose', `comprobante/${SELLER}/abc`],
  ])('refuses %s', (_, key) => {
    expect(isScanUploadKey(key, SELLER)).toBe(false);
  });
});

describe('scan photo type', () => {
  it('knows JPEG and PNG, and nothing else', () => {
    expect(sniffScanType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffScanType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe('image/png');
    expect(sniffScanType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBeNull();
    expect(sniffScanType(new Uint8Array([]))).toBeNull();
  });
});

describe('grid slots', () => {
  it('gives every pocket a slot, row by row, with no candidates when nothing was recognized', () => {
    const slots = gridSlots(2, 3, null);
    expect(slots.map((s) => `${s.row}:${s.col}`)).toEqual(['0:0', '0:1', '0:2', '1:0', '1:1', '1:2']);
    expect(recognizedCount(slots)).toBe(0);
  });

  it('keeps the recognizer\'s candidates inside the grid, best first, at most five, confidence clamped', () => {
    const slots = gridSlots(1, 2, [
      { row: 0, col: 1, candidates: [
        { catalogEntryId: 'a', confidence: 0.2 }, { catalogEntryId: 'b', confidence: 1.4 }, { catalogEntryId: 'c', confidence: -1 },
        { catalogEntryId: 'd', confidence: 0.5 }, { catalogEntryId: 'e', confidence: 0.4 }, { catalogEntryId: 'f', confidence: 0.3 },
      ] },
      { row: 3, col: 3, candidates: [{ catalogEntryId: 'outside', confidence: 1 }] },
    ]);
    expect(slots[0]!.candidates).toEqual([]);
    expect(slots[1]!.candidates.map((c) => c.catalogEntryId)).toEqual(['b', 'd', 'e', 'f', 'a']);
    expect(slots[1]!.candidates[0]!.confidence).toBe(1);
    expect(recognizedCount(slots)).toBe(1);
  });
});
