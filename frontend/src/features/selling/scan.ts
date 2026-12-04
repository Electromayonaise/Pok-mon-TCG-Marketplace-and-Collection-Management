// Scan to list (backend decision log Impl-2 #49): the pure part of the flow. A photo of up to a 4 × 4 page of cards is
// cut into pockets; each pocket becomes a draft the seller checks (card, condition, price, units) before the whole
// page is published with inventory.createBatch. No card model is deployed yet, so today every pocket starts empty and
// the seller picks the card; once a model names candidates, the best one is preselected.

export const MAX_SCAN_BYTES = 10 * 1024 * 1024;
export const SCAN_TYPES = ['image/jpeg', 'image/png'] as const;

export interface Grid { rows: number; cols: number }

/** The page layouts a seller picks from: one card, a 3 × 3 binder page, a 4 × 4 page, and the ones in between. */
export const GRID_PRESETS: readonly (Grid & { label: string })[] = [
  { rows: 1, cols: 1, label: '1 carta' },
  { rows: 2, cols: 2, label: '2 × 2' },
  { rows: 3, cols: 3, label: '3 × 3 (página de carpeta)' },
  { rows: 4, cols: 4, label: '4 × 4' },
];

export type Condition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG' | 'Sealed';

export interface ScanCandidate { catalogEntryId: string; confidence: number }
export interface ScanSlot { row: number; col: number; candidates: ScanCandidate[] }

export interface PocketDraft {
  row: number;
  col: number;
  /** Whether this pocket is published; an empty pocket of the page is simply left out. */
  include: boolean;
  catalogEntryId: string | null;
  /** Set when the seller picked the card themselves, so a later suggestion never overrides it. */
  pickedByHand: boolean;
  condition: Condition;
  price: string;
  quantity: string;
  candidates: ScanCandidate[];
}

/** One draft per pocket, row by row, with the recognizer's best candidate preselected when there is one. */
export function draftsFor(slots: readonly ScanSlot[], defaults: { condition: Condition; price: string }): PocketDraft[] {
  return slots.map((s) => ({
    row: s.row, col: s.col, include: true, catalogEntryId: s.candidates[0]?.catalogEntryId ?? null, pickedByHand: false,
    condition: defaults.condition, price: defaults.price, quantity: '1', candidates: s.candidates,
  }));
}

/** "Fila 2, posición 3": how a pocket is named to the seller and to assistive technology. */
export function pocketName(d: Pick<PocketDraft, 'row' | 'col'>): string {
  return `Fila ${d.row + 1}, posición ${d.col + 1}`;
}

/** "$45.000" typed any way ("45000", "45.000", "$ 45 000") as whole pesos. */
export function parsePrice(text: string): number {
  return Number(text.replace(/\D/g, '')) || 0;
}

/** The CSS that shows one pocket of the photo: the photo scaled to the grid, shifted to the pocket. */
export function pocketStyle(photoUrl: string, grid: Grid, d: Pick<PocketDraft, 'row' | 'col'>): Record<string, string> {
  const x = grid.cols === 1 ? 0 : (d.col / (grid.cols - 1)) * 100;
  const y = grid.rows === 1 ? 0 : (d.row / (grid.rows - 1)) * 100;
  return {
    backgroundImage: `url("${photoUrl}")`,
    backgroundSize: `${grid.cols * 100}% ${grid.rows * 100}%`,
    backgroundPosition: `${+x.toFixed(4)}% ${+y.toFixed(4)}%`,
  };
}

/** What is wrong with a pocket the seller wants to publish, in the words of the form; null when it is ready. */
export function pocketProblem(d: PocketDraft): string | null {
  if (!d.include) return null;
  if (d.catalogEntryId === null) return 'Elige qué carta es.';
  const price = parsePrice(d.price);
  if (price < 1_000 || price > 100_000_000) return 'El precio debe estar entre $1.000 y $100.000.000.';
  const qty = Number(d.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 999) return 'Las unidades deben estar entre 1 y 999.';
  return null;
}

export interface BatchItem {
  itemRef: string;
  condition: Condition;
  priceCop: number;
  quantity: number;
  location: null;
  description: string;
  openToTrade: boolean;
}

/** The included, ready pockets as inventory.createBatch items, with the pocket each one came from. */
export function batchItems(drafts: readonly PocketDraft[], options: { sealed: (id: string) => boolean; openToTrade: boolean }): { pocket: PocketDraft; item: BatchItem }[] {
  return drafts
    .filter((d) => d.include && pocketProblem(d) === null)
    .map((d) => {
      const itemRef = d.catalogEntryId!;
      const sealed = options.sealed(itemRef);
      return {
        pocket: d,
        item: {
          itemRef, condition: sealed ? 'Sealed' : d.condition, priceCop: parsePrice(d.price), quantity: Number(d.quantity),
          location: null, description: '', openToTrade: options.openToTrade && !sealed,
        },
      };
    });
}

/** The client check of a chosen photo, before any upload; the server checks the bytes for truth. */
export function checkPhoto(file: { type: string; size: number }): string | null {
  if (!(SCAN_TYPES as readonly string[]).includes(file.type)) return 'La foto debe ser JPG o PNG.';
  if (file.size > MAX_SCAN_BYTES) return `La foto pesa ${(file.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB y el máximo es 10 MB.`;
  return null;
}

/** "92 %": a recognizer's confidence as the seller reads it. */
export function confidenceLabel(confidence: number): string {
  return `${Math.round(confidence * 100)} %`;
}
