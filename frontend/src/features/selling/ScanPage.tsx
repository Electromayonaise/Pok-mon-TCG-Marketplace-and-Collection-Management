// /vender/escanear — scan to list (backend decision log Impl-2 #49). The seller photographs a page of up to 4 × 4
// cards, the photo is uploaded and recognized, each pocket becomes a draft to check (card, condition, price, units),
// and the whole page is published at once with inventory.createBatch. No card model is deployed yet: recognition
// answers "not available" and the seller picks each card, with the condition and price set once for the page.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { OutputOf } from '../../api/client';
import { cardAlt, CONDITION_LABEL, setAndNumber, useCardEntries, type CatalogEntry } from '../../api/catalog';
import type { Decision } from '../../api/errors';
import { useViewer } from '../../api/session';
import { Banner } from '../../ui/patterns/Banner';
import { CardArt } from '../../ui/patterns/CardArt';
import { ErrorSummary } from '../../ui/patterns/ErrorSummary';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Checkbox, Select } from '../../ui/primitives/controls';
import { TabNav } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import page from '../../ui/patterns/page.module.css';
import { CardPicker, SELL_TABS } from './SellingPages';
import { CameraCapture } from './CameraCapture';
import {
  batchItems, confidenceLabel, draftsFor, GRID_PRESETS, pocketName, pocketProblem, pocketStyle,
  type Condition, type Grid, type PocketDraft,
} from './scan';
import styles from './scan.module.css';

const CONDITIONS: Condition[] = ['NM', 'LP', 'MP', 'HP', 'DMG'];
const UPLOAD_FAILED = 'No pudimos subir la foto. Revisa tu conexión y vuelve a intentarlo; si sigue fallando, el almacenamiento de archivos puede no estar disponible en este entorno.';

type Batch = OutputOf<'inventory.createBatch'>;
type Step =
  | { kind: 'capture' }
  | { kind: 'review'; recognition: 'unavailable' | 'done'; decision: Decision }
  | { kind: 'done'; batch: Batch; pockets: PocketDraft[] };

const pocketKey = (d: Pick<PocketDraft, 'row' | 'col'>) => `${d.row}-${d.col}`;

export function ScanPage() {
  const viewer = useViewer();
  const individual = viewer.data?.sellerKind === 'individual';
  const [grid, setGrid] = useState<Grid>({ rows: 3, cols: 3 });
  const [step, setStep] = useState<Step>({ kind: 'capture' });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<PocketDraft[]>([]);
  const [uploadFailure, setUploadFailure] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  // A new attempt remounts the camera, which a successful shot or upload switched off.
  const [attempt, setAttempt] = useState(0);

  const ticket = useAction('inventory.scan.createUpload', { what: 'la foto' });
  const recognize = useAction('inventory.scan.recognize', { what: 'la foto' });

  // The photo is shown from memory while the seller reviews it; its URL is released when it is replaced or left.
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);

  const scan = async (photo: Blob) => {
    setUploadFailure(null);
    setPhotoUrl(URL.createObjectURL(photo));
    setUploading(true);
    try {
      const issued = await ticket.run({});
      if (!issued) return;
      try {
        const res = await fetch(issued.signedUrl, { method: 'PUT', headers: { 'content-type': photo.type || 'image/jpeg', 'x-upload-token': issued.token }, body: photo });
        if (!res.ok) throw new Error(`upload ${res.status}`);
      } catch {
        setUploadFailure(UPLOAD_FAILED);
        return;
      }
      const out = await recognize.run({ uploadKey: issued.uploadKey, rows: grid.rows, cols: grid.cols });
      if (!out) return;
      setDrafts(draftsFor(out.slots, { condition: 'NM', price: '' }));
      setStep({ kind: 'review', recognition: out.recognition, decision: out.decision });
    } finally {
      setUploading(false);
    }
  };

  const restart = () => {
    setPhotoUrl(null);
    setDrafts([]);
    setUploadFailure(null);
    ticket.reset();
    recognize.reset();
    setStep({ kind: 'capture' });
    setAttempt((n) => n + 1);
  };

  const refusal = ticket.refusal ?? recognize.refusal;
  const failure = uploadFailure ?? ticket.failure ?? recognize.failure;

  return (
    <section>
      <PageHeading>Escanear cartas</PageHeading>
      <TabNav label="Vender" tabs={SELL_TABS} />
      {step.kind === 'capture' && (
        <>
          <p>Toma una foto de una página de hasta 4 × 4 cartas y publícalas todas de una vez. Revisarás cada carta antes de publicar.</p>
          <Select label="¿Cómo está organizada la página?" value={`${grid.rows}x${grid.cols}`}
            onChange={(e) => { const [rows, cols] = e.target.value.split('x').map(Number); setGrid({ rows: rows!, cols: cols! }); }}
            options={GRID_PRESETS.map((g) => ({ value: `${g.rows}x${g.cols}`, label: g.label }))} />
          <CameraCapture key={attempt} grid={grid} onPhoto={(photo) => void scan(photo)} disabled={uploading} />
          {uploading && <p role="status">Subiendo y revisando la foto…</p>}
          {refusal && <ExplainabilityBanner focusOnMount decision={refusal}
            action={refusal.reasonCode === 'IndividualSellerProfileIncomplete' ? <Link className="button-link" to="/vender/perfil">Completar perfil</Link> : undefined} />}
          {failure && <Banner focusOnMount tone="refusal"><p>{failure}</p></Banner>}
          {(refusal || failure) && photoUrl && <Button onClick={restart}>Tomar otra foto</Button>}
        </>
      )}
      {step.kind === 'review' && photoUrl && (
        <Review grid={grid} photoUrl={photoUrl} drafts={drafts} setDrafts={setDrafts} decision={step.decision} individual={individual}
          onRetake={restart} onDone={(batch, pockets) => setStep({ kind: 'done', batch, pockets })} />
      )}
      {step.kind === 'done' && <Results batch={step.batch} pockets={step.pockets} onAgain={restart} />}
    </section>
  );
}

