// Small patterns of DESIGN.md: the state indicator (four classes, always a dot or glyph plus a text label), the
// price figure, the empty state and the section header.
import type { ReactNode } from 'react';
import { cop, percent } from '../../lib/format';
import styles from './patterns.module.css';

export type StateClass = 'confirmed' | 'pending' | 'error' | 'inert';

/** {components.state-indicator}: colour never carries meaning alone; the label is always there. */
export function StateIndicator({ state, children }: { state: StateClass; children: ReactNode }) {
  return <span className={styles.state} data-state={state}>{children}</span>;
}

/** {components.price-block}: "$45.000", tabular; `suffix` adds "COP" where USD is also on screen. */
export function Price({ value, suffix = false, size = 'md' }: { value: number; suffix?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={styles.price} data-size={size}>{cop(value, { suffix })}</span>;
}

/** A trend: glyph, sign and words, never colour alone (EXPERIENCE.md → Accessibility Floor). */
export function Trend({ hundredths }: { hundredths: number | null }) {
  if (hundredths === null) return <span className={styles.meta}>Sin tendencia</span>;
  const value = hundredths / 100;
  const glyph = value > 0 ? '▲' : value < 0 ? '▼' : '■';
  return (
    <span className={styles.trend} data-direction={value > 0 ? 'up' : value < 0 ? 'down' : 'flat'}>
      <span aria-hidden="true">{glyph} </span>{percent(value)}
    </span>
  );
}

/** {components.empty-state}: one factual sentence and the next step. */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <p>{children}</p>
      {action && <div>{action}</div>}
    </div>
  );
}

export function SectionHeader({ title, children, level = 2 }: { title: string; children?: ReactNode; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className={styles.sectionHeader}>
      <Heading>{title}</Heading>
      {children && <div className={styles.sectionActions}>{children}</div>}
    </div>
  );
}

/** A "label: value" list, for facts about a thing. */
export function Facts({ items }: { items: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className={styles.facts}>
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Meta({ children }: { children: ReactNode }) {
  return <p className={styles.meta}>{children}</p>;
}
