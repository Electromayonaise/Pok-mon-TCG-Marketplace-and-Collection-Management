// Developer consoles (FRONTEND_PLAN.md §8 → Developer consoles), non-production builds only, under the pinned banner
// "Consola de desarrollo · datos de prueba". /dev/api calls any procedure of the contract as the signed-in user and
// renders the Decision above the raw JSON; /dev/<module> is the same explorer with that module's scenario templates;
// the order console adds the race simulator (N parallel orders.create); /dev/jobs runs the four job routes with a
// bearer pasted per session and held in memory only (JOBS_SECRET is never bundled or stored). The specs' actor
// switcher and virtual clock exist only in the backend's test harness, so the consoles act as you, on real time.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PROCEDURES, type ProcedureName } from '../../api/client';
import { asErrorBody, type Decision } from '../../api/errors';
import { Banner } from '../../ui/patterns/Banner';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { Button } from '../../ui/primitives/Button';
import { Select, Textarea } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

const ALL = Object.keys(PROCEDURES).sort() as ProcedureName[];

/** The eight module consoles of the spec, with a starting input per procedure (ids are placeholders to edit). */
export const CONSOLES: Record<string, { title: string; spec: string; templates: Partial<Record<ProcedureName, unknown>> }> = {
  identidad: { title: 'Identidad', spec: '1.1', templates: {
    'access.me': {}, 'access.completeIndividualProfile': { displayName: 'Valentina', contactPhone: '+573001234567', phoneSharingConsent: true, phoneSharingConsentVersion: 'phone-v1', defaultMeetingPoint: { lat: 4.711, lng: -74.0721, city: 'Bogotá' } },
    'access.traceCapabilities': { targetUserId: 'reemplaceconunid0000000000' },
  } },
  descubrimiento: { title: 'Descubrimiento', spec: '3.2', templates: {
    'discovery.search': { view: 'listings', area: { lat: 4.6533, lng: -74.0836, radiusKm: 25 }, page: 1, pageSize: 24 },
    'discovery.cardDetail': { catalogEntryId: 'reemplaceconunid0000000000', area: null }, 'catalog.browse': { filters: {}, page: 1, pageSize: 24 },
    'catalog.provenance': { catalogEntryIds: ['reemplaceconunid0000000000'], period: 30 },
  } },
  inventario: { title: 'Inventario', spec: '4.3', templates: {
    'inventory.create': { itemRef: 'reemplaceconunid0000000000', condition: 'NM', priceCop: 45000, quantity: 1, location: null, description: '', openToTrade: false },
    'inventory.createBundle': { title: 'Lote de prueba', priceCop: 9000, components: [], location: null, description: '' },
    'inventory.mine': { cursor: null }, 'inventory.get': { listingId: 'reemplaceconunid0000000000' }, 'inventory.restock': { listingId: 'reemplaceconunid0000000000', delta: 1 },
    'inventory.contact': { listingId: 'reemplaceconunid0000000000' },
  } },
  pedidos: { title: 'Pedidos', spec: '6.4', templates: {
    'orders.create': { listingId: 'reemplaceconunid0000000000', qty: 1 }, 'orders.mine': { cursor: null }, 'orders.sales': { cursor: null },
    'orders.get': { orderId: 'reemplaceconunid0000000000' }, 'orders.confirmPaid': { orderId: 'reemplaceconunid0000000000' }, 'orders.cancel': { orderId: 'reemplaceconunid0000000000' },
  } },
  comisiones: { title: 'Comisiones', spec: '7.5', templates: {
    'commission.myAccount': {}, 'commission.myTopUps': { cursor: null }, 'commission.admin.topUpQueue': { cursor: null }, 'commission.reconcile': { businessId: null }, 'commission.admin.rates': {},
  } },
  intercambios: { title: 'Intercambios', spec: '8.4', templates: {
    'trading.offer': { listingId: 'reemplaceconunid0000000000', terms: { offeredItems: [], cashCop: 20000, requestedQty: 1 } }, 'trading.mine': { side: 'any', cursor: null },
    'trading.get': { offerId: 'reemplaceconunid0000000000' }, 'trading.accept': { offerId: 'reemplaceconunid0000000000', expectedVersion: 0 },
  } },
  valoracion: { title: 'Valoración', spec: '10.3', templates: {
    'collections.list': {}, 'valuation.current': { collectionId: 'reemplaceconunid0000000000' }, 'valuation.trend': { collectionId: 'reemplaceconunid0000000000', period: 30 },
    'valuation.history': { collectionId: 'reemplaceconunid0000000000', days: 90 },
  } },
  mensajes: { title: 'Mensajes', spec: '12.3', templates: {
    'messaging.inbox': { cursor: null }, 'messaging.send': { target: { recipientId: 'reemplaceconunid0000000000' }, body: 'Hola', clientMessageId: 'dev-1' },
    'messaging.thread': { conversationId: 'reemplaceconunid0000000000', afterSeq: 0 },
  } },
};

