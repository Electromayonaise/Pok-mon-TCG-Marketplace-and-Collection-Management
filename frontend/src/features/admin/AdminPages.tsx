// The admin panel (FRONTEND_PLAN.md §8 → Admin; EXPERIENCE.md → "D — the admin panel"), in usted. Nine areas:
// 5.3 review queue, 7.3 top-ups, 11.3 moderation, 2.3 feed console, failed deliveries, 7.2/7.4 commissions, 1.3 account
// inspector, 11.4/5.4 audit, 5.5 policies. Banners here add reason codes and rule ids. Destructive decisions open a
// native dialog that restates the target and the consequence. Queues poll every 30 s. A lost race re-renders the
// current state with the other admin's decision.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { call, type OutputOf } from '../../api/client';
import { useProcedure } from '../../api/query';
import { cop, fecha } from '../../lib/format';
import { Banner } from '../../ui/patterns/Banner';
import { EmptyState, Facts, StateIndicator } from '../../ui/patterns/basics';
import { DataTable } from '../../ui/patterns/DataTable';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction, type ActionState } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { ConfirmDialog } from '../../ui/primitives/ConfirmDialog';
import { Checkbox, Select, Textarea } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

// Backend enums are English codes; these are the words a person reads.
const APPLICATION_STATUS: Record<string, string> = { Pending: 'Pendiente', Approved: 'Aprobada', Rejected: 'Rechazada' };
const INGEST_STATUS: Record<string, string> = { Running: 'En curso', Completed: 'Completada', Failed: 'Falló' };
const ORDER_STATUS_ADMIN: Record<string, string> = {
  AwaitingPayment: 'Esperando pago', Paid: 'Pagado', PaymentConfirmed: 'Pago confirmado', Closed: 'Cerrado', Cancelled: 'Cancelado', Expired: 'Vencido',
};

function Outcome({ a }: { a: ActionState }) {
  if (a.refusal) return <ExplainabilityBanner focusOnMount decision={a.refusal} surface="admin" />;
  if (a.failure) return <Banner focusOnMount tone="refusal"><p>{a.failure}</p></Banner>;
  if (a.issues.length) return <Banner tone="refusal"><p>{a.issues.map((i) => `${i.field}: ${i.issue}`).join(' · ')}</p></Banner>;
  return null;
}

function useCursorPages() {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  return {
    cursor: cursors[cursors.length - 1] ?? null,
    pager: (next: string | null) => <Pager hasPrevious={cursors.length > 1} hasNext={next !== null} onPrevious={() => setCursors((c) => c.slice(0, -1))} onNext={() => setCursors((c) => [...c, next])} />,
    reset: () => setCursors([null]),
  };
}

// ------------------------------------------------------------------ 5.3 review queue

export function ReviewQueuePage() {
  const { cursor, pager } = useCursorPages();
  const queue = useProcedure('verification.queue', { cursor }, { poll: true, placeholderData: (p) => p });
  return (
    <section>
      <PageHeading>Solicitudes de tiendas</PageHeading>
      <QueryView query={queue} what="la cola de solicitudes">
        {(q) => (
          <>
            <DataTable caption="Solicitudes pendientes, la más antigua primero" rowKey={(r) => r.applicationId} rows={q.items}
              empty={<EmptyState>No hay solicitudes pendientes.</EmptyState>}
              columns={[
                { key: 'name', header: 'Tienda', cell: (r) => <Link to={`/admin/solicitudes/${r.applicationId}`}>{r.businessName}</Link> },
                { key: 'city', header: 'Ciudad', cell: (r) => r.city },
                { key: 'at', header: 'Enviada', cell: (r) => fecha(r.submittedAt) },
              ]} />
            {pager(q.nextCursor)}
          </>
        )}
      </QueryView>
    </section>
  );
}

