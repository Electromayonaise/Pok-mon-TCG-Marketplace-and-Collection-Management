// A labelled input (EXPERIENCE.md → Accessibility Floor → Forms): a visible <label>, the constraint stated
// before typing, and the error tied to the input with aria-describedby.
import { useId, type InputHTMLAttributes, type Ref } from 'react';
import styles from './primitives.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  /** The constraint, shown before typing ("Mínimo 10 caracteres"). */
  hint?: string | undefined;
  error?: string | undefined;
  id?: string;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, hint, error, id, className, ref, ...rest }: TextFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={inputId}>{label}</label>
      {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
      <input
        {...rest}
        ref={ref}
        id={inputId}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {error && <p id={errorId} className={styles.fieldError}>{error}</p>}
    </div>
  );
}
