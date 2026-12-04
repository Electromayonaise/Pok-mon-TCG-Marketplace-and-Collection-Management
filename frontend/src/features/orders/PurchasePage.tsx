// /comprar/:listingId — 6.1 Purchase (FRONTEND_PLAN.md §8): choose the quantity, see the total, and reserve. A full
// page, never a modal (EXPERIENCE.md → Interaction Primitives). A refusal (sold out, a lost race, an unverified
// email) is a banner above the button; on success the order page shows how to pay, with the deadline as a time.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useProcedure } from '../../api/query';
import { useViewer } from '../../api/session';
import { cop } from '../../lib/format';
import { Banner } from '../../ui/patterns/Banner';
import { Facts, Price } from '../../ui/patterns/basics';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

export default function PurchasePage() {
  const { listingId = '' } = useParams();
  const navigate = useNavigate();
  const viewer = useViewer();
  const listing = useProcedure('inventory.get', { listingId });
  const [qty, setQty] = useState('1');
  const create = useAction('orders.create', { invalidates: ['orders.mine', 'inventory.get'], success: 'Reservaste tu compra. Ahora paga a la tienda.', what: 'tu compra' });

  return (
    <QueryView query={listing} what="esta publicación" notAvailable={{ message: 'Esta publicación ya no está disponible.', back: { to: '/cerca', label: 'Buscar otra publicación de esta carta' } }}>
      {(l) => {
        const n = Math.max(1, Math.min(l.availability, Number(qty) || 1));
        const submit = async (e: FormEvent) => {
          e.preventDefault();
          const order = await create.run({ listingId, qty: n });
          if (order) navigate(`/pedidos/${order.orderId}`, { replace: true });
        };
        return (
          <section className={styles.narrow}>
            <PageHeading>Comprar</PageHeading>
            <p><Link to={`/publicacion/${listingId}`}>{l.title}</Link></p>
            <Facts items={[{ label: 'Precio', value: <Price value={l.priceCop} /> }, { label: 'Disponibles', value: String(l.availability) }]} />
            {viewer.data && !viewer.data.emailVerified && (
              <Banner tone="notice"><p>Para comprar, primero confirma tu correo. Te enviamos un enlace a {viewer.data.email}.</p></Banner>
            )}
            <form className={styles.card} onSubmit={submit} aria-label="Reservar compra">
              <TextField label="Cantidad" type="number" min={1} max={l.availability} hint={`Entre 1 y ${l.availability}`} value={qty} onChange={(e) => setQty(e.target.value)} />
              <p>Total: <strong>{cop(l.priceCop * n)}</strong></p>
              <p className={styles.meta}>Al reservar, la tienda te aparta las unidades y tienes 48 horas para pagar por transferencia y subir tu comprobante.</p>
              {create.refusal && <ExplainabilityBanner focusOnMount decision={create.refusal}
                action={<Link className="button-link" to="/cerca">Buscar otra publicación de esta carta</Link>} />}
              {create.failure && <Banner focusOnMount tone="refusal"><p>{create.failure}</p></Banner>}
              <Button type="submit" variant="primary" pending={create.pending} pendingLabel="Reservando…">Reservar y pagar</Button>
            </form>
          </section>
        );
      }}
    </QueryView>
  );
}