export function ApplicationReviewPage() {
  const { applicationId = '' } = useParams();
  // The legal-identity read is audited (AD-VER-2), so it is a command, run once per visit.
  const review = useAction('verification.getApplicationForReview', { what: 'la solicitud' });
  const [app, setApp] = useState<OutputOf<'verification.getApplicationForReview'> | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void review.run({ applicationId }).then(setApp);
  }, [review, applicationId]);
  const reasons = useProcedure('verification.reasons.list', {});
  const approve = useAction('verification.approve', { invalidates: ['verification.queue'], success: 'Aprobó la solicitud.', what: 'la aprobación' });
  const reject = useAction('verification.reject', { invalidates: ['verification.queue'], success: 'Rechazó la solicitud.', what: 'el rechazo' });
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const active = (reasons.data?.reasons ?? []).filter((r) => r.active);

  return (
    <section className={styles.narrow}>
      <PageHeading>Revisar solicitud</PageHeading>
      <p><Link to="/admin/solicitudes">Volver a Solicitudes</Link></p>
      <Outcome a={review} />
      {app && (
        <>
          <Facts items={[
            { label: 'Tienda', value: app.businessName },
            { label: 'Ciudad', value: app.city },
            { label: 'Enlace', value: <a href={app.externalPresenceUrl} target="_blank" rel="noopener noreferrer">{app.externalPresenceUrl}</a> },
            { label: 'Documento legal', value: `${app.legalIdentity.type} ${app.legalIdentity.number}` },
            { label: 'Enviada', value: fecha(app.submittedAt) },
            { label: 'Estado', value: APPLICATION_STATUS[app.status] ?? app.status },
          ]} />
          <h2>Documentos</h2>
          <p className={styles.meta}>Los enlaces vencen en 10 minutos; vuelva a abrir la solicitud para generarlos de nuevo. Esta consulta quedó registrada.</p>
          <ul>{app.documents.map((d, i) => <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer">Documento {i + 1}</a> · vence {fecha(d.expiresAt)}</li>)}</ul>
          {app.status === 'Pending' && (
            <div className={styles.actions}>
              <Button variant="primary" pending={approve.pending} onClick={() => void approve.run({ applicationId }).then((o) => o && setApp({ ...app, status: o.status }))}>Aprobar</Button>
              <Button variant="destructive" onClick={() => setRejecting(true)}>Rechazar</Button>
            </div>
          )}
          <Outcome a={approve} />
          <Outcome a={reject} />
          <ConfirmDialog open={rejecting} title={`¿Rechazar la solicitud de ${app.businessName}?`} confirmLabel="Rechazar solicitud" pending={reject.pending}
            onCancel={() => setRejecting(false)}
            onConfirm={async () => { const o = await reject.run({ applicationId, reasonCode: reason || active[0]?.code || '', note: note.trim() || null }); if (o) { setRejecting(false); setApp({ ...app, status: o.status }); } }}>
            <Select label="Motivo" value={reason || active[0]?.code || ''} onChange={(e) => setReason(e.target.value)} options={active.map((r) => ({ value: r.code, label: `${r.textEsCo} (${r.barred ? 'definitivo' : `puede volver en ${r.cooldownDays} días`})` }))} />
            <Textarea label="Nota para la tienda (opcional)" maxLength={500} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            <p>La tienda verá el motivo y la nota. Sus publicaciones se retirarán hasta que la aprueben.</p>
          </ConfirmDialog>
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ 7.3 top-ups

export function TopUpsPage() {
  const { cursor, pager } = useCursorPages();
  const queue = useProcedure('commission.admin.topUpQueue', { cursor }, { poll: true, placeholderData: (p) => p });
  const confirm = useAction('commission.admin.confirmTopUp', { invalidates: ['commission.admin.topUpQueue'], success: 'Confirmó la recarga.', what: 'la confirmación' });
  const reject = useAction('commission.admin.rejectTopUp', { invalidates: ['commission.admin.topUpQueue'], success: 'Rechazó la recarga.', what: 'el rechazo' });
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const openProof = async (topUpRequestId: string) => {
    try { const { url } = await call('commission.topUpProofUrl', { topUpRequestId }); window.open(url, '_blank', 'noopener,noreferrer'); } catch { /* the banner of the next action explains */ }
  };
  return (
    <section>
      <PageHeading>Recargas</PageHeading>
      <Outcome a={confirm} />
      <Outcome a={reject} />
      <QueryView query={queue} what="las recargas">
        {(q) => (
          <>
            <DataTable caption="Recargas por revisar" rowKey={(r) => r.topUpRequestId} rows={q.rows} empty={<EmptyState>No hay recargas por revisar.</EmptyState>}
              columns={[
                { key: 'shop', header: 'Tienda', cell: (r) => <Link to={`/perfil/${r.businessId}`}>Ver tienda</Link> },
                { key: 'ref', header: 'Referencia', cell: (r) => r.transferReference },
                { key: 'at', header: 'Enviada', cell: (r) => fecha(r.submittedAt) },
                { key: 'amount', header: 'Valor', numeric: true, cell: (r) => cop(r.amountCop) },
                { key: 'actions', header: 'Acciones', cell: (r) => r.status === 'Pending' ? (
                  <span className={styles.actions}>
                    <Button onClick={() => void openProof(r.topUpRequestId)}>Ver comprobante</Button>
                    <Button variant="primary" pending={confirm.pending} onClick={() => void confirm.run({ topUpRequestId: r.topUpRequestId })}>Confirmar</Button>
                    <Button variant="destructive" onClick={() => setRejecting(r.topUpRequestId)}>Rechazar</Button>
                  </span>
                ) : <StateIndicator state={r.status === 'Confirmed' ? 'confirmed' : 'error'}>{r.status}</StateIndicator> },
              ]} />
            {pager(q.nextCursor)}
          </>
        )}
      </QueryView>
      <ConfirmDialog open={rejecting !== null} title="¿Rechazar esta recarga?" confirmLabel="Rechazar recarga" pending={reject.pending}
        onCancel={() => setRejecting(null)}
        onConfirm={async () => { if (rejecting && await reject.run({ topUpRequestId: rejecting, reason: reason.trim() })) { setRejecting(null); setReason(''); } }}>
        <Textarea label="Motivo para la tienda" hint="Entre 10 y 300 caracteres" maxLength={300} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        <p>La tienda verá el motivo. El saldo no cambia.</p>
      </ConfirmDialog>
    </section>
  );
}

// ------------------------------------------------------------------ 11.3 moderation

const REVIEW_REASONS = [['Harassment', 'Acoso'], ['PersonalData', 'Datos personales'], ['Spam', 'Spam'], ['OffTopic', 'Fuera de tema'], ['Other', 'Otro']] as const;
const LISTING_REASONS = [['Counterfeit', 'Falsificación'], ['ProhibitedItem', 'Producto prohibido'], ['MisleadingListing', 'Engañosa'], ['PersonalData', 'Datos personales'], ['Spam', 'Spam'], ['Other', 'Otro']] as const;

export function ModerationPage() {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const search = useProcedure('reputation.admin.search', { query: submitted, cursor: null }, { enabled: submitted.length > 0 });
  const hide = useAction('reputation.admin.hide', { invalidates: ['reputation.admin.search', 'reputation.admin.log'], success: 'Ocultó la reseña.', what: 'la moderación' });
  const unhide = useAction('reputation.admin.unhide', { invalidates: ['reputation.admin.search', 'reputation.admin.log'], success: 'Volvió a mostrar la reseña.', what: 'la moderación' });
  const hideListing = useAction('inventory.admin.hide', { invalidates: ['inventory.admin.log'], success: 'Ocultó la publicación.', what: 'la moderación' });
  const unhideListing = useAction('inventory.admin.unhide', { invalidates: ['inventory.admin.log'], success: 'Volvió a mostrar la publicación.', what: 'la moderación' });
  const [target, setTarget] = useState<{ kind: 'review'; id: string; hidden: boolean; text: string } | null>(null);
  const [reason, setReason] = useState('Spam');
  const [note, setNote] = useState('');
  const [listingId, setListingId] = useState('');
  const [listingReason, setListingReason] = useState('Counterfeit');
  const [listingNote, setListingNote] = useState('');
  const [listingHide, setListingHide] = useState(true);

  return (
    <section>
      <PageHeading>Moderación</PageHeading>
      <h2>Reseñas</h2>
      <form className={styles.filters} role="search" onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); }}>
        <TextField label="Buscar en el texto de las reseñas" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="submit">Buscar</Button>
      </form>
      <Outcome a={hide} /><Outcome a={unhide} />
      {search.data && (
        <DataTable caption="Reseñas encontradas" rowKey={(r) => r.reviewId} rows={search.data.rows} empty={<EmptyState>Ninguna reseña coincide.</EmptyState>}
          columns={[
            { key: 'text', header: 'Reseña', cell: (r) => <>{'★'.repeat(r.rating)} {r.text}</> },
            { key: 'target', header: 'Sobre', cell: (r) => <Link to={`/perfil/${r.targetUserId}`}>Ver perfil</Link> },
            { key: 'at', header: 'Fecha', cell: (r) => fecha(r.createdAt) },
            { key: 'state', header: 'Estado', cell: (r) => <StateIndicator state={r.hidden ? 'inert' : 'confirmed'}>{r.hidden ? 'Oculta' : 'Visible'}</StateIndicator> },
            { key: 'act', header: 'Acción', cell: (r) => <Button variant={r.hidden ? 'secondary' : 'destructive'} onClick={() => setTarget({ kind: 'review', id: r.reviewId, hidden: r.hidden, text: r.text })}>{r.hidden ? 'Mostrar' : 'Ocultar'}</Button> },
          ]} />
      )}
      <ConfirmDialog open={target !== null} title={target?.hidden ? '¿Volver a mostrar la reseña?' : '¿Ocultar la reseña?'} confirmLabel={target?.hidden ? 'Mostrar reseña' : 'Ocultar reseña'}
        destructive={!target?.hidden} pending={hide.pending || unhide.pending} onCancel={() => setTarget(null)}
        onConfirm={async () => {
          if (!target) return;
          const input = { reviewId: target.id, reasonCode: reason as 'Spam', note: note.trim() || null };
          if (await (target.hidden ? unhide.run(input) : hide.run(input))) { setTarget(null); setNote(''); }
        }}>
        <p>«{target?.text}». {target?.hidden ? 'Volverá a contar en la calificación.' : 'Dejará de contar en la calificación de inmediato; quien la escribió verá el motivo.'}</p>
        <Select label="Motivo" value={reason} onChange={(e) => setReason(e.target.value)} options={REVIEW_REASONS.map(([value, label]) => ({ value, label }))} />
        <Textarea label="Nota" hint="Obligatoria si el motivo es «Otro» (10 a 500 caracteres)" maxLength={500} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </ConfirmDialog>

      <h2>Publicaciones</h2>
      <form className={styles.card} aria-label="Moderar una publicación" onSubmit={async (e: FormEvent) => {
        e.preventDefault();
        const input = { listingId: listingId.trim(), reasonCode: listingReason as 'Spam', note: listingNote.trim() || null };
        await (listingHide ? hideListing.run(input) : unhideListing.run(input));
      }}>
        <TextField label="Identificador de la publicación" hint="El final de la dirección /publicacion/…" value={listingId} onChange={(e) => setListingId(e.target.value)} />
        <Select label="Acción" value={listingHide ? 'hide' : 'unhide'} onChange={(e) => setListingHide(e.target.value === 'hide')} options={[{ value: 'hide', label: 'Ocultar' }, { value: 'unhide', label: 'Volver a mostrar' }]} />
        <Select label="Motivo" value={listingReason} onChange={(e) => setListingReason(e.target.value)} options={LISTING_REASONS.map(([value, label]) => ({ value, label }))} />
        <Textarea label="Nota" maxLength={500} rows={2} value={listingNote} onChange={(e) => setListingNote(e.target.value)} />
        <Outcome a={hideListing} /><Outcome a={unhideListing} />
        <Button type="submit" variant={listingHide ? 'destructive' : 'primary'} pending={hideListing.pending || unhideListing.pending}>{listingHide ? 'Ocultar publicación' : 'Mostrar publicación'}</Button>
      </form>
    </section>
  );
}

// ------------------------------------------------------------------ 2.3 feed console and deliveries

export function CatalogConsolePage() {
  const runs = useProcedure('catalog.feed.runs', { cursor: null }, { poll: true });
  const breaker = useProcedure('catalog.fx.breaker', {});
  const tick = useProcedure('admin.jobs.tickHealth', {}, { poll: true });
  const start = useAction('catalog.feed.start', { invalidates: ['catalog.feed.runs'], what: 'la ingesta' });
  const cont = useAction('catalog.feed.continue', { invalidates: ['catalog.feed.runs'], what: 'la ingesta' });
  const fx = useAction('catalog.fx.retry', { invalidates: ['catalog.fx.breaker'], success: (o) => `TRM: ${o.outcome}.`, what: 'la TRM' });
  const [quarantineRun, setQuarantineRun] = useState<string | null>(null);
  const quarantine = useProcedure('catalog.feed.quarantine', { runId: quarantineRun ?? '', cursor: null }, { enabled: quarantineRun !== null });
  const [running, setRunning] = useState(false);

  const runFeed = async () => {
    setRunning(true);
    try {
      const started = await start.run({});
      if (!started) return;
      for (let i = 0; i < 100; i++) {
        const step = await cont.run({ runId: started.runId });
        if (!step || step.done) break;
      }
    } finally { setRunning(false); }
  };

  return (
    <section>
      <PageHeading>Catálogo</PageHeading>
      <div className={styles.actions}>
        <Button variant="primary" pending={running} pendingLabel="Ingestando…" onClick={() => void runFeed()}>Ejecutar ingesta</Button>
        <Button pending={fx.pending} onClick={() => void fx.run({})}>Traer la TRM</Button>
        <Link to="/admin/catalogo/entregas">Entregas fallidas</Link>
      </div>
      <Outcome a={start} /><Outcome a={cont} /><Outcome a={fx} />
      {tick.data && (
        <p><StateIndicator state={tick.data.tickSilent || tick.data.degraded ? 'error' : 'confirmed'}>
          {tick.data.tickSilent ? 'El reloj de tareas no ha corrido en la última hora' : tick.data.degraded ? 'Hay tareas con fallas' : 'Tareas programadas al día'}
        </StateIndicator>{tick.data.lastTickStartedAt ? <span className={styles.meta}> · último: {fecha(tick.data.lastTickStartedAt)}</span> : null}</p>
      )}
      {breaker.data && <p className={styles.meta}>Fuente de la TRM: {breaker.data.state === 'closed' ? 'funcionando' : breaker.data.state === 'open' ? `en pausa tras ${breaker.data.consecutiveFailures} fallas${breaker.data.retryAt ? `, reintenta ${fecha(breaker.data.retryAt)}` : ''}` : 'probando de nuevo'}</p>}
      <QueryView query={runs} what="las ingestas">
        {(r) => (
          <DataTable caption="Ingestas del feed" rowKey={(x) => x.runId} rows={r.runs} empty={<EmptyState>Aún no hay ingestas.</EmptyState>}
            columns={[
              { key: 'at', header: 'Inicio', cell: (x) => fecha(x.startedAt) },
              { key: 'status', header: 'Estado', cell: (x) => <StateIndicator state={x.status === 'Completed' ? 'confirmed' : x.status === 'Failed' ? 'error' : 'pending'}>{INGEST_STATUS[x.status] ?? x.status}</StateIndicator> },
              { key: 'counts', header: 'Nuevas · actualizadas · iguales', cell: (x) => `${x.created} · ${x.updated} · ${x.unchanged}` },
              { key: 'q', header: 'En cuarentena', numeric: true, cell: (x) => x.quarantined > 0 ? <Button variant="quiet" onClick={() => setQuarantineRun(x.runId)}>{x.quarantined}</Button> : '0' },
            ]} />
        )}
      </QueryView>
      {quarantine.data && (
        <DataTable caption="Filas en cuarentena" rowKey={(q) => String(q.rowNumber)} rows={quarantine.data.rows}
          columns={[{ key: 'n', header: 'Fila', numeric: true, cell: (q) => q.rowNumber }, { key: 'k', header: 'Clave', cell: (q) => q.externalKey ?? '—' }, { key: 'r', header: 'Motivo', cell: (q) => <code>{q.reasonCode}</code> }]} />
      )}
    </section>
  );
}

export function DeliveriesPage() {
  const [kind, setKind] = useState<'failed' | 'stuck'>('failed');
  const { cursor, pager, reset } = useCursorPages();
  const health = useProcedure('admin.events.deliveryHealth', {}, { poll: true });
  const list = useProcedure('admin.events.deliveries', { kind, cursor }, { poll: true, placeholderData: (p) => p });
  const replay = useAction('admin.events.replay', { invalidates: ['admin.events.deliveries', 'admin.events.deliveryHealth'], success: (o) => (o.status === 'delivered' ? 'La entrega se completó.' : 'La entrega volvió a fallar.'), what: 'el reintento' });
  return (
    <section>
      <PageHeading>Entregas fallidas</PageHeading>
      {health.data && <Facts items={[
        { label: 'Fallidas', value: `${health.data.failedCount}${health.data.oldestFirstFailedAt ? ` · la más antigua desde ${fecha(health.data.oldestFirstFailedAt)}` : ''}` },
        { label: 'Pendientes más de 24 h', value: String(health.data.stuckPendingCount) },
      ]} />}
      <Select label="Mostrar" value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); reset(); }} options={[{ value: 'failed', label: 'Fallidas' }, { value: 'stuck', label: 'Atascadas' }]} />
      <Outcome a={replay} />
      <QueryView query={list} what="las entregas">
        {(d) => (
          <>
            <DataTable caption="Entregas" rowKey={(x) => `${x.eventId}-${x.subscriber}`} rows={d.rows} empty={<EmptyState>No hay entregas en este estado.</EmptyState>}
              columns={[
                { key: 'type', header: 'Evento', cell: (x) => <code>{x.eventType}</code> },
                { key: 'sub', header: 'Destino', cell: (x) => x.subscriber },
                { key: 'tries', header: 'Intentos', numeric: true, cell: (x) => x.attempts },
                { key: 'err', header: 'Error', cell: (x) => x.lastErrorCode ? <code>{x.lastErrorCode}</code> : '—' },
                { key: 'act', header: 'Acción', cell: (x) => kind === 'failed' ? <Button pending={replay.pending} onClick={() => void replay.run({ eventId: x.eventId, subscriber: x.subscriber })}>Reintentar</Button> : '—' },
              ]} />
            {pager(d.nextCursor)}
          </>
        )}
      </QueryView>
    </section>
  );
}

