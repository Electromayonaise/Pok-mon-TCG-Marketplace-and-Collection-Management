// Where a person goes after signing in from a deep link (FRONTEND_PLAN.md §10 → Navigation): back to the
// same page, through an allow-list that refuses external targets. Ported from the backend's
// app/ingresar/destination.ts (Story 11.5, Impl-2 code review F1).
//
// The value is resolved against the page's origin and kept only when it stays on that origin, so
// `//evil.com`, `/\evil.com`, `https://evil.com` and `javascript:` all fall back. A value with whitespace or
// a control character is refused before resolving: the URL parser strips a tab or newline, so `/\t/evil.com`
// would otherwise resolve to `https://evil.com/`. The auth pages themselves are not a destination.
export const DEFAULT_DESTINATION = '/cuenta';
export const RETURN_PARAM = 'siguiente';

// eslint-disable-next-line no-control-regex
const WHITESPACE_OR_CONTROL = /[\s\u0000-\u001f\u007f-\u009f]/u;
const AUTH_PAGES = new Set(['/ingresar', '/registrarse']);

/** `next` as `pathname + search + hash` when it is a page of this site, else DEFAULT_DESTINATION. */
export function returnPath(next: string | null | undefined, origin: string): string {
  if (next == null || !next.startsWith('/') || WHITESPACE_OR_CONTROL.test(next)) return DEFAULT_DESTINATION;
  let resolved: URL;
  try {
    resolved = new URL(next, origin);
  } catch {
    return DEFAULT_DESTINATION;
  }
  if (resolved.origin !== new URL(origin).origin || AUTH_PAGES.has(resolved.pathname)) return DEFAULT_DESTINATION;
  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}

/** The sign-in URL that returns to `here` afterwards. */
export function signInPath(here: string): string {
  return here === '/' ? '/ingresar' : `/ingresar?${RETURN_PARAM}=${encodeURIComponent(here)}`;
}
