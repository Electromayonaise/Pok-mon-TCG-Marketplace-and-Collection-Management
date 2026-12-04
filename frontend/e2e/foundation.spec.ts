// Phase 1's exit (FRONTEND_PLAN.md §12): sign in as Julián through the proxy and reach an empty
// authenticated shell. Run against the real backend with the demo accounts, in Classic light and CRT/VHS,
// with an axe scan of each page reached.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The demo marketplace's account (backend: npm run seed:demo).
const JULIAN = { email: 'julian.demo@tezg.test', password: 'clave-demo-julian' };

const LOOKS = [
  { name: 'Classic light', stored: { theme: 'classic', mode: 'light', effects: 'off' } },
  { name: 'CRT/VHS', stored: { theme: 'crt', effects: 'off' } },
] as const;

async function expectNoAxeViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

for (const look of LOOKS) {
  test.describe(look.name, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((stored) => localStorage.setItem('tezg.look', JSON.stringify(stored)), look.stored);
    });

    test('a signed-out deep link signs Julián in through the proxy and returns to the account shell', async ({ page }) => {
      await page.goto('/cuenta');
      await expect(page).toHaveURL(/\/ingresar\?siguiente=%2Fcuenta$/);
      await expect(page.locator('html')).toHaveAttribute('data-theme', look.stored.theme);
      await expect(page.getByText('Inicia sesión para continuar. Te traeremos de vuelta a esta página.')).toBeVisible();
      await expectNoAxeViolations(page);

      await page.getByLabel('Correo electrónico').fill(JULIAN.email);
      await page.getByLabel('Contraseña').fill(JULIAN.password);
      await page.getByRole('button', { name: 'Ingresar' }).click();

      await expect(page).toHaveURL(/\/cuenta$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Cuenta' })).toBeFocused();
      await expect(page.getByText('Hola, Julián.')).toBeVisible();
      await expectNoAxeViolations(page);

      // The session is Better Auth's first-party cookie, set through the proxy: a reload keeps it.
      await page.reload();
      await expect(page.getByText('Hola, Julián.')).toBeVisible();

      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page).toHaveURL(/\/$/);
      await page.goto('/cuenta');
      await expect(page).toHaveURL(/\/ingresar/);
    });

    test('a wrong password keeps the typed email and explains why', async ({ page }) => {
      await page.goto('/ingresar');
      await page.getByLabel('Correo electrónico').fill(JULIAN.email);
      await page.getByLabel('Contraseña').fill('no-es-la-clave');
      await page.getByRole('button', { name: 'Ingresar' }).click();
      await expect(page.getByRole('alert')).toHaveText('El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.');
      await expect(page.getByLabel('Correo electrónico')).toHaveValue(JULIAN.email);
      await expectNoAxeViolations(page);
    });

    test('the status page reads both health probes through the proxy', async ({ page }) => {
      await page.goto('/estado');
      await expect(page.getByRole('heading', { level: 1, name: 'Estado del servicio' })).toBeVisible();
      await expect(page.getByText('Funcionando').first()).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });
}
