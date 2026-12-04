// The transport error state (EXPERIENCE.md → State Patterns → Error): it names what failed to load and why,
// and offers "Reintentar". Never a bare "Intenta más tarde".
import { isTransportError } from '../../api/errors';
import { t } from '../../i18n/es-CO';
import { Button } from '../primitives/Button';
import { Banner } from './Banner';

export function transportMessage(error: unknown, what: string): string {
  if (isTransportError(error)) {
    if (error.failure === 'offline') return t.transport.offline(what);
    if (error.failure === 'timeout') return t.transport.timeout(what);
  }
  return t.transport.server(what);
}

export function TransportErrorPanel({ error, what, onRetry, retrying = false }: { error: unknown; what: string; onRetry: () => void; retrying?: boolean }) {
  return (
    <Banner tone="refusal" action={<Button onClick={onRetry} pending={retrying}>{t.state.retry}</Button>}>
      <p>{transportMessage(error, what)}</p>
    </Banner>
  );
}
