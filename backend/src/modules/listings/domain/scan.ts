// Core domain — INV scan to list (decision log Impl-2 #49). Pure (AD-SYS-6): the photo's quarantine key, its type
// and size, the grid of pockets it is cut into, and how a recognizer's answer maps onto that grid.
import type { CuidId } from '../../../shared-kernel/types.js';

/** A phone photo of up to a 4 × 4 page of cards. */
export const MAX_SCAN_BYTES = 10 * 1024 * 1024;
export const MAX_SCAN_GRID = 4;
/** The most listings one batch creates: a full 4 × 4 page. */
export const MAX_BATCH_ITEMS = MAX_SCAN_GRID * MAX_SCAN_GRID;

/** AD-SYS-8 rule 5.1: the quarantine prefix of a seller's scan photo. */
export function scanUploadPrefix(sellerId: CuidId): string {
  return `card-scan/${sellerId}/`;
}

/** AD-SYS-8 rule 5.3: exactly the seller's prefix and one id segment, so no other object is named. */
export function isScanUploadKey(key: string, sellerId: CuidId): boolean {
  const prefix = scanUploadPrefix(sellerId);
  return key.startsWith(prefix) && /^[a-z0-9]{1,64}$/.test(key.slice(prefix.length));
}

const SCAN_MAGIC = [
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
] as const;

/** The photo's type from its first bytes; a scan is a JPEG or a PNG, never a PDF. */
export function sniffScanType(bytes: Uint8Array): (typeof SCAN_MAGIC)[number][0] | null {
  for (const [type, magic] of SCAN_MAGIC) if (magic.every((b, i) => bytes[i] === b)) return type;
  return null;
}

export interface ScanCandidate { catalogEntryId: CuidId; confidence: number }
export interface ScanSlot { row: number; col: number; candidates: ScanCandidate[] }

/**
 * One slot per pocket of the grid, row by row. Each recognizer slot that falls inside the grid gives its candidates,
 * best first and at most five, with confidence clamped to 0–1; a pocket the recognizer did not name has none.
 */
export function gridSlots(rows: number, cols: number, recognized: readonly ScanSlot[] | null): ScanSlot[] {
  const byPocket = new Map((recognized ?? []).map((s) => [`${s.row}:${s.col}`, s.candidates]));
  const slots: ScanSlot[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const candidates = [...(byPocket.get(`${row}:${col}`) ?? [])]
        .map((c) => ({ catalogEntryId: c.catalogEntryId, confidence: Math.min(1, Math.max(0, c.confidence)) }))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 5);
      slots.push({ row, col, candidates });
    }
  }
  return slots;
}

/** How many pockets the recognizer named at least one candidate for. */
export function recognizedCount(slots: readonly ScanSlot[]): number {
  return slots.filter((s) => s.candidates.length > 0).length;
}