// ------------------------------------------------------------------ 7.2 / 7.4 commissions

export function CommissionsPage() {
  const rates = useProcedure('commission.admin.rates', {});
  const last = useProcedure('commission.admin.lastReconciliation', {});
  const [rate, setRate] = useState('');
  const [from, setFrom] = useState('');
  const setRateAction = useAction('commission.admin.setRate', { invalidates: ['commission.admin.rates'], success: 'Programó la nueva tarifa.', what: 'la tarifa' });
  const reconcile = useAction('commission.reconcile', { invalidates: ['commission.admin.lastReconciliation'], success: 'Conciliación terminada.', what: 'la conciliación' });
  const [businessId, setBusinessId] = useState('');
  const [shown, setShown] = useState('');
  const ledger = useProcedure('commission.admin.ledger', { businessId: shown, cursor: null }, { enabled: shown.length > 0 });
  return (
    <section>
      <PageHeading>Comisiones</PageHeading>
      <h2>Tarifa</h2>
      {rates.data && (
        <>
          <p>Tarifa vigente: <strong>{(rates.data.currentRateBps / 100).toString().replace('.', ',')} %</strong></p>
          <DataTable caption="Historial de tarifas" rowKey={(r) => r.effectiveFrom} rows={rates.data.rates}
            columns={[{ key: 'r', header: 'Tarifa', numeric: true, cell: (r) => `${(r.rateBps / 100).toString().replace('.', ',')} %` }, { key: 'f', header: 'Desde', cell: (r) => fecha(r.effectiveFrom) }]} />
        </>
      )}
      <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); void setRateAction.run({ rateBps: Math.round(Number(rate.replace(',', '.')) * 100), effectiveFrom: new Date(from).toISOString() }); }} aria-label="Programar tarifa">
        <TextField label="Nueva tarifa (%)" hint="Ej.: 9 o 8,5" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        <TextField label="Desde" type="datetime-local" hint="Debe ser una fecha futura" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Button type="submit" pending={setRateAction.pending}>Programar</Button>
      </form>
      <Outcome a={setRateAction} />

      <h2>Conciliación</h2>
      {last.data?.run ? <p>Última: {fecha(last.data.run.at)} · {last.data.run.accountsChecked} cuentas · {last.data.run.discrepancies.length === 0 ? 'sin diferencias' : `${last.data.run.discrepancies.length} diferencias`}</p> : <p>Aún no se ha conciliado.</p>}
      <Button pending={reconcile.pending} onClick={() => void reconcile.run({ businessId: null })}>Conciliar todas las cuentas</Button>
      <Outcome a={reconcile} />

      <h2>Movimientos de una tienda</h2>
      <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); setShown(businessId.trim()); }}>
        <TextField label="Identificador de la tienda" hint="El final de su dirección /perfil/…" value={businessId} onChange={(e) => setBusinessId(e.target.value)} />
        <Button type="submit">Ver</Button>
      </form>
      {ledger.data && (
        <>
          <p>Saldo: {ledger.data.balanceCop === null ? 'sin cuenta' : cop(ledger.data.balanceCop)}</p>
          <DataTable caption="Movimientos" rowKey={(l) => String(l.seq)} rows={ledger.data.lines} empty={<EmptyState>Sin movimientos.</EmptyState>}
            columns={[
              { key: 'seq', header: '#', numeric: true, cell: (l) => l.seq },
              { key: 'at', header: 'Fecha', cell: (l) => fecha(l.at) },
              { key: 'kind', header: 'Tipo', cell: (l) => (l.kind === 'TopUp' ? 'Recarga' : `Comisión (${l.trigger ?? '—'})`) },
              { key: 'amt', header: 'Valor', numeric: true, cell: (l) => `${l.kind === 'TopUp' ? '+' : '−'}${cop(l.amountCop)}` },
              { key: 'after', header: 'Saldo', numeric: true, cell: (l) => cop(l.balanceAfter) },
            ]} />
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ 1.3 account inspector

export function AccountsPage() {
  const [userId, setUserId] = useState('');
  const trace = useAction('access.traceCapabilities', { what: 'la consulta' });
  const [result, setResult] = useState<OutputOf<'access.traceCapabilities'> | null>(null);
  const [lookupId, setLookupId] = useState('');
  const [lookupKind, setLookupKind] = useState<'orderId' | 'buyerId' | 'businessId'>('buyerId');
  const [submitted, setSubmitted] = useState<Record<string, string> | null>(null);
  const lookup = useProcedure('orders.adminLookup', { query: submitted ?? {} }, { enabled: submitted !== null });
  return (
    <section>
      <PageHeading>Cuentas</PageHeading>
      <h2>Capacidades de una cuenta</h2>
      <form className={styles.filters} onSubmit={async (e) => { e.preventDefault(); setResult(await trace.run({ targetUserId: userId.trim() })); }}>
        <TextField label="Identificador de la cuenta" value={userId} onChange={(e) => setUserId(e.target.value)} />
        <Button type="submit" pending={trace.pending}>Consultar</Button>
      </form>
      <p className={styles.meta}>Cada consulta queda registrada.</p>
      <Outcome a={trace} />
      {result && (
        <DataTable caption={`Capacidades (${result.sellerKind})`} rowKey={(c) => c.name} rows={result.capabilities}
          columns={[
            { key: 'n', header: 'Capacidad', cell: (c) => <code>{c.name}</code> },
            { key: 'v', header: 'Valor', cell: (c) => <StateIndicator state={c.value ? 'confirmed' : 'inert'}>{c.value ? 'Sí' : 'No'}</StateIndicator> },
            { key: 'f', header: 'Derivada de', cell: (c) => c.derivedFrom.map((f) => `${f.fact}: ${String(f.value)}`).join(' · ') },
          ]} />
      )}
      <h2>Buscar pedidos</h2>
      <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); setSubmitted({ [lookupKind]: lookupId.trim() }); }}>
        <Select label="Por" value={lookupKind} onChange={(e) => setLookupKind(e.target.value as typeof lookupKind)} options={[{ value: 'buyerId', label: 'Comprador' }, { value: 'businessId', label: 'Tienda' }, { value: 'orderId', label: 'Pedido' }]} />
        <TextField label="Identificador" value={lookupId} onChange={(e) => setLookupId(e.target.value)} />
        <Button type="submit">Buscar</Button>
      </form>
      {lookup.data && (
        <DataTable caption="Pedidos" rowKey={(o) => o.orderId} rows={lookup.data.orders} empty={<EmptyState>Sin pedidos.</EmptyState>}
          columns={[{ key: 't', header: 'Publicación', cell: (o) => o.listingTitle }, { key: 's', header: 'Estado', cell: (o) => ORDER_STATUS_ADMIN[o.status] ?? o.status }, { key: 'v', header: 'Total', numeric: true, cell: (o) => cop(o.totalCop) }, { key: 'id', header: 'Pedido', cell: (o) => <code>{o.orderId}</code> }]} />
      )}
    </section>
  );
}

