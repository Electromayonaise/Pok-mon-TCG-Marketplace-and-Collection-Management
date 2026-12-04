// A banner in one of the tones of EXPERIENCE.md → Outcome → banner mapping. Phase 1 needs the plain form:
// a message and at most one action. The full ExplainabilityBanner, with the "¿Por qué?" disclosure built
// from a Decision's citations, arrives with the design system in Phase 2 and wraps this one.
import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import styles from './patterns.module.css';

export type BannerTone = 'refusal' | 'notice' | 'inert' | 'done';

export interface BannerProps {
  tone: BannerTone;
  title?: string;
  children: ReactNode;
  /** The one next step, if any. */
  action?: ReactNode;
  ref?: Ref<HTMLDivElement> | undefined;
  /** Take focus when it appears: a refusal of the person's own action (EXPERIENCE.md → Accessibility Floor → Focus). */
  focusOnMount?: boolean;
}

const GLYPH: Record<BannerTone, string> = { refusal: '!!', notice: '..', inert: '--', done: 'OK' };

export function Banner({ tone, title, children, action, ref, focusOnMount = false }: BannerProps) {
  const own = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focusOnMount) own.current?.focus(); }, [focusOnMount]);
  return (
    <div ref={(el) => { own.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }} className={`${styles.banner} ${styles[tone]}`} tabIndex={-1}>
      <span className={styles.glyph} aria-hidden="true">[{GLYPH[tone]}]</span>
      <div className={styles.bannerBody}>
        {title && <p className={styles.bannerTitle}>{title}</p>}
        <div>{children}</div>
        {action && <div className={styles.bannerAction}>{action}</div>}
      </div>
    </div>
  );
}
