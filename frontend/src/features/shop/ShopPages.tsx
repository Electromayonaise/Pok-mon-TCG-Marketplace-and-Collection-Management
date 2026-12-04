// The shop desk (FRONTEND_PLAN.md §8 → Shop desk; EXPERIENCE.md → "Business D"): /tienda/estado — 5.2 Status;
// /tienda/pagos — payment instructions; /tienda/pedidos — 6.3 Order desk (and one sale); /tienda/saldo — 7.1 Balance
// and top-ups; /tienda/movimientos — 7.2 Ledger. The application pages address the shop as usted; its selling
// pages as tú (EXPERIENCE.md → Voice and Tone). Ledger amounts carry + and −, never colour alone.
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { call } from '../../api/client';
import { useProcedure } from '../../api/query';
import { cop, fecha } from '../../lib/format';
import { FxCountUp } from '../../ui/fx/adapters';
import { Banner } from '../../ui/patterns/Banner';
import { EmptyState, Facts, Price, StateIndicator, type StateClass } from '../../ui/patterns/basics';
import { DataTable } from '../../ui/patterns/DataTable';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { OrderStatusRow, ORDER_STATUS, ORDER_STATUS_BUSINESS } from '../../ui/patterns/OrderStatusRow';
import { QueryView } from '../../ui/patterns/QueryView';
import { UploadDropzone } from '../../ui/patterns/UploadDropzone';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Select } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

const MINUS = '−';

// ------------------------------------------------------------------ 5.2 status (usted)

export function ApplicationStatusPage() {
  const status = useProcedure('verification.myStatus', {});
  const [now] = useState(() => Date.now());
  return (
    <section className={styles.narrow}>
      <PageHeading>Estado de su solicitud</PageHeading>
      <QueryView query={status} what="el estado de su solicitud">
        {(s) => s.status === 'none' ? (
          <Banner tone="notice" action={<Link className="button-link primary" to="/tienda/solicitud">Solicitar verificación</Link>}><p>Aún no ha enviado una solicitud para vender como tienda.</p></Banner>
        ) : s.status === 'Pending' ? (
          <Banner tone="notice" title="Estamos revisando su tienda"><p>Ya puede publicar. Sus publicaciones se verán sin la insignia de verificación y aún no se podrán comprar. Los compradores pueden escribirle dentro de TEZG con un aviso de «tienda aún no verificada».</p></Banner>
        ) : s.status === 'Approved' ? (
          <Banner tone="done" title="Su tienda está verificada" action={<Link className="button-link primary" to="/tienda/saldo">Recargar saldo</Link>}><p>Sus publicaciones ya muestran la insignia de verificación. Recargue su saldo de comisión para empezar a vender.</p></Banner>
        ) : (
          <Banner tone="refusal" title="No pudimos verificar su tienda" action={!s.barred && (!s.reapplyNotBefore || Date.parse(s.reapplyNotBefore) <= now) ? <Link className="button-link primary" to="/tienda/solicitud">Volver a solicitar</Link> : undefined}>
            <ExplainabilityBanner decision={s.decision} />
            <p>{s.barred ? 'Esta decisión es definitiva para esta cuenta.' : s.reapplyNotBefore ? `Puede volver a solicitar desde el ${fecha(s.reapplyNotBefore)}.` : 'Puede volver a solicitar ahora.'}</p>
          </Banner>
        )}
      </QueryView>
    </section>
  );
}

// ------------------------------------------------------------------ payment instructions (usted)

export function PaymentInstructionsPage() {
  const [bank, setBank] = useState('');
  const [type, setType] = useState<'savings' | 'checking'>('savings');
  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const update = useAction('verification.updatePaymentInstructions', { success: 'Guardó sus datos de pago. Los pedidos nuevos los mostrarán.', what: 'sus datos de pago' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void update.run({ instructions: { bankName: bank.trim(), accountType: type, accountNumber: number.replace(/\D/g, ''), holderName: holder.trim(), qrUploadKey: null } });
  };
  return (
    <section className={styles.narrow}>
      <PageHeading>Datos de pago</PageHeading>
      <p>Los compradores verán estos datos para transferirle. Los pedidos ya creados conservan los datos que tenían.</p>
      <form className={styles.card} onSubmit={submit} aria-label="Datos de pago">
        <TextField label="Banco" value={bank} onChange={(e) => setBank(e.target.value)} />
        <Select label="Tipo de cuenta" value={type} onChange={(e) => setType(e.target.value as typeof type)} options={[{ value: 'savings', label: 'Ahorros' }, { value: 'checking', label: 'Corriente' }]} />
        <TextField label="Número de cuenta" hint="Solo dígitos, entre 6 y 20" inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} error={update.issues.find((i) => i.field.includes('accountNumber'))?.issue} />
        <TextField label="Titular" hint="Entre 2 y 80 caracteres" value={holder} onChange={(e) => setHolder(e.target.value)} />
        {update.refusal && <ExplainabilityBanner focusOnMount decision={update.refusal} />}
        {update.issues.length > 0 && <Banner tone="refusal"><p>{update.issues.map((i) => i.issue).join(' ')}</p></Banner>}
        <Button type="submit" variant="primary" pending={update.pending}>Guardar</Button>
      </form>
    </section>
  );
}

