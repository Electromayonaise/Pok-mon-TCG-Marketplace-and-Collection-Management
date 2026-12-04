// /actividad/sugerencias — 9.4 Prompts (FRONTEND_PLAN.md §8): after a purchase closes, TEZG offers to add what you
// bought to a collection. Accept into one of yours, or dismiss. A prompt resolved in another tab re-renders as such.
import { useState } from 'react';
import { Link } from 'react-router';
import { useProcedure } from '../../api/query';
import { dia } from '../../lib/format';
import { EmptyState, StateIndicator } from '../../ui/patterns/basics';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Button } from '../../ui/primitives/Button';
import { Select } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';
import { ActivityNav } from '../../ui/patterns/ActivityNav';

type Prompt = { promptId: string; orderId: string; lineCount: number; status: 'Pending' | 'Accepted' | 'Dismissed'; acceptedIntoCollectionId: string | null; createdAt: string };

function PromptItem({ p, collections }: { p: Prompt; collections: { collectionId: string; name: string }[] }) {
  const [target, setTarget] = useState(collections[0]?.collectionId ?? '');
  const accept = useAction('collections.prompts.accept', { invalidates: ['collections.prompts.list', 'collections.list'], success: 'Agregaste tu compra a la colección.', what: 'la sugerencia' });
  const dismiss = useAction('collections.prompts.dismiss', { invalidates: ['collections.prompts.list'], success: 'Descartaste la sugerencia.', what: 'la sugerencia' });
  return (
    <li className={styles.rowItem}>
      <div>
        <h3>{p.lineCount === 1 ? '1 carta de tu pedido' : `${p.lineCount} cartas de tu pedido`}</h3>
        <p className={styles.meta}>Pedido recibido el {dia(p.createdAt)} · <Link to={`/pedidos/${p.orderId}`}>Ver pedido</Link></p>
        {p.status === 'Accepted' && <StateIndicator state="confirmed">Agregada a tu colección</StateIndicator>}
        {p.status === 'Dismissed' && <StateIndicator state="inert">Descartada</StateIndicator>}
      </div>
      {p.status === 'Pending' && (
        <div className={styles.filterRow}>
          {collections.length > 0 ? (
            <>
              <Select label="Agregar a" value={target} onChange={(e) => setTarget(e.target.value)} options={collections.map((c) => ({ value: c.collectionId, label: c.name }))} />
              <Button variant="primary" pending={accept.pending} onClick={() => void accept.run({ promptId: p.promptId, collectionId: target })}>Agregar</Button>
            </>
          ) : <Link className="button-link" to="/coleccion">Crea una colección primero</Link>}
          <Button pending={dismiss.pending} onClick={() => void dismiss.run({ promptId: p.promptId })}>Descartar</Button>
        </div>
      )}
      {accept.refusal && <ExplainabilityBanner focusOnMount decision={accept.refusal} />}
      {dismiss.refusal && <ExplainabilityBanner focusOnMount decision={dismiss.refusal} />}
    </li>
  );
}

export default function PromptsPage() {
  const prompts = useProcedure('collections.prompts.list', {});
  const collections = useProcedure('collections.list', {});
  return (
    <section>
      <PageHeading>Actividad</PageHeading>
      <ActivityNav />
      <QueryView query={prompts} what="tus sugerencias">
        {(data) => data.prompts.length === 0 ? <EmptyState>No tienes sugerencias. Cuando recibas una compra, te ofreceremos agregarla a tu colección.</EmptyState> : (
          <ul className={styles.rowList} aria-label="Sugerencias">
            {data.prompts.map((p) => <PromptItem key={p.promptId} p={p} collections={collections.data?.collections ?? []} />)}
          </ul>
        )}
      </QueryView>
    </section>
  );
}
