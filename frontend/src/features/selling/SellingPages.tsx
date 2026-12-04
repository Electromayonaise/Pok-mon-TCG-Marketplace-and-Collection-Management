// Selling (FRONTEND_PLAN.md §8): /vender/perfil — 1.2 Seller profile step; /vender/nueva — 4.1 Create listing (a
// single or a bundle); /vender/publicaciones — 4.2 My listings (price, description, trades, stock, pause). An
// individual seller needs the profile step first; a business lists while its application is reviewed (unverified)
// and sells once approved and funded. Every refusal is the server's own explanation, above the button.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { cardAlt, CONDITION_LABEL, setAndNumber, type CatalogEntry } from '../../api/catalog';
import type { Decision } from '../../api/errors';
import { useProcedure } from '../../api/query';
import { useViewer } from '../../api/session';
import { FxCheck } from '../../ui/fx/adapters';
import { Banner } from '../../ui/patterns/Banner';
import { EmptyState, Price, StateIndicator, type StateClass } from '../../ui/patterns/basics';
import { CardArt } from '../../ui/patterns/CardArt';
import { ErrorSummary } from '../../ui/patterns/ErrorSummary';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Checkbox, Select, Textarea } from '../../ui/primitives/controls';
import { Pager, TabNav } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

const CITIES = [
  { value: 'Bogotá', lat: 4.6533, lng: -74.0836 }, { value: 'Medellín', lat: 6.2442, lng: -75.5812 }, { value: 'Cali', lat: 3.4516, lng: -76.532 },
  { value: 'Barranquilla', lat: 10.9685, lng: -74.7813 }, { value: 'Bucaramanga', lat: 7.1193, lng: -73.1227 }, { value: 'Cartagena', lat: 10.391, lng: -75.4794 },
];

export const SELL_TABS = [
  { to: '/vender/publicaciones', label: 'Mis publicaciones' },
  { to: '/vender/nueva', label: 'Nueva publicación' },
  { to: '/vender/escanear', label: 'Escanear cartas' },
];

