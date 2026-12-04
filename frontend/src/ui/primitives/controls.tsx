// Native form controls with the accessibility floor of EXPERIENCE.md: a visible label, the constraint stated
// before typing, the error tied with aria-describedby. Consent boxes are never pre-checked by these components.
import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import styles from './controls.module.css';

function describedBy(id: string, hint?: string, error?: string) {
  return [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
}

function Help({ id, hint, error }: { id: string; hint?: string | undefined; error?: string | undefined }) {
  return (
    <>
      {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </>
  );
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  options: readonly { value: string; label: string }[];
  hint?: string | undefined;
  error?: string | undefined;
  id?: string;
  ref?: Ref<HTMLSelectElement>;
}

export function Select({ label, options, hint, error, id, ref, className, ...rest }: SelectProps) {
  const auto = useId();
  const sid = id ?? auto;
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={sid}>{label}</label>
      <select {...rest} ref={ref} id={sid} className={styles.select} aria-invalid={error ? true : undefined} aria-describedby={describedBy(sid, hint, error)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Help id={sid} hint={hint} error={error} />
    </div>
  );
}

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  id?: string;
  /** Shows "n / max" and announces it at 90 % and 100 % (EXPERIENCE.md → Forms). */
  maxLength?: number;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({ label, hint, error, id, maxLength, ref, className, value, ...rest }: TextareaProps) {
  const auto = useId();
  const tid = id ?? auto;
  const length = typeof value === 'string' ? [...value].length : 0;
  const near = maxLength !== undefined && length >= maxLength * 0.9;
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={tid}>{label}</label>
      {hint && <p id={`${tid}-hint`} className={styles.hint}>{hint}</p>}
      <textarea {...rest} ref={ref} id={tid} value={value} maxLength={maxLength} className={styles.textarea} aria-invalid={error ? true : undefined} aria-describedby={describedBy(tid, hint, error)} />
      {maxLength !== undefined && (
        <p className={styles.counter} aria-live={near ? 'polite' : 'off'}>{length} / {maxLength}</p>
      )}
      {error && <p id={`${tid}-error`} className={styles.error}>{error}</p>}
    </div>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: ReactNode;
  error?: string | undefined;
  id?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({ label, error, id, ref, className, ...rest }: CheckboxProps) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <div className={[styles.checkField, className].filter(Boolean).join(' ')}>
      <input {...rest} ref={ref} id={cid} type="checkbox" className={styles.checkbox} aria-invalid={error ? true : undefined} aria-describedby={error ? `${cid}-error` : undefined} />
      <label htmlFor={cid}>{label}</label>
      {error && <p id={`${cid}-error`} className={styles.error}>{error}</p>}
    </div>
  );
}

/** A short label for a fact about an item ("abierta a intercambios"). `special` uses mint, never for a state. */
export function Tag({ children, special = false }: { children: ReactNode; special?: boolean }) {
  return <span className={special ? `${styles.tag} ${styles.special}` : styles.tag}>{children}</span>;
}
