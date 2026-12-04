// The production composition over HTTP: scan to list (INV-2.scanUpload, INV-2.scan, INV-2.batch; decision log Impl-2 #49).
// A seller photographs up to a 4 × 4 page of cards, a recognizer names them (none is deployed yet, so by default it names
// nothing), and the seller publishes them all at once. The harness, test-support/http-app.ts, composes a fresh app per test.
import { describe, expect, it } from 'vitest';
import { useComposedApp } from '../../test-support/http-app.js';
import { catalogEntry, id, individualSeller, rows, user } from '../../test-support/solu2/fixtures.js';

const { db, storage, recognizer, signIn, post } = useComposedApp();

/** A JPEG as the simulated scanner reads one: SOI, a marker, EOI. */
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

async function uploadedScan(cookie: string, bytes = JPEG, type = 'image/jpeg'): Promise<string> {
  const ticket = (await post('inventory.scan.createUpload', {}, cookie)).json.result?.data as { uploadKey: string };
  storage.simulateDirectUpload(ticket.uploadKey, bytes, type);
  return ticket.uploadKey;
}

describe('inventory.scan.createUpload over HTTP (INV-2.scanUpload)', () => {
  it('without a session it is NotAuthenticated 401 and no ticket is issued', async () => {
    const { status, json } = await post('inventory.scan.createUpload', {});
    expect([status, json.error?.code]).toEqual([401, 'NotAuthenticated']);
    expect(storage.issuedTickets).toHaveLength(0);
  });

  it('a seller gets a ticket under their own prefix', async () => {
    await individualSeller(db, id('valentina'));
    const { status, json } = await post('inventory.scan.createUpload', {}, await signIn(id('valentina')));
    expect(status).toBe(200);
    expect((json.result?.data as { uploadKey: string }).uploadKey).toMatch(new RegExp(`^card-scan/${id('valentina')}/[a-z][0-9a-z]{23}$`));
  });

  it('a user who may not list yet is refused like inventory.create, and no ticket is issued', async () => {
    await user(db, { id: id('camila') });
    const { status, json } = await post('inventory.scan.createUpload', {}, await signIn(id('camila')));
    expect([status, json.error?.code]).toEqual([409, 'IndividualSellerProfileIncomplete']);
    expect(storage.issuedTickets).toHaveLength(0);
  });
});

