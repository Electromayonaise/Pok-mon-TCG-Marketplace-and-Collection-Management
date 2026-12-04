// An animated background behind a section (THEMES.md §7): lazy-loaded, aria-hidden, ignoring the pointer for
// content, mounted only while on screen and never at effects `off`, so only one WebGL context runs at a time and a
// reader with effects off downloads none of it. Never behind dense data (tables, forms, the binder).
import { lazy, Suspense, useRef, type ComponentType, type CSSProperties } from 'react';
import { token, useEffectsLevel, useOnScreen } from './effects';
import styles from './fx.module.css';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- vendored components each take their own props
type AnyComponent = ComponentType<any>;
const lazyDefault = (load: () => Promise<{ default: AnyComponent }>) => lazy(load);

export const BACKGROUNDS = {
  ShapeGrid: lazyDefault(() => import('../reactbits/ShapeGrid')),
  CRTWarp: lazyDefault(() => import('../reactbits/CRTWarp')),
  GradientASCII: lazyDefault(() => import('../reactbits/GradientASCII')),
  Waves: lazyDefault(() => import('../reactbits/Waves')),
  Topography: lazyDefault(() => import('../reactbits/Topography')),
  GridScan: lazyDefault(() => import('../reactbits/GridScan')),
  LiquidChrome: lazyDefault(() => import('../reactbits/LiquidChrome')),
  PrismaticBurst: lazyDefault(() => import('../reactbits/PrismaticBurst')),
  PixelBlast: lazyDefault(() => import('../reactbits/PixelBlast')),
  WebThreads: lazyDefault(() => import('../reactbits/WebThreads')),
  Antigravity: lazyDefault(() => import('../reactbits/Antigravity')),
  MicroSlats: lazyDefault(() => import('../reactbits/MicroSlats')),
} as const;

export type BackgroundName = keyof typeof BACKGROUNDS;

/** Theme-token colours for each background, read when it mounts. */
function propsFor(name: BackgroundName, animate: boolean): Record<string, unknown> {
  const accent = token('--accent', '#5B3FD6');
  const contrast = token('--contrast', '#0E6F68');
  const ink = token('--ink-primary', '#1E1633');
  const base = token('--surface-base', '#F7F5FB');
  const light = document.documentElement.dataset.mode === 'light';
  const still = animate ? {} : { speed: 0, paused: true };
  switch (name) {
    case 'ShapeGrid': return { lineColor: accent, hoverColor: contrast, backgroundColor: 'transparent', opacity: 0.35, ...still };
    case 'CRTWarp': return { color: ink, backgroundColor: base, ...still };
    case 'GradientASCII': return { colors: [accent, contrast, ink], lightMode: light, glyphOpacity: 0.25, ...still };
    case 'Waves': return { lineColor: accent, backgroundColor: 'transparent', opacity: 0.25, lightMode: light, ...still };
    case 'Topography': return { color: accent, opacity: 0.6, ...still };
    case 'GridScan': return { linesColor: accent, scanColor: contrast };
    case 'LiquidChrome': return { color: [0.36, 0.25, 0.84], lightMode: light, ...still };
    case 'PrismaticBurst': return { colors: [accent, contrast, ink], lightMode: light, ...still };
    case 'PixelBlast': return { color: accent, accentColor: contrast, transparent: true, ...still };
    case 'WebThreads': return { colors: [accent, contrast], lightMode: light, ...still };
    case 'Antigravity': return { color: accent, colors: [accent, contrast] };
    case 'MicroSlats': return { color: accent, glintColor: contrast, backgroundColor: 'transparent', ...still };
  }
}

export function Background({ name, style }: { name: BackgroundName; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const { decorate, animate } = useEffectsLevel();
  const onScreen = useOnScreen(ref);
  const Component = BACKGROUNDS[name];
  return (
    <div ref={ref} className={styles.background} aria-hidden="true" style={style}>
      {decorate && onScreen && (
        <Suspense fallback={null}>
          <Component {...propsFor(name, animate)} />
        </Suspense>
      )}
    </div>
  );
}
