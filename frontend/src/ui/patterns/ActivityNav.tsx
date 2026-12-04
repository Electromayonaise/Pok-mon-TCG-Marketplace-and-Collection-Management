// The tabs of the Actividad root (EXPERIENCE.md → Information Architecture): Pedidos · Intercambios · Mensajes ·
// Sugerencias. The unread messages and pending prompts show as counts, the only notification surface (no push).
import { useProcedure } from '../../api/query';
import { TabNav } from '../primitives/nav';

export function ActivityNav() {
  const inbox = useProcedure('messaging.inbox', { cursor: null }, { staleTime: 30_000 });
  const prompts = useProcedure('collections.prompts.list', { status: 'Pending' }, { staleTime: 30_000 });
  const unread = inbox.data?.rows.filter((r) => !r.muted).reduce((n, r) => n + r.unread, 0) ?? 0;
  return (
    <TabNav label="Actividad" tabs={[
      { to: '/actividad/pedidos', label: 'Pedidos' },
      { to: '/actividad/intercambios', label: 'Intercambios' },
      { to: '/mensajes', label: 'Mensajes', count: unread },
      { to: '/actividad/sugerencias', label: 'Sugerencias', count: prompts.data?.prompts.length ?? 0 },
    ]} />
  );
}
