// The page's <h1>. It names the browser tab, and after an in-app navigation it takes focus, so a screen
// reader starts at the new page (FRONTEND_PLAN.md §10 → Navigation). On the first page load focus stays
// where the browser puts it: React Router gives that first location the key "default".
import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router';

export function PageHeading({ children, title }: { children: ReactNode; title?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { key } = useLocation();
  const text = title ?? (typeof children === 'string' ? children : '');

  useEffect(() => {
    document.title = text ? `${text} · TEZG` : 'TEZG';
  }, [text]);

  useEffect(() => {
    if (key !== 'default') ref.current?.focus();
  }, [key]);

  return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
}
