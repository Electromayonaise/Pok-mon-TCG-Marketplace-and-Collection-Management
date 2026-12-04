// Holds the current look and the person's stored choice, and applies changes to <html>. The first look was
// already applied by index.html before React started; this provider reads it back rather than recomputing.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyLook, currentEnvironment, readStored, resolveLook, writeStored, type Look, type StoredLook } from './preferences';

interface ThemeContextValue {
  look: Look;
  /** What the person chose; `mode` is absent while Classic follows the device. */
  stored: StoredLook;
  choose: (change: StoredLook & { followDevice?: boolean }) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<StoredLook>(() => readStored());
  const [look, setLook] = useState<Look>(() => resolveLook(currentEnvironment()));

  // While Classic follows the device, a change of the device's setting changes the mode.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setLook(resolveLook(currentEnvironment()));
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => applyLook(look), [look]);

  const choose = useCallback<ThemeContextValue['choose']>(({ followDevice, ...change }) => {
    const next: StoredLook = { ...stored, ...change };
    if (followDevice) delete next.mode;
    writeStored(next);
    setStored(next);
    // The URL's ?theme= stops applying once the person picks a look themselves.
    setLook(resolveLook({ ...currentEnvironment(), search: '', stored: next }));
  }, [stored]);

  const value = useMemo(() => ({ look, stored, choose }), [look, stored, choose]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (value === null) throw new Error('useTheme outside ThemeProvider');
  return value;
}