interface Reply { status: number; ms: number; body: unknown }

async function invoke(name: ProcedureName, input: unknown): Promise<Reply> {
  const started = performance.now();
  const query = PROCEDURES[name].kind === 'query';
  const res = await fetch(query ? `/api/trpc/${name}?input=${encodeURIComponent(JSON.stringify(input))}` : `/api/trpc/${name}`,
    query ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
  return { status: res.status, ms: Math.round(performance.now() - started), body: await res.json().catch(() => null) };
}

function decisionOf(body: unknown): Decision | null {
  const error = asErrorBody((body as { error?: unknown } | null)?.error);
  if (error) return error.decision;
  const data = (body as { result?: { data?: { decision?: Decision } } } | null)?.result?.data;
  return data?.decision ?? null;
}

function Explorer({ names, templates }: { names: readonly ProcedureName[]; templates: Partial<Record<ProcedureName, unknown>> }) {
  const [name, setName] = useState<ProcedureName>(names[0]!);
  const [input, setInput] = useState(JSON.stringify(templates[names[0]!] ?? {}, null, 2));
  const [reply, setReply] = useState<Reply | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = (n: ProcedureName) => { setName(n); setInput(JSON.stringify(templates[n] ?? {}, null, 2)); setReply(null); };
  const run = async () => {
    let parsed: unknown;
    try { parsed = JSON.parse(input); setParseError(null); } catch (e) { setParseError(`JSON inválido: ${(e as Error).message}`); return; }
    setBusy(true);
    try { setReply(await invoke(name, parsed)); } catch { setReply({ status: 0, ms: 0, body: 'Sin conexión' }); } finally { setBusy(false); }
  };
  const decision = reply ? decisionOf(reply.body) : null;
  return (
    <div className={styles.split}>
      <div>
        <Select label="Procedimiento" value={name} onChange={(e) => pick(e.target.value as ProcedureName)}
          options={names.map((n) => ({ value: n, label: `${n} · ${PROCEDURES[n].kind === 'query' ? 'GET' : 'POST'} · ${PROCEDURES[n].access}` }))} />
        <Textarea label="Entrada (JSON)" rows={12} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} style={{ fontFamily: 'var(--font-code)' }} />
        {parseError && <Banner tone="refusal"><p>{parseError}</p></Banner>}
        <Button variant="primary" pending={busy} onClick={() => void run()}>Ejecutar</Button>
      </div>
      <div>
        {reply && (
          <>
            <p className={styles.meta}>HTTP {reply.status} · {reply.ms} ms</p>
            {decision && <ExplainabilityBanner decision={decision} surface="admin" />}
            <pre className={styles.copyBox} aria-label="Respuesta">{JSON.stringify(reply.body, null, 2)}</pre>
          </>
        )}
      </div>
    </div>
  );
}

export function DevIndexPage() {
  return (
    <section>
      <PageHeading>Consolas de desarrollo</PageHeading>
      <p>Actúan con su sesión, en tiempo real, contra el backend al que apunta el proxy. Los datos son de prueba.</p>
      <ul className={styles.rowList}>
        <li className={styles.rowItem}><Link to="/dev/api">Explorador de la API ({ALL.length} procedimientos)</Link></li>
        {Object.entries(CONSOLES).map(([slug, c]) => <li key={slug} className={styles.rowItem}><Link to={`/dev/${slug}`}>{c.title}</Link><span className={styles.meta}>Página {c.spec}</span></li>)}
        <li className={styles.rowItem}><Link to="/dev/tareas">Tareas programadas</Link></li>
        <li className={styles.rowItem}><Link to="/lab">Biblioteca de componentes</Link></li>
      </ul>
    </section>
  );
}

