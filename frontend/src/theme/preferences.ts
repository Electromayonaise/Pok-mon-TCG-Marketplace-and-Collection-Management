// Which look applies (THEMES.md §1). The inline script in index.html applies the same rules before first
// paint; this module is the tested source of those rules and applies changes afterwards.
//   1. `?theme=classic|crt` in the URL wins, so a shared link shows the look it was shared in;
//   2. then the person's stored choice;
//   3. then CRT/VHS for a first visit.
// Classic follows the device's light or dark setting until the person picks one. Effects default from
// `prefers-reduced-motion`. Only these three words are stored: nothing sensitive goes to localStorage.
import { defaultTheme, EFFECTS, THEME_NAMES, type Effects, type Mode, type ThemeName } from './theme.config';

export const STORAGE_KEY = 'tezg.look';

/** What the person chose. A missing field means "not chosen": the device or the default decides. */
export interface StoredLook {
  theme?: ThemeName;
  mode?: Mode;
  effects?: Effects;
}

export interface Look {
  theme: ThemeName;
  mode: Mode;
  effects: Effects;
}

export interface Environment {
  search: string;
  stored: StoredLook;
  prefersDark: boolean;
  prefersReducedMotion: boolean;
}

const isTheme = (v: unknown): v is ThemeName => THEME_NAMES.includes(v as ThemeName);
const isMode = (v: unknown): v is Mode => v === 'light' || v === 'dark';
const isEffects = (v: unknown): v is Effects => EFFECTS.includes(v as Effects);

export function resolveLook({ search, stored, prefersDark, prefersReducedMotion }: Environment): Look {
  const fromUrl = new URLSearchParams(search).get('theme');
  const theme = isTheme(fromUrl) ? fromUrl : isTheme(stored.theme) ? stored.theme : defaultTheme;
  const mode: Mode = theme === 'crt' ? 'dark' : isMode(stored.mode) ? stored.mode : prefersDark ? 'dark' : 'light';
  const effects = isEffects(stored.effects) ? stored.effects : prefersReducedMotion ? 'reduced' : 'full';
  return { theme, mode, effects };
}

export function readStored(storage: Pick<Storage, 'getItem'> = localStorage): StoredLook {
  try {
    const value: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof value !== 'object' || value === null) return {};
    const { theme, mode, effects } = value as Record<string, unknown>;
    return { ...(isTheme(theme) ? { theme } : {}), ...(isMode(mode) ? { mode } : {}), ...(isEffects(effects) ? { effects } : {}) };
  } catch {
    return {};
  }
}

export function writeStored(look: StoredLook, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(look));
  } catch {
    // Storage can be full or blocked; the look then lasts for this page only.
  }
}

export function currentEnvironment(): Environment {
  return {
    search: window.location.search,
    stored: readStored(),
    prefersDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

export function applyLook(look: Look, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = look.theme;
  root.dataset.mode = look.mode;
  root.dataset.effects = look.effects;
}
