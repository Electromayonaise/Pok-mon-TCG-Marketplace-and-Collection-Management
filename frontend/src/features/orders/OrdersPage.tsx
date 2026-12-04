// /actividad/pedidos — the buyer's orders, newest first, 25 to a page by cursor (FRONTEND_PLAN.md §8).
import { useState } from 'react';
import { Link } from 'react-router';
import { useProcedure } from '../../api/query';
import { fecha } from '../../lib/format';
import { ActivityNav } from '../../ui/patterns/ActivityNav';
import { EmptyState, Price, StateIndicator } from '../../ui/patterns/basics';
import { ORDER_STATUS } from '../../ui/patterns/OrderStatusRow';
import { QueryView } from '../../ui/patterns/QueryView';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

export default function OrdersPage() {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const cursor = cursors[cursors.length - 1] ?? null;
  const orders = useProcedure('orders.mine', { cursor }, { poll: true, placeholderData: (p) => p });
  return (
    <section>
      <PageHeading>Actividad</PageHeading>
      <ActivityNav />
      <QueryView query={orders} what="tus pedidos">
        {(data) => data.items.length === 0 ? (
          <EmptyState action={<Link className="button-link primary" to="/cerca">Buscar cartas para comprar</Link>}>Aún no has comprado nada en TEZG.</EmptyState>
        ) : (
          <>
            <ul className={styles.rowList} aria-label="Tus pedidos">
              {data.items.map((o) => (
                <li key={o.orderId} className={styles.rowItem}>
                  <div>
                    <h3><Link to={`/pedidos/${o.orderId}`}>{o.listingTitle}{o.qty > 1 ? ` ×${o.qty}` : ''}</Link></h3>
                    <StateIndicator state={ORDER_STATUS[o.status].cls}>{ORDER_STATUS[o.status].label}</StateIndicator>
                    {o.status === 'AwaitingPayment' && <p className={styles.meta}>Paga antes del {fecha(o.expiresAt)}</p>}
                  </div>
                  <Price value={o.totalCop} />
                </li>
              ))}
            </ul>
            <Pager hasPrevious={cursors.length > 1} hasNext={data.nextCursor !== null}
              onPrevious={() => setCursors((c) => c.slice(0, -1))} onNext={() => setCursors((c) => [...c, data.nextCursor])} />
          </>
        )}
      </QueryView>
    </section>
  );
}