function Review({ grid, photoUrl, drafts, setDrafts, decision, individual, onRetake, onDone }: {
  grid: Grid; photoUrl: string; drafts: PocketDraft[]; setDrafts: (update: (d: PocketDraft[]) => PocketDraft[]) => void; decision: Decision;
  individual: boolean; onRetake: () => void; onDone: (batch: Batch, pockets: PocketDraft[]) => void;
}) {
  const [bulkCondition, setBulkCondition] = useState<Condition>('NM');
  const [bulkPrice, setBulkPrice] = useState('');
  const [openToTrade, setOpenToTrade] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const [picked, setPicked] = useState<Map<string, CatalogEntry>>(new Map());
  const publish = useAction('inventory.createBatch', { invalidates: ['inventory.mine'], success: (out) => out.decision.humanMessage, what: 'tus cartas' });

  const ids = useMemo(() => drafts.flatMap((d) => [...d.candidates.map((c) => c.catalogEntryId), ...(d.catalogEntryId ? [d.catalogEntryId] : [])]), [drafts]);
  const fetched = useCardEntries(ids);
  const entryOf = (id: string | null) => (id === null ? undefined : picked.get(id) ?? fetched.get(id));

  const update = (key: string, change: Partial<PocketDraft>) => setDrafts((ds) => ds.map((d) => (pocketKey(d) === key ? { ...d, ...change } : d)));
  const applyToAll = () => setDrafts((ds) => ds.map((d) => ({ ...d, condition: bulkCondition, ...(bulkPrice.trim() ? { price: bulkPrice } : {}) })));

  const included = drafts.filter((d) => d.include);
  const problems = included.map((d) => ({ d, problem: pocketProblem(d) })).filter((p): p is { d: PocketDraft; problem: string } => p.problem !== null);
  const ready = batchItems(drafts, { sealed: (id) => entryOf(id)?.kind === 'sealedProduct', openToTrade: individual && openToTrade });

  const submit = async () => {
    if (problems.length > 0) { setShowProblems(true); return; }
    if (ready.length === 0) return;
    const out = await publish.run({ items: ready.map((r) => r.item) });
    if (out) onDone(out, ready.map((r) => r.pocket));
  };

  return (
    <>
      <div className={page.split}>
        <div>
          <img src={photoUrl} alt="La foto de la página que tomaste" className={styles.photo} />
          <Button onClick={onRetake}>Tomar otra foto</Button>
        </div>
        <div>
          <ExplainabilityBanner decision={decision} />
          <div className={page.card}>
            <h2>Para toda la página</h2>
            <div className={styles.bulk}>
              <Select label="Estado" value={bulkCondition} onChange={(e) => setBulkCondition(e.target.value as Condition)}
                options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABEL[c] ?? c }))} />
              <TextField label="Precio por carta" hint="Entre $1.000 y $100.000.000" inputMode="numeric" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} />
              <Button onClick={applyToAll}>Aplicar a todas</Button>
            </div>
            {individual && <Checkbox label="Abiertas a intercambios" checked={openToTrade} onChange={(e) => setOpenToTrade(e.target.checked)} />}
            <p className={page.meta}>Se publican en tu punto de encuentro{individual ? ' del perfil' : ' de la tienda'}. Puedes cambiar cada carta abajo.</p>
          </div>
        </div>
      </div>

      {showProblems && <ErrorSummary items={problems.map(({ d, problem }) => ({ fieldId: `pocket-${pocketKey(d)}`, message: `${pocketName(d)}: ${problem}` }))} />}

      <ol className={styles.pockets} aria-label="Cartas de la página">
        {drafts.map((d) => (
          <Pocket key={pocketKey(d)} d={d} grid={grid} photoUrl={photoUrl} entryOf={entryOf} problem={showProblems ? pocketProblem(d) : null}
            onChange={(change) => update(pocketKey(d), change)}
            onPick={(entry) => { setPicked((m) => new Map(m).set(entry.catalogEntryId, entry)); update(pocketKey(d), { catalogEntryId: entry.catalogEntryId, pickedByHand: true, include: true }); }} />
        ))}
      </ol>

      {publish.refusal && <ExplainabilityBanner focusOnMount decision={publish.refusal}
        action={publish.refusal.reasonCode === 'IndividualSellerProfileIncomplete' ? <Link className="button-link" to="/vender/perfil">Completar perfil</Link> : undefined} />}
      {publish.failure && <Banner focusOnMount tone="refusal"><p>{publish.failure}</p></Banner>}
      <div className={styles.publishBar}>
        <span>{ready.length} de {included.length} cartas listas para publicar</span>
        <Button variant="primary" pending={publish.pending} pendingLabel="Publicando…" onClick={() => void submit()}>
          {ready.length === 1 ? 'Publicar 1 carta' : `Publicar ${ready.length} cartas`}
        </Button>
      </div>
    </>
  );
}