export function SellerProfileStepPage() {
  const navigate = useNavigate();
  const viewer = useViewer();
  const [name, setName] = useState(viewer.data?.displayName ?? '');
  const [phone, setPhone] = useState('+573');
  const [city, setCity] = useState('Bogotá');
  const [consent, setConsent] = useState(false);
  const complete = useAction('access.completeIndividualProfile', { invalidates: ['auth'], success: 'Completaste tu perfil de vendedor.', what: 'tu perfil' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = CITIES.find((x) => x.value === city)!;
    if (!consent) return;
    const ok = await complete.run({ displayName: name.trim(), contactPhone: phone.trim(), phoneSharingConsent: true, phoneSharingConsentVersion: 'phone-v1', defaultMeetingPoint: { lat: c.lat, lng: c.lng, city: c.value } });
    if (ok) navigate('/vender/nueva');
  };
  return (
    <section className={styles.narrow}>
      <PageHeading>Tu perfil de vendedor</PageHeading>
      <p>Antes de publicar como persona, cuéntales a los compradores cómo te llamas, cómo contactarte y dónde se pueden encontrar. Toma un minuto.</p>
      <ErrorSummary items={complete.issues.map((i) => ({ fieldId: `profile-${i.field}`, message: i.issue }))} />
      <form className={styles.card} onSubmit={submit} aria-label="Perfil de vendedor">
        <TextField id="profile-displayName" label="Nombre visible" hint="Entre 2 y 40 caracteres" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField id="profile-contactPhone" label="Celular de contacto" hint="Formato +573XXXXXXXXX" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Select id="profile-city" label="Punto de encuentro habitual" value={city} onChange={(e) => setCity(e.target.value)} options={CITIES.map((c) => ({ value: c.value, label: c.value }))} />
        <Checkbox id="profile-consent" label="Acepto que TEZG muestre mi celular a quien quiera comprarme o intercambiar conmigo." checked={consent} onChange={(e) => setConsent(e.target.checked)}
          error={!consent && complete.issues.length > 0 ? 'Debes aceptar para vender como persona.' : undefined} />
        {complete.refusal && <ExplainabilityBanner focusOnMount decision={complete.refusal} />}
        <Button type="submit" variant="primary" pending={complete.pending}>Guardar perfil</Button>
      </form>
    </section>
  );
}

export function CardPicker({ label, onPick, chosen }: { label: string; onPick: (c: CatalogEntry) => void; chosen: CatalogEntry | null }) {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const results = useProcedure('catalog.browse', { filters: { nameQuery: submitted }, page: 1, pageSize: 8 }, { enabled: submitted.length > 0 });
  return (
    <div>
      <form className={styles.filters} role="search" onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); }}>
        <TextField label={label} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca por nombre" />
        <Button type="submit">Buscar</Button>
      </form>
      {chosen && <p>Elegida: <strong>{chosen.name}</strong> · {setAndNumber(chosen)}</p>}
      {results.data && (
        <ul className={styles.rowList} aria-label="Resultados">
          {results.data.entries.map((c) => (
            <li key={c.catalogEntryId} className={styles.rowItem}>
              <CardArt src={c.imageUrl} alt={cardAlt(c)} size="sm" />
              <span>{c.name} · {setAndNumber(c)}</span>
              <Button aria-pressed={chosen?.catalogEntryId === c.catalogEntryId} onClick={() => onPick(c)}>{chosen?.catalogEntryId === c.catalogEntryId ? 'Elegida' : 'Elegir'}</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SingleForm() {
  const navigate = useNavigate();
  const viewer = useViewer();
  const individual = viewer.data?.sellerKind === 'individual';
  const [card, setCard] = useState<CatalogEntry | null>(null);
  const [condition, setCondition] = useState('NM');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('1');
  const [description, setDescription] = useState('');
  const [trade, setTrade] = useState(false);
  const create = useAction('inventory.create', { invalidates: ['inventory.mine'], success: 'Publicaste tu carta.', what: 'tu publicación' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!card) return;
    const out = await create.run({ itemRef: card.catalogEntryId, condition: (card.kind === 'sealedProduct' ? 'Sealed' : condition) as 'NM', priceCop: Number(price.replace(/\D/g, '')) || 0, quantity: Number(qty) || 1, location: null, description: description.trim(), openToTrade: individual && trade });
    if (out) navigate('/vender/publicaciones');
  };
  return (
    <form className={styles.card} onSubmit={submit} aria-label="Publicar una carta">
      <CardPicker label="Carta o producto" chosen={card} onPick={setCard} />
      <ErrorSummary items={create.issues.map((i) => ({ fieldId: `sell-${i.field}`, message: i.issue }))} />
      {card?.kind !== 'sealedProduct' && (
        <Select id="sell-condition" label="Estado" value={condition} onChange={(e) => setCondition(e.target.value)} options={['NM', 'LP', 'MP', 'HP', 'DMG'].map((c) => ({ value: c, label: CONDITION_LABEL[c]! }))} />
      )}
      <TextField id="sell-priceCop" label="Precio" hint="Entre $1.000 y $100.000.000, sin decimales" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
      <TextField id="sell-quantity" label="Unidades" type="number" min={1} max={999} value={qty} onChange={(e) => setQty(e.target.value)} />
      <Textarea id="sell-description" label="Descripción (opcional)" maxLength={1000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      {individual && <Checkbox label="Abierta a intercambios" checked={trade} onChange={(e) => setTrade(e.target.checked)} />}
      <p className={styles.meta}>Se publica en tu punto de encuentro{individual ? ' del perfil' : ' de la tienda'}.</p>
      {create.refusal && <ExplainabilityBanner focusOnMount decision={create.refusal}
        action={create.refusal.reasonCode === 'IndividualSellerProfileIncomplete' ? <Link className="button-link" to="/vender/perfil">Completar perfil</Link> : undefined} />}
      {create.failure && <Banner focusOnMount tone="refusal"><p>{create.failure}</p></Banner>}
      <Button type="submit" variant="primary" pending={create.pending} pendingLabel="Publicando…">Publicar</Button>
    </form>
  );
}

function BundleForm() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [components, setComponents] = useState<{ card: CatalogEntry; condition: 'NM' | 'LP' | 'MP' | 'HP' | 'DMG'; perBundleQty: number; quantity: number; on: boolean }[]>([]);
  const create = useAction('inventory.createBundle', { invalidates: ['inventory.mine'], success: 'Publicaste tu lote.', what: 'tu lote' });
  const chosen = components.filter((c) => c.on);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const out = await create.run({
      title: title.trim(), priceCop: Number(price.replace(/\D/g, '')) || 0, location: null, description: description.trim(),
      components: chosen.map((c) => ({ itemRef: c.card.catalogEntryId, condition: c.condition, perBundleQty: c.perBundleQty, quantity: c.quantity })),
    });
    if (out) navigate('/vender/publicaciones');
  };
  return (
    <form className={styles.card} onSubmit={submit} aria-label="Publicar un lote">
      <TextField label="Nombre del lote" hint="Hasta 120 caracteres" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <CardPicker label="Agregar carta al lote" chosen={null} onPick={(card) => card.kind === 'card' && setComponents((cs) => cs.some((c) => c.card.catalogEntryId === card.catalogEntryId) ? cs : [...cs, { card, condition: 'NM', perBundleQty: 1, quantity: 1, on: true }])} />
      <fieldset style={{ border: 0, padding: 0 }}>
        <legend>Cartas del lote (al menos dos)</legend>
        {components.length === 0 && <p className={styles.meta}>Busca y agrega cartas; los productos sellados no pueden ir en un lote.</p>}
        <ul className={styles.rowList}>
          {components.map((c, i) => (
            <li key={c.card.catalogEntryId} className={styles.rowItem}>
              <FxCheck checked={c.on} label={`${c.card.name} · ${setAndNumber(c.card)}`} onChange={(on) => setComponents((cs) => cs.map((x, j) => (j === i ? { ...x, on } : x)))} />
              <Select label="Estado" value={c.condition} onChange={(e) => setComponents((cs) => cs.map((x, j) => (j === i ? { ...x, condition: e.target.value as typeof c.condition } : x)))}
                options={['NM', 'LP', 'MP', 'HP', 'DMG'].map((v) => ({ value: v, label: v }))} />
              <Select label="Por lote" value={String(c.perBundleQty)} onChange={(e) => setComponents((cs) => cs.map((x, j) => (j === i ? { ...x, perBundleQty: Number(e.target.value) } : x)))}
                options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} />
              <TextField label="Unidades en inventario" type="number" min={1} max={999} value={String(c.quantity)} onChange={(e) => setComponents((cs) => cs.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) || 1 } : x)))} />
            </li>
          ))}
        </ul>
      </fieldset>
      <TextField label="Precio del lote" hint="Entre $1.000 y $100.000.000" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
      <Textarea label="Descripción (opcional)" maxLength={1000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      <ErrorSummary items={create.issues.map((i) => ({ fieldId: `bundle-${i.field}`, message: i.issue }))} />
      {create.refusal && <ExplainabilityBanner focusOnMount decision={create.refusal} />}
      <Button type="submit" variant="primary" pending={create.pending}>Publicar lote</Button>
    </form>
  );
}

