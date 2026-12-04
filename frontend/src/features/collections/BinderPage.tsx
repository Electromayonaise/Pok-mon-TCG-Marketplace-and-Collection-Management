// /coleccion/:id — 9.1 Binder (FRONTEND_PLAN.md §8; EXPERIENCE.md → Interaction Primitives). Pages of rows × cols
// pockets. Sorting by set, name, date or price, or a manual order. In manual mode a pocket is selected and moved
// with "Mover antes" / "Mover después" (or the arrow keys), each move narrated, then saved with collections.reorder.
// Each pocket is a list item named "Posición 5: Pikachu, 151 #025". A set filter shows the set's completion.
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useCardEntries } from '../../api/catalog';
import { useProcedure } from '../../api/query';
import { useUrlState } from '../../lib/url-state';
import { dia } from '../../lib/format';
import { EmptyState, StateIndicator } from '../../ui/patterns/basics';
import { CardArt } from '../../ui/patterns/CardArt';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Select } from '../../ui/primitives/controls';
import { useAnnouncer } from '../../ui/primitives/LiveRegion';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';
import binder from './binder.module.css';

const SORTS = [
  { value: 'manual', label: 'Mi orden' },
  { value: 'setNumber', label: 'Colección y número' },
  { value: 'name', label: 'Nombre' },
  { value: 'acquiredAt', label: 'Fecha en que la conseguí' },
  { value: 'acquiredPriceCop', label: 'Precio que pagué' },
] as const;
type Sort = (typeof SORTS)[number]['value'];