// ------------------------------------------------------------------ 11.4 / 5.4 audit

function AuditSection<T>({ title, children }: { title: string; children: ReactNode; rows?: T[] }) {
  return <><h2>{title}</h2>{children}</>;
}

export function AuditPage() {
  const reviews = useProcedure('reputation.admin.log', { cursor: null });
  const listings = useProcedure('inventory.admin.log', { cursor: null });
  const legal = useProcedure('verification.legalIdentityAudit', { cursor: null });
  return (
    <section>
      <PageHeading>Auditoría</PageHeading>
      <AuditSection title="Moderación de reseñas">
        <QueryView query={reviews} what="el registro">
          {(d) => <DataTable caption="Reseñas" rowKey={(r) => r.logId} rows={d.rows} empty={<EmptyState>Sin registros.</EmptyState>}
            columns={[{ key: 'at', header: 'Fecha', cell: (r) => fecha(r.at) }, { key: 'a', header: 'Acción', cell: (r) => r.action }, { key: 'r', header: 'Motivo', cell: (r) => <code>{r.reasonCode}</code> }, { key: 't', header: 'Texto', cell: (r) => r.textSnapshot }]} />}
        </QueryView>
      </AuditSection>
      <AuditSection title="Moderación de publicaciones">
        <QueryView query={listings} what="el registro">
          {(d) => <DataTable caption="Publicaciones" rowKey={(r) => r.logId} rows={d.rows} empty={<EmptyState>Sin registros.</EmptyState>}
            columns={[{ key: 'at', header: 'Fecha', cell: (r) => fecha(r.at) }, { key: 'a', header: 'Acción', cell: (r) => r.action }, { key: 'r', header: 'Motivo', cell: (r) => <code>{r.reasonCode}</code> }, { key: 't', header: 'Publicación', cell: (r) => r.titleSnapshot }]} />}
        </QueryView>
      </AuditSection>
      <AuditSection title="Lecturas de identidad legal">
        <QueryView query={legal} what="el registro">
          {(d) => <DataTable caption="Lecturas" rowKey={(r) => r.logId} rows={d.rows} empty={<EmptyState>Sin registros.</EmptyState>}
            columns={[{ key: 'at', header: 'Fecha', cell: (r) => fecha(r.at) }, { key: 'o', header: 'Resultado', cell: (r) => <StateIndicator state={r.outcome === 'granted' ? 'confirmed' : 'error'}>{r.outcome === 'granted' ? 'Permitida' : 'Denegada'}</StateIndicator> }, { key: 'p', header: 'Procedimiento', cell: (r) => <code>{r.procedure}</code> }, { key: 'f', header: 'Campos', cell: (r) => r.fieldsRead.join(', ') || '—' }]} />}
        </QueryView>
      </AuditSection>
    </section>
  );
}

