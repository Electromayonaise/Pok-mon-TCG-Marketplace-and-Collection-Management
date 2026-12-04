// /resenas/:targetId — 11.1 Review (FRONTEND_PLAN.md §8): write or edit your one review of a seller. A shop can be
// reviewed only after a closed purchase from it; the eligibility read says so before you type.
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useProcedure } from '../../api/query';
import { FxRating } from '../../ui/fx/adapters';
import { Banner } from '../../ui/patterns/Banner';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Textarea } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

export default function ReviewPage() {
  const { targetId = '' } = useParams();
  const eligibility = useProcedure('reputation.eligibility', { targetUserId: targetId });
  const profile = useProcedure('reputation.profile', { userId: targetId, page: 1 });
  const existing = eligibility.data?.existingReview ?? null;
  const name = profile.data?.seller.displayName ?? 'este vendedor';
  const write = useAction('reputation.write', { invalidates: ['reputation.profile', 'reputation.eligibility'], success: `Publicaste tu reseña de ${name}.`, what: 'tu reseña' });
  const edit = useAction('reputation.edit', { invalidates: ['reputation.profile', 'reputation.eligibility'], success: 'Guardaste los cambios de tu reseña.', what: 'tu reseña' });
  const action = existing ? edit : write;
  const [done, setDone] = useState(false);

  const submit = async (rating: number, text: string) => {
    const r = rating as 1 | 2 | 3 | 4 | 5;
    const ok = existing ? await edit.run({ reviewId: existing.reviewId, rating: r, text: text.trim() }) : await write.run({ targetUserId: targetId, rating: r, text: text.trim() });
    if (ok) setDone(true);
  };

  return (
    <section className={styles.narrow}>
      <PageHeading>{existing ? 'Editar reseña' : 'Escribir reseña'}</PageHeading>
      <p>Sobre <Link to={`/perfil/${targetId}`}>{name}</Link></p>
      <QueryView query={eligibility} what="si puedes reseñar" notAvailable={{ message: 'No encontramos este vendedor.' }}>
        {(el) => done ? (
          <Banner tone="done" action={<Link className="button-link" to={`/perfil/${targetId}`}>Ver el perfil</Link>}><p>Tu reseña quedó publicada.</p></Banner>
        ) : !el.eligible && !existing ? (
          <Banner tone="inert"><p>Solo puedes reseñar a una tienda después de recibir un pedido que le compraste en TEZG.</p></Banner>
        ) : (
          <ReviewForm key={existing?.reviewId ?? 'new'} initialRating={existing?.rating ?? 5} initialText={existing?.text ?? ''} hidden={existing?.hidden ?? false}
            editing={Boolean(existing)} action={action} onSubmit={submit} />
        )}
      </QueryView>
    </section>
  );
}

type ReviewAction = ReturnType<typeof useAction<'reputation.write'>> | ReturnType<typeof useAction<'reputation.edit'>>;

/** The form, mounted with the existing review's values (keyed on it), so nothing is copied into state by an effect. */
function ReviewForm({ initialRating, initialText, hidden, editing, action, onSubmit }: { initialRating: number; initialText: string; hidden: boolean; editing: boolean; action: ReviewAction; onSubmit: (rating: number, text: string) => Promise<void> }) {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);
  return (
    <form className={styles.card} onSubmit={(e: FormEvent) => { e.preventDefault(); void onSubmit(rating, text); }} aria-label="Tu reseña">
      {hidden && <Banner tone="inert"><p>TEZG ocultó tu reseña por moderación; los demás no la ven.</p></Banner>}
      <FxRating label="Calificación" value={rating} onChange={setRating} />
      <Textarea label="Tu reseña (opcional)" hint="Cuenta cómo te fue: la entrega, el estado de la carta, la comunicación." maxLength={1000} rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      {action.refusal && <ExplainabilityBanner focusOnMount decision={action.refusal} />}
      {action.failure && <Banner focusOnMount tone="refusal"><p>{action.failure}</p></Banner>}
      <Button type="submit" variant="primary" pending={action.pending}>{editing ? 'Guardar cambios' : 'Publicar reseña'}</Button>
    </form>
  );
}
