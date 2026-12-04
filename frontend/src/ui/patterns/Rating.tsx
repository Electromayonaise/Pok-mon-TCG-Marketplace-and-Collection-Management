// {components.rating-summary} and {components.review-card} (DESIGN.md): the average in words and stars, the count,
// and each review with its date and "compra verificada" when it is one.
import { dia } from '../../lib/format';
import styles from './patterns.module.css';

export function Stars({ value, label }: { value: number; label?: string }) {
  const rounded = Math.round(value);
  return (
    <span className={styles.stars} role="img" aria-label={label ?? `${value.toString().replace('.', ',')} de 5`}>
      {'★'.repeat(rounded)}<span className={styles.starsOff}>{'★'.repeat(5 - rounded)}</span>
    </span>
  );
}

export function RatingSummary({ averageTenths, count }: { averageTenths: number | null; count: number }) {
  if (averageTenths === null || count === 0) return <p className={styles.meta}>Todavía no tiene reseñas.</p>;
  const avg = averageTenths / 10;
  return (
    <p className={styles.rating}>
      <Stars value={avg} /> <strong>{avg.toFixed(1).replace('.', ',')}</strong> de 5 · {count === 1 ? '1 reseña' : `${count} reseñas`}
    </p>
  );
}

export function ReviewCard({ rating, text, createdAt, editedAt, purchaseVerified }: { rating: number; text: string; createdAt: string; editedAt: string | null; purchaseVerified: boolean }) {
  return (
    <article className={styles.review}>
      <p><Stars value={rating} /> <span className={styles.meta}>{dia(createdAt)}{editedAt ? ' · editada' : ''}{purchaseVerified ? ' · compra verificada' : ''}</span></p>
      {text && <p>{text}</p>}
    </article>
  );
}
