// /mensajes, /mensajes/:conversationId and /mensajes/nueva/:recipientId — 12.2 Inbox (FRONTEND_PLAN.md §8). In-app
// messages are between a buyer and a shop. The inbox and the thread poll every 30 s while visible; opening a thread
// marks it read; muting is a reversible toggle (BellToggle, aria-pressed). A message to a shop still being verified
// goes through with a notice. A failed send keeps the text so it can be copied.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { call } from '../../api/client';
import { useProcedure } from '../../api/query';
import { fecha, hora, relative } from '../../lib/format';
import { FxBell } from '../../ui/fx/adapters';
import { ActivityNav } from '../../ui/patterns/ActivityNav';
import { Banner } from '../../ui/patterns/Banner';
import { EmptyState } from '../../ui/patterns/basics';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Textarea } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';
import chat from './chat.module.css';

const newClientId = () => `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function InboxPage() {
  const inbox = useProcedure('messaging.inbox', { cursor: null }, { poll: true });
  return (
    <section>
      <PageHeading>Actividad</PageHeading>
      <ActivityNav />
      <QueryView query={inbox} what="tus mensajes">
        {(data) => data.rows.length === 0 ? (
          <EmptyState>No tienes conversaciones. Desde la publicación de una tienda puedes escribirle.</EmptyState>
        ) : (
          <ul className={styles.rowList} aria-label="Conversaciones">
            {data.rows.map((r) => (
              <li key={r.conversationId} className={styles.rowItem}>
                <div>
                  <h3><Link to={`/mensajes/${r.conversationId}`}>{r.counterpartName}</Link></h3>
                  {r.lastMessageAt && <p className={styles.meta} title={fecha(r.lastMessageAt)} aria-label={`Último mensaje ${fecha(r.lastMessageAt)}`}>{relative(r.lastMessageAt)}</p>}
                </div>
                <p>
                  {r.muted && <span className={styles.meta}>Silenciada · </span>}
                  {r.unread > 0 && <strong className={chat.unread}>{r.unread === 1 ? '1 sin leer' : `${r.unread} sin leer`}</strong>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </section>
  );
}

function Composer({ onSend, pending, failed }: { onSend: (body: string) => Promise<boolean>; pending: boolean; failed: boolean }) {
  const [body, setBody] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    if (await onSend(body.trim())) setBody('');
  };
  return (
    <form className={chat.composer} onSubmit={submit} aria-label="Escribir mensaje">
      <Textarea label="Mensaje" maxLength={2000} rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
      {failed && body && <p className={styles.meta}>Tu texto sigue aquí para que lo envíes de nuevo o lo copies.</p>}
      <Button type="submit" variant="primary" pending={pending} pendingLabel="Enviando…">Enviar</Button>
    </form>
  );
}

export function ThreadPage() {
  const { conversationId = '' } = useParams();
  const inbox = useProcedure('messaging.inbox', { cursor: null });
  const thread = useProcedure('messaging.thread', { conversationId, afterSeq: 0 }, { poll: true });
  const row = inbox.data?.rows.find((r) => r.conversationId === conversationId);
  const send = useAction('messaging.send', { invalidates: ['messaging.thread', 'messaging.inbox'], what: 'tu mensaje' });
  const mute = useAction('messaging.setMuted', { invalidates: ['messaging.inbox'], what: 'el cambio' });
  const read = useRef(0);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const last = thread.data?.lastSeq ?? 0;
    if (last > read.current) {
      read.current = last;
      void call('messaging.markRead', { conversationId, seq: last }).catch(() => undefined);
      end.current?.scrollIntoView({ block: 'end' });
    }
  }, [thread.data?.lastSeq, conversationId]);

  return (
    <QueryView query={thread} what="la conversación" notAvailable={{ message: 'No encontramos esta conversación en tu cuenta.', back: { to: '/mensajes', label: 'Volver a Mensajes' } }}>
      {(t) => (
        <section className={styles.narrow}>
          <PageHeading>{row?.counterpartName ?? 'Conversación'}</PageHeading>
          <div className={styles.actions}>
            <Link to="/mensajes">Volver a Mensajes</Link>
            {row && <FxBell pressed={!row.muted} label="Avisos de esta conversación" offText="Silenciada" onText="Con avisos" onToggle={(on) => void mute.run({ conversationId, muted: !on })} />}
          </div>
          <ol className={chat.thread} aria-label="Mensajes">
            {t.messages.map((m) => (
              <li key={m.messageId} className={m.mine ? chat.mine : chat.theirs}>
                <p>{m.body}</p>
                <time className={chat.time} dateTime={m.at} title={fecha(m.at)}>{m.mine ? 'Tú' : row?.counterpartName ?? 'Tienda'} · {hora(m.at)}</time>
              </li>
            ))}
          </ol>
          <div ref={end} />
          {send.refusal && <ExplainabilityBanner focusOnMount decision={send.refusal} />}
          {send.failure && <Banner focusOnMount tone="refusal"><p>{send.failure}</p></Banner>}
          <Composer pending={send.pending} failed={Boolean(send.refusal || send.failure)}
            onSend={async (body) => Boolean(await send.run({ target: { conversationId }, body, clientMessageId: newClientId() }))} />
        </section>
      )}
    </QueryView>
  );
}

export function NewConversationPage() {
  const { recipientId = '' } = useParams();
  const navigate = useNavigate();
  const profile = useProcedure('reputation.profile', { userId: recipientId, page: 1 });
  const send = useAction('messaging.send', { invalidates: ['messaging.inbox'], what: 'tu mensaje' });
  const name = profile.data?.seller.displayName ?? 'la tienda';
  return (
    <section className={styles.narrow}>
      <PageHeading>Escribir a {name}</PageHeading>
      {send.refusal && <ExplainabilityBanner focusOnMount decision={send.refusal} />}
      {send.failure && <Banner focusOnMount tone="refusal"><p>{send.failure}</p></Banner>}
      <Composer pending={send.pending} failed={Boolean(send.refusal || send.failure)} onSend={async (body) => {
        const out = await send.run({ target: { recipientId }, body, clientMessageId: newClientId() });
        if (out) navigate(`/mensajes/${out.conversationId}`, { replace: true });
        return Boolean(out);
      }} />
    </section>
  );
}