export default function BinderPage() {
  const { collectionId = '' } = useParams();
  const { get, set, page, setPage } = useUrlState();
  const sort = (SORTS.some((s) => s.value === get('orden')) ? get('orden') : 'manual') as Sort;
  const setId = get('set') || null;
  const { announce } = useAnnouncer();

  const list = useProcedure('collections.list', {});
  const view = useProcedure('collections.binder', { collectionId, sort: [sort], setId }, { placeholderData: (p) => p });
  const entries = useCardEntries((view.data?.entries ?? []).flatMap((e) => (e.catalogEntryId ? [e.catalogEntryId] : [])));
  // The server's order until the person moves a card; then their unsaved order, until it is saved.
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);
  const order = localOrder ?? (view.data?.entries.map((e) => e.entryId) ?? []);
  const dirty = localOrder !== null;
  const [selected, setSelected] = useState<string | null>(null);

  const reorder = useAction('collections.reorder', { invalidates: ['collections.binder'], success: 'Guardaste el orden de tu carpeta.', what: 'el orden' });
  const layout = useAction('collections.setLayout', { invalidates: ['collections.binder'], success: 'Cambiaste el tamaño de las páginas.', what: 'el tamaño de página' });
  const move = useAction('collections.moveEntry', { invalidates: ['collections.binder', 'collections.list'], success: 'Moviste la carta.', what: 'el movimiento' });
  const copy = useAction('collections.copyEntry', { invalidates: ['collections.list'], success: 'Copiaste la carta.', what: 'la copia' });
  const [target, setTarget] = useState('');

  const name = list.data?.collections.find((c) => c.collectionId === collectionId)?.name ?? 'Carpeta';
  const others = (list.data?.collections ?? []).filter((c) => c.collectionId !== collectionId);

  return (
    <QueryView query={view} what="tu carpeta" notAvailable={{ message: 'No encontramos esta colección en tu cuenta.', back: { to: '/coleccion', label: 'Volver a Mi colección' } }}>
      {(b) => {
        const byId = new Map(b.entries.map((e) => [e.entryId, e]));
        const ordered = (sort === 'manual' ? order : b.entries.map((e) => e.entryId)).map((id) => byId.get(id)).filter((e): e is NonNullable<typeof e> => Boolean(e));
        const perPage = b.rows * b.cols;
        const pages = Math.max(1, Math.ceil(ordered.length / perPage));
        const current = ordered.slice((page - 1) * perPage, page * perPage);
        const sets = new Map<string, string>();
        for (const e of b.entries) { const card = e.catalogEntryId ? entries.get(e.catalogEntryId) : undefined; if (card) sets.set(card.setId, card.setName ?? 'Colección'); }

        const shift = (entryId: string, by: -1 | 1) => {
          const i = order.indexOf(entryId);
          const j = i + by;
          if (i < 0 || j < 0 || j >= order.length) return;
          const next = [...order];
          [next[i], next[j]] = [next[j]!, next[i]!];
          setLocalOrder(next);
          announce(`${byId.get(entryId)?.title ?? 'Carta'} movida a la posición ${j + 1} de ${order.length}`);
        };

        return (
          <section>
            <PageHeading>{name}</PageHeading>
            <div className={styles.actions}>
              <Link className="button-link primary" to={`/coleccion/${collectionId}/agregar`}>Agregar carta</Link>
              <Link className="button-link" to={`/coleccion/${collectionId}/valor`}>Ver valor</Link>
            </div>
            <div className={styles.filterRow}>
              <Select label="Ordenar por" value={sort} onChange={(e) => set({ orden: e.target.value === 'manual' ? null : e.target.value })} options={SORTS} />
              <Select label="Colección del catálogo" value={setId ?? ''} onChange={(e) => set({ set: e.target.value || null })}
                options={[{ value: '', label: 'Todas' }, ...[...sets].map(([value, label]) => ({ value, label }))]} />
              <Select label="Tamaño de página" value={`${b.rows}x${b.cols}`}
                onChange={(e) => { const [rows, cols] = e.target.value.split('x').map(Number); void layout.run({ collectionId, rows: rows!, cols: cols! }); }}
                options={['2x2', '3x3', '3x4', '4x4', '5x5'].map((v) => ({ value: v, label: v.replace('x', ' × ') }))} />
            </div>
            {b.completion && (
              <p><StateIndicator state={b.completion.completionPercent === 100 ? 'confirmed' : 'pending'}>
                Tienes {b.completion.ownedDistinct} de {b.completion.cardEntryCount} cartas de esta colección{b.completion.completionPercent !== null ? ` (${b.completion.completionPercent} %)` : ''}
              </StateIndicator></p>
            )}
            {[reorder, layout, move, copy].map((a, i) => a.refusal ? <ExplainabilityBanner key={i} focusOnMount decision={a.refusal} /> : null)}
            {ordered.length === 0 ? (
              <EmptyState action={<Link className="button-link primary" to={`/coleccion/${collectionId}/agregar`}>Agregar carta</Link>}>Esta carpeta está vacía.</EmptyState>
            ) : (
              <ol className={binder.pockets} style={{ gridTemplateColumns: `repeat(${b.cols}, minmax(0, 1fr))` }} aria-label={`Página ${page} de ${pages}`} start={(page - 1) * perPage + 1}>
                {current.map((e, i) => {
                  const card = e.catalogEntryId ? entries.get(e.catalogEntryId) : undefined;
                  const position = (page - 1) * perPage + i + 1;
                  const label = `Posición ${position}: ${e.title}${card ? `, ${card.setName ?? ''} #${card.number}` : ''}${e.source === 'PlatformPurchase' ? ', comprada en TEZG' : ', agregada a mano'}`;
                  const isSelected = selected === e.entryId;
                  return (
                    <li key={e.entryId} aria-label={label} className={binder.pocket} data-selected={isSelected || undefined}>
                      <CardArt src={e.imageUrl ?? card?.imageUrl ?? null} alt={e.title} size="sm" />
                      <span className={binder.title}>{e.title}{e.qty > 1 ? ` ×${e.qty}` : ''}</span>
                      <span className={styles.meta}>{dia(`${e.acquiredAt}T12:00:00Z`)}</span>
                      {e.cardKind === 'catalog' && e.catalogEntryId && <Link to={`/c/${e.catalogEntryId}`} className={styles.meta}>Ver carta</Link>}
                      {e.cardKind === 'external' && e.externalUrl && <a href={e.externalUrl} target="_blank" rel="noopener noreferrer" className={styles.meta}>Abrir enlace</a>}
                      <Button variant="quiet" aria-pressed={isSelected} onClick={() => setSelected(isSelected ? null : e.entryId)}>{isSelected ? 'Seleccionada' : 'Seleccionar'}</Button>
                    </li>
                  );
                })}
              </ol>
            )}
            {selected && (
              <div className={styles.card} role="group" aria-label="Carta seleccionada">
                <p><strong>{byId.get(selected)?.title}</strong></p>
                {sort === 'manual' ? (
                  <div className={styles.actions} role="toolbar" aria-label="Mover la carta seleccionada"
                    onKeyDown={(ev) => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') shift(selected, -1); if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') shift(selected, 1); }}>
                    <Button onClick={() => shift(selected, -1)}>Mover antes</Button>
                    <Button onClick={() => shift(selected, 1)}>Mover después</Button>
                    {dirty && <Button variant="primary" pending={reorder.pending} onClick={async () => { if (await reorder.run({ collectionId, orderedEntryIds: order })) setLocalOrder(null); }}>Guardar orden</Button>}
                  </div>
                ) : <p className={styles.meta}>Para mover cartas a mano, ordena por «Mi orden».</p>}
                {others.length > 0 && (
                  <div className={styles.filterRow}>
                    <Select label="Otra colección" value={target} onChange={(ev) => setTarget(ev.target.value)}
                      options={[{ value: '', label: 'Elige una colección' }, ...others.map((c) => ({ value: c.collectionId, label: c.name }))]} />
                    {target && <Button pending={move.pending} onClick={async () => { if (await move.run({ entryId: selected, targetCollectionId: target })) setSelected(null); }}>Mover allí</Button>}
                    {target && <Button pending={copy.pending} onClick={() => void copy.run({ entryId: selected, targetCollectionId: target })}>Copiar allí</Button>}
                  </div>
                )}
              </div>
            )}
            <Pager hasPrevious={page > 1} hasNext={page < pages} onPrevious={() => setPage(page - 1)} onNext={() => setPage(page + 1)} status={`Página ${page} de ${pages}`} />
          </section>
        );
      }}
    </QueryView>
  );
}
