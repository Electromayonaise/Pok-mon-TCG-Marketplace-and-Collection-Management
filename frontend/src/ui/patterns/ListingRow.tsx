// {components.listing-card} with the distance-row explanation (DESIGN.md; microcopy §2.1): the card, the price, the
// seller kind, the distance and the server's own explanation line, and one link to the listing.
import { Link } from 'react-router';
import { cardAlt, setAndNumber, useCardEntries, type CatalogEntry } from '../../api/catalog';
import type { OutputOf } from '../../api/client';
import { distance } from '../../lib/format';
import { Tag } from '../primitives/controls';
import { Price, StateIndicator } from './basics';
import { CardArt } from './CardArt';
import styles from './listing.module.css';

export type SearchRow = OutputOf<'discovery.search'>['results'][number];

export function ListingRow({ row, entries, explain = true }: { row: SearchRow; entries: Map<string, CatalogEntry>; explain?: boolean }) {
  const cards = row.catalogEntryIds.map((id) => entries.get(id)).filter((e): e is CatalogEntry => Boolean(e));
  const first = cards[0];
  const title = cards.length > 1 ? `Lote de ${cards.length} cartas` : first?.name ?? 'Publicación';
  return (
    <li className={styles.row}>
      <CardArt src={first?.imageUrl ?? null} alt={first ? cardAlt(first) : title} size="sm" />
      <div className={styles.body}>
        <h3 className={styles.title}><Link to={`/publicacion/${row.listingId}`}>{title}</Link></h3>
        {first && cards.length === 1 && <p className={styles.meta}>{setAndNumber(first)}</p>}
        {cards.length > 1 && <p className={styles.meta}>{cards.map((c) => c.name).join(' · ')}</p>}
        <p className={styles.facts}>
          <Tag>{row.sellerKind === 'business' ? 'Tienda' : 'Vendedor individual'}</Tag>
          {row.verified && <Tag special>Tienda verificada</Tag>}
          {row.distanceKm !== null && <span>a {distance(row.distanceKm)}</span>}
        </p>
        <p className={styles.explanation}>
          <StateIndicator state={row.purchasable ? 'confirmed' : row.sellerKind === 'business' ? 'inert' : 'pending'}>
            {row.purchasable ? 'Se puede comprar en TEZG' : row.sellerKind === 'business' ? 'Aún no se puede comprar' : 'Se acuerda con el vendedor'}
          </StateIndicator>
        </p>
        {explain && <p className={styles.meta}>{row.explanation.humanMessage}</p>}
      </div>
      <div className={styles.price}><Price value={row.priceCop} /></div>
    </li>
  );
}

/** A list of search rows, resolving every card on the page in parallel. When every row carries the same explanation
 *  (the usual case: one ranking rule for the whole page), it is said once above the list instead of on every card. */
export function ListingList({ rows, label }: { rows: readonly SearchRow[]; label: string }) {
  const entries = useCardEntries(rows.flatMap((r) => r.catalogEntryIds));
  const first = rows[0]?.explanation.humanMessage;
  const shared = rows.length > 1 && rows.every((r) => r.explanation.humanMessage === first) ? first : null;
  return (
    <>
      {shared && <p className={styles.sharedExplanation}>{shared}</p>}
      <ul className={styles.list} aria-label={label}>
        {rows.map((row) => <ListingRow key={row.listingId} row={row} entries={entries} explain={!shared} />)}
      </ul>
    </>
  );
}
