import { describe, expect, it } from 'vitest';
import { batchItems, checkPhoto, confidenceLabel, draftsFor, parsePrice, pocketName, pocketProblem, pocketStyle } from './scan';

const slots = [
  { row: 0, col: 0, candidates: [{ catalogEntryId: 'char', confidence: 0.92 }, { catalogEntryId: 'pika', confidence: 0.4 }] },
  { row: 0, col: 1, candidates: [] },
];

describe('scan drafts', () => {
  it('preselects the best candidate and leaves an unrecognized pocket for the seller', () => {
    const drafts = draftsFor(slots, { condition: 'NM', price: '45.000' });
    expect(drafts.map((d) => [d.catalogEntryId, d.include, d.price])).toEqual([['char', true, '45.000'], [null, true, '45.000']]);
    expect(pocketName(drafts[1]!)).toBe('Fila 1, posición 2');
  });

  it('names what blocks a pocket, and nothing for one left out', () => {
    const [ready, empty] = draftsFor(slots, { condition: 'NM', price: '45.000' });
    expect(pocketProblem(ready!)).toBeNull();
    expect(pocketProblem(empty!)).toBe('Elige qué carta es.');
    expect(pocketProblem({ ...empty!, include: false })).toBeNull();
    expect(pocketProblem({ ...ready!, price: '500' })).toMatch(/precio/);
    expect(pocketProblem({ ...ready!, quantity: '0' })).toMatch(/unidades/);
  });

  it('turns ready pockets into batch items; sealed products are Sealed and never open to trade', () => {
    const drafts = draftsFor([...slots, { row: 1, col: 0, candidates: [{ catalogEntryId: 'etb', confidence: 0.8 }] }], { condition: 'LP', price: '$ 12 000' });
    const items = batchItems(drafts, { sealed: (id) => id === 'etb', openToTrade: true });
    expect(items.map((i) => i.item)).toEqual([
      { itemRef: 'char', condition: 'LP', priceCop: 12_000, quantity: 1, location: null, description: '', openToTrade: true },
      { itemRef: 'etb', condition: 'Sealed', priceCop: 12_000, quantity: 1, location: null, description: '', openToTrade: false },
    ]);
  });
});

describe('scan helpers', () => {
  it('reads prices typed any way', () => {
    expect([parsePrice('45.000'), parsePrice('$ 45 000'), parsePrice('')]).toEqual([45_000, 45_000, 0]);
  });

  it('shifts the photo to each pocket', () => {
    expect(pocketStyle('blob:x', { rows: 4, cols: 4 }, { row: 3, col: 1 })).toMatchObject({ backgroundSize: '400% 400%', backgroundPosition: '33.3333% 100%' });
    expect(pocketStyle('blob:x', { rows: 1, cols: 1 }, { row: 0, col: 0 })).toMatchObject({ backgroundSize: '100% 100%', backgroundPosition: '0% 0%' });
  });

  it('checks the photo before uploading it', () => {
    expect(checkPhoto({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(checkPhoto({ type: 'application/pdf', size: 1000 })).toMatch(/JPG o PNG/);
    expect(checkPhoto({ type: 'image/png', size: 11 * 1024 * 1024 })).toMatch(/10 MB/);
    expect(confidenceLabel(0.917)).toBe('92 %');
  });
});
