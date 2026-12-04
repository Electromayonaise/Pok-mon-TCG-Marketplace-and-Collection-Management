// The user journeys of EXPERIENCE.md that write, against the real backend with the demo marketplace and the BE-2
// development adapters (TEZG_DEV_ADAPTERS=1): each run changes the data, so re-run `npm run seed:demo` to start fresh.
//   UJ-1  Camila buys from Cartas Andrés: reserve, upload the comprobante, "Ya pagué"; Andrés confirms; she receives.
//   UJ-2  Julián offers Valentina a trade; Valentina accepts, and both see the hand-off.
//   UJ-5  Camila adds a card to a binder and reads what the collection is worth.
import { expect, test, type Browser, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const PDF = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');

async function as(browser: Browser, email: string, password: string): Promise<Page> {
  const context = await browser.newContext({ locale: 'es-CO', timezoneId: 'America/Bogota' });
  await context.addInitScript(() => localStorage.setItem('tezg.look', JSON.stringify({ theme: 'classic', mode: 'light', effects: 'off' })));
  const page = await context.newPage();
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  return page;
}

async function data<T>(page: Page, procedure: string, input: unknown): Promise<T> {
  const res = await page.request.get(`/api/trpc/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`);
  return ((await res.json()) as { result: { data: T } }).result.data;
}

test('UJ-1: Camila buys from Cartas Andrés, pays with a comprobante, Andrés confirms, she receives', async ({ browser }) => {
  const andres = await as(browser, 'andres.demo@tezg.test', 'clave-demo-andres');
  const mine = await data<{ items: { listingId: string; title: string; state: string; availability: number }[] }>(andres, 'inventory.mine', { cursor: null });
  const listing = mine.items.find((l) => l.title === 'Pikachu' && l.state === 'Active' && l.availability > 0)!;
  expect(listing, 'Andrés has an active Pikachu listing').toBeTruthy();

  const camila = await as(browser, 'camila.demo@tezg.test', 'clave-demo-camila');
  await camila.goto(`/comprar/${listing.listingId}`);
  await camila.getByRole('button', { name: 'Reservar y pagar' }).click();
  await expect(camila).toHaveURL(/\/pedidos\/\w+$/);
  const orderId = camila.url().split('/').pop()!;
  await expect(camila.getByRole('heading', { name: 'Cómo pagar' })).toBeVisible();
  await expect(camila.getByText('Bancolombia')).toBeVisible();

  await camila.getByLabel('Subir comprobante de la transferencia').setInputFiles({ name: 'comprobante.pdf', mimeType: 'application/pdf', buffer: PDF });
  await camila.getByRole('button', { name: 'Subir archivo' }).click();
  await expect(camila.getByText(/Subiste tu comprobante el/)).toBeVisible({ timeout: 15_000 });
  await camila.getByRole('button', { name: 'Ya pagué' }).click();
  await expect(camila.getByText('Pagado · esperando que la tienda confirme')).toBeVisible();

  await andres.goto(`/tienda/pedidos/${orderId}`);
  await andres.getByRole('button', { name: 'Ver comprobante' }).click();
  await expect(andres.getByRole('link', { name: 'Abrir el comprobante' })).toBeVisible();
  await andres.getByRole('button', { name: 'Confirmar que recibí el pago' }).click();
  await expect(andres.getByText('Confirmaste el pago · esperando que el comprador reciba')).toBeVisible();

  await camila.reload();
  await camila.getByRole('button', { name: 'Ya lo recibí' }).click();
  await expect(camila.getByText('Recibido · pedido cerrado')).toBeVisible();
  await expect(camila.getByRole('link', { name: /Reseñar a/ })).toBeVisible();
});

test('UJ-2: Julián offers Valentina a trade and she accepts', async ({ browser }) => {
  const valentina = await as(browser, 'valentina.demo@tezg.test', 'clave-demo-valentina');
  const mine = await data<{ items: { listingId: string; title: string; openToTrade: boolean; state: string; availability: number }[] }>(valentina, 'inventory.mine', { cursor: null });
  const listing = mine.items.find((l) => l.title === 'Venusaur ex' && l.availability > 0)!;
  // Open the Venusaur listing to trades first, from her listings page.
  await valentina.goto('/vender/publicaciones');
  const row = valentina.getByRole('listitem').filter({ hasText: 'Venusaur ex' });
  await row.getByRole('button', { name: 'Editar' }).click();
  await row.getByRole('button', { name: 'Abrir a intercambios' }).click();
  await expect(row.getByText('abierta a intercambios')).toBeVisible();

  const julian = await as(browser, 'julian.demo@tezg.test', 'clave-demo-julian');
  await julian.goto(`/ofertar/${listing.listingId}`);
  await julian.getByLabel('Dinero que agregas (opcional)').fill('15000');
  await julian.getByRole('button', { name: 'Enviar oferta' }).click();
  await expect(julian).toHaveURL(/\/intercambios\/\w+$/);
  const offerUrl = new URL(julian.url()).pathname;

  await valentina.goto(offerUrl);
  await expect(valentina.getByText('Es tu turno')).toBeVisible();
  await valentina.getByRole('button', { name: 'Aceptar' }).click();
  await expect(valentina.getByRole('heading', { name: 'Para encontrarse' })).toBeVisible();

  await julian.reload();
  await expect(julian.getByText('Aceptada')).toBeVisible();
  await expect(julian.getByRole('link', { name: 'Abrir WhatsApp' })).toBeVisible();
});

test('UJ-5: Camila adds a card to her binder and reads its value', async ({ browser }) => {
  const camila = await as(browser, 'camila.demo@tezg.test', 'clave-demo-camila');
  const cols = await data<{ collections: { collectionId: string; name: string; entryCount: number }[] }>(camila, 'collections.list', {});
  const binder = cols.collections.find((c) => c.name === 'Mi carpeta 151')!;
  await camila.goto(`/coleccion/${binder.collectionId}/agregar`);
  await camila.getByLabel('Buscar carta').fill('Blastoise');
  await camila.getByRole('button', { name: 'Buscar' }).first().click();
  await camila.getByRole('button', { name: 'Elegir' }).first().click();
  await camila.getByLabel('Lo que pagaste (opcional)').fill('20000');
  await camila.getByRole('button', { name: 'Agregar a la colección' }).click();
  await expect(camila).toHaveURL(new RegExp(`/coleccion/${binder.collectionId}$`));
  await expect(camila.getByRole('listitem', { name: /Blastoise ex/ })).toBeVisible();

  await camila.goto(`/coleccion/${binder.collectionId}/valor`);
  await expect(camila.getByText(new RegExp(`${binder.entryCount + 1} cartas valoradas`))).toBeVisible();
  await expect(camila.getByText('Tus cartas actuales valían')).toBeVisible();
});

test('UJ-3: El Búho reapplies with a document uploaded through its own ticket', async ({ browser }) => {
  const felipe = await as(browser, 'buho.demo@tezg.test', 'clave-demo-buho');
  await felipe.goto('/tienda/estado');
  await expect(felipe.getByText('No pudimos verificar su tienda')).toBeVisible();
  await felipe.getByRole('link', { name: 'Volver a solicitar' }).click();
  await felipe.getByLabel('Nombre de la tienda').fill('El Búho Coleccionable');
  await felipe.getByLabel('NIT con dígito de verificación').fill('9015554447');
  await felipe.getByLabel('Subir documento 1').setInputFiles({ name: 'rut.pdf', mimeType: 'application/pdf', buffer: PDF });
  await felipe.getByRole('button', { name: 'Subir archivo' }).click();
  await expect(felipe.getByText('Documento 1 subido')).toBeVisible({ timeout: 15_000 });
  await felipe.getByLabel('Enlace público de la tienda').fill('https://instagram.com/elbuhocoleccionable');
  await felipe.getByLabel('Ciudad').fill('Bogotá');
  await felipe.getByLabel('Banco').fill('Davivienda');
  await felipe.getByLabel('Número de cuenta').fill('00551234567');
  await felipe.getByLabel('Titular de la cuenta').fill('Felipe Ortiz');
  await felipe.getByLabel(/Acepto el aviso de privacidad/).check();
  await felipe.getByRole('button', { name: 'Enviar solicitud' }).click();
  await expect(felipe).toHaveURL(/\/tienda\/estado$/);
  await expect(felipe.getByText('Estamos revisando su tienda')).toBeVisible();
});

test('UJ-4: the admin approves Pokeparadise, which then reads as verified', async ({ browser }) => {
  const admin = await as(browser, 'admin.demo@tezg.test', 'clave-demo-admin');
  await admin.goto('/admin/solicitudes');
  await admin.getByRole('link', { name: 'Tienda Pokeparadise' }).click();
  await expect(admin.getByText(/NIT \d+/)).toBeVisible();
  await admin.getByRole('button', { name: 'Aprobar' }).click();
  await expect(admin.getByText('Aprobada', { exact: true })).toBeVisible();

  const laura = await as(browser, 'paradise.demo@tezg.test', 'clave-demo-paradise');
  await laura.goto('/tienda/estado');
  await expect(laura.getByText('Su tienda está verificada')).toBeVisible();
});

test('sign-up works with the development mail sender', async ({ page }) => {
  const email = `nuevo.${Date.now()}@tezg.test`;
  await page.goto('/registrarse');
  await page.getByLabel('Tu nombre').fill('Coleccionista Nuevo');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill('clave-de-prueba-123');
  await page.getByLabel(/Acepto el aviso de privacidad/).check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText(`Te enviamos un enlace a ${email}`)).toBeVisible();
});

