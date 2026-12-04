// Filters, sort and page live in the URL (FRONTEND_PLAN.md §10 → Navigation), so a list is shareable and Back
// restores it. A change of any filter goes back to page 1; changing the page keeps the filters.
import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

export function useUrlState() {
  const [params, setParams] = useSearchParams();
  const get = useCallback((key: string, fallback = '') => params.get(key) ?? fallback, [params]);
  const page = Math.max(1, Number.parseInt(params.get('pagina') ?? '1', 10) || 1);
  const set = useCallback((changes: Record<string, string | null>, { keepPage = false } = {}) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      }
      if (!keepPage && !('pagina' in changes)) next.delete('pagina');
      return next;
    }, { replace: false });
  }, [setParams]);
  const setPage = useCallback((n: number) => set({ pagina: n <= 1 ? null : String(n) }, { keepPage: true }), [set]);
  return { params, get, set, page, setPage };
}