// ------------------------------------------------------------------ 6.3 order desk (tú)

export function OrderDeskPage() {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const sales = useProcedure('orders.sales', { cursor: cursors[cursors.length - 1] ?? null }, { poll: true, placeholderData: (p) => p });
  return (
    <section>
      <PageHeading>Pedidos</PageHeading>
      <p className={styles.meta}>Aparecen aquí cuando el comprador confirma que pagó. Se actualiza cada 30 segundos.</p>
      <QueryView query={sales} what="tus pedidos">
        {(data) => (
          <>
            <DataTable caption="Pedidos pagados" rowKey={(o) => o.orderId}
              empty={<EmptyState>Aún no tienes pedidos pagados.</EmptyState>}
              rows={data.items}
              columns={[
                { key: 'item', header: 'Publicación', cell: (o) => <Link to={`/tienda/pedidos/${o.orderId}`}>{o.listingTitle}{o.qty > 1 ? ` ×${o.qty}` : ''}</Link> },
                { key: 'status', header: 'Estado', cell: (o) => <StateIndicator state={ORDER_STATUS[o.status].cls}>{ORDER_STATUS_BUSINESS[o.status] ?? ORDER_STATUS[o.status].label}</StateIndicator> },
                { key: 'paid', header: 'Pagado', cell: (o) => (o.buyerPaidConfirmedAt ? fecha(o.buyerPaidConfirmedAt) : '—') },
                { key: 'total', header: 'Total', numeric: true, cell: (o) => cop(o.totalCop) },
              ]} />
            <Pager hasPrevious={cursors.length > 1} hasNext={data.nextCursor !== null} onPrevious={() => setCursors((c) => c.slice(0, -1))} onNext={() => setCursors((c) => [...c, data.nextCursor])} />
          </>
        )}
      </QueryView>
    </section>
  );
}

export function SalePage() {
  const { orderId = '' } = useParams();
  const order = useProcedure('orders.get', { orderId }, { poll: true });
  const confirm = useAction('orders.confirmPaymentReceived', { invalidates: ['orders.get', 'orders.sales', 'commission.myAccount'], success: 'Confirmaste que recibiste el pago.', what: 'tu confirmación' });
  const [viewing, setViewing] = useState(false);
  const comprobante = useProcedure('orders.comprobanteUrl', { orderId }, { enabled: viewing, staleTime: 0, gcTime: 0 });
  return (
    <QueryView query={order} what="el pedido" notAvailable={{ message: 'No encontramos este pedido en tu tienda.', back: { to: '/tienda/pedidos', label: 'Volver a Pedidos' } }}>
      {(o) => (
        <section className={styles.narrow}>
          <PageHeading>Pedido</PageHeading>
          <p>{o.listingTitle}{o.qty > 1 ? ` ×${o.qty}` : ''} · <Price value={o.totalCop} /></p>
          <OrderStatusRow order={o} />
          <ExplainabilityBanner decision={o.decision} />
          <div className={styles.card}>
            <h2>Comprobante del comprador</h2>
            {!viewing ? <Button onClick={() => setViewing(true)}>Ver comprobante</Button> : comprobante.data?.url ? (
              // A signed URL is never cached and regenerates on demand (FRONTEND_PLAN.md §10 → Security).
              <p><a href={comprobante.data.url} target="_blank" rel="noopener noreferrer">Abrir el comprobante</a> · vence a las {comprobante.data.expiresAt ? fecha(comprobante.data.expiresAt) : '—'} · <button type="button" className="button-link" onClick={() => void comprobante.refetch()}>Volver a abrir</button></p>
            ) : comprobante.isError ? <p>No pudimos abrir el comprobante. El almacenamiento de archivos puede no estar disponible en este entorno.</p> : <p>Cargando…</p>}
          </div>
          {o.status === 'Paid' && (
            <div className={styles.actions}>
              <Button variant="primary" pending={confirm.pending} onClick={() => void confirm.run({ orderId })}>Confirmar que recibí el pago</Button>
            </div>
          )}
          {confirm.refusal && <ExplainabilityBanner focusOnMount decision={confirm.refusal} />}
        </section>
      )}
    </QueryView>
  );
}

// ------------------------------------------------------------------ 7.1 balance and top-ups (tú)

const TOPUP: Record<string, { cls: StateClass; label: string }> = { Pending: { cls: 'pending', label: 'En revisión' }, Confirmed: { cls: 'confirmed', label: 'Confirmada' }, Rejected: { cls: 'error', label: 'Rechazada' } };

