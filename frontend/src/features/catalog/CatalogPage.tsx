// /catalogo — 2.1 Catalog (FRONTEND_PLAN.md §8): browse every card and sealed product, filtered by name, kind and
// set, 24 to a page. The filters are in the URL. Set names come with the entries (decision log Impl-2 #45); a set
// facet whose name is not on this page is named from a one-entry read of that set.
import { useQueries } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { cardAlt, KIND_LABEL } from '../../api/catalog';
import { call } from '../../api/client';
import { procedureKey, useProcedure } from '../../api/query';
import { useUrlState } from '../../lib/url-state';
import { FxSegment } from '../../ui/fx/adapters';
import { EmptyState, Meta } from '../../ui/patterns/basics';
import { CardArt } from '../../ui/patterns/CardArt';
import { QueryView } from '../../ui/patterns/QueryView';
import listing from '../../ui/patterns/listing.module.css';
import { Button } from '../../ui/primitives/Button';
import { Select } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

const PAGE_SIZE = 24;

export default function CatalogPage() {
  const { get, set, page, setPage } = useUrlState();
  const nameQuery = get('q');
  const kind = get('tipo');
  const setId = get('coleccion');
  const [draft, setDraft] = useState(nameQuery);

  const filters = {
    ...(nameQuery ? { nameQuery } : {}),
    ...(kind === 'card' || kind === 'sealedProduct' ? { kind: kind as 'card' | 'sealedProduct' } : {}),
    ...(setId ? { setIds: [setId] } : {}),
  };
  const browse = useProcedure('catalog.browse', { filters, page, pageSize: PAGE_SIZE }, { placeholderData: (previous) => previous });

  const setFacet = browse.data?.facets.find((f) => f.name === 'setId')?.values ?? [];
  const known = new Map((browse.data?.entries ?? []).map((e) => [e.setId, e.setName ?? '']));
  const missing = setFacet.map((v) => v.value).filter((id) => !known.get(id));
  const named = useQueries({
    queries: missing.map((id) => ({
      queryKey: procedureKey('catalog.browse', { filters: { setIds: [id] }, page: 1, pageSize: 1 }),
      queryFn: ({ signal }: { signal: AbortSignal }) => call('catalog.browse', { filters: { setIds: [id] }, page: 1, pageSize: 1 }, { signal }),
      staleTime: 10 * 60_000,
    })),
  });
  named.forEach((q, i) => { const name = q.data?.entries[0]?.setName; if (name) known.set(missing[i]!, name); });

  const search = (event: FormEvent) => {
    event.preventDefault();
    set({ q: draft.trim() || null });
  };

  return (
    <section>
      <PageHeading>Catálogo</PageHeading>
      <form className={styles.filters} onSubmit={search} role="search" aria-label="Buscar en el catálogo">
        <TextField label="Nombre de la carta" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ej.: Charizard" />
        <Button type="submit" variant="primary">Buscar</Button>
      </form>
      <div className={styles.filterRow}>
        <FxSegment label="Tipo" value={kind || 'all'} onChange={(v) => set({ tipo: v === 'all' ? null : v })}
          options={[{ value: 'all', label: 'Todo' }, { value: 'card', label: 'Cartas' }, { value: 'sealedProduct', label: 'Sellados' }]} />
        <Select label="Colección" value={setId} onChange={(e) => set({ coleccion: e.target.value || null })}
          options={[{ value: '', label: 'Todas las colecciones' }, ...setFacet.map((v) => ({ value: v.value, label: `${known.get(v.value) || 'Colección'} (${v.count})` }))]} />
      </div>
      <QueryView query={browse} what="el catálogo">
        {(data) => (
          <>
            <Meta>{data.total === 1 ? '1 resultado' : `${data.total.toLocaleString('es-CO')} resultados`}{nameQuery ? ` para «${nameQuery}»` : ''}</Meta>
            {data.entries.length === 0 ? (
              <EmptyState action={<Button onClick={() => { setDraft(''); set({ q: null, tipo: null, coleccion: null }); }}>Quitar filtros</Button>}>
                Ninguna carta coincide con estos filtros.
              </EmptyState>
            ) : (
              <ul className={listing.grid} aria-label="Resultados del catálogo">
                {data.entries.map((e) => (
                  <li key={e.catalogEntryId} className={listing.tile}>
                    <CardArt src={e.imageUrl} alt={cardAlt(e)} size="sm" />
                    <Link to={`/c/${e.catalogEntryId}`}>{e.name}</Link>
                    <span className={styles.meta}>{e.setName} · #{e.number}{e.kind === 'sealedProduct' ? ` · ${KIND_LABEL.sealedProduct}` : ''}</span>
                  </li>
                ))}
              </ul>
            )}
            <Pager hasPrevious={page > 1} hasNext={page * PAGE_SIZE < data.total} onPrevious={() => setPage(page - 1)} onNext={() => setPage(page + 1)}
              status={`Página ${page} de ${Math.max(1, Math.ceil(data.total / PAGE_SIZE))}`} />
          </>
        )}
      </QueryView>
    </section>
  );
}
