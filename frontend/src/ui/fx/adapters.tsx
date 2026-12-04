// Adapters around the React Bits components that product pages use (FRONTEND_PLAN.md §7, ui/fx): theme tokens in,
// the effects guard, lazy loading, an accessible name, and a native fallback at effects `off`. Each adapter keeps the
// same meaning in every look; the motion is an enhancement over a control that works without it.
import { lazy, Suspense, type ReactNode } from 'react';
import { VisuallyHidden } from '../primitives/VisuallyHidden';
import { useEffectsLevel } from './effects';
import styles from './fx.module.css';

const CountUpRB = lazy(() => import('../reactbits/CountUp'));
const FadeContentRB = lazy(() => import('../reactbits/FadeContent'));
const PulseHeartRB = lazy(() => import('../reactbits/PulseHeart'));
const RubberSegmentRB = lazy(() => import('../reactbits/RubberSegment'));
const PeekRatingRB = lazy(() => import('../reactbits/PeekRating'));
const GlitchTextRB = lazy(() => import('../reactbits/GlitchText'));
const HoloCardRB = lazy(() => import('../reactbits/HoloCard'));
const LatticeLoaderRB = lazy(() => import('../reactbits/LatticeLoader'));
const CircularTextRB = lazy(() => import('../reactbits/CircularText'));
const BellToggleRB = lazy(() => import('../reactbits/BellToggle'));
const SpringCheckRB = lazy(() => import('../reactbits/SpringCheck'));

/** CountUp: the final value is in the DOM from the first frame (for readers and copy); the count is decoration. */
export function FxCountUp({ value, format, prefix = '' }: { value: number; format: (n: number) => string; prefix?: string }) {
  const { animate } = useEffectsLevel();
  if (!animate) return <span>{format(value)}</span>;
  return (
    <span>
      <VisuallyHidden>{format(value)}</VisuallyHidden>
      <span aria-hidden="true">
        <Suspense fallback={format(value)}>
          <CountUpRB to={value} duration={1.2} separator="." prefix={prefix} />
        </Suspense>
      </span>
    </span>
  );
}

/** FadeContent: the default enter of a page section (plan component 9). */
export function FxFade({ children }: { children: ReactNode }) {
  const { animate } = useEffectsLevel();
  if (!animate) return <>{children}</>;
  return <Suspense fallback={<>{children}</>}><FadeContentRB duration={0.6} once>{children}</FadeContentRB></Suspense>;
}

/** PulseHeart as the wishlist toggle (plan component 40): a real toggle button with aria-pressed in every look. */
export function FxHeart({ pressed, onToggle, label, disabled = false }: { pressed: boolean; onToggle: (next: boolean) => void; label: string; disabled?: boolean }) {
  const { decorate } = useEffectsLevel();
  if (!decorate) {
    return <button type="button" className={styles.toggle} aria-pressed={pressed} onClick={() => onToggle(!pressed)} disabled={disabled}>{pressed ? '♥' : '♡'} {label}</button>;
  }
  return (
    <span className={styles.heart}>
      <Suspense fallback={<button type="button" aria-pressed={pressed}>{label}</button>}>
        <PulseHeartRB liked={pressed} onChange={(liked: boolean) => onToggle(liked)} label={label} likedColor="var(--contrast)" disabled={disabled} />
      </Suspense>
      <span aria-hidden="true">{label}</span>
    </span>
  );
}

export interface SegmentOption { value: string; label: string }

/** RubberSegment for segmented filters (plan component 41): a radio group in every look. */
export function FxSegment({ label, options, value, onChange }: { label: string; options: readonly SegmentOption[]; value: string; onChange: (value: string) => void }) {
  const { decorate } = useEffectsLevel();
  if (!decorate) {
    return (
      <fieldset className={styles.segment}>
        <legend>{label}</legend>
        {options.map((o) => (
          <label key={o.value}><input type="radio" name={label} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} /> {o.label}</label>
        ))}
      </fieldset>
    );
  }
  return (
    <div className={styles.segmentWrap} role="group" aria-label={label}>
      <span className={styles.segmentLabel} aria-hidden="true">{label}</span>
      <Suspense fallback={null}>
        <RubberSegmentRB aria-label={label} items={options.map((o) => ({ label: o.label, value: o.value }))} value={value} onChange={(v: string) => onChange(v)}
          thumbColor="var(--accent)" activeTextColor="var(--ink-on-accent)" textColor="var(--ink-primary)" trackColor="var(--surface-sunken)" />
      </Suspense>
    </div>
  );
}