export function CreateListingPage() {
  const [kind, setKind] = useState<'single' | 'bundle'>('single');
  return (
    <section>
      <PageHeading>Nueva publicación</PageHeading>
      <TabNav label="Vender" tabs={SELL_TABS} />
      <Select label="¿Qué vas a publicar?" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}
        options={[{ value: 'single', label: 'Una carta o producto' }, { value: 'bundle', label: 'Un lote de varias cartas' }]} />
      {kind === 'single' ? <SingleForm /> : <BundleForm />}
    </section>
  );
}

const LISTING_STATE: Record<string, { cls: StateClass; label: string }> = {
  Active: { cls: 'confirmed', label: 'Activa' },
  Unverified: { cls: 'pending', label: 'Sin insignia de verificación · aún no se puede comprar' },
  Paused: { cls: 'inert', label: 'Pausada hasta que recargues tu saldo' },
  Hidden: { cls: 'inert', label: 'Oculta por moderación' },
  Withdrawn: { cls: 'inert', label: 'Retirada por la solicitud rechazada' },
  Deactivated: { cls: 'inert', label: 'Desactivada' },
};

type Mine = { listingId: string; title: string; priceCop: number; availability: number; openToTrade: boolean; state: string; version?: number; kind: 'single' | 'bundle'; decision: Decision };

