// Catalog reads every area shares. Listing reads carry catalog ids, not names (FRONTEND_PLAN.md §2, "Listing reads
// are thin"), so a row resolves its card through `discovery.cardDetail`, cached for five minutes per card: a page of
// 24 listings costs at most one request per distinct card, and the next page reuses them.
import { useQueries, useQuery } from '@tanstack/react-query';
import { call, type OutputOf } from './client';
import { procedureKey } from './query';

export type CardDetail = OutputOf<'discovery.cardDetail'>;
export type CatalogEntry = CardDetail['entry'];

const FIVE_MINUTES = 5 * 60_000;

const detailQuery = (catalogEntryId: string) => ({
  queryKey: procedureKey('discovery.cardDetail', { catalogEntryId, area: null }),
  queryFn: ({ signal }: { signal: AbortSignal }) => call('discovery.cardDetail', { catalogEntryId, area: null }, { signal }),
  staleTime: FIVE_MINUTES,
});

export function useCardEntry(catalogEntryId: string | null | undefined) {
  return useQuery({ ...detailQuery(catalogEntryId ?? ''), enabled: Boolean(catalogEntryId) });
}

/** The entries of many cards at once, keyed by id; missing ones are simply absent while they load. */
export function useCardEntries(ids: readonly string[]): Map<string, CatalogEntry> {
  const distinct = [...new Set(ids)];
  const results = useQueries({ queries: distinct.map((id) => detailQuery(id)) });
  const map = new Map<string, CatalogEntry>();
  results.forEach((r) => { if (r.data) map.set(r.data.entry.catalogEntryId, r.data.entry); });
  return map;
}

/** "Escarlata y Púrpura—151 · #006". */
export function setAndNumber(entry: Pick<CatalogEntry, 'number'> & { setName?: string | undefined }): string {
  return `${entry.setName ?? 'Colección'} · #${entry.number}`;
}

/** The accessible name of a card's picture: "Charizard ex, Escarlata y Púrpura—151 #006". */
export function cardAlt(entry: Pick<CatalogEntry, 'name' | 'number'> & { setName?: string | undefined }): string {
  return `${entry.name}, ${entry.setName ?? 'colección'} #${entry.number}`;
}

export const KIND_LABEL: Record<CatalogEntry['kind'], string> = { card: 'Carta', sealedProduct: 'Producto sellado' };

export const CONDITION_LABEL: Record<string, string> = {
  NM: 'Casi nueva (NM)', LP: 'Poco jugada (LP)', MP: 'Jugada (MP)', HP: 'Muy jugada (HP)', DMG: 'Dañada (DMG)', Sealed: 'Sellado',
};