/** PeekRating as the rating input of a review (plan component 38). */
export function FxRating({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  const { decorate } = useEffectsLevel();
  const words = ['Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'];
  if (!decorate) {
    return (
      <fieldset className={styles.segment}>
        <legend>{label}</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}><input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} /> {n} · {words[n - 1]}</label>
        ))}
      </fieldset>
    );
  }
  return (
    <div className={styles.segmentWrap}>
      <span className={styles.segmentLabel}>{label}</span>
      <Suspense fallback={null}>
        <PeekRatingRB value={value} onChange={(v: number) => onChange(v)} labels={words} activeColor="var(--contrast)" idleColor="var(--ink-disabled)" ariaLabel={label} />
      </Suspense>
    </div>
  );
}

/** A heading with GlitchText in CRT/VHS (plan component 25); the real text is the heading's own. */
export function FxGlitch({ children }: { children: string }) {
  const { animate, theme } = useEffectsLevel();
  if (!animate || theme !== 'crt') return <>{children}</>;
  return (
    <>
      <VisuallyHidden>{children}</VisuallyHidden>
      <span aria-hidden="true"><Suspense fallback={children}><GlitchTextRB className={styles.glitchFit ?? ''} speed={0.7} enableShadows>{children}</GlitchTextRB></Suspense></span>
    </>
  );
}

/** HoloCard for the hero art of card detail and the landing (plan component 1). `alt` is the card's name. */
export function FxHolo({ image, alt, fallback }: { image: string; alt: string; fallback: ReactNode }) {
  const { decorate } = useEffectsLevel();
  if (!decorate) return <>{fallback}</>;
  return (
    <div role="img" aria-label={alt} className={styles.holo}>
      {/* The vendored card is role="img" itself; this wrapper already names it, so hide the inner one. */}
      <div aria-hidden="true"><Suspense fallback={fallback}><HoloCardRB image={image} alt="" width={300} /></Suspense></div>
    </div>
  );
}

/** The route loader: LatticeLoader in Classic, the tracking bar in CRT/VHS (plan component 44). */
export function FxLoader({ label }: { label: string }) {
  const { decorate, theme } = useEffectsLevel();
  if (theme === 'crt') {
    return <div role="status" className={styles.tracking}><span aria-hidden="true">TRACKING ▮▮▮▮▯▯▯</span> {label}</div>;
  }
  if (!decorate) return <div role="status">{label}</div>;
  return <Suspense fallback={<div role="status">{label}</div>}><LatticeLoaderRB label={label} color="var(--accent)" /></Suspense>;
}

/** CircularText as a seal: the verified-shop badge, in mint (plan component 23). The words are the label. */
export function FxSeal({ text, label }: { text: string; label: string }) {
  const { decorate } = useEffectsLevel();
  return (
    <span className={styles.seal} role="img" aria-label={label}>
      {decorate ? <Suspense fallback={null}><CircularTextRB text={text} size={84} color="var(--contrast)" spinDuration={24} /></Suspense> : <span aria-hidden="true">✓</span>}
    </span>
  );
}

/** BellToggle as a conversation's notifications switch (plan component 53): pressed = notifications on, aria-pressed in
 *  every look. The vendored defaults are English words on a grey pill, so the words and colours always come from here. */
export function FxBell({ pressed, onToggle, label, offText, onText }: { pressed: boolean; onToggle: (next: boolean) => void; label: string; offText: string; onText: string }) {
  const { decorate } = useEffectsLevel();
  if (!decorate) return <button type="button" className={styles.toggle} aria-pressed={pressed} onClick={() => onToggle(!pressed)}>{label}</button>;
  return (
    <Suspense fallback={null}>
      <BellToggleRB pressed={pressed} onChange={(on: boolean) => onToggle(on)} label={label} offLabel={offText} onLabel={onText}
        color="var(--ink-primary)" background="var(--surface-raised)" onColor="var(--surface-base)" onBackground="var(--accent)" badge={false} />
    </Suspense>
  );
}

/** SpringCheck for card checklists (plan component 39): role="checkbox" in every look. */
export function FxCheck({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  const { decorate } = useEffectsLevel();
  if (!decorate) return <label className={styles.check}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
  return <Suspense fallback={null}><SpringCheckRB checked={checked} onChange={(c: boolean) => onChange(c)} label={label} color="var(--accent)" /></Suspense>;
}
