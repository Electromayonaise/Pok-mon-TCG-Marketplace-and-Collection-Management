// A native button with the in-flight rules of EXPERIENCE.md → Interaction Primitives: while its own
// request runs it is disabled (no double submit), shows a spinner from 300 ms, and says "Sigue en proceso…"
// from 10 s. It is disabled for no other reason: an unavailable action is replaced by a banner instead.
import { useEffect, useState, type ButtonHTMLAttributes } from 'react';
import { t } from '../../i18n/es-CO';
import styles from './primitives.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'quiet';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'> {
  variant?: ButtonVariant;
  /** True while this button's own request is in flight. */
  pending?: boolean;
  /** The label while pending, e.g. "Ingresando…". */
  pendingLabel?: string;
}

const SPINNER_AFTER_MS = 300;
const STILL_WORKING_AFTER_MS = 10_000;

export function Button({ variant = 'secondary', pending = false, pendingLabel, children, className, type = 'button', ...rest }: ButtonProps) {
  const stage = usePendingStage(pending);
  return (
    <button
      {...rest}
      type={type}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {stage !== 'idle' && stage !== 'pressed' && <span className={styles.spinner} aria-hidden="true" />}
      <span>{stage === 'slow' ? t.state.stillWorking : pending && pendingLabel ? pendingLabel : children}</span>
    </button>
  );
}

type Stage = 'idle' | 'pressed' | 'spinner' | 'slow';

function usePendingStage(pending: boolean): Stage {
  // How far the current request has got. Only the timers write it; `idle` comes from `pending` itself.
  const [elapsed, setElapsed] = useState<Exclude<Stage, 'idle'>>('pressed');
  useEffect(() => {
    if (!pending) return;
    const spinner = setTimeout(() => setElapsed('spinner'), SPINNER_AFTER_MS);
    const slow = setTimeout(() => setElapsed('slow'), STILL_WORKING_AFTER_MS);
    return () => {
      clearTimeout(spinner);
      clearTimeout(slow);
      setElapsed('pressed');
    };
  }, [pending]);
  return pending ? elapsed : 'idle';
}
