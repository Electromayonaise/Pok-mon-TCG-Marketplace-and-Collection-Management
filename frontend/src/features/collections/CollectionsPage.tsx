// /coleccion — 9.1 Collections (FRONTEND_PLAN.md §8): every collection with its card count, create one, rename one,
// delete one after a native confirmation that restates the consequence. Tabs lead to the wishlist.
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useProcedure } from '../../api/query';
import { FxFade } from '../../ui/fx/adapters';
import { EmptyState } from '../../ui/patterns/basics';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { QueryView } from '../../ui/patterns/QueryView';
import { useAction } from '../../ui/patterns/useAction';
import { Banner } from '../../ui/patterns/Banner';
import { Button } from '../../ui/primitives/Button';
import { ConfirmDialog } from '../../ui/primitives/ConfirmDialog';
import { TabNav } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

export const COLLECTION_TABS = [
  { to: '/coleccion', label: 'Colecciones' },
  { to: '/coleccion/deseos', label: 'Lista de deseos' },
];

type Row = { collectionId: string; name: string; entryCount: number };

function CollectionItem({ c }: { c: Row }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(c.name);
  const [confirming, setConfirming] = useState(false);
  const rename = useAction('collections.rename', { invalidates: ['collections.list'], success: 'Cambiaste el nombre de la colección.', what: 'el cambio de nombre' });
  const remove = useAction('collections.delete', { invalidates: ['collections.list'], success: `Eliminaste «${c.name}».`, what: 'la eliminación' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await rename.run({ collectionId: c.collectionId, name: name.trim() })) setRenaming(false);
  };
  return (
    <li className={styles.rowItem}>
      <div>
        <h3><Link to={`/coleccion/${c.collectionId}`}>{c.name}</Link></h3>
        <p className={styles.meta}>{c.entryCount === 1 ? '1 carta' : `${c.entryCount} cartas`} · <Link to={`/coleccion/${c.collectionId}/valor`}>Ver valor</Link></p>
      </div>
      {renaming ? (
        <form onSubmit={submit} className={styles.actions}>
          <TextField label="Nuevo nombre" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" variant="primary" pending={rename.pending}>Guardar</Button>
          <Button onClick={() => { setRenaming(false); setName(c.name); }}>Cancelar</Button>
        </form>
      ) : (
        <div className={styles.actions}>
          <Button onClick={() => setRenaming(true)}>Cambiar nombre</Button>
          <Button variant="destructive" onClick={() => setConfirming(true)}>Eliminar</Button>
        </div>
      )}
      {rename.refusal && <ExplainabilityBanner focusOnMount decision={rename.refusal} />}
      {rename.issues.length > 0 && <Banner tone="refusal"><p>{rename.issues.map((i) => i.issue).join(' ')}</p></Banner>}
      {remove.refusal && <ExplainabilityBanner focusOnMount decision={remove.refusal} />}
      <ConfirmDialog open={confirming} title={`¿Eliminar «${c.name}»?`} confirmLabel="Eliminar colección" pending={remove.pending}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => { if (await remove.run({ collectionId: c.collectionId, confirm: true })) setConfirming(false); }}>
        <p>Se eliminará «{c.name}» y {c.entryCount === 1 ? 'su carta' : `sus ${c.entryCount} cartas`}. Esto no se puede deshacer.</p>
      </ConfirmDialog>
    </li>
  );
}

export default function CollectionsPage() {
  const list = useProcedure('collections.list', {});
  const [name, setName] = useState('');
  const create = useAction('collections.create', { invalidates: ['collections.list'], success: (o) => `Creaste la colección «${o.name}».`, what: 'la colección' });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await create.run({ name: name.trim() })) setName('');
  };
  return (
    <section>
      <PageHeading>Mi colección</PageHeading>
      <TabNav label="Mi colección" tabs={COLLECTION_TABS} />
      <form className={styles.filters} onSubmit={submit} aria-label="Crear colección">
        <TextField label="Nueva colección" hint="Hasta 60 caracteres. Ej.: Promos 2024" value={name} maxLength={60} onChange={(e) => setName(e.target.value)}
          error={create.issues.find((i) => i.field === 'name')?.issue} />
        <Button type="submit" variant="primary" pending={create.pending}>Crear</Button>
      </form>
      {create.refusal && <ExplainabilityBanner focusOnMount decision={create.refusal} />}
      <QueryView query={list} what="tus colecciones">
        {(data) => data.collections.length === 0 ? (
          <EmptyState action={<Link className="button-link primary" to="/catalogo">Buscar cartas para agregar</Link>}>
            Aún no tienes colecciones. Crea una o agrega una carta desde el catálogo: te armamos «General».
          </EmptyState>
        ) : (
          <FxFade>
            <ul className={styles.rowList} aria-label="Tus colecciones">
              {data.collections.map((c) => <CollectionItem key={c.collectionId} c={c} />)}
            </ul>
          </FxFade>
        )}
      </QueryView>
    </section>
  );
}