export function ApiExplorerPage() {
  return (
    <section>
      <PageHeading>Explorador de la API</PageHeading>
      <Explorer names={ALL} templates={Object.assign({}, ...Object.values(CONSOLES).map((c) => c.templates))} />
    </section>
  );
}

function RaceSimulator() {
  const [listingId, setListingId] = useState('');
  const [n, setN] = useState('5');
  const [results, setResults] = useState<Reply[] | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setResults(await Promise.all(Array.from({ length: Math.min(50, Number(n) || 1) }, () => invoke('orders.create', { listingId: listingId.trim(), qty: 1 })))); } finally { setBusy(false); }
  };
  const won = results?.filter((r) => r.status === 200).length ?? 0;
  return (
    <div className={styles.card}>
      <h2>Simulador de carreras</h2>
      <p className={styles.meta}>Dispara N pedidos a la vez sobre la misma publicación: solo tantos como unidades deben ganar.</p>
      <TextField label="Publicación" value={listingId} onChange={(e) => setListingId(e.target.value)} />
      <TextField label="Pedidos simultáneos" type="number" min={1} max={50} value={n} onChange={(e) => setN(e.target.value)} />
      <Button pending={busy} onClick={() => void run()}>Disparar</Button>
      {results && <p>Ganaron {won} de {results.length}. Códigos: {[...new Set(results.map((r) => (r.status === 200 ? '200' : `${r.status} ${asErrorBody((r.body as { error?: unknown })?.error)?.code ?? ''}`)))].join(' · ')}</p>}
    </div>
  );
}

export function ModuleConsolePage() {
  const { module = '' } = useParams();
  const consoleDef = CONSOLES[module];
  const names = useMemo(() => (consoleDef ? (Object.keys(consoleDef.templates) as ProcedureName[]) : []), [consoleDef]);
  if (!consoleDef) return <p>No existe esa consola. <Link to="/dev">Volver</Link></p>;
  return (
    <section>
      <PageHeading>{`Consola · ${consoleDef.title}`}</PageHeading>
      <p className={styles.meta}>Página {consoleDef.spec}. Reemplace los identificadores de ejemplo antes de ejecutar.</p>
      <Explorer names={names} templates={consoleDef.templates} />
      {module === 'pedidos' && <RaceSimulator />}
    </section>
  );
}

const JOBS = { 'trm-fetch': ['tick', 'daily-morning'], 'expiry-materialize': ['tick', 'daily-morning', 'daily-night'], 'commission-reconcile': ['daily-night'], 'outbox-sweep': ['tick', 'daily-morning', 'daily-night'] } as const;

export function JobsPage() {
  const [bearer, setBearer] = useState('');
  const [job, setJob] = useState<keyof typeof JOBS>('outbox-sweep');
  const [trigger, setTrigger] = useState('tick');
  const [reply, setReply] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const started = performance.now();
    try {
      const res = await fetch(`/api/jobs/${job}?trigger=${trigger}`, { method: 'POST', headers: { authorization: `Bearer ${bearer}` } });
      setReply({ status: res.status, ms: Math.round(performance.now() - started), body: await res.json().catch(() => null) });
    } finally { setBusy(false); }
  };
  return (
    <section className={styles.narrow}>
      <PageHeading>Tareas programadas</PageHeading>
      <Banner tone="notice"><p>El secreto de las tareas se guarda solo en esta pestaña, en memoria: al recargar se borra. Nunca lo pegue en un entorno compartido.</p></Banner>
      <TextField label="JOBS_SECRET" type="password" autoComplete="off" value={bearer} onChange={(e) => setBearer(e.target.value)} />
      <Select label="Tarea" value={job} onChange={(e) => { const j = e.target.value as keyof typeof JOBS; setJob(j); setTrigger(JOBS[j][0]); }} options={Object.keys(JOBS).map((j) => ({ value: j, label: j }))} />
      <Select label="Disparador" value={trigger} onChange={(e) => setTrigger(e.target.value)} options={JOBS[job].map((t) => ({ value: t, label: t }))} />
      <Button variant="primary" pending={busy} onClick={() => void run()}>Ejecutar tarea</Button>
      {reply && <><p className={styles.meta}>HTTP {reply.status} · {reply.ms} ms</p><pre className={styles.copyBox}>{JSON.stringify(reply.body, null, 2)}</pre></>}
    </section>
  );
}
