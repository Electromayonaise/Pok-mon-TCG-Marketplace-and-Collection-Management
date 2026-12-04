// /c/:catalogEntryId — 2.2 Card detail (FRONTEND_PLAN.md §8): the card, its reference price with provenance and
// trend over 7, 30 or 90 days, the listings that sell it, and the wishlist toggle for a signed-in viewer.
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { cardAlt, KIND_LABEL, setAndNumber } from '../../api/catalog';
import { call } from '../../api/client';
import { procedureKey, useProcedure } from '../../api/query';
import { useViewer } from '../../api/session';
import { cop, dia, usd } from '../../lib/format';
import { useUrlState } from '../../lib/url-state';
import { FxHeart, FxHolo, FxSegment } from '../../ui/fx/adapters';
import { EmptyState, Facts, Price, SectionHeader, StateIndicator, Trend } from '../../ui/patterns/basics';
import { Banner } from '../../ui/patterns/Banner';
import { CardArt } from '../../ui/patterns/CardArt';
import { ListingList } from '../../ui/patterns/ListingRow';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAnnouncer } from '../../ui/primitives/LiveRegion';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

const PERIODS = [{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }, { value: '90', label: '90 días' }];

function WishlistToggle({ catalogEntryId, name }: { catalogEntryId: string; name: string }) {
  const client = useQueryClient();
  const { announce } = useAnnouncer();
  const wishlist = useProcedure('collections.wishlist.list', {});
  const listed = Boolean(wishlist.data?.rows.some((r) => r.catalogEntryId === catalogEntryId));
  const toggle = async (next: boolean) => {
    // Optimistic: a reversible toggle (FRONTEND_PLAN.md §10 → Feedback); the server answer then refreshes the list.
    const key = procedureKey('collections.wishlist.list', {});
    const previous = client.getQueryData(key);
    client.setQueryData(key, (old: typeof wishlist.data) => old && {
      ...old, rows: next ? [...old.rows, { catalogEntryId, maxPriceCop: null, lowestPriceCop: null, availableCount: 0 }] : old.rows.filter((r) => r.catalogEntryId !== catalogEntryId),
    });
    try {
      if (next) await call('collections.wishlist.add', { catalogEntryId, maxPriceCop: null, note: null });
      else await call('collections.wishlist.remove', { catalogEntryId });
      announce(next ? `Agregaste ${name} a tu lista de deseos` : `Quitaste ${name} de tu lista de deseos`);
    } catch {
      client.setQueryData(key, previous);
      announce('No pudimos actualizar tu lista de deseos. Vuelve a intentarlo.', 'assertive');
    } finally {
      void client.invalidateQueries({ queryKey: ['collections.wishlist.list'] });
    }
  };
  if (!wishlist.data) return null;
  return <FxHeart pressed={listed} onToggle={(n) => void toggle(n)} label={listed ? 'En tu lista de deseos' : 'Agregar a lista de deseos'} />;
}

export default function CardDetailPage() {
  const { catalogEntryId = '' } = useParams();
  const { get, set } = useUrlState();
  const period = (Number(get('periodo', '30')) as 7 | 30 | 90) || 30;
  const viewer = useViewer();
  const detail = useProcedure('discovery.cardDetail', { catalogEntryId, area: null });
  const provenance = useProcedure('catalog.provenance', { catalogEntryIds: [catalogEntryId], period }, { enabled: Boolean(detail.data) });

  return (
    <QueryView query={detail} what="esta carta" notAvailable={{ message: 'No encontramos esta carta en el catálogo.', back: { to: '/catalogo', label: 'Volver al catálogo' } }}>
      {(d) => {
        const p = provenance.data?.items[0] ?? d.provenance;
        const last = p.lastTransactionReference;
        const art = <CardArt src={d.entry.imageUrl} alt={cardAlt(d.entry)} size="lg" />;
        return (
          <article className={styles.detail}>
            <div>{d.entry.imageUrl ? <FxHolo image={d.entry.imageUrl} alt={cardAlt(d.entry)} fallback={art} /> : art}</div>
            <div>
              <PageHeading>{d.entry.name}</PageHeading>
              <p className={styles.meta}>{setAndNumber(d.entry)} · {KIND_LABEL[d.entry.kind]}</p>
              {viewer.data && <WishlistToggle catalogEntryId={catalogEntryId} name={d.entry.name} />}

              <SectionHeader title="Precio de referencia" />
              {last ? (
                <>
                  <p><Price value={last.cop} size="lg" suffix={last.usdCents !== null} /></p>
                  {last.usdCents !== null && last.fxRateDate && <p className={styles.meta}>{usd(last.usdCents / 100, `${last.fxRateDate}T12:00:00Z`)}</p>}
                  <p className={styles.meta}>Fuente: {last.source} · {dia(last.observedAt)}</p>
                  {p.freshness === 'stale' && <Banner tone="notice"><p>Precio del {dia(last.observedAt)}: el feed no se actualiza desde entonces.</p></Banner>}
                </>
              ) : (
                <p>Aún no hay precio de referencia.</p>
              )}
              <FxSegment label="Período" value={String(period)} onChange={(v) => set({ periodo: v === '30' ? null : v }, { keepPage: true })} options={PERIODS} />
              <Facts items={[
                { label: `Tendencia ${period} días`, value: <Trend hundredths={p.trend.changePercentHundredths} /> },
                { label: 'Precio al inicio', value: p.trend.referencePriceAtStart ? cop(p.trend.referencePriceAtStart.cop) : 'Sin precio al inicio del período' },
                ...(d.listingPriceCop !== null ? [{ label: 'Publicación más barata', value: <Price value={d.listingPriceCop} size="sm" /> }] : []),
                ...(d.entry.artist ? [{ label: 'Ilustración', value: d.entry.artist }] : []),
              ]} />

              <SectionHeader title="Publicaciones" />
              {d.listings.length === 0 ? (
                <EmptyState>Nadie la está vendiendo ahora. Puedes agregarla a tu lista de deseos.</EmptyState>
              ) : (
                <>
                  <p><StateIndicator state="confirmed">{d.listings.length === 1 ? '1 publicación activa' : `${d.listings.length} publicaciones activas`}</StateIndicator></p>
                  <ListingList rows={d.listings} label={`Publicaciones de ${d.entry.name}`} />
                </>
              )}
              {d.excluded.unusableLocation > 0 && <p className={styles.meta}>{d.excluded.unusableLocation} publicaciones no aparecen porque no tienen una ubicación válida.</p>}
            </div>
          </article>
        );
      }}
    </QueryView>
  );
}
