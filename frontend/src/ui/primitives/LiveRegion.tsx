// The two page-wide live regions (EXPERIENCE.md → Accessibility Floor → Live regions): one polite region for
// confirmations and poll updates, one assertive region for refusals of the person's own action. A message
// goes to one of them, never both.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import styles from './primitives.module.css';

type Politeness = 'polite' | 'assertive';

interface Announcer {
  announce: (message: string, politeness?: Politeness) => void;
}

const AnnouncerContext = createContext<Announcer>({ announce: () => {} });

export function LiveRegionProvider({ children }: { children: ReactNode }) {
  const [polite, setPolite] = useState('');
  const [assertive, setAssertive] = useState('');

  const announce = useCallback((message: string, politeness: Politeness = 'polite') => {
    const set = politeness === 'assertive' ? setAssertive : setPolite;
    // Clearing first makes a repeated message be read again.
    set('');
    queueMicrotask(() => set(message));
  }, []);

  const value = useMemo(() => ({ announce }), [announce]);
  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div className={styles.visuallyHidden} role="status" aria-live="polite" aria-atomic="true">{polite}</div>
      <div className={styles.visuallyHidden} role="alert" aria-live="assertive" aria-atomic="true">{assertive}</div>
    </AnnouncerContext.Provider>
  );
}

export const useAnnouncer = (): Announcer => useContext(AnnouncerContext);
