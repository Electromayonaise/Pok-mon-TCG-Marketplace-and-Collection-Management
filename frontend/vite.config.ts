// Vite: the dev server, the build and the unit tests.
//
// The dev server proxies /api/* to the backend, so the browser sees one origin, cookies are first-party
// and no CORS is involved (FRONTEND_PLAN.md §4, BE-4). Better Auth refuses a sign-in whose Origin differs
// from its BETTER_AUTH_URL, so the backend must be started with BETTER_AUTH_URL set to this server's
// origin (http://localhost:5173 by default); frontend/README.md shows the command.
//
// `--mode mock` (npm run dev:mock) answers /api/* in the browser with the MSW handlers in src/api/mocks,
// for working without a backend. The msw/vite plugin is on for every dev server, because Vite resolves
// src/main.tsx's `virtual:msw` import even inside the branch that runs only in mock mode; outside that mode
// it serves the worker script and nothing else. It is never part of a build or of the unit tests.
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig, loadEnv } from 'vite';
import { configDefaults } from 'vitest/config';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.TEZG_BACKEND_URL ?? 'http://localhost:3000';
  const mocking = mode === 'mock';
  return {
    plugins: [react(), ...(command === 'serve' && !process.env.VITEST ? [msw()] : [])],
    server: {
      port: Number(env.TEZG_FRONTEND_PORT) || 5173,
      strictPort: true,
      ...(mocking ? {} : { proxy: { '/api': { target: backend, changeOrigin: false, xfwd: true } } }),
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy: { '/api': { target: backend, changeOrigin: false, xfwd: true } },
    },
    build: {
      target: 'es2023',
      sourcemap: true,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
      exclude: [...configDefaults.exclude, 'e2e/**'],
      restoreMocks: true,
      testTimeout: 15_000,
    },
  };
});
