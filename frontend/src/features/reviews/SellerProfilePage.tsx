// /perfil/:userId — 11.2 Seller profile (FRONTEND_PLAN.md §8): the public rating and reviews of a seller, without
// hidden reviews, 10 to a page, and "Escribir una reseña" for a signed-in visitor. A business shows the verified
// seal (CircularText, in mint).
import { Link, useParams } from 'react-router';
import { useProcedure } from '../../api/query';
import { useViewer } from '../../api/session';
import { useUrlState } from '../../lib/url-state';
import { FxSeal } from '../../ui/fx/adapters';
import { EmptyState } from '../../ui/patterns/basics';
import { QueryView } from '../../ui/patterns/QueryView';
import { RatingSummary, ReviewCard } from '../../ui/patterns/Rating';
import { Tag } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

export default function SellerProfilePage() {
  const { userId = '' } = useParams();
  const { page, setPage } = useUrlState();
  const viewer = useViewer();
  const profile = useProcedure('reputation.profile', { userId, page }, { placeholderData: (previous) => previous });
  return (
    <QueryView query={profile} what="este perfil" notAvailable={{ message: 'No encontramos este vendedor.' }}>
      {(p) => (
        <section className={styles.narrow}>
          <div className={styles.actions}>
            {p.seller.kind === 'business' && <FxSeal text="TIENDA*EN*TEZG*" label="Tienda en TEZG" />}
            <div>
              <PageHeading>{p.seller.displayName ?? 'Vendedor'}</PageHeading>
              <Tag>{p.seller.kind === 'business' ? 'Tienda' : 'Vendedor individual'}</Tag>
            </div>
          </div>
          <RatingSummary averageTenths={p.aggregate.averageTenths} count={p.aggregate.count} />
          {viewer.data && viewer.data.userId !== userId && <p><Link className="button-link" to={`/resenas/${userId}`}>Escribir una reseña</Link></p>}
          <h2>Reseñas</h2>
          {p.reviews.length === 0 ? <EmptyState>Todavía no hay reseñas visibles.</EmptyState> : p.reviews.map((r) => <ReviewCard key={r.reviewId} {...r} />)}
          <Pager hasPrevious={page > 1} hasNext={p.hasMore} onPrevious={() => setPage(page - 1)} onNext={() => setPage(page + 1)} status={`Página ${page}`} />
        </section>
      )}
    </QueryView>
  );
}
