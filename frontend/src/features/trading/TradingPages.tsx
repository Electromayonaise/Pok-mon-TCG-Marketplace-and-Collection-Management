// Trading (FRONTEND_PLAN.md §8): /ofertar/:listingId — 8.1 Offer; /actividad/intercambios — 8.3 My trades;
// /intercambios/:offerId — 8.2 Timeline. Offers alternate turns (offer, counter, …); whoever's turn it is may counter,
// accept (the seller) or reject, and the proposer may withdraw. Accepting reserves the card and opens the hand-off
// (meet in person, copyable text); both then confirm completion. Cancelling an accepted trade is confirmed once.
// The timeline polls every 30 s, since it shows the other party's moves; a lost race re-renders the current state.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useProcedure } from '../../api/query';
import { useViewer } from '../../api/session';
import { fecha } from '../../lib/format';
import { ActivityNav } from '../../ui/patterns/ActivityNav';
import { Banner } from '../../ui/patterns/Banner';
import { EmptyState, StateIndicator, type StateClass } from '../../ui/patterns/basics';
import { CopyButton } from '../../ui/patterns/CopyButton';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { ConfirmDialog } from '../../ui/primitives/ConfirmDialog';
import { Select } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';
import { TermsEditor, TermsSummary, type Terms } from './TermsEditor';

const EMPTY: Terms = { offeredItems: [], cashCop: 0, requestedQty: 1 };

export const OFFER_STATUS: Record<string, { cls: StateClass; label: string }> = {
  Open: { cls: 'pending', label: 'Abierta' },
  Accepted: { cls: 'confirmed', label: 'Aceptada' },
  Rejected: { cls: 'error', label: 'Rechazada' },
  Withdrawn: { cls: 'inert', label: 'Retirada' },
  Expired: { cls: 'inert', label: 'Vencida' },
  Unfulfillable: { cls: 'inert', label: 'No disponible: la carta ya no está' },
  Cancelled: { cls: 'inert', label: 'Cancelada' },
};

const ACTION_WORDS: Record<string, string> = {
  offer: 'ofreció', counter: 'contraofertó', accept: 'aceptó', reject: 'rechazó', withdraw: 'retiró la oferta', markedUnfulfillable: 'la carta dejó de estar disponible', cancel: 'canceló',
};

