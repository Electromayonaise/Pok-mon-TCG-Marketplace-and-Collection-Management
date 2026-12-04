// /pedidos/:orderId — 6.2 Order detail (FRONTEND_PLAN.md §8), as the buyer sees it. Polled every 30 s while visible,
// since it shows the shop's actions. Awaiting payment: the bank details (copyable), the deadline as an absolute time,
// the comprobante upload, then "Ya pagué". Paid and confirmed: "Ya lo recibí". Cancel is confirmed once in a dialog.
// A shop opening one of its sales here is sent to the order desk.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { call } from '../../api/client';
import { useProcedure } from '../../api/query';
import { fecha } from '../../lib/format';
import { Banner } from '../../ui/patterns/Banner';
import { Facts, Price } from '../../ui/patterns/basics';
import { CopyButton } from '../../ui/patterns/CopyButton';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { OrderStatusRow } from '../../ui/patterns/OrderStatusRow';
import { QueryView } from '../../ui/patterns/QueryView';
import { UploadDropzone } from '../../ui/patterns/UploadDropzone';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { ConfirmDialog } from '../../ui/primitives/ConfirmDialog';
import { useAnnouncer } from '../../ui/primitives/LiveRegion';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

const ACCOUNT_TYPE = { savings: 'Ahorros', checking: 'Corriente' } as const;

// The backend words an order's status for whoever reads it ("El comprador confirmó…"). This page is only ever read by
// the buyer, so the status decisions that name the buyer are said to them, in tú. Other codes pass through unchanged.
const TO_BUYER: Record<string, string> = {
  OrderPaid: 'Confirmaste el pago; falta que la tienda confirme que lo recibió.',
  OrderPaymentConfirmed: 'La tienda confirmó que recibió el pago; falta que confirmes que recibiste el producto.',
  OrderCompleted: 'Confirmaste que recibiste el producto; el pedido está cerrado.',
  OrderCancelled: 'Cancelaste el pedido antes de pagarlo.',
};

