// The error summary (EXPERIENCE.md → Component Patterns → Forms): every field problem at once, each an
// in-page link to its field. It takes focus when it appears after a submit.
import { useEffect, useRef } from 'react';
import { t } from '../../i18n/es-CO';
import styles from './patterns.module.css';

export interface SummaryItem {
  /** The id of the input the item links to. */
  fieldId: string;
  message: string;
}

export function ErrorSummary({ items, title }: { items: SummaryItem[]; title?: string | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  const count = items.length;
  useEffect(() => {
    if (count > 0) ref.current?.focus();
  }, [count]);
  if (count === 0) return null;
  return (
    <div ref={ref} className={`${styles.banner} ${styles.refusal}`} tabIndex={-1} role="group" aria-labelledby="error-summary-title">
      <p id="error-summary-title" className={styles.bannerTitle}>{title ?? t.form.summary(count)}</p>
      <ul className={styles.summaryList}>
        {items.map((item) => (
          <li key={item.fieldId}>
            <a
              href={`#${item.fieldId}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(item.fieldId)?.focus();
              }}
            >
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