describe('inventory.scan.recognize over HTTP (INV-2.scan)', () => {
  it('with no model deployed: every pocket comes back empty, explained as unavailable, and the photo is kept', async () => {
    await individualSeller(db, id('valentina'));
    const cookie = await signIn(id('valentina'));
    const uploadKey = await uploadedScan(cookie);
    const { status, json } = await post('inventory.scan.recognize', { uploadKey, rows: 4, cols: 4 }, cookie);
    expect(status).toBe(200);
    const data = json.result?.data as { scanId: string; recognition: string; model: string | null; slots: { row: number; col: number; candidates: unknown[] }[]; decision: { outcome: string; reasonCode: string } };
    expect([data.recognition, data.model, data.slots.length]).toEqual(['unavailable', null, 16]);
    expect(data.slots.every((s) => s.candidates.length === 0)).toBe(true);
    expect([data.slots[5]!.row, data.slots[5]!.col]).toEqual([1, 1]);
    expect(data.decision).toMatchObject({ outcome: 'allowedWithNotice', reasonCode: 'ScanRecognitionUnavailable' });
    expect(recognizer.calls).toEqual([{ rows: 4, cols: 4, bytes: JPEG.length }]);
    expect(storage.objects.has(`card-scans/${id('valentina')}/${data.scanId}`)).toBe(true);
    expect(storage.objects.has(`upload-quarantine/${uploadKey}`)).toBe(false);
  });

  it('with a model: its candidates come back per pocket, and ids that name no catalog entry are dropped', async () => {
    await individualSeller(db, id('valentina'));
    await catalogEntry(db, id('char'));
    await catalogEntry(db, id('pika'));
    recognizer.answer = { model: 'tezg-cards-v0', slots: [
      { row: 0, col: 0, candidates: [{ catalogEntryId: id('char'), confidence: 0.91 }, { catalogEntryId: id('ghost'), confidence: 0.95 }] },
      { row: 0, col: 1, candidates: [{ catalogEntryId: id('pika'), confidence: 0.6 }] },
    ] };
    const cookie = await signIn(id('valentina'));
    const { json } = await post('inventory.scan.recognize', { uploadKey: await uploadedScan(cookie), rows: 1, cols: 2 }, cookie);
    expect(json.result?.data).toMatchObject({
      recognition: 'done', model: 'tezg-cards-v0',
      slots: [{ row: 0, col: 0, candidates: [{ catalogEntryId: id('char'), confidence: 0.91 }] }, { row: 0, col: 1, candidates: [{ catalogEntryId: id('pika') }] }],
      decision: { outcome: 'allowed', reasonCode: 'ScanRecognized', humanMessage: 'Reconocimos 2 de 2 cartas. Revisa cada una antes de publicar.' },
    });
  });

  it.each([
    ['a key under another seller', 'missing'],
    ['a PDF', 'magic'],
  ])('%s is ScanImageInvalid 400 citing its cause, and the recognizer is not called', async (what, cause) => {
    await individualSeller(db, id('valentina'));
    await individualSeller(db, id('mateo'));
    const cookie = await signIn(id('valentina'));
    const uploadKey = what === 'a PDF' ? await uploadedScan(cookie, PDF, 'application/pdf') : await uploadedScan(await signIn(id('mateo')));
    const { status, json } = await post('inventory.scan.recognize', { uploadKey, rows: 2, cols: 2 }, cookie);
    expect([status, json.error?.code, (json.error as { decision?: { citations: { inputs: { cause?: string } }[] } } | undefined)?.decision?.citations[0]?.inputs.cause]).toEqual([400, 'ScanImageInvalid', cause]);
    expect(recognizer.calls).toHaveLength(0);
  });

  it('a grid larger than 4 × 4 is RequestValidationFailed 400', async () => {
    await individualSeller(db, id('valentina'));
    const cookie = await signIn(id('valentina'));
    const { status, json } = await post('inventory.scan.recognize', { uploadKey: await uploadedScan(cookie), rows: 5, cols: 4 }, cookie);
    expect([status, json.error?.code]).toEqual([400, 'RequestValidationFailed']);
  });
});

describe('inventory.createBatch over HTTP (INV-2.batch)', () => {
  const item = (itemRef: string, priceCop = 45_000) => ({ itemRef, condition: 'NM', priceCop, quantity: 1, location: null, description: '', openToTrade: false });

  it('publishes every item it can, in order, and a refused item does not stop the others', async () => {
    await individualSeller(db, id('valentina'));
    await catalogEntry(db, id('char'));
    await catalogEntry(db, id('pika'));
    const { status, json } = await post('inventory.createBatch', { items: [item(id('char')), item(id('ghost')), item(id('pika'), 12_000)] }, await signIn(id('valentina')));
    expect(status).toBe(200);
    const data = json.result?.data as { created: number; results: { index: number; ok: boolean; code: string | null; listingId: string | null }[]; decision: { humanMessage: string } };
    expect(data.created).toBe(2);
    expect(data.results.map((r) => [r.index, r.ok, r.code])).toEqual([[0, true, null], [1, false, 'InvalidItemRef'], [2, true, null]]);
    expect(data.decision.humanMessage).toBe('Publicaste 2 de 3 cartas.');
    expect((await rows(db, 'Listing')).map((l) => Number(l.priceCop)).sort((a, b) => a - b)).toEqual([12_000, 45_000]);
  });

  it('a user who may not list is refused as a whole and nothing is written', async () => {
    await user(db, { id: id('camila') });
    await catalogEntry(db, id('char'));
    const { status, json } = await post('inventory.createBatch', { items: [item(id('char'))] }, await signIn(id('camila')));
    expect([status, json.error?.code]).toEqual([409, 'IndividualSellerProfileIncomplete']);
    expect(await db.counts(['Listing'])).toEqual({ Listing: 0 });
  });

  it('more than 16 items is RequestValidationFailed 400', async () => {
    await individualSeller(db, id('valentina'));
    const { status, json } = await post('inventory.createBatch', { items: Array.from({ length: 17 }, () => item(id('char'))) }, await signIn(id('valentina')));
    expect([status, json.error?.code]).toEqual([400, 'RequestValidationFailed']);
  });
});
