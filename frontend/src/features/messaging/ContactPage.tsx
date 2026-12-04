// /contactar/:listingId — 12.1 Contact (FRONTEND_PLAN.md §8): an individual seller is reached outside TEZG. The server
// writes the message; the page offers "Abrir WhatsApp" (it says where it goes) and the same text to copy beside it.
// TEZG never calls the external app.
import { useEffect, useRef, useState } from 'react';
import type { OutputOf } from '../../api/client';
import { Link, useParams } from 'react-router';
import { Banner } from '../../ui/patterns/Banner';
import { CopyButton } from '../../ui/patterns/CopyButton';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { useAction } from '../../ui/patterns/useAction';
import { DelayedLoader } from '../../ui/patterns/DelayedLoader';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

export default function ContactPage() {
  const { listingId = '' } = useParams();
  const contact = useAction('inventory.contact', { what: 'el mensaje de contacto' });
  const { run } = contact;
  const [result, setResult] = useState<OutputOf<'inventory.contact'> | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run({ listingId }).then(setResult);
  }, [run, listingId, setResult]);

  return (
    <section className={styles.narrow}>
      <PageHeading>Contactar al vendedor</PageHeading>
      <p><Link to={`/publicacion/${listingId}`}>Volver a la publicación</Link></p>
      {contact.pending && <DelayedLoader label="Preparando tu mensaje…" />}
      {contact.refusal && <ExplainabilityBanner focusOnMount decision={contact.refusal} />}
      {contact.failure && <Banner focusOnMount tone="refusal"><p>{contact.failure}</p></Banner>}
      {result && (
        <div className={styles.card}>
          <p>Este vendedor acuerda la entrega directamente contigo. Escríbele con este mensaje:</p>
          <p className={styles.copyBox}>{result.text}</p>
          <div className={styles.actions}>
            <a className="button-link primary" href={result.externalUrl} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
            <CopyButton text={result.copyText} label="Copiar mensaje" />
          </div>
          <p className={styles.meta}>Encuéntrense en un lugar público y revisa la carta antes de pagar.</p>
        </div>
      )}
    </section>
  );
}

