// Route guards (FRONTEND_PLAN.md §8, §10). The server is the authority on every rule; these only decide
// what to render before asking it.
//   - RequireSession: a signed-out deep link goes to sign-in and comes back to the same URL.
//   - RequireAdmin, RequireBusiness: anyone else sees the same Not available page as a missing resource,
//     with no "access denied" copy (EXPERIENCE.md → Navigation & resilience).
import { Navigate, Outlet, useLocation } from 'react-router';
import { useViewer, type Viewer } from '../api/session';
import { signInPath } from '../lib/return-path';
import { NotAvailablePage } from '../pages/NotAvailablePage';
import { DelayedLoader } from '../ui/patterns/DelayedLoader';
import { TransportErrorPanel } from '../ui/patterns/TransportErrorPanel';

function Gate({ allow }: { allow: (viewer: Viewer) => boolean }) {
  const viewer = useViewer();
  const location = useLocation();
  if (viewer.isPending) return <DelayedLoader />;
  if (viewer.isError) {
    return <TransportErrorPanel error={viewer.error} what="tu sesión" onRetry={() => void viewer.refetch()} retrying={viewer.isFetching} />;
  }
  if (viewer.data === null) return <Navigate replace to={signInPath(`${location.pathname}${location.search}${location.hash}`)} />;
  return allow(viewer.data) ? <Outlet /> : <NotAvailablePage />;
}

export const RequireSession = () => <Gate allow={() => true} />;
export const RequireAdmin = () => <Gate allow={(v) => v.isAdmin} />;
export const RequireBusiness = () => <Gate allow={(v) => v.sellerKind === 'business'} />;