export function OfferPage() {
  const { listingId = '' } = useParams();
  const navigate = useNavigate();
  const listing = useProcedure('inventory.get', { listingId });
  const [terms, setTerms] = useState<Terms>(EMPTY);
  const offer = useAction('trading.offer', { invalidates: ['trading.mine'], success: 'Enviaste tu oferta.', what: 'tu oferta' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const out = await offer.run({ listingId, terms });
    if (out) navigate(`/intercambios/${out.offerId}`, { replace: true });
  };
  return (
    <QueryView query={listing} what="esta publicación" notAvailable={{ message: 'Esta publicación ya no está disponible.' }}>
      {(l) => (
        <section className={styles.narrow}>
          <PageHeading>Ofrecer un intercambio</PageHeading>
          <p>Por: <Link to={`/publicacion/${listingId}`}>{l.title}</Link></p>
          {!l.openToTrade && <Banner tone="inert"><p>Esta carta no está abierta a intercambios. Puedes contactar al vendedor para comprarla.</p></Banner>}
          <form className={styles.card} onSubmit={submit} aria-label="Tu oferta">
            <TermsEditor value={terms} onChange={setTerms} />
            <p>Tu oferta: <TermsSummary terms={terms} /></p>
            <p className={styles.meta}>La oferta vence en 7 días si nadie responde.</p>
            {offer.refusal && <ExplainabilityBanner focusOnMount decision={offer.refusal} />}
            {offer.failure && <Banner focusOnMount tone="refusal"><p>{offer.failure}</p></Banner>}
            <Button type="submit" variant="primary" pending={offer.pending} pendingLabel="Enviando…">Enviar oferta</Button>
          </form>
        </section>
      )}
    </QueryView>
  );
}

export function MyTradesPage() {
  const [side, setSide] = useState<'any' | 'sent' | 'received'>('any');
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const trades = useProcedure('trading.mine', { side, cursor: cursors[cursors.length - 1] ?? null }, { poll: true, placeholderData: (p) => p });
  return (
    <section>
      <PageHeading>Actividad</PageHeading>
      <ActivityNav />
      <Select label="Mostrar" value={side} onChange={(e) => { setSide(e.target.value as typeof side); setCursors([null]); }}
        options={[{ value: 'any', label: 'Todas' }, { value: 'sent', label: 'Las que enviaste' }, { value: 'received', label: 'Las que recibiste' }]} />
      <QueryView query={trades} what="tus intercambios">
        {(data) => data.offers.length === 0 ? <EmptyState>No tienes intercambios todavía.</EmptyState> : (
          <>
            <ul className={styles.rowList} aria-label="Tus intercambios">
              {data.offers.map((o) => {
                const s = OFFER_STATUS[o.status] ?? { cls: 'inert' as const, label: o.status };
                const last = o.rounds.filter((r) => r.terms).at(-1);
                return (
                  <li key={o.offerId} className={styles.rowItem}>
                    <div>
                      <h3><Link to={`/intercambios/${o.offerId}`}>Intercambio · ronda {o.roundCount}</Link></h3>
                      {last?.terms && <p className={styles.meta}>Última oferta: <TermsSummary terms={last.terms} /></p>}
                      {o.status === 'Open' && <p className={styles.meta}>Vence el {fecha(o.expiresAt)}</p>}
                    </div>
                    <StateIndicator state={s.cls}>{s.label}</StateIndicator>
                  </li>
                );
              })}
            </ul>
            <Pager hasPrevious={cursors.length > 1} hasNext={data.nextCursor !== null}
              onPrevious={() => setCursors((c) => c.slice(0, -1))} onNext={() => setCursors((c) => [...c, data.nextCursor])} />
          </>
        )}
      </QueryView>
    </section>
  );
}

function Handoff({ offerId }: { offerId: string }) {
  const handoff = useProcedure('trading.handoff', { offerId });
  if (!handoff.data) return null;
  return (
    <div className={styles.card}>
      <h2>Para encontrarse</h2>
      <p className={styles.copyBox}>{handoff.data.text}</p>
      <div className={styles.actions}>
        <a className="button-link primary" href={handoff.data.externalUrl} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
        <CopyButton text={handoff.data.copyText} label="Copiar mensaje" />
      </div>
    </div>
  );
}

export function TradePage() {
  const { offerId = '' } = useParams();
  const viewer = useViewer();
  const trade = useProcedure('trading.get', { offerId }, { poll: true });
  const listing = useProcedure('inventory.get', { listingId: trade.data?.listingId ?? '' }, { enabled: Boolean(trade.data?.listingId) });
  const [countering, setCountering] = useState<Terms | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const inv = ['trading.get', 'trading.mine'];
  const counter = useAction('trading.counter', { invalidates: inv, success: 'Enviaste tu contraoferta.', what: 'tu contraoferta' });
  const accept = useAction('trading.accept', { invalidates: [...inv, 'inventory.get'], success: 'Aceptaste la oferta. Ahora acuerden dónde encontrarse.', what: 'la aceptación' });
  const reject = useAction('trading.reject', { invalidates: inv, success: 'Rechazaste la oferta.', what: 'el rechazo' });
  const withdraw = useAction('trading.withdraw', { invalidates: inv, success: 'Retiraste tu oferta.', what: 'el retiro' });
  const complete = useAction('trading.confirmCompletion', { invalidates: inv, success: 'Confirmaste el intercambio.', what: 'la confirmación' });
  const cancel = useAction('trading.cancel', { invalidates: inv, success: 'Cancelaste el intercambio.', what: 'la cancelación' });

  return (
    <QueryView query={trade} what="el intercambio" notAvailable={{ message: 'No encontramos este intercambio en tu cuenta.', back: { to: '/actividad/intercambios', label: 'Volver a tus intercambios' } }}>
      {(t) => {
        const iAmSeller = Boolean(listing.data && viewer.data && listing.data.sellerId === viewer.data.userId);
        const myRole = iAmSeller ? 'seller' : 'proposer';
        const myTurn = t.status === 'Open' && t.turn === myRole;
        const s = OFFER_STATUS[t.status] ?? { cls: 'inert' as const, label: t.status };
        const current = t.rounds.filter((r) => r.terms).at(-1)?.terms ?? null;
        const actions = [counter, accept, reject, withdraw, complete, cancel];
        return (
          <section className={styles.narrow}>
            <PageHeading>Intercambio</PageHeading>
            {listing.data && <p>Por: <Link to={`/publicacion/${t.listingId}`}>{listing.data.title}</Link></p>}
            <p><StateIndicator state={s.cls}>{s.label}</StateIndicator>{t.status === 'Open' && <span className={styles.meta}> · {myTurn ? 'Es tu turno' : 'Esperando la respuesta de la otra persona'} · vence el {fecha(t.expiresAt)}</span>}</p>
            {actions.map((a, i) => a.refusal ? <ExplainabilityBanner key={i} focusOnMount decision={a.refusal} /> : a.failure ? <Banner key={i} focusOnMount tone="refusal"><p>{a.failure}</p></Banner> : null)}

            <h2>Historial</h2>
            <ol className={styles.rowList} aria-label="Rondas del intercambio">
              {t.rounds.map((r) => (
                <li key={r.round} className={styles.rowItem}>
                  <span><strong>{r.actor === myRole ? 'Tú' : r.actor === 'seller' ? 'Vendedor' : 'Quien ofrece'}</strong> {ACTION_WORDS[r.action] ?? r.action}{r.terms ? <>: <TermsSummary terms={r.terms} /></> : ''}</span>
                  <span className={styles.meta}>{fecha(r.at)}</span>
                </li>
              ))}
            </ol>

            {myTurn && !countering && (
              <div className={styles.actions}>
                {iAmSeller && <Button variant="primary" pending={accept.pending} onClick={() => void accept.run({ offerId, expectedVersion: t.version })}>Aceptar</Button>}
                {current && <Button onClick={() => setCountering(current)}>Contraofertar</Button>}
                <Button variant="destructive" pending={reject.pending} onClick={() => void reject.run({ offerId, expectedVersion: t.version })}>Rechazar</Button>
              </div>
            )}
            {t.status === 'Open' && !iAmSeller && (
              <div className={styles.actions}><Button pending={withdraw.pending} onClick={() => void withdraw.run({ offerId, expectedVersion: t.version })}>Retirar mi oferta</Button></div>
            )}
            {countering && (
              <form className={styles.card} aria-label="Tu contraoferta" onSubmit={async (e) => { e.preventDefault(); if (await counter.run({ offerId, terms: countering, expectedVersion: t.version })) setCountering(null); }}>
                <TermsEditor value={countering} onChange={setCountering} />
                <div className={styles.actions}>
                  <Button type="submit" variant="primary" pending={counter.pending}>Enviar contraoferta</Button>
                  <Button onClick={() => setCountering(null)}>Cancelar</Button>
                </div>
              </form>
            )}
            {t.status === 'Accepted' && (
              <>
                <Handoff offerId={offerId} />
                <div className={styles.actions}>
                  <Button variant="primary" pending={complete.pending} onClick={() => void complete.run({ offerId })}>Ya hicimos el intercambio</Button>
                  <Button variant="destructive" onClick={() => setCancelling(true)}>Cancelar intercambio</Button>
                </div>
              </>
            )}
            <ConfirmDialog open={cancelling} title="¿Cancelar el intercambio?" confirmLabel="Cancelar intercambio" cancelLabel="Volver" pending={cancel.pending}
              onCancel={() => setCancelling(false)} onConfirm={async () => { if (await cancel.run({ offerId })) setCancelling(false); }}>
              <p>Se cancelará el intercambio aceptado y la carta volverá a estar disponible. La otra persona verá que lo cancelaste.</p>
            </ConfirmDialog>
          </section>
        );
      }}
    </QueryView>
  );
}
