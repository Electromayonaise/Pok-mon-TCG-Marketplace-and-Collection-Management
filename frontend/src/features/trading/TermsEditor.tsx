// The terms of a trade offer or counter (TradeTermsDTO): up to 10 offered cards from the catalog, each with its
// condition and quantity (1–4), plus cash in pesos. The listing's one card is always the thing requested.
import { useState } from 'react';
import { cardAlt, CONDITION_LABEL, setAndNumber, useCardEntries } from '../../api/catalog';
import type { InputOf } from '../../api/client';
import { useProcedure } from '../../api/query';
import { cop } from '../../lib/format';
import { CardArt } from '../../ui/patterns/CardArt';
import { Button } from '../../ui/primitives/Button';
import { Select } from '../../ui/primitives/controls';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

export type Terms = InputOf<'trading.offer'>['terms'];
export type OfferedItem = Terms['offeredItems'][number];

const CONDITIONS = ['NM', 'LP', 'MP', 'HP', 'DMG', 'Sealed'] as const;

/** "Charizard ex (NM) ×1 + $20.000", for summaries and the timeline. */
export function TermsSummary({ terms }: { terms: { offeredItems: { itemRef: string; condition: string; qty: number }[]; cashCop: number } }) {
  const entries = useCardEntries(terms.offeredItems.map((i) => i.itemRef));
  const parts = terms.offeredItems.map((i) => `${entries.get(i.itemRef)?.name ?? 'Carta'} (${i.condition})${i.qty > 1 ? ` ×${i.qty}` : ''}`);
  if (terms.cashCop > 0) parts.push(cop(terms.cashCop));
  return <span>{parts.length > 0 ? parts.join(' + ') : 'Nada'}</span>;
}

export function TermsEditor({ value, onChange }: { value: Terms; onChange: (terms: Terms) => void }) {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const results = useProcedure('catalog.browse', { filters: { nameQuery: submitted }, page: 1, pageSize: 8 }, { enabled: submitted.length > 0 });
  const entries = useCardEntries(value.offeredItems.map((i) => i.itemRef));
  const update = (i: number, change: Partial<OfferedItem>) => onChange({ ...value, offeredItems: value.offeredItems.map((it, j) => (j === i ? { ...it, ...change } : it)) });

  return (
    <div>
      <h3>Lo que ofreces</h3>
      {value.offeredItems.length === 0 && <p className={styles.meta}>Aún no agregas cartas. Puedes ofrecer solo dinero.</p>}
      <ul className={styles.rowList}>
        {value.offeredItems.map((item, i) => {
          const card = entries.get(item.itemRef);
          return (
            <li key={`${item.itemRef}-${i}`} className={styles.rowItem}>
              <span>{card?.name ?? 'Carta'}{card ? ` · ${setAndNumber(card)}` : ''}</span>
              <Select label="Estado" value={item.condition} onChange={(e) => update(i, { condition: e.target.value as OfferedItem['condition'] })}
                options={CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABEL[c] ?? c }))} />
              <Select label="Cantidad" value={String(item.qty)} onChange={(e) => update(i, { qty: Number(e.target.value) })}
                options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} />
              <Button variant="quiet" onClick={() => onChange({ ...value, offeredItems: value.offeredItems.filter((_, j) => j !== i) })}>Quitar</Button>
            </li>
          );
        })}
      </ul>
      {value.offeredItems.length < 10 && (
        <>
          <form className={styles.filters} role="search" onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); }}>
            <TextField label="Agregar carta" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca por nombre" />
            <Button type="submit">Buscar</Button>
          </form>
          {results.data && (
            <ul className={styles.rowList} aria-label="Cartas para ofrecer">
              {results.data.entries.map((c) => (
                <li key={c.catalogEntryId} className={styles.rowItem}>
                  <CardArt src={c.imageUrl} alt={cardAlt(c)} size="sm" />
                  <span>{c.name} · {setAndNumber(c)}</span>
                  <Button onClick={() => onChange({ ...value, offeredItems: [...value.offeredItems, { itemRef: c.catalogEntryId, condition: c.kind === 'sealedProduct' ? 'Sealed' : 'NM', qty: 1 }] })}>Ofrecer esta</Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <TextField label="Dinero que agregas (opcional)" hint="En pesos, sin puntos" inputMode="numeric" value={value.cashCop ? String(value.cashCop) : ''}
        onChange={(e) => onChange({ ...value, cashCop: Math.min(100_000_000, Number(e.target.value.replace(/\D/g, '')) || 0) })} />
    </div>
  );
}
