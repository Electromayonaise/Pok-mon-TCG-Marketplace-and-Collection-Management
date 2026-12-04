// The states of a read, in one place (EXPERIENCE.md → State Patterns): Loading (after 300 ms), Transport error with
// "Reintentar", Not available for what the caller may not see, a Refusal as an explainability banner, then Success.
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { isNotAvailable, isRefusal } from '../../api/errors';
import { t } from '../../i18n/es-CO';
import { DelayedLoader } from './DelayedLoader';
import { ExplainabilityBanner } from './ExplainabilityBanner';
import { NotAvailable } from './NotAvailable';
import { TransportErrorPanel } from './TransportErrorPanel';

export interface QueryViewProps<T> {
  query: UseQueryResult<T, Error>;
  /** What failed to load, for the transport message: "tus pedidos". */
  what: string;
  children: (data: T) => ReactNode;
  notAvailable?: { message?: string; back?: { to: string; label: string } };
}

export function QueryView<T>({ query, what, children, notAvailable }: QueryViewProps<T>) {
  if (query.isPending) return <DelayedLoader />;
  if (query.isError) {
    const error = query.error;
    if (isNotAvailable(error)) return <NotAvailable message={notAvailable?.message ?? t.notAvailable.page} {...(notAvailable?.back ? { back: notAvailable.back } : {})} />;
    if (isRefusal(error)) return <ExplainabilityBanner decision={error.decision} />;
    return <TransportErrorPanel error={error} what={what} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return <>{children(query.data)}</>;
}
