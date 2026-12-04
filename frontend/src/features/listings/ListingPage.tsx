// /publicacion/:listingId — listing detail (FRONTEND_PLAN.md §8): what is for sale, its price and availability, the
// seller, and the one next step the listing allows: buy from a shop, contact an individual seller, or offer a trade.
import { Link, useParams } from 'react-router';
import { cardAlt, useCardEntry } from '../../api/catalog';
import { useProcedure } from '../../api/query';
import { CardArt } from '../../ui/patterns/CardArt';
import { useViewer } from '../../api/session';
import { Facts, Price, StateIndicator, type StateClass } from '../../ui/patterns/basics';
import { Banner } from '../../ui/patterns/Banner';
import { QueryView } from '../../ui/patterns/QueryView';
import { RatingSummary } from '../../ui/patterns/Rating';
import { Tag } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

const STATE: Record<string, { cls: StateClass; label: string }> = {
  Active: { cls: 'confirmed', label: 'Activa' },
  Unverified: { cls: 'pending', label: 'Tienda sin verificar · aún no se puede comprar' },
  Paused: { cls: 'inert', label: 'Pausada: la tienda está recargando su saldo' },
  Hidden: { cls: 'inert', label: 'Oculta por moderación' },
  Withdrawn: { cls: 'inert', label: 'Retirada' },
  Deactivated: { cls: 'inert', label: 'Desactivada por quien la publicó' },
};

function SellerBlock({ sellerId }: { sellerId: string }) {
  const profile = useProcedure('reputation.profile', { userId: sellerId, page: 1 });
  if (!profile.data) return null;
  const { seller, aggregate } = profile.data;
  return (
    <div className={styles.card}>
      <h2>Vendedor</h2>
      <p><Link to={`/perfil/${sellerId}`}>{seller.displayName ?? 'Vendedor'}</Link> <Tag>{seller.kind === 'business' ? 'Tienda' : 'Vendedor individual'}</Tag></p>
      <RatingSummary averageTenths={aggregate.averageTenths} count={aggregate.count} />
    </div>
  );
}

export default function ListingPage() {
  const { listingId = '' } = useParams();
  const viewer = useViewer();
  const listing = useProcedure('inventory.get', { listingId });
  return (
    <QueryView query={listing} what="esta publicación" notAvailable={{ message: 'Esta publicación ya no está disponible.', back: { to: '/cerca', label: 'Buscar otras publicaciones' } }}>
      {(l) => {
        const state = STATE[l.state] ?? { cls: 'inert' as const, label: l.state };
        const own = viewer.data?.userId === l.sellerId;
        const live = l.state === 'Active' && l.availability > 0;
        return (
          <article className={styles.narrow}>
            <ListingCard catalogEntryId={l.catalogEntryId ?? null} />
            <PageHeading>{l.title}</PageHeading>
            <p><Price value={l.priceCop} size="lg" /></p>
            <p><StateIndicator state={l.availability > 0 ? state.cls : 'inert'}>{l.availability > 0 ? state.label : 'Agotada'}</StateIndicator></p>
            <Facts items={[
              { label: 'Tipo', value: l.kind === 'bundle' ? 'Lote' : 'Carta o producto' },
              { label: 'Disponibles', value: String(l.availability) },
              ...(l.openToTrade ? [{ label: 'Intercambios', value: <Tag special>Abierta a intercambios</Tag> }] : []),
            ]} />
            {own ? (
              <Banner tone="notice"><p>Esta es tu publicación. <Link to="/vender/publicaciones">Gestiónala desde Mis publicaciones</Link>.</p></Banner>
            ) : live ? (
              <ListingActions listingId={listingId} sellerId={l.sellerId} openToTrade={l.openToTrade} />
            ) : null}
            <SellerBlock sellerId={l.sellerId} />
          </article>
        );
      }}
    </QueryView>
  );
}

function ListingActions({ listingId, sellerId, openToTrade }: { listingId: string; sellerId: string; openToTrade: boolean }) {
  const profile = useProcedure('reputation.profile', { userId: sellerId, page: 1 });
  const business = profile.data?.seller.kind === 'business';
  if (!profile.data) return null;
  return (
    <div className={styles.actions}>
      {business ? (
        <>
          <Link className="button-link primary" to={`/comprar/${listingId}`}>Comprar</Link>
          <Link className="button-link" to={`/mensajes/nueva/${sellerId}`}>Escribir a la tienda</Link>
        </>
      ) : (
        <>
          <Link className="button-link primary" to={`/contactar/${listingId}`}>Contactar al vendedor</Link>
          {openToTrade && <Link className="button-link" to={`/ofertar/${listingId}`}>Ofrecer un intercambio</Link>}
        </>
      )}
    </div>
  );
}

function ListingCard({ catalogEntryId }: { catalogEntryId: string | null }) {
  const card = useCardEntry(catalogEntryId);
  if (!card.data) return null;
  return (
    <p><Link to={`/c/${card.data.entry.catalogEntryId}`}><CardArt src={card.data.entry.imageUrl} alt={cardAlt(card.data.entry)} size="md" /></Link></p>
  );
}
