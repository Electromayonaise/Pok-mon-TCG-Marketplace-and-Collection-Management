// /cerca — 3.1 Nearby (FRONTEND_PLAN.md §8): listings ranked by distance from a city or the person's own location,
// with filters for distance, condition, price and purchasable-only, all in the URL. The header is the Topography
// background standing in for map tiles the product does not have; "searching" shows GridScan.
import { useState } from 'react';
import { isRefusal } from '../../api/errors';
import { useProcedure } from '../../api/query';
import { useUrlState } from '../../lib/url-state';
import { Background } from '../../ui/fx/Background';
import { EmptyState, Meta } from '../../ui/patterns/basics';
import { ExplainabilityBanner } from '../../ui/patterns/ExplainabilityBanner';
import { ListingList } from '../../ui/patterns/ListingRow';
import { QueryView } from '../../ui/patterns/QueryView';
import { Button } from '../../ui/primitives/Button';
import { Checkbox, Select } from '../../ui/primitives/controls';
import { Pager } from '../../ui/primitives/nav';
import { PageHeading } from '../../ui/primitives/PageHeading';
import { TextField } from '../../ui/primitives/TextField';
import styles from '../../ui/patterns/page.module.css';

export const CITIES = {
  bogota: { label: 'Bogotá', lat: 4.6533, lng: -74.0836 },
  medellin: { label: 'Medellín', lat: 6.2442, lng: -75.5812 },
  cali: { label: 'Cali', lat: 3.4516, lng: -76.532 },
  barranquilla: { label: 'Barranquilla', lat: 10.9685, lng: -74.7813 },
  bucaramanga: { label: 'Bucaramanga', lat: 7.1193, lng: -73.1227 },
  cartagena: { label: 'Cartagena', lat: 10.391, lng: -75.4794 },
} as const;
type CityKey = keyof typeof CITIES;

const RADII = ['5', '10', '25', '50', '100', '300'];
const CONDITIONS = [['NM', 'NM'], ['LP', 'LP'], ['MP', 'MP'], ['HP', 'HP'], ['DMG', 'DMG'], ['Sealed', 'Sellado']] as const;

export default function NearbyPage() {
  const { get, set, page, setPage } = useUrlState();
  const city = (get('ciudad', 'bogota') in CITIES ? get('ciudad', 'bogota') : 'bogota') as CityKey;
  const lat = Number(get('lat')) || CITIES[city].lat;
  const lng = Number(get('lng')) || CITIES[city].lng;
  const radiusKm = Number(get('radio', '25'));
  const conditions = get('estado').split(',').filter(Boolean);
  const maxPrice = Number(get('max')) || undefined;
  const purchasableOnly = get('comprables') === '1';
  const [locating, setLocating] = useState<'idle' | 'busy' | 'denied'>('idle');
  const [maxDraft, setMaxDraft] = useState(get('max'));

  const search = useProcedure('discovery.search', {
    view: 'listings',
    area: { lat, lng, radiusKm },
    ...(conditions.length ? { condition: conditions as ('NM' | 'LP' | 'MP' | 'HP' | 'DMG' | 'Sealed')[] } : {}),
    ...(maxPrice ? { maxPriceCop: maxPrice } : {}),
    ...(purchasableOnly ? { purchasableOnly: true } : {}),
    page,
    pageSize: 24,
  }, { placeholderData: (previous) => previous });

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) return setLocating('denied');
    setLocating('busy');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating('idle'); set({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) }); },
      () => setLocating('denied'),
      { maximumAge: 600_000, timeout: 10_000 },
    );
  };

  const toggleCondition = (value: string, on: boolean) => {
    const next = on ? [...conditions, value] : conditions.filter((c) => c !== value);
    set({ estado: next.join(',') || null });
  };

  return (
    <section>
      <div className={styles.hero} style={{ padding: 'var(--space-8) var(--space-6)' }}>
        <Background name={search.isFetching ? 'GridScan' : 'Topography'} />
        <PageHeading>Cerca de ti</PageHeading>
        <p>Publicaciones ordenadas por distancia {get('lat') ? 'desde tu ubicación' : `desde ${CITIES[city].label}`}.</p>
      </div>

      <div className={styles.filterRow}>
        <Select label="Ciudad" value={get('lat') ? '' : city} onChange={(e) => set({ ciudad: e.target.value || null, lat: null, lng: null })}
          options={[...(get('lat') ? [{ value: '', label: 'Mi ubicación' }] : []), ...Object.entries(CITIES).map(([value, c]) => ({ value, label: c.label }))]} />
        <Button onClick={useMyLocation} pending={locating === 'busy'} pendingLabel="Ubicando…">Usar mi ubicación</Button>
        <Select label="Distancia máxima" value={String(radiusKm)} onChange={(e) => set({ radio: e.target.value === '25' ? null : e.target.value })}
          options={RADII.map((r) => ({ value: r, label: `${r} km` }))} />
      </div>
      {locating === 'denied' && <p className={styles.meta}>No pudimos usar tu ubicación. Elige tu ciudad en la lista.</p>}

      <details className={styles.card}>
        <summary>Más filtros</summary>
        <fieldset style={{ border: 0, padding: 0, marginTop: 'var(--space-3)' }}>
          <legend>Estado de la carta</legend>
          <div className={styles.actions}>
            {CONDITIONS.map(([value, label]) => (
              <Checkbox key={value} label={label} checked={conditions.includes(value)} onChange={(e) => toggleCondition(value, e.target.checked)} />
            ))}
          </div>
        </fieldset>
        <form className={styles.filters} onSubmit={(e) => { e.preventDefault(); set({ max: maxDraft.replace(/\D/g, '') || null }); }}>
          <TextField label="Precio máximo (COP)" hint="Sin puntos ni decimales" inputMode="numeric" value={maxDraft} onChange={(e) => setMaxDraft(e.target.value)} />
          <Button type="submit">Aplicar precio</Button>
        </form>
        <Checkbox label="Solo las que se pueden comprar en TEZG" checked={purchasableOnly} onChange={(e) => set({ comprables: e.target.checked ? '1' : null })} />
      </details>

      <QueryView query={search} what="las publicaciones cercanas">
        {(data) => (
          <>
            {data.results.length === 0 ? (
              <EmptyState action={<Button onClick={() => set({ radio: String(Math.min(300, radiusKm * 2)) })}>Ampliar a {Math.min(300, radiusKm * 2)} km</Button>}>
                Ninguna publicación coincide con estos filtros dentro de {radiusKm} km.
              </EmptyState>
            ) : (
              <ListingList rows={data.results} label="Publicaciones cercanas" />
            )}
            {data.excluded.unusableLocation > 0 && <Meta>{data.excluded.unusableLocation} publicaciones no aparecen porque no tienen una ubicación válida.</Meta>}
            <Pager hasPrevious={page > 1} hasNext={data.results.length === 24} onPrevious={() => setPage(page - 1)} onNext={() => setPage(page + 1)} status={`Página ${page}`} />
          </>
        )}
      </QueryView>
      {search.isError && isRefusal(search.error) && search.error.code === 'SearchFilterTooBroad' && <ExplainabilityBanner decision={search.error.decision} />}
    </section>
  );
}