export function BalancePage() {
  const account = useProcedure('commission.myAccount', {});
  const topUps = useProcedure('commission.myTopUps', { cursor: null }, { poll: true });
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [uploadKey, setUploadKey] = useState<string | null>(null);
  const request = useAction('commission.requestTopUp', { invalidates: ['commission.myTopUps'], success: 'Enviaste tu recarga. Te avisamos aquí cuando la revisemos.', what: 'tu recarga' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!uploadKey) return;
    if (await request.run({ amountCop: Number(amount.replace(/\D/g, '')) || 0, transferReference: reference.trim(), uploadKey })) { setAmount(''); setReference(''); setUploadKey(null); }
  };
  return (
    <section>
      <PageHeading>Saldo de comisiones</PageHeading>
      <QueryView query={account} what="tu saldo">
        {(a) => a.account === null ? (
          <Banner tone="notice"><p>Tu cuenta de comisiones se abre cuando aprobamos tu tienda.</p></Banner>
        ) : (
          <>
            <p className={styles.card} style={{ fontSize: '2rem', fontWeight: 600 }}>
              <FxCountUp value={a.account.balanceCop} format={(n) => cop(n)} prefix={a.account.balanceCop < 0 ? `${MINUS}$` : '$'} />
            </p>
            <p><StateIndicator state={a.account.state === 'Funded' ? (a.account.lowBalance ? 'pending' : 'confirmed') : 'error'}>
              {a.account.state === 'Funded' ? (a.account.lowBalance ? 'Saldo bajo' : 'Con saldo') : `Sin saldo: tus publicaciones están pausadas${a.account.neededToResumeCop ? `. Recarga al menos ${cop(a.account.neededToResumeCop)} para reanudar` : ''}`}
            </StateIndicator></p>
            <p><Link to="/tienda/movimientos">Ver movimientos</Link></p>
          </>
        )}
      </QueryView>

      <h2>Recargar</h2>
      <form className={styles.card} onSubmit={submit} aria-label="Recargar saldo">
        <TextField label="Valor transferido" hint="Entre $20.000 y $10.000.000" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <TextField label="Referencia de la transferencia" hint="Entre 4 y 40 caracteres, como aparece en tu banco" value={reference} onChange={(e) => setReference(e.target.value)} />
        <UploadDropzone label="Comprobante de la transferencia" getTicket={() => call('commission.createTopUpProofUpload', {})} onUploaded={setUploadKey} />
        {request.refusal && <ExplainabilityBanner focusOnMount decision={request.refusal} />}
        {request.issues.length > 0 && <Banner tone="refusal"><p>{request.issues.map((i) => i.issue).join(' ')}</p></Banner>}
        {request.failure && <Banner focusOnMount tone="refusal"><p>{request.failure}</p></Banner>}
        {uploadKey ? <Button type="submit" variant="primary" pending={request.pending}>Enviar recarga</Button> : <p className={styles.meta}>Sube el comprobante para poder enviar la recarga.</p>}
      </form>

      <h2>Tus recargas</h2>
      <QueryView query={topUps} what="tus recargas">
        {(t) => (
          <DataTable caption="Recargas" rowKey={(r) => r.topUpRequestId} rows={t.rows} empty={<EmptyState>Aún no has enviado recargas.</EmptyState>}
            columns={[
              { key: 'when', header: 'Enviada', cell: (r) => fecha(r.submittedAt) },
              { key: 'ref', header: 'Referencia', cell: (r) => r.transferReference },
              { key: 'status', header: 'Estado', cell: (r) => <>{<StateIndicator state={TOPUP[r.status]!.cls}>{TOPUP[r.status]!.label}</StateIndicator>}{r.rejectionReason ? <p className={styles.meta}>{r.rejectionReason}</p> : null}</> },
              { key: 'amount', header: 'Valor', numeric: true, cell: (r) => cop(r.amountCop) },
            ]} />
        )}
      </QueryView>
    </section>
  );
}

// ------------------------------------------------------------------ 7.2 ledger (tú)

export function LedgerPage() {
  const account = useProcedure('commission.myAccount', {});
  return (
    <section>
      <PageHeading>Movimientos</PageHeading>
      <p><Link to="/tienda/saldo">Volver al saldo</Link></p>
      <QueryView query={account} what="tus movimientos">
        {(a) => (
          <>
            {a.account && <Facts items={[{ label: 'Saldo actual', value: cop(a.account.balanceCop) }]} />}
            <DataTable caption="Movimientos de comisiones" rowKey={(l) => String(l.seq)} rows={a.ledger} empty={<EmptyState>Aún no hay movimientos.</EmptyState>}
              columns={[
                { key: 'when', header: 'Fecha', cell: (l) => fecha(l.at) },
                { key: 'what', header: 'Movimiento', cell: (l) => l.kind === 'TopUp' ? 'Recarga confirmada' : <>Comisión de un pedido{l.orderId ? <> · <Link to={`/tienda/pedidos/${l.orderId}`}>ver pedido</Link></> : null}</> },
                { key: 'amount', header: 'Valor', numeric: true, cell: (l) => `${l.kind === 'TopUp' ? '+' : MINUS}${cop(l.amountCop)}` },
                { key: 'after', header: 'Saldo después', numeric: true, cell: (l) => cop(l.balanceAfter) },
              ]} />
          </>
        )}
      </QueryView>
    </section>
  );
}
