// Every screen against the real backend with the demo marketplace (`npm run seed:demo` in backend/), in both looks:
// each role signs in and opens every page it reaches; the page must render its heading, show no transport error and
// no crash, log no page error, and pass an axe scan (WCAG 2.2 AA). Detail pages use ids read from the API as that role.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const ACCOUNTS = {
  camila: ['camila.demo@tezg.test', 'clave-demo-camila'],
  julian: ['julian.demo@tezg.test', 'clave-demo-julian'],
  andres: ['andres.demo@tezg.test', 'clave-demo-andres'],
  valentina: ['valentina.demo@tezg.test', 'clave-demo-valentina'],
  admin: ['admin.demo@tezg.test', 'clave-demo-admin'],
} as const;

const LOOKS = [
  { name: 'CRT', stored: { theme: 'crt', effects: 'off' } },
  { name: 'Classic', stored: { theme: 'classic', mode: 'light', effects: 'off' } },
  // The default first visit: CRT with every effect on (backgrounds, glitch, fades). Effects-off looks hid layout bugs.
  { name: 'CRT effects', stored: { theme: 'crt', effects: 'full' } },
] as const;

async function signIn(page: Page, who: keyof typeof ACCOUNTS) {
  const [email, password] = ACCOUNTS[who];
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
}

async function q<T>(request: APIRequestContext, procedure: string, input: unknown): Promise<T> {
  const res = await request.get(`/api/trpc/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`);
  const body = (await res.json()) as { result?: { data: T } };
  if (!body.result) throw new Error(`${procedure}: ${res.status()} ${JSON.stringify(body).slice(0, 200)}`);
  return body.result.data;
}

async function check(page: Page, path: string, errors: string[]) {
  await page.goto(path);
  await expect(page.locator('main h1').first(), `${path} heading`).toBeVisible({ timeout: 15_000 });
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/No pudimos cargar/), `${path} transport error`).toHaveCount(0);
  await expect(page.getByText('Este componente no pudo mostrarse'), `${path} crash`).toHaveCount(0);
  // With effects on, entrance fades are mid-way when the page idles; axe would measure their partial opacity.
  if (await page.evaluate(() => document.documentElement.dataset.effects === 'full')) await page.waitForTimeout(1500);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${path} horizontal overflow (px)`).toBeLessThanOrEqual(1);
  const { violations } = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  expect(errors, `${path} page errors`).toEqual([]);
}

for (const look of LOOKS) {
  test.describe(look.name, () => {
    // Each journey opens up to fifteen pages, each with an axe scan.
    test.describe.configure({ timeout: 240_000 });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((stored) => localStorage.setItem('tezg.look', JSON.stringify(stored)), look.stored);
    });

    test('public pages', async ({ page, request }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const browse = await q<{ entries: { catalogEntryId: string }[] }>(request, 'catalog.browse', { filters: {}, page: 1, pageSize: 1 });
      const search = await q<{ results: { listingId: string }[] }>(request, 'discovery.search', { view: 'listings', area: { lat: 6.2442, lng: -75.5812, radiusKm: 300 }, page: 1, pageSize: 24 });
      const listing = await q<{ sellerId: string }>(request, 'inventory.get', { listingId: search.results[0]!.listingId });
      for (const path of ['/', '/catalogo', `/c/${browse.entries[0]!.catalogEntryId}`, '/cerca?ciudad=medellin&radio=300', `/publicacion/${search.results[0]!.listingId}`,
        `/perfil/${listing.sellerId}`, '/ingresar', '/registrarse', '/ayuda', '/estado', '/no-existe']) {
        await check(page, path, errors);
      }
    });

    test('Camila, buyer and collector', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await signIn(page, 'camila');
      const r = page.request;
      const orders = await q<{ items: { orderId: string }[] }>(r, 'orders.mine', { cursor: null });
      const cols = await q<{ collections: { collectionId: string }[] }>(r, 'collections.list', {});
      const inbox = await q<{ rows: { conversationId: string }[] }>(r, 'messaging.inbox', { cursor: null });
      const trades = await q<{ offers: { offerId: string }[] }>(r, 'trading.mine', { side: 'any', cursor: null });
      const c = cols.collections[0]!.collectionId;
      for (const path of ['/cuenta', '/coleccion', '/coleccion/deseos', `/coleccion/${c}`, `/coleccion/${c}/agregar`, `/coleccion/${c}/valor`, `/coleccion/${c}/valor/historial`,
        '/actividad/sugerencias', '/actividad/pedidos', ...orders.items.slice(0, 3).map((o) => `/pedidos/${o.orderId}`), '/actividad/intercambios',
        ...trades.offers.slice(0, 2).map((o) => `/intercambios/${o.offerId}`), '/mensajes', `/mensajes/${inbox.rows[0]!.conversationId}`, '/vender/perfil', '/tienda/solicitud']) {
        await check(page, path, errors);
      }
    });

    test('Valentina, individual seller', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await signIn(page, 'valentina');
      const mine = await q<{ items: { listingId: string }[] }>(page.request, 'inventory.mine', { cursor: null });
      for (const path of ['/vender/publicaciones', '/vender/nueva', '/vender/escanear', `/ofertar/${mine.items[0]!.listingId}`, '/actividad/intercambios']) await check(page, path, errors);
    });

    test('Andrés, verified shop', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await signIn(page, 'andres');
      const sales = await q<{ items: { orderId: string }[] }>(page.request, 'orders.sales', { cursor: null });
      for (const path of ['/tienda/pedidos', `/tienda/pedidos/${sales.items[0]!.orderId}`, '/tienda/saldo', '/tienda/movimientos', '/tienda/estado', '/tienda/pagos', '/vender/publicaciones']) {
        await check(page, path, errors);
      }
    });

    test('Sebastián, admin', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await signIn(page, 'admin');
      const queue = await q<{ items: { applicationId: string }[] }>(page.request, 'verification.queue', { cursor: null });
      for (const path of ['/admin/solicitudes', `/admin/solicitudes/${queue.items[0]!.applicationId}`, '/admin/recargas', '/admin/moderacion', '/admin/catalogo',
        '/admin/catalogo/entregas', '/admin/comisiones', '/admin/cuentas', '/admin/auditoria', '/admin/politicas', '/dev', '/dev/api', '/dev/pedidos', '/dev/tareas', '/lab']) {
        await check(page, path, errors);
      }
    });
  });
}
