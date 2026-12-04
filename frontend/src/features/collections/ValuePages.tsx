// /coleccion/:id/valor — 10.1 Value, and /coleccion/:id/valor/historial — 10.2 History (FRONTEND_PLAN.md §8). The total
// in pesos counts up (the final figure is in the DOM from the first frame), the trend over 7, 30, 90 or 365 days
// reads "what your current cards were worth", cards that cannot be valued are listed with the reason, and the
// history is a line chart with its table.
import { Link, useParams } from 'react-router';
import { useProcedure } from '../../api/query';
import { cop, dia } from '../../lib/format';
import { useUrlState } from '../../lib/url-state';
import { FxCountUp, FxSegment } from '../../ui/fx/adapters';
import { Facts, Meta, Trend } from '../../ui/patterns/basics';
import { Banner } from '../../ui/patterns/Banner';
import { QueryView } from '../../ui/patterns/QueryView';
import { ValuationChart } from '../../ui/patterns/ValuationChart';
import { Select } from '../../ui/primitives/controls';
import { PageHeading } from '../../ui/primitives/PageHeading';
import styles from '../../ui/patterns/page.module.css';

const PERIODS = [{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }, { value: '90', label: '90 días' }, { value: '365', label: '1 año' }];
const NOT_VALUED: Record<string, string> = { ExternalEntryNotInCatalog: 'agregada por enlace, no está en el catálogo', NoReferencePrice: 'aún no hay precio de referencia' };

export function ValuePage() {
  const { collectionId = '' } = useParams();
  const { get, set } = useUrlState();
  const period = Number(get('periodo', '30')) as 7 | 30 | 90 | 365;
  const value = useProcedure('valuation.current', { collectionId });
  const trend = useProcedure('valuation.trend', { collectionId, period });
  return (
    <section className={styles.narrow}>
      <PageHeading>Valor de la colección</PageHeading>
      <p><Link to={`/coleccion/${collectionId}`}>Volver a la carpeta</Link></p>
      <QueryView query={value} what="el valor de tu colección" notAvailable={{ message: 'No encontramos esta colección en tu cuenta.', back: { to: '/coleccion', label: 'Volver a Mi colección' } }}>
        {(v) => (
          <>
            <p className={styles.card} style={{ fontSize: '2rem', fontWeight: 600 }}><FxCountUp value={v.totalCop} format={(n) => cop(n)} prefix="$" /></p>
            <Meta>{v.valuedCount === 1 ? '1 carta valorada' : `${v.valuedCount} cartas valoradas`} · al {dia(v.asOf)}</Meta>
            {v.staleCount > 0 && <Banner tone="notice"><p>{v.staleCount === 1 ? '1 carta tiene' : `${v.staleCount} cartas tienen`} un precio desactualizado: el feed no se actualiza desde hace días.</p></Banner>}
            <FxSegment label="Período" value={String(period)} onChange={(p) => set({ periodo: p === '30' ? null : p })} options={PERIODS} />
            {trend.data && (
              <Facts items={[
                { label: 'Tus cartas actuales valían', value: cop(trend.data.valueAtStartCop) },
                { label: 'Valen hoy', value: cop(trend.data.valueNowCop) },
                { label: 'Cambio', value: <Trend hundredths={trend.data.changePercentHundredths} /> },
                { label: 'El mercado en general', value: <Trend hundredths={trend.data.marketChangePercentHundredths} /> },
              ]} />
            )}
            {v.notValued.length > 0 && (
              <>
                <h2>No valoradas</h2>
                <ul>{v.notValued.map((n) => <li key={n.entryId}>Una carta {NOT_VALUED[n.reasonCode] ?? 'sin valor'}</li>)}</ul>
              </>
            )}
            <p><Link className="button-link" to={`/coleccion/${collectionId}/valor/historial`}>Ver historial</Link></p>
          </>
        )}
      </QueryView>
    </section>
  );
}

export function HistoryPage() {
  const { collectionId = '' } = useParams();
  const { get, set } = useUrlState();
  const days = Number(get('dias', '90'));
  const history = useProcedure('valuation.history', { collectionId, days });
  return (
    <section>
      <PageHeading>Historial de valor</PageHeading>
      <p><Link to={`/coleccion/${collectionId}/valor`}>Volver al valor</Link></p>
      <Select label="Mostrar" value={String(days)} onChange={(e) => set({ dias: e.target.value === '90' ? null : e.target.value })}
        options={[{ value: '30', label: 'Últimos 30 días' }, { value: '90', label: 'Últimos 90 días' }, { value: '365', label: 'Último año' }]} />
      <QueryView query={history} what="el historial">
        {(h) => h.points.length === 0 ? <p>Aún no hay historial para esta colección.</p> : (
          <>
            <Meta>Lo que valían tus cartas actuales en cada fecha. Los tramos punteados usan un precio desactualizado.</Meta>
            <ValuationChart label="Valor de la colección" points={h.points.map((p) => ({ at: `${p.date}T12:00:00Z`, cop: p.valueCop, stale: p.stale }))} />
          </>
        )}
      </QueryView>
    </section>
  );
}