export default function OrderPage() {
  const { orderId = '' } = useParams();
  const { announce } = useAnnouncer();
  const order = useProcedure('orders.get', { orderId }, { poll: true });
  const shop = useProcedure('reputation.profile', { userId: order.data?.businessId ?? '', page: 1 }, { enabled: Boolean(order.data?.businessId) });
  const [cancelling, setCancelling] = useState(false);
  const invalidates = ['orders.get', 'orders.mine'];
  const upload = useAction('orders.uploadComprobante', { invalidates, success: 'Subiste tu comprobante. Cuando hayas transferido, confirma tu pago.', what: 'tu comprobante' });
  const paid = useAction('orders.confirmPaid', { invalidates, success: 'Confirmaste tu pago. Le avisamos a la tienda.', what: 'tu confirmación de pago' });
  const received = useAction('orders.confirmItemReceived', { invalidates: [...invalidates, 'collections.prompts.list'], success: 'Confirmaste que recibiste tu pedido. ¡Disfrútalo!', what: 'tu confirmación' });
  const cancel = useAction('orders.cancel', { invalidates, success: 'Cancelaste el pedido.', what: 'la cancelación' });

  // A change that arrives by poll is announced politely ("Andrés confirmó que recibió tu pago").
  const lastStatus = useRef<string | null>(null);
  useEffect(() => {
    const status = order.data?.status;
    if (status && lastStatus.current && lastStatus.current !== status && status === 'PaymentConfirmed') {
      announce(`${shop.data?.seller.displayName ?? 'La tienda'} confirmó que recibió tu pago.`);
    }
    if (status) lastStatus.current = status;
  }, [order.data?.status, shop.data, announce]);

  return (
    <QueryView query={order} what="tu pedido" notAvailable={{ message: 'No encontramos este pedido en tu cuenta.', back: { to: '/actividad/pedidos', label: 'Volver a tus pedidos' } }}>
      {(o) => {
        if (o.role === 'business') return <Navigate replace to={`/tienda/pedidos/${o.orderId}`} />;
        const pi = o.paymentInstructions;
        const shopName = shop.data?.seller.displayName ?? 'la tienda';
        const banners = [upload, paid, received, cancel].map((a, i) => a.refusal ? <ExplainabilityBanner key={i} focusOnMount decision={a.refusal} /> : a.failure ? <Banner key={i} focusOnMount tone="refusal"><p>{a.failure}</p></Banner> : null);
        return (
          <section className={styles.narrow}>
            <PageHeading>Pedido</PageHeading>
            <p>{o.listingTitle}{o.qty > 1 ? ` ×${o.qty}` : ''} · <Price value={o.totalCop} /></p>
            {o.businessId && <p className={styles.meta}>Vendido por <Link to={`/perfil/${o.businessId}`}>{shopName}</Link></p>}
            <OrderStatusRow order={o} />
            <ExplainabilityBanner decision={{ ...o.decision, humanMessage: TO_BUYER[o.decision.reasonCode] ?? o.decision.humanMessage }} />
            {banners}

            {o.status === 'AwaitingPayment' && (
              <>
                <div className={styles.card}>
                  <h2>Cómo pagar</h2>
                  <p>Transfiere <strong><Price value={o.totalCop} suffix /></strong> a {shopName} antes del <strong>{fecha(o.expiresAt)}</strong>.</p>
                  {pi ? (
                    <>
                      <Facts items={[
                        { label: 'Banco', value: pi.bankName },
                        { label: 'Tipo de cuenta', value: ACCOUNT_TYPE[pi.accountType] },
                        { label: 'Número de cuenta', value: pi.accountNumber },
                        { label: 'Titular', value: pi.holderName },
                      ]} />
                      <CopyButton label="Copiar datos de pago" text={`${pi.bankName}\n${ACCOUNT_TYPE[pi.accountType]} ${pi.accountNumber}\n${pi.holderName}`} />
                    </>
                  ) : <p>Los datos de pago no están disponibles.</p>}
                </div>
                <div className={styles.card}>
                  <h2>Tu comprobante</h2>
                  {o.comprobanteUploadedAt && <p>Subiste tu comprobante el {fecha(o.comprobanteUploadedAt)}. Puedes reemplazarlo hasta que confirmes tu pago.</p>}
                  <UploadDropzone label={o.comprobanteUploadedAt ? 'Reemplazar comprobante' : 'Subir comprobante de la transferencia'}
                    getTicket={() => call('orders.createComprobanteUpload', { orderId })}
                    onUploaded={(uploadKey) => void upload.run({ orderId, uploadKey })} />
                  <div className={styles.actions}>
                    {o.comprobanteUploadedAt
                      ? <Button variant="primary" pending={paid.pending} onClick={() => void paid.run({ orderId })}>Ya pagué</Button>
                      : <p className={styles.meta}>Sube tu comprobante para poder confirmar tu pago.</p>}
                    <Button variant="destructive" onClick={() => setCancelling(true)}>Cancelar pedido</Button>
                  </div>
                </div>
              </>
            )}
            {o.status === 'PaymentConfirmed' && (
              <div className={styles.actions}>
                <Button variant="primary" pending={received.pending} onClick={() => void received.run({ orderId })}>Ya lo recibí</Button>
              </div>
            )}
            {o.status === 'Closed' && o.businessId && (
              <p><Link className="button-link" to={`/resenas/${o.businessId}`}>Reseñar a {shopName}</Link> <Link className="button-link" to="/actividad/sugerencias">Agregar a mi colección</Link></p>
            )}
            <ConfirmDialog open={cancelling} title="¿Cancelar este pedido?" confirmLabel="Cancelar pedido" cancelLabel="Volver" pending={cancel.pending}
              onCancel={() => setCancelling(false)}
              onConfirm={async () => { if (await cancel.run({ orderId })) setCancelling(false); }}>
              <p>Se cancelará tu pedido de {o.listingTitle} y la tienda dejará de apartarte las unidades. Si ya transferiste, escríbele a {shopName} antes de cancelar.</p>
            </ConfirmDialog>
          </section>
        );
      }}
    </QueryView>
  );
}