// ------------------------------------------------------------------ 5.5 policies

export function PoliciesPage() {
  const reasons = useProcedure('verification.reasons.list', {});
  const support = useProcedure('orders.supportContact.get', undefined);
  const upsert = useAction('verification.reasons.upsert', { invalidates: ['verification.reasons.list'], success: 'Guardó el motivo.', what: 'el motivo' });
  const setActive = useAction('verification.reasons.setActive', { invalidates: ['verification.reasons.list'], success: 'Cambió el motivo.', what: 'el motivo' });
  const setSupport = useAction('orders.supportContact.set', { invalidates: ['orders.supportContact.get'], success: 'Guardó el contacto de soporte.', what: 'el contacto' });
  const [code, setCode] = useState('');
  const [text, setText] = useState('');
  const [barred, setBarred] = useState(false);
  const [days, setDays] = useState('7');
  return (
    <section>
      <PageHeading>Políticas</PageHeading>
      <h2>Motivos de rechazo</h2>
      <Outcome a={setActive} />
      <QueryView query={reasons} what="los motivos">
        {(d) => <DataTable caption="Motivos" rowKey={(r) => r.code} rows={d.reasons}
          columns={[
            { key: 'c', header: 'Código', cell: (r) => <code>{r.code}</code> },
            { key: 't', header: 'Texto para la tienda', cell: (r) => r.textEsCo },
            { key: 'p', header: 'Política', cell: (r) => (r.barred ? 'Definitivo' : `Puede volver en ${r.cooldownDays} días`) },
            { key: 'a', header: 'Activo', cell: (r) => <Button onClick={() => void setActive.run({ code: r.code, active: !r.active })}>{r.active ? 'Desactivar' : 'Activar'}</Button> },
          ]} />}
      </QueryView>
      <form className={styles.card} aria-label="Crear o editar motivo" onSubmit={(e) => { e.preventDefault(); void upsert.run({ code: code.trim(), textEsCo: text.trim(), policy: barred ? { barred: true } : { barred: false, cooldownDays: Number(days) || 0 } }); }}>
        <TextField label="Código" hint="En inglés, sin espacios, empieza en mayúscula. Ej.: DataMismatch" value={code} onChange={(e) => setCode(e.target.value)} />
        <Textarea label="Texto para la tienda" hint="Entre 10 y 300 caracteres" maxLength={300} rows={2} value={text} onChange={(e) => setText(e.target.value)} />
        <Checkbox label="Rechazo definitivo (no puede volver a solicitar)" checked={barred} onChange={(e) => setBarred(e.target.checked)} />
        {!barred && <TextField label="Días antes de volver a solicitar" type="number" min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} />}
        <Outcome a={upsert} />
        <Button type="submit" variant="primary" pending={upsert.pending}>Guardar motivo</Button>
      </form>

      <h2>Contacto de soporte</h2>
      {support.data && <SupportForm key={support.data.email} initial={support.data} action={setSupport} />}
    </section>
  );
}

function SupportForm({ initial, action }: { initial: { email: string; whatsappE164: string | null }; action: ReturnType<typeof useAction<'orders.supportContact.set'>> }) {
  const [email, setEmail] = useState(initial.email);
  const [whatsapp, setWhatsapp] = useState(initial.whatsappE164 ?? '');
  return (
    <form className={styles.card} aria-label="Contacto de soporte" onSubmit={(e) => { e.preventDefault(); void action.run({ contact: { email: email.trim(), whatsappE164: whatsapp.trim() || null } }); }}>
      <TextField label="Correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <TextField label="WhatsApp (opcional)" hint="Formato +573XXXXXXXXX" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
      <Outcome a={action} />
      <Button type="submit" variant="primary" pending={action.pending}>Guardar contacto</Button>
    </form>
  );
}
