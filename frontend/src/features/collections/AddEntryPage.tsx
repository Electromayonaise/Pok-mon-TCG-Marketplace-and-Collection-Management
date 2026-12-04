// /coleccion/:id/agregar — 9.2 Add entry (FRONTEND_PLAN.md §8): find a card in the catalog and add it with quantity,
// date and what you paid; or add a card the catalog does not have, by an https link.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { cardAlt, setAndNumber, type CatalogEntry } from '../../api/catalog';
import { useProcedure } from '../../api/query';
import { CardArt } from '../../ui/patterns/CardArt';
import { ErrorSummary } from '../../ui/patterns/ErrorSummary';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { useAction } from '../../ui/patterns/useAction';
import { Banner } from '../../ui/patterns/Banner';
import { Button } from '../../ui/primitives/Button';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import listing from '../../ui/patterns/listing.module.css';
import styles from '../../ui/patterns/page.module.css';

/** Today in Bogotá, as the YYYY-MM-DD the backend expects. */
export function todayBogota(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function CatalogAdd({ collectionId }: { collectionId: string }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [chosen, setChosen] = useState<CatalogEntry | null>(null);
  const [qty, setQty] = useState('1');
  const [date, setDate] = useState(todayBogota());
  const [price, setPrice] = useState('');
  const results = useProcedure('catalog.browse', { filters: { nameQuery: submitted }, page: 1, pageSize: 12 }, { enabled: submitted.length > 0 });
  const add = useAction('collections.addEntry', { invalidates: ['collections.binder', 'collections.list'], success: (o) => `Agregaste ${chosen?.name ?? 'la carta'} a tu colección${o.createdGeneral ? ' «General»' : ''}.`, what: 'la carta' });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!chosen) return;
    const ok = await add.run({ collectionId, catalogEntryId: chosen.catalogEntryId, qty: Number(qty) || 1, acquiredAt: date, acquiredPriceCop: price ? Number(price.replace(/\D/g, '')) : null });
    if (ok) navigate(`/coleccion/${collectionId}`);
  };

  return (
    <div className={styles.card}>
      <h2>Desde el catálogo</h2>
      <form className={styles.filters} role="search" onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); }}>
        <TextField label="Buscar carta" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej.: Pikachu" />
        <Button type="submit">Buscar</Button>
      </form>
      {results.data && (
        <ul className={listing.grid} aria-label="Resultados">
          {results.data.entries.map((c) => (
            <li key={c.catalogEntryId} className={listing.tile}>
              <CardArt src={c.imageUrl} alt={cardAlt(c)} size="sm" />
              <span>{c.name}</span>
              <span className={styles.meta}>{setAndNumber(c)}</span>
              <Button aria-pressed={chosen?.catalogEntryId === c.catalogEntryId} onClick={() => setChosen(c)}>{chosen?.catalogEntryId === c.catalogEntryId ? 'Elegida' : 'Elegir'}</Button>
            </li>
          ))}
        </ul>
      )}
      {results.data?.entries.length === 0 && <p>No encontramos cartas con ese nombre. Puedes agregarla por enlace.</p>}
      {chosen && (
        <form onSubmit={save} aria-label={`Agregar ${chosen.name}`}>
          <h3>{chosen.name} · {setAndNumber(chosen)}</h3>
          <ErrorSummary items={add.issues.map((i) => ({ fieldId: `add-${i.field}`, message: i.issue }))} />
          <TextField id="add-qty" label="Cantidad" type="number" min={1} max={999} value={qty} onChange={(e) => setQty(e.target.value)} />
          <TextField id="add-acquiredAt" label="Fecha en que la conseguiste" type="date" value={date} max={todayBogota()} onChange={(e) => setDate(e.target.value)} />
          <TextField id="add-acquiredPriceCop" label="Lo que pagaste (opcional)" hint="En pesos, sin puntos" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
          {add.refusal && <ExplainabilityBanner focusOnMount decision={add.refusal} />}
          {add.failure && <Banner focusOnMount tone="refusal"><p>{add.failure}</p></Banner>}
          <Button type="submit" variant="primary" pending={add.pending}>Agregar a la colección</Button>
        </form>
      )}
    </div>
  );
}

function ExternalAdd({ collectionId }: { collectionId: string }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [qty, setQty] = useState('1');
  const [date, setDate] = useState(todayBogota());
  const add = useAction('collections.addExternal', { invalidates: ['collections.binder', 'collections.list'], success: 'Agregaste la carta por enlace.', what: 'la carta' });
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await add.run({ collectionId, url: url.trim(), title: title.trim(), imageUrl: imageUrl.trim() || null, qty: Number(qty) || 1, acquiredAt: date });
    if (ok) navigate(`/coleccion/${collectionId}`);
  };
  return (
    <form className={styles.card} onSubmit={save} aria-label="Agregar por enlace">
      <h2>Por enlace</h2>
      <p className={styles.meta}>Para promos o cartas que el catálogo aún no tiene. No se valoran en pesos.</p>
      <ErrorSummary items={add.issues.map((i) => ({ fieldId: `ext-${i.field}`, message: i.issue }))} />
      <TextField id="ext-url" label="Enlace de la carta" hint="Debe empezar por https://" type="url" value={url} onChange={(e) => setUrl(e.target.value)} error={add.issues.find((i) => i.field === 'url')?.issue} />
      <TextField id="ext-title" label="Nombre" hint="Hasta 120 caracteres" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextField id="ext-imageUrl" label="Enlace de la imagen (opcional)" type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
      <TextField id="ext-qty" label="Cantidad" type="number" min={1} max={999} value={qty} onChange={(e) => setQty(e.target.value)} />
      <TextField id="ext-acquiredAt" label="Fecha en que la conseguiste" type="date" value={date} max={todayBogota()} onChange={(e) => setDate(e.target.value)} />
      {add.refusal && <ExplainabilityBanner focusOnMount decision={add.refusal} />}
      <Button type="submit" variant="primary" pending={add.pending}>Agregar por enlace</Button>
    </form>
  );
}

export default function AddEntryPage() {
  const { collectionId = '' } = useParams();
  return (
    <section>
      <PageHeading>Agregar carta</PageHeading>
      <p><Link to={`/coleccion/${collectionId}`}>Volver a la carpeta</Link></p>
      <div className={styles.split}>
        <CatalogAdd collectionId={collectionId} />
        <ExternalAdd collectionId={collectionId} />
      </div>
    </section>
  );
}
