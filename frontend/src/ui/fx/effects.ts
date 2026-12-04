// What the motion layer may do right now (THEMES.md §1, §4 → Effects levels): the person's effects setting, which
// defaults from prefers-reduced-motion. `animate` is true only at `full`; `decorate` (static ornaments, ASCII art)
// is true at `full` and `reduced`; at `off` everything falls back to the plain native control.
import { useEffect, useState } from 'react';
import { useTheme } from '../../theme/ThemeProvider';

export function useEffectsLevel() {
  const { look } = useTheme();
  const [reduce, setReduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduce(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const level = look.effects === 'full' && reduce ? 'reduced' : look.effects;
  return { level, theme: look.theme, mode: look.mode, animate: level === 'full', decorate: level !== 'off' };
}

/** The value of a CSS custom property on <html>, for components that need a colour string (canvas, WebGL). */
export function token(name: string, fallback = '#000000'): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** True while the element is on screen; graphics pause off-screen and while the tab is hidden (FRONTEND_PLAN.md §6). */
export function useOnScreen(ref: React.RefObject<Element | null>): boolean {
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    const onChange = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible && tabVisible;
}
