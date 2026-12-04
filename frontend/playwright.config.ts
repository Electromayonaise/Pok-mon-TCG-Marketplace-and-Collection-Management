// Playwright journeys of the frontend against the real backend (FRONTEND_PLAN.md §11 → E2E).
//
// They need a backend with the demo accounts, started with BETTER_AUTH_URL set to this app's origin.
// frontend/README.md → "End-to-end journeys" has the commands. Playwright starts the Vite dev server itself
// (or reuses a running one) and proxies /api/* to TEZG_BACKEND_URL.
import { defineConfig, devices } from '@playwright/test';

const port = 5173;
const baseURL = process.env.FRONTEND_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // With FRONTEND_URL set, the journeys run against that server (the Docker stack, a preview build) instead.
  ...(process.env.FRONTEND_URL
    ? {}
    : { webServer: { command: 'npx vite --port 5173', url: baseURL, reuseExistingServer: true, timeout: 60_000 } }),
});
