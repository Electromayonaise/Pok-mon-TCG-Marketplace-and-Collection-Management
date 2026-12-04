// `/estado`: the service status, from the two health probes (FRONTEND_PLAN.md §8 → Public).
import { useQuery } from '@tanstack/react-query';
import { checkHealth } from '../api/health';
import { t } from '../i18n/es-CO';
import { hora } from '../lib/format';
import { DelayedLoader } from '../ui/patterns/DelayedLoader';
import { Button } from '../ui/primitives/Button';
import { PageHeading } from '../ui/primitives/PageHeading';
import styles from './pages.module.css';

type State = 'confirmed' | 'pending' | 'error' | 'inert';

function Row({ label, state, text }: { label: string; state: State; text: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd><span className={styles.state} data-state={state}>{text}</span></dd>
    </div>
  );
}

export default function StatusPage() {
  const health = useQuery({ queryKey: ['health'], queryFn: ({ signal }) => checkHealth(signal), staleTime: 0 });
  const report = health.data;
  const readiness = report?.readiness ?? null;
  return (
    <section className={styles.narrow}>
      <PageHeading>{t.status.title}</PageHeading>
      <p className={styles.meta}>{t.status.lead}</p>
      {health.isPending ? (
        <DelayedLoader />
      ) : report ? (
        <>
          <dl className={styles.facts} aria-busy={health.isFetching || undefined}>
            <Row label={t.status.live} state={report.live ? 'confirmed' : 'error'} text={report.live ? t.status.ok : t.status.down} />
            <Row
              label={t.status.ready}
              state={readiness === null ? 'inert' : readiness.ready ? 'confirmed' : 'pending'}
              text={readiness === null ? t.status.unknown : readiness.ready ? t.status.ok : t.status.notReady}
            />
            {readiness && (
              <>
                <Row label={t.status.database} state={readiness.checks.database === 'ok' ? 'confirmed' : 'error'} text={readiness.checks.database === 'ok' ? t.status.ok : t.status.down} />
                <Row label={t.status.migrations} state={readiness.checks.migrations === 'current' ? 'confirmed' : 'pending'} text={readiness.checks.migrations === 'current' ? t.status.ok : t.status.notReady} />
              </>
            )}
          </dl>
          <p className={styles.meta}>{t.status.checkedAt(hora(health.dataUpdatedAt))}</p>
        </>
      ) : null}
      <Button onClick={() => void health.refetch()} pending={health.isFetching && !health.isPending}>{t.status.check}</Button>
    </section>
  );
}
