import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readStored, resolveLook, STORAGE_KEY, type Environment, type Look } from './preferences';

const env = (over: Partial<Environment> = {}): Environment => ({ search: '', stored: {}, prefersDark: false, prefersReducedMotion: false, ...over });

describe('resolveLook (THEMES.md §1)', () => {
  it('shows CRT/VHS on a first visit', () => {
    expect(resolveLook(env())).toEqual({ theme: 'crt', mode: 'dark', effects: 'full' });
  });

  it('keeps the stored choice', () => {
    expect(resolveLook(env({ stored: { theme: 'classic', mode: 'light', effects: 'off' } }))).toEqual({ theme: 'classic', mode: 'light', effects: 'off' });
  });

  it('lets ?theme= override the stored choice', () => {
    expect(resolveLook(env({ search: '?theme=classic', stored: { theme: 'crt' } })).theme).toBe('classic');
  });

  it('ignores an unknown ?theme=', () => {
    expect(resolveLook(env({ search: '?theme=neon', stored: { theme: 'classic' } })).theme).toBe('classic');
  });

  it('lets Classic follow the device until a mode is picked', () => {
    expect(resolveLook(env({ stored: { theme: 'classic' }, prefersDark: true })).mode).toBe('dark');
    expect(resolveLook(env({ stored: { theme: 'classic' }, prefersDark: false })).mode).toBe('light');
    expect(resolveLook(env({ stored: { theme: 'classic', mode: 'light' }, prefersDark: true })).mode).toBe('light');
  });

  it('keeps CRT/VHS dark whatever the device says', () => {
    expect(resolveLook(env({ stored: { theme: 'crt', mode: 'light' }, prefersDark: false })).mode).toBe('dark');
  });

  it('defaults effects from prefers-reduced-motion', () => {
    expect(resolveLook(env({ prefersReducedMotion: true })).effects).toBe('reduced');
    expect(resolveLook(env({ prefersReducedMotion: true, stored: { effects: 'full' } })).effects).toBe('full');
  });
});

describe('readStored', () => {
  it('drops values that are not a look', () => {
    const storage = { getItem: () => JSON.stringify({ theme: 'neon', mode: 'dark', effects: 'loud', extra: 1 }) };
    expect(readStored(storage)).toEqual({ mode: 'dark' });
  });

  it('survives broken JSON', () => {
    expect(readStored({ getItem: () => '{' })).toEqual({});
  });
});

describe('the inline script in index.html applies the same rules before first paint', () => {
  const html = fs.readFileSync(path.resolve(import.meta.dirname, '../../index.html'), 'utf8');
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1];

  function runInline(e: Environment): Look {
    const dataset: Record<string, string> = {};
    const fakeWindow = {
      document: { documentElement: { dataset } },
      localStorage: { getItem: (key: string) => (key === STORAGE_KEY ? JSON.stringify(e.stored) : null) },
      location: { search: e.search },
      matchMedia: (q: string) => ({ matches: q.includes('dark') ? e.prefersDark : q.includes('reduce') ? e.prefersReducedMotion : false }),
      URLSearchParams,
      JSON,
    };
    new Function(...Object.keys(fakeWindow), script!)(...Object.values(fakeWindow));
    return { theme: dataset.theme, mode: dataset.mode, effects: dataset.effects } as Look;
  }

  it.each([
    env(),
    env({ prefersReducedMotion: true }),
    env({ stored: { theme: 'classic' }, prefersDark: true }),
    env({ stored: { theme: 'classic', mode: 'light', effects: 'off' }, prefersDark: true }),
    env({ search: '?theme=classic', stored: { theme: 'crt' } }),
    env({ search: '?theme=crt', stored: { theme: 'classic', mode: 'light' } }),
    env({ stored: { theme: 'crt', mode: 'light', effects: 'reduced' } }),
  ])('for %j', (e) => {
    expect(script).toBeDefined();
    expect(runInline(e)).toEqual(resolveLook(e));
  });
});
