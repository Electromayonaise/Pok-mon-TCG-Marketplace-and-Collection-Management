// Shared set-up of the unit and component tests: jest-dom matchers, the MSW server with the mock handlers,
// and the browser APIs jsdom lacks.
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockSession } from '../api/mocks/handlers';
import { server } from './server';

// Pages are lazy routes: under a full parallel run the first one a file renders can take a few seconds to compile,
// longer than Testing Library's default 1 s wait.
configure({ asyncUtilTimeout: 5_000 });

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockSession();
  localStorage.clear();
});
afterAll(() => server.close());

// jsdom has no matchMedia; every query answers "no match" unless a test overrides it.
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}
