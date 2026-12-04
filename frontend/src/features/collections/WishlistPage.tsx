// /coleccion/deseos — 9.3 Wishlist (FRONTEND_PLAN.md §8): the cards you want, the price you would pay, and the
// lowest listing available now. Removing one is a reversible toggle, so it needs no confirmation.
import { Link } from 'react-router';
import { cardAlt, setAndNumber, useCardEntries } from '../../api/catalog';
import { useProcedure } from '../../api/query';
import { EmptyState, Price, StateIndicator } from '../../ui/patterns/basics';
import { CardArt } from '../../ui/patterns/CardArt';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { TabNav } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';
import { COLLECTION_TABS } from './CollectionsPage';

export default function WishlistPage() {
  const list = useProcedure('collections.wishlist.list', {});
  const entries = useCardEntries((list.data?.rows ?? []).map((r) => r.catalogEntryId));
  const remove = useAction('collections.wishlist.remove', { invalidates: ['collections.wishlist.list'], success: 'Quitaste la carta de tu lista de deseos.', what: 'la lista de deseos' });
  return (
    <section>
      <PageHeading>Lista de deseos</PageHeading>
      <TabNav label="Mi colección" tabs={COLLECTION_TABS} />
      <QueryView query={list} what="tu lista de deseos">
        {(data) => data.rows.length === 0 ? (
          <EmptyState action={<Link className="button-link primary" to="/catalogo">Explorar el catálogo</Link>}>Tu lista de deseos está vacía. Agrega cartas desde su página en el catálogo.</EmptyState>
        ) : (
          <ul className={styles.rowList} aria-label="Cartas que quieres">
            {data.rows.map((r) => {
              const card = entries.get(r.catalogEntryId);
              const deal = r.maxPriceCop !== null && r.lowestPriceCop !== null && r.lowestPriceCop <= r.maxPriceCop;
              return (
                <li key={r.catalogEntryId} className={styles.rowItem}>
                  <CardArt src={card?.imageUrl ?? null} alt={card ? cardAlt(card) : 'Carta'} size="sm" />
                  <div style={{ flex: 1 }}>
                    <h3><Link to={`/c/${r.catalogEntryId}`}>{card?.name ?? 'Carta'}</Link></h3>
                    {card && <p className={styles.meta}>{setAndNumber(card)}</p>}
                    <p>{r.maxPriceCop !== null ? <>Pagarías hasta <Price value={r.maxPriceCop} size="sm" /></> : 'Sin precio máximo'}</p>
                    <p>
                      {r.availableCount > 0 && r.lowestPriceCop !== null ? (
                        <StateIndicator state={deal ? 'confirmed' : 'pending'}>
                          {r.availableCount === 1 ? '1 publicación' : `${r.availableCount} publicaciones`} desde <Price value={r.lowestPriceCop} size="sm" />{deal ? ' · dentro de tu precio' : ''}
                        </StateIndicator>
                      ) : <StateIndicator state="inert">Nadie la vende ahora</StateIndicator>}
                    </p>
                  </div>
                  <Button pending={remove.pending} onClick={() => void remove.run({ catalogEntryId: r.catalogEntryId })}>Quitar</Button>
                </li>
              );
            })}
          </ul>
        )}
      </QueryView>
    </section>
  );
}