function Pocket({ d, grid, photoUrl, entryOf, problem, onChange, onPick }: {
  d: PocketDraft; grid: Grid; photoUrl: string; entryOf: (id: string | null) => CatalogEntry | undefined; problem: string | null;
  onChange: (change: Partial<PocketDraft>) => void; onPick: (entry: CatalogEntry) => void;
}) {
  const [choosing, setChoosing] = useState(false);
  const key = pocketKey(d);
  const name = pocketName(d);
  const chosen = entryOf(d.catalogEntryId);
  const sealed = chosen?.kind === 'sealedProduct';
  return (
    <li className={styles.pocket} data-included={d.include} data-problem={problem !== null}>
      <h3>{name}</h3>
      <div className={styles.crop} role="img" aria-label={`${name} de tu foto`} style={pocketStyle(photoUrl, grid, d)} />
      <Checkbox id={`pocket-${key}`} label="Publicar esta carta" checked={d.include} onChange={(e) => onChange({ include: e.target.checked })}
        error={problem ?? undefined} />
      {d.include && (
        <>
          {d.candidates.length > 0 && (
            <fieldset className={styles.candidates}>
              <legend>¿Cuál es?</legend>
              {d.candidates.map((c) => {
                const entry = entryOf(c.catalogEntryId);
                return (
                  <label key={c.catalogEntryId} className={styles.candidate}>
                    <input type="radio" name={`candidate-${key}`} checked={d.catalogEntryId === c.catalogEntryId}
                      onChange={() => onChange({ catalogEntryId: c.catalogEntryId, pickedByHand: false })} />
                    {entry ? `${entry.name} · ${setAndNumber(entry)}` : 'Cargando carta…'} <span className={page.meta}>({confidenceLabel(c.confidence)})</span>
                  </label>
                );
              })}
            </fieldset>
          )}
          {chosen ? (
            <p><CardArt src={chosen.imageUrl} alt={cardAlt(chosen)} size="sm" /> <strong>{chosen.name}</strong> · {setAndNumber(chosen)}</p>
          ) : (
            <p className={page.meta}>{d.candidates.length > 0 ? 'Elige una de las sugerencias o busca la carta.' : 'Busca qué carta es.'}</p>
          )}
          <Button onClick={() => setChoosing((v) => !v)} aria-expanded={choosing}>{choosing ? 'Cerrar búsqueda' : chosen ? 'Cambiar carta' : 'Buscar carta'}</Button>
          {choosing && <CardPicker label={`Carta de ${name.toLowerCase()}`} chosen={chosen ?? null} onPick={(entry) => { onPick(entry); setChoosing(false); }} />}
          <div className={styles.fields}>
            {!sealed && (
              <Select label="Estado" value={d.condition} onChange={(e) => onChange({ condition: e.target.value as Condition })}
                options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABEL[c] ?? c }))} />
            )}
            <TextField label="Precio" inputMode="numeric" value={d.price} onChange={(e) => onChange({ price: e.target.value })} />
            <TextField label="Unidades" type="number" min={1} max={999} value={d.quantity} onChange={(e) => onChange({ quantity: e.target.value })} />
          </div>
        </>
      )}
    </li>
  );
}

function Results({ batch, pockets, onAgain }: { batch: Batch; pockets: PocketDraft[]; onAgain: () => void }) {
  return (
    <>
      <ExplainabilityBanner focusOnMount decision={batch.decision} />
      <ol className={page.rowList} aria-label="Resultado de cada carta">
        {batch.results.map((r) => {
          const pocket = pockets[r.index];
          return (
            <li key={r.index} className={page.rowItem}>
              <span>{pocket ? pocketName(pocket) : `Carta ${r.index + 1}`}</span>
              {r.ok && r.listingId
                ? <Link to={`/publicacion/${r.listingId}`}>Ver publicación</Link>
                : r.decision && <ExplainabilityBanner decision={r.decision} />}
            </li>
          );
        })}
      </ol>
      <div className={page.actions}>
        <Button variant="primary" onClick={onAgain}>Escanear otra página</Button>
        <Link className="button-link" to="/vender/publicaciones">Ver mis publicaciones</Link>
      </div>
    </>
  );
}