function MyListing({ l, individual }: { l: Mine; individual: boolean }) {
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(String(l.priceCop));
  const [delta, setDelta] = useState('1');
  const inv = ['inventory.mine', 'inventory.get'];
  const update = useAction('inventory.update', { invalidates: inv, success: 'Guardaste los cambios.', what: 'los cambios' });
  const restock = useAction('inventory.restock', { invalidates: inv, success: 'Actualizaste las unidades.', what: 'las unidades' });
  const deactivate = useAction('inventory.deactivate', { invalidates: inv, success: 'Desactivaste la publicación.', what: 'el cambio' });
  const reactivate = useAction('inventory.reactivate', { invalidates: inv, success: 'Reactivaste la publicación.', what: 'el cambio' });
  const s = LISTING_STATE[l.state] ?? { cls: 'inert' as const, label: l.state };
  const actions = [update, restock, deactivate, reactivate];
  return (
    <li className={styles.rowItem}>
      <div>
        <h3><Link to={`/publicacion/${l.listingId}`}>{l.title}</Link></h3>
        <p><Price value={l.priceCop} size="sm" /> · {l.availability} disponibles{l.openToTrade ? ' · abierta a intercambios' : ''}</p>
        <StateIndicator state={l.availability === 0 && l.state === 'Active' ? 'inert' : s.cls}>{l.availability === 0 && l.state === 'Active' ? 'Agotada' : s.label}</StateIndicator>
      </div>
      <div className={styles.actions}>
        <Button onClick={() => setEditing((v) => !v)}>{editing ? 'Cerrar' : 'Editar'}</Button>
        {l.state === 'Deactivated'
          ? <Button pending={reactivate.pending} onClick={() => void reactivate.run({ listingId: l.listingId })}>Reactivar</Button>
          : <Button pending={deactivate.pending} onClick={() => void deactivate.run({ listingId: l.listingId })}>Desactivar</Button>}
      </div>
      {editing && (
        <div className={styles.card} style={{ width: '100%' }}>
          <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); if (l.version !== undefined) void update.run({ listingId: l.listingId, expectedVersion: l.version, changes: { priceCop: Number(price.replace(/\D/g, '')) || 0 } }); }}>
            <TextField label="Precio" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
            <Button type="submit" pending={update.pending}>Guardar precio</Button>
          </form>
          {individual && l.kind === 'single' && l.version !== undefined && (
            <Button onClick={() => void update.run({ listingId: l.listingId, expectedVersion: l.version!, changes: { openToTrade: !l.openToTrade } })}>
              {l.openToTrade ? 'Cerrar a intercambios' : 'Abrir a intercambios'}
            </Button>
          )}
          <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); void restock.run({ listingId: l.listingId, delta: Number(delta) || 0 }); }}>
            <TextField label="Sumar o restar unidades" hint="Ej.: 2 para sumar, -1 para restar" inputMode="numeric" value={delta} onChange={(e) => setDelta(e.target.value)} />
            <Button type="submit" pending={restock.pending}>Actualizar unidades</Button>
          </form>
        </div>
      )}
      {actions.map((a, i) => a.refusal ? <ExplainabilityBanner key={i} focusOnMount decision={a.refusal} /> : null)}
      {l.state !== 'Active' && <ExplainabilityBanner decision={l.decision} />}
    </li>
  );
}

export function MyListingsPage() {
  const viewer = useViewer();
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const mine = useProcedure('inventory.mine', { cursor: cursors[cursors.length - 1] ?? null }, { placeholderData: (p) => p });
  return (
    <section>
      <PageHeading>Mis publicaciones</PageHeading>
      <TabNav label="Vender" tabs={SELL_TABS} />
      <QueryView query={mine} what="tus publicaciones">
        {(data) => data.items.length === 0 ? (
          <EmptyState action={<Link className="button-link primary" to="/vender/nueva">Publicar una carta</Link>}>Aún no tienes publicaciones.</EmptyState>
        ) : (
          <>
            <ul className={styles.rowList} aria-label="Tus publicaciones">
              {data.items.map((l) => <MyListing key={l.listingId} l={l} individual={viewer.data?.sellerKind === 'individual'} />)}
            </ul>
            <Pager hasPrevious={cursors.length > 1} hasNext={data.nextCursor !== null} onPrevious={() => setCursors((c) => c.slice(0, -1))} onNext={() => setCursors((c) => [...c, data.nextCursor])} />
          </>
        )}
      </QueryView>
    </section>
  );
}
