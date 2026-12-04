// The error boundary of each route (FRONTEND_PLAN.md §10 → Performance and resilience). A route that fails to
// render or to load its code shows the transport error state with "Reintentar", inside the shell.
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { isNotAvailable } from '../api/errors';
import { NotAvailablePage } from '../pages/NotAvailablePage';
import { TransportErrorPanel } from '../ui/patterns/TransportErrorPanel';

export function RouteError() {
  const error = useRouteError();
  if ((isRouteErrorResponse(error) && error.status === 404) || isNotAvailable(error)) return <NotAvailablePage />;
  // A lazy route whose chunk cannot be fetched is a lost connection as far as the person can tell.
  return <TransportErrorPanel error={error} what="esta página" onRetry={() => window.location.reload()} />;
}