// Scan to list (backend decision log Impl-2 #49). No card model is deployed: the page explains it and the seller names
// each card. The headless browser has no camera, so the photo goes through the file input, as it does on such devices.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);

test('scan to list: Valentina photographs a 2 × 2 page, names one card and publishes it', async ({ browser }) => {
  const valentina = await as(browser, 'valentina.demo@tezg.test', 'clave-demo-valentina');
  await valentina.getByRole('link', { name: 'Escanear cartas para vender' }).click();
  await expect(valentina).toHaveURL(/\/vender\/escanear$/);
  await valentina.getByLabel('¿Cómo está organizada la página?').selectOption('2x2');
  await valentina.locator('input[type="file"]').setInputFiles({ name: 'pagina.jpg', mimeType: 'image/jpeg', buffer: JPEG });

  await expect(valentina.getByText(/El reconocimiento automático de cartas aún no está disponible/)).toBeVisible();
  const pockets = valentina.getByRole('list', { name: 'Cartas de la página' }).getByRole('listitem');
  await expect(pockets).toHaveCount(4);

  await valentina.getByLabel('Precio por carta').fill('18000');
  await valentina.getByRole('button', { name: 'Aplicar a todas' }).click();
  const first = pockets.first();
  await first.getByRole('button', { name: 'Buscar carta' }).click();
  await first.getByLabel('Carta de fila 1, posición 1').fill('Pikachu');
  await first.getByRole('button', { name: 'Buscar', exact: true }).click();
  await first.getByRole('button', { name: 'Elegir' }).first().click();
  for (const i of [1, 2, 3]) await pockets.nth(i).getByLabel('Publicar esta carta').uncheck();

  await valentina.getByRole('button', { name: 'Publicar 1 carta' }).click();
  await expect(valentina.getByText('Publicaste 1 de 1 cartas.').first()).toBeVisible();
  await valentina.getByRole('link', { name: 'Ver publicación' }).click();
  await expect(valentina).toHaveURL(/\/publicacion\/\w+$/);
});
