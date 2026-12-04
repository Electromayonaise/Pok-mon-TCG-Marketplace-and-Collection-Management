// {components.data-table} (DESIGN.md; EXPERIENCE.md → Admin tables): a real <table> with a caption and <th scope>,
// numeric columns right-aligned and tabular. Below 1024 px each row reflows into a stacked card (CSS).
import type { ReactNode } from 'react';
import styles from './patterns.module.css';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  numeric?: boolean;
}

export function DataTable<T>({ caption, columns, rows, rowKey, empty }: { caption: string; columns: readonly Column<T>[]; rows: readonly T[]; rowKey: (row: T) => string; empty?: ReactNode }) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    <div className={styles.tableWrap}>
      <table className={`${styles.table} ${styles.stacking}`}>
        <caption className={styles.caption}>{caption}</caption>
        <thead>
          <tr>{columns.map((c) => <th key={c.key} scope="col" className={c.numeric ? styles.num : undefined}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => <td key={c.key} data-label={c.header} className={c.numeric ? styles.num : undefined}>{c.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
