// The loading state (EXPERIENCE.md → State Patterns → Loading): nothing for the first 300 ms, so fast
// answers never flicker, then a static placeholder. Phase 2 swaps the placeholder for LatticeLoader in
// Classic and the tracking bar in CRT/VHS; the timing and the announcement stay.
import { useEffect, useState } from 'react';
import { t } from '../../i18n/es-CO';
import styles from './patterns.module.css';

export const LOADER_DELAY_MS = 300;

export function DelayedLoader({ label = t.state.loading }: { label?: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), LOADER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className={styles.loader} role="status" aria-live="polite">
      <span className={styles.loaderBar} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
