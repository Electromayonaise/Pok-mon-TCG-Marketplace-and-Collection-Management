// Navigation within a page: tab-like links (each tab is its own URL, so Back works and a tab is shareable) and
// pagination driven by the URL's `pagina` (or a cursor list). In CRT/VHS the buttons read ◀◀ REW and FF ▶▶.
import { NavLink } from 'react-router';
import { Osd } from './Osd';
import { Button } from './Button';
import styles from './controls.module.css';

export function TabNav({ label, tabs }: { label: string; tabs: readonly { to: string; label: string; count?: number | undefined; end?: boolean }[] }) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      <ul>
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink to={tab.to} end={tab.end ?? true} className={({ isActive }) => (isActive ? styles.tabActive : undefined)}>
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && <span className={styles.count}> {tab.count}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export interface PagerProps {
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  /** "Página 2 de 5", or "Página 2" when the total is unknown. */
  status?: string;
}

export function Pager({ hasPrevious, hasNext, onPrevious, onNext, status }: PagerProps) {
  if (!hasPrevious && !hasNext) return null;
  return (
    <nav aria-label="Paginación" className={styles.pager}>
      {hasPrevious ? <Button onClick={onPrevious}><Osd>◀◀ REW</Osd> Anterior</Button> : <span />}
      {status && <span className={styles.pagerStatus}>{status}</span>}
      {hasNext ? <Button onClick={onNext}>Siguiente <Osd>FF ▶▶</Osd></Button> : <span />}
    </nav>
  );
}
