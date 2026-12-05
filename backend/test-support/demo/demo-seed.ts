// The demo seed (frontend/docs/FRONTEND_PLAN.md §4, BE-3): accounts for every role and a marketplace in every
// state, for trying the app by hand. `npm run seed:demo` runs it into a freshly reset database.
//
// It writes almost nothing by SQL. It composes the production app in-process (src/server/composition.ts) and
// calls the real procedures as each person, on a virtual clock that walks from 90 days ago to now, with the
// outbox swept after every step. So every ledger, projection, audit row, event and prompt is the one the
// service itself would write, and every invariant holds. Only what has no procedure is inserted directly:
// the users with their passwords (sign-up needs mail, which is unwired) and the catalog sets.
//
// Uploads (business documents, comprobantes, top-up proofs) go through the simulated storage and scanner of
// test-support/simulated, as in the composition tests. The bytes live only for the seed run, so at run time the
// rows name objects the unwired storage cannot serve; viewing a document answers 500 until BE-2 lands.
import { hashPassword } from 'better-auth/crypto';
import pg from 'pg';
import { nitCheckDigit } from '../../src/modules/identity/domain/ver.js';
import { CURRENT_CONSENT_VERSION } from '../../src/modules/identity/index.js';
import { compose } from '../../src/server/composition.js';
import { serveTrpc } from '../../src/server/trpc/init.js';
import { PROCEDURES } from '../../src/server/trpc/inputs.generated.js';
import type { FxRateSource } from '../../src/shared-kernel/external.js';
import { DAY, HOUR, MINUTE, VirtualClock } from '../clock.js';
import { FixtureFeedSource, InMemoryObjectStorage, SimulatedScanner, type FeedFiles } from '../simulated/index.js';
import { CARDS, externalKeyOf, feedRow, SETS } from './catalog.js';

// ---------------------------------------------------------------- people

export interface DemoPerson { key: string; name: string; email: string; password: string; isAdmin?: boolean }

/** A readable, cuid-shaped fixed id (`^[a-z][0-9a-z]{23}$`), as the E2E seeds make them. */
const fixedId = (name: string) => `${name}x`.padEnd(24, '0');

export const PEOPLE = {
  admin: { key: 'sebastian', name: 'Sebastián', email: 'admin.demo@tezg.test', password: 'clave-demo-admin', isAdmin: true },
  camila: { key: 'camila', name: 'Camila', email: 'camila.demo@tezg.test', password: 'clave-demo-camila' },
  julian: { key: 'julian', name: 'Julián', email: 'julian.demo@tezg.test', password: 'clave-demo-julian' },
  valentina: { key: 'valentina', name: 'Valentina', email: 'valentina.demo@tezg.test', password: 'clave-demo-valentina' },
  mateo: { key: 'mateo', name: 'Mateo', email: 'mateo.demo@tezg.test', password: 'clave-demo-mateo' },
  andres: { key: 'andres', name: 'Cartas Andrés', email: 'andres.demo@tezg.test', password: 'clave-demo-andres' },
  lucia: { key: 'lucia', name: 'Dragón Rojo TCG', email: 'lucia.demo@tezg.test', password: 'clave-demo-lucia' },
  laura: { key: 'laura', name: 'Tienda Pokeparadise', email: 'paradise.demo@tezg.test', password: 'clave-demo-paradise' },
  felipe: { key: 'felipe', name: 'El Búho Coleccionable', email: 'buho.demo@tezg.test', password: 'clave-demo-buho' },
} satisfies Record<string, DemoPerson>;

export type PersonKey = keyof typeof PEOPLE;
export const userId = (p: PersonKey) => fixedId(`demo${PEOPLE[p].key}`);

/** What each account is for, printed at the end of the seed and in the README. */
export const ROLES: Record<PersonKey, string> = {
  admin: 'administrador',
  camila: 'compradora: pedidos en todos los estados, colección, deseos, mensajes',
  julian: 'comprador y coleccionista: intercambios, pedido por pagar, reseñas',
  valentina: 'vendedora individual (Bogotá), abierta a intercambios',
  mateo: 'vendedor individual (Medellín), una publicación oculta por moderación',
  andres: 'tienda verificada «Cartas Andrés» (Medellín), con saldo',
  lucia: 'tienda verificada «Dragón Rojo TCG» (Cali), saldo agotado: publicaciones pausadas',
  laura: 'tienda «Pokeparadise» con solicitud en revisión',
  felipe: 'tienda «El Búho Coleccionable» con solicitud rechazada',
};

const PLACES = {
  bogota: { lat: 4.6533, lng: -74.0836, city: 'Bogotá' },
  medellin: { lat: 6.2442, lng: -75.5812, city: 'Medellín' },
  cali: { lat: 3.4516, lng: -76.532, city: 'Cali' },
};

const nit = (body: string) => `${body}${nitCheckDigit(body)}`;

/** The smallest PDF the simulated scanner accepts: the magic bytes and no active content. */
const PDF = new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');

// ---------------------------------------------------------------- the seed

export interface SeedResult {
  users: number;
  catalogEntries: number;
  priceObservations: number;
  listings: number;
  orders: number;
  offers: number;
  conversations: number;
  reviews: number;
  collections: number;
}

export async function seedDemo(pool: pg.Pool, now: number = Date.now()): Promise<SeedResult> {
  // Whole minutes, so every timestamp reads cleanly.
  const end = Math.floor(now / MINUTE) * MINUTE;
  const clock = new VirtualClock(end - 91 * DAY);
  let last = clock.now().getTime();
  // The runs after the first: every two weeks, then weekly, then daily; the last one two hours before the end.
  const feedsDue = [75, 60, 45, 30, 21, 14, 7, 3, 1].map((daysAgo) => ({ daysAgo, at: end - daysAgo * DAY + HOUR / 2 }))
    .concat({ daysAgo: 0, at: end - 2 * HOUR });
  /**
   * Moves the clock to `daysAgo` days (plus `hours`) before the end of the seed; time never runs backwards. A
   * catalog feed run that falls due on the way runs at its own time first, so the price history fills in.
   */
  const at = async (daysAgo: number, hours = 0) => {
    // Each call moves the clock a minute on (see sweep), so a step starts where the last one ended if that is later.
    const t = Math.max(end - daysAgo * DAY + hours * HOUR, last);
    while (feedsDue.length > 0 && feedsDue[0]!.at <= t) {
      const due = feedsDue.shift()!;
      last = Math.max(last, due.at);
      clock.set(last);
      await feedRun(due.daysAgo);
    }
    clock.set(t);
    last = t;
  };
  const tick = (minutes = 7) => {
    last += minutes * MINUTE;
    clock.set(last);
  };

  const storage = new InMemoryObjectStorage(clock);
  const files: FeedFiles = { current: [], previous: [], defects: [], renamed: [] };
  const feed = new FixtureFeedSource(files, 'demo-feed');
  const fx: FxRateSource = {
    // A TRM for every day, near 4.100 COP per USD and moving slowly, as datos.gov.co would publish it.
    getRateCovering: async (date) => {
      const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY);
      const valor = (4100 + 60 * Math.sin(day / 9) + (day % 7) * 3).toFixed(2);
      return { valor, validFrom: date, validTo: date, source: 'datos.gov.co/32sa-8pi3 (demo)' };
    },
  };
  const JOBS = 'demo-seed-jobs-secret-0123456789abcdef';
  const app = compose({
    pool, clock, storage, scanner: new SimulatedScanner(), feed, fx, jobsSecret: JOBS,
    // The seed acts as each person through this header; the production app reads Better Auth's cookie instead.
    sessions: { userIdOf: async (headers) => headers.get('x-demo-actor') },
  });
  const kindOf = new Map<string, 'query' | 'mutation'>(PROCEDURES.map((p) => [p.procedure, p.kind]));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the seed reads ids out of many response shapes
  async function call(actor: string | null, procedure: string, input: unknown = {}): Promise<any> {
    const headers: Record<string, string> = actor ? { 'x-demo-actor': actor } : {};
    const req = kindOf.get(procedure) === 'query'
      ? new Request(`http://demo.local/api/trpc/${procedure}?input=${encodeURIComponent(JSON.stringify(input))}`, { headers })
      : new Request(`http://demo.local/api/trpc/${procedure}`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(input) });
    const res = await serveTrpc(req, app.router, clock, { identity: app.identity });
    const body = (await res.json()) as { result?: { data: unknown }; error?: { code: string; decision?: { humanMessage: string }; issues?: unknown } };
    if (!res.ok || !body.result) {
      throw new Error(`demo seed: ${procedure} as ${actor ?? 'anonymous'} answered ${res.status} ${body.error?.code}: ${body.error?.decision?.humanMessage ?? ''} ${JSON.stringify(body.error?.issues ?? '')}`);
    }
    await sweep();
    return body.result.data;
  }
  const as = (p: PersonKey) => (procedure: string, input?: unknown) => call(userId(p), procedure, input);

  /**
   * Delivers every pending event, as the outbox-sweep job does on its tick. The sweep leaves deliveries younger
   * than a minute to the post-commit dispatch (AD-SYS-2 rule 6), so the clock first moves a minute on.
   */
  async function sweep(): Promise<void> {
    last += MINUTE + 1000;
    clock.set(last);
    for (;;) {
      const res = await app.jobs(new Request('http://demo.local/api/jobs/outbox-sweep?trigger=tick', { method: 'POST', headers: { authorization: `Bearer ${JOBS}` } }));
      const body = (await res.json()) as { result?: { attempted: number; failed: number } };
      if (!res.ok || !body.result) throw new Error(`demo seed: the outbox sweep failed (${res.status}) ${JSON.stringify(body)}`);
      if (body.result.failed > 0) throw new Error('demo seed: an event delivery failed; see admin.events.deliveries');
      if (body.result.attempted === 0) return;
    }
  }

  async function runJob(job: string, trigger: string): Promise<void> {
    const res = await app.jobs(new Request(`http://demo.local/api/jobs/${job}?trigger=${trigger}`, { method: 'POST', headers: { authorization: `Bearer ${JOBS}` } }));
    if (!res.ok) throw new Error(`demo seed: job ${job} failed (${res.status}) ${await res.text()}`);
    await sweep();
  }

  const sql = async <R = Record<string, unknown>>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];

  // ------------------------------------------------------------ 91 days ago: accounts and catalog sets
  await at(91);
  const t0 = clock.iso();
  for (const [key, p] of Object.entries(PEOPLE) as [PersonKey, DemoPerson][]) {
    const id = userId(key);
    await sql(`INSERT INTO "User" (id, name, email, "emailVerified", "isAdmin", "sellerTrack", "signupConsentAt", "signupConsentVersion", "createdAt", "updatedAt")
               VALUES ($1, $2, $3, true, $4, NULL, $5, $6, $5, $5)`, [id, p.name, p.email, p.isAdmin ?? false, t0, CURRENT_CONSENT_VERSION]);
    await sql(`INSERT INTO "Account" (id, "userId", "accountId", "providerId", password, "createdAt", "updatedAt") VALUES ($1, $2, $2, 'credential', $3, $4, $4)`,
      [fixedId(`demoacct${p.key}`), id, await hashPassword(p.password), t0]);
  }
  for (const s of SETS) {
    await sql(`INSERT INTO "CatalogSet" (id, code, name, "nameEs", era, "releaseDate", "cardCount", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
      [fixedId(`demoset${s.tcgdex.replace(/[^0-9a-z]/g, '')}`), s.code, s.name, s.nameEs, s.era, s.releaseDate, s.cardCount, t0]);
  }
  const admin = as('admin');

  // ------------------------------------------------------------ the catalog feed, run eleven times over 90 days
  async function feedRun(daysAgo: number): Promise<void> {
    files.current = CARDS.map((c) => feedRow(c, daysAgo));
    await admin('catalog.fx.retry');
    const { runId } = await admin('catalog.feed.start');
    for (let guard = 0; guard < 50; guard++) {
      const step = await admin('catalog.feed.continue', { runId });
      if (step.done) {
        if (step.status !== 'Completed') throw new Error(`demo seed: feed run ${runId} ended ${step.status}`);
        return;
      }
    }
    throw new Error(`demo seed: feed run ${runId} never finished`);
  }

  await at(90, 1);
  await feedRun(90);
  const entries = new Map((await sql<{ id: string; externalKey: string }>(`SELECT id, "externalKey" FROM "CatalogEntry"`)).map((r) => [r.externalKey, r.id]));
  const card = (key: string) => {
    const demo = CARDS.find((c) => c.key === key);
    const found = demo && entries.get(externalKeyOf(demo));
    if (!found) throw new Error(`demo seed: the feed did not create ${key}`);
    return found;
  };

  // Platform policy: rejection reasons (ADD-§9.1), the support contact.
  await at(90, 2);
  for (const [code, textEsCo, policy] of [
    ['DataMismatch', 'Los datos que ingresó no coinciden con sus documentos', { barred: false, cooldownDays: 7 }],
    ['IncompleteDocuments', 'Faltan documentos o no se pueden leer', { barred: false, cooldownDays: 0 }],
    ['ExternalPresenceUnverifiable', 'No pudimos confirmar la presencia de su tienda en el enlace que compartió', { barred: false, cooldownDays: 14 }],
    ['FraudSuspected', 'La información enviada no permite verificar la tienda de forma segura', { barred: true }],
    ['ProhibitedGoods', 'La tienda ofrece productos que TEZG no permite', { barred: true }],
  ] as const) await admin('verification.reasons.upsert', { code, textEsCo, policy });
  await admin('orders.supportContact.set', { contact: { email: 'soporte@tezg.test', whatsappE164: '+573001112233' } });

  // ------------------------------------------------------------ sellers
  async function individualSeller(p: PersonKey, place: keyof typeof PLACES, phone: string) {
    const { lat, lng, city } = PLACES[place];
    await as(p)('access.completeIndividualProfile', {
      displayName: PEOPLE[p].name, contactPhone: phone, phoneSharingConsent: true, phoneSharingConsentVersion: 'phone-v1',
      defaultMeetingPoint: { lat, lng, city },
    });
  }

  async function applyAsShop(p: PersonKey, o: { businessName: string; place: keyof typeof PLACES; nitBody: string; url: string; bank: string; account: string; holder: string }) {
    const key = `business-document/${userId(p)}/camara-de-comercio-${o.nitBody}`;
    storage.simulateDirectUpload(key, PDF, 'application/pdf');
    const { applicationId } = await as(p)('verification.submit', {
      businessName: o.businessName,
      legalIdentity: { type: 'NIT', number: nit(o.nitBody) },
      documentUploadKeys: [key],
      externalPresenceUrl: o.url,
      city: PLACES[o.place].city,
      paymentInstructions: { bankName: o.bank, accountType: 'savings', accountNumber: o.account, holderName: o.holder, qrUploadKey: null },
      consentAccepted: true,
      consentVersion: CURRENT_CONSENT_VERSION,
    });
    return applicationId as string;
  }

  async function topUp(p: PersonKey, amountCop: number, reference: string): Promise<string> {
    const { uploadKey } = await as(p)('commission.createTopUpProofUpload');
    storage.simulateDirectUpload(uploadKey, PDF, 'application/pdf');
    const { topUpRequestId } = await as(p)('commission.requestTopUp', { amountCop, transferReference: reference, uploadKey });
    return topUpRequestId;
  }

  async function list(p: PersonKey, itemKey: string, o: { condition: string; priceCop: number; quantity?: number; place: keyof typeof PLACES; description: string; openToTrade?: boolean }) {
    const { lat, lng } = PLACES[o.place];
    // Spread the listings a little around the city centre, so "Cerca de ti" ranks them by distance.
    const jitter = (entries.size + o.priceCop) % 17 / 400;
    const { listingId } = await as(p)('inventory.create', {
      itemRef: card(itemKey), condition: o.condition, priceCop: o.priceCop, quantity: o.quantity ?? 1,
      location: { lat: lat + jitter, lng: lng - jitter }, description: o.description, openToTrade: o.openToTrade ?? false,
    });
    tick(3);
    return listingId as string;
  }

  await at(88);
  await individualSeller('valentina', 'bogota', '+573104567890');
  await individualSeller('mateo', 'medellin', '+573157778899');

  // Cartas Andrés: applies, is approved, tops up, and lists.
  await at(86);
  const andresApp = await applyAsShop('andres', { businessName: 'Cartas Andrés', place: 'medellin', nitBody: '900123456', url: 'https://instagram.com/cartasandres', bank: 'Bancolombia', account: '12345678901', holder: 'Andrés Restrepo' });
  await at(85);
  await admin('verification.getApplicationForReview', { applicationId: andresApp });
  tick();
  await admin('verification.approve', { applicationId: andresApp });
  await at(85, 3);
  const andresTopUp1 = await topUp('andres', 300_000, 'BC-2026-0001');
  await at(84);
  await admin('commission.admin.confirmTopUp', { topUpRequestId: andresTopUp1 });

  await at(83);
  const L = {
    andresCharizard: await list('andres', 'charizardex151', { condition: 'NM', priceCop: 58_000, quantity: 3, place: 'medellin', description: 'Recién abierta, directo a funda y top loader.' }),
    andresCharizardSir: await list('andres', 'charizardsir151', { condition: 'NM', priceCop: 520_000, place: 'medellin', description: 'Centrado muy bueno. Se entrega en estuche magnético.' }),
    andresMewGold: await list('andres', 'mewgold151', { condition: 'NM', priceCop: 165_000, place: 'medellin', description: 'Hyper rare dorada, sin rayones.' }),
    andresPikachu: await list('andres', 'pikachu151', { condition: 'NM', priceCop: 4_000, quantity: 12, place: 'medellin', description: 'Pikachu común de 151, varias unidades.' }),
    andresBlastoise: await list('andres', 'blastoiseex151', { condition: 'LP', priceCop: 19_000, quantity: 2, place: 'medellin', description: 'Leve desgaste en una esquina; ver fotos por mensaje.' }),
    andresMiraidon: await list('andres', 'miraidonex', { condition: 'NM', priceCop: 12_000, quantity: 4, place: 'medellin', description: 'Ideal para mazos de Miraidon.' }),
    andresPikachuExSS: await list('andres', 'pikachuexss', { condition: 'NM', priceCop: 39_000, quantity: 2, place: 'medellin', description: 'Chispas Fulgurantes, holo.' }),
    andresEtb: await list('andres', 'etb151', { condition: 'Sealed', priceCop: 420_000, quantity: 2, place: 'medellin', description: 'Caja sellada, versión en inglés.' }),
  };
  tick();
  await as('andres')('inventory.createBundle', {
    title: 'Lote iniciales de Kanto (151)', priceCop: 9_000, location: { lat: PLACES.medellin.lat, lng: PLACES.medellin.lng },
    description: 'Bulbasaur, Charmander y Squirtle de 151, NM.',
    components: [
      { itemRef: card('bulbasaur151'), condition: 'NM', perBundleQty: 1, quantity: 3 },
      { itemRef: card('charmander151'), condition: 'NM', perBundleQty: 1, quantity: 3 },
      { itemRef: card('squirtle151'), condition: 'NM', perBundleQty: 1, quantity: 3 },
    ],
  });

  // Valentina and Mateo list, some open to trades.
  await at(80);
  const V = {
    mewex: await list('valentina', 'mewex151', { condition: 'NM', priceCop: 25_000, place: 'bogota', description: 'Mew ex de 151. Abierta a cambios por cartas de Paldea.', openToTrade: true }),
    magikarp: await list('valentina', 'magikarpir', { condition: 'NM', priceCop: 280_000, place: 'bogota', description: 'Magikarp ilustración especial. Entrego en Unicentro.', openToTrade: true }),
    venusaur: await list('valentina', 'venusaurex151', { condition: 'LP', priceCop: 15_000, place: 'bogota', description: 'Venusaur ex con leve blanqueo en el borde.' }),
    pikachucz: await list('valentina', 'pikachucz', { condition: 'NM', priceCop: 175_000, place: 'bogota', description: 'Pikachu dorado de Cenit Supremo.', openToTrade: true }),
  };
  await at(78);
  const M = {
    koraidon: await list('mateo', 'koraidonex', { condition: 'NM', priceCop: 11_000, quantity: 2, place: 'medellin', description: 'Koraidon ex, dos copias.', openToTrade: true }),
    pikachuex: await list('mateo', 'pikachuexss', { condition: 'MP', priceCop: 22_000, place: 'medellin', description: 'Desgaste moderado, precio acorde.', openToTrade: true }),
    fake: await list('mateo', 'charizardsir151', { condition: 'NM', priceCop: 90_000, place: 'medellin', description: 'Charizard SIR a precio de ganga, ¡aprovecha!' }),
  };

  // El Búho Coleccionable applies and is rejected (it may reapply after the 7-day cooldown).
  await at(72);
  const buhoApp = await applyAsShop('felipe', { businessName: 'El Búho Coleccionable', place: 'bogota', nitBody: '901555444', url: 'https://instagram.com/elbuhocoleccionable', bank: 'Davivienda', account: '00551234567', holder: 'Felipe Ortiz' });
  await at(70);
  await admin('verification.getApplicationForReview', { applicationId: buhoApp });
  tick();
  await admin('verification.reject', { applicationId: buhoApp, reasonCode: 'DataMismatch', note: 'El NIT no coincide con el certificado de Cámara de Comercio.' });

  // Dragón Rojo TCG: approved with a small balance.
  await at(55);
  const luciaApp = await applyAsShop('lucia', { businessName: 'Dragón Rojo TCG', place: 'cali', nitBody: '900987654', url: 'https://www.facebook.com/dragonrojotcg', bank: 'Banco de Bogotá', account: '45678901234', holder: 'Lucía Martínez' });
  await at(54);
  await admin('verification.approve', { applicationId: luciaApp });
  await at(53);
  const luciaTopUp1 = await topUp('lucia', 50_000, 'BB-55001');
  await at(52);
  await admin('commission.admin.confirmTopUp', { topUpRequestId: luciaTopUp1 });
  await at(51);
  const D = {
    charizardSir: await list('lucia', 'charizardsir151', { condition: 'NM', priceCop: 640_000, place: 'cali', description: 'Graded-ready, guardada desde la preventa.' }),
    pikachuSir: await list('lucia', 'pikachusirss', { condition: 'NM', priceCop: 1_150_000, place: 'cali', description: 'La carta estrella de Chispas Fulgurantes.' }),
    box: await list('lucia', 'boxss', { condition: 'Sealed', priceCop: 690_000, quantity: 3, place: 'cali', description: 'Caja de 36 sobres, sellada de fábrica.' }),
    squirtle: await list('lucia', 'squirtle151', { condition: 'NM', priceCop: 3_000, quantity: 8, place: 'cali', description: 'Squirtle común.' }),
    mewex: await list('lucia', 'mewex151', { condition: 'NM', priceCop: 27_000, quantity: 2, place: 'cali', description: 'Mew ex.' }),
  };

  // ------------------------------------------------------------ orders
  const camila = as('camila');
  const julian = as('julian');

  async function order(buyer: PersonKey, listingId: string, qty = 1): Promise<string> {
    const { orderId } = await as(buyer)('orders.create', { listingId, qty });
    return orderId;
  }
  async function pay(buyer: PersonKey, orderId: string): Promise<void> {
    const { uploadKey } = await as(buyer)('orders.createComprobanteUpload', { orderId });
    storage.simulateDirectUpload(uploadKey, PDF, 'application/pdf');
    await as(buyer)('orders.uploadComprobante', { orderId, uploadKey });
    tick(2);
    await as(buyer)('orders.confirmPaid', { orderId });
  }

  // A closed order: Camila buys Charizard ex from Andrés.
  await at(45);
  const o1 = await order('camila', L.andresCharizard);
  tick(40);
  await pay('camila', o1);
  await at(45, 5);
  await as('andres')('orders.confirmPaymentReceived', { orderId: o1 });
  await at(43);
  await camila('orders.confirmItemReceived', { orderId: o1 });

  // Messages: Camila writes to Andrés about another card; Julián to Dragón Rojo.
  await at(42);
  const msg = async (from: PersonKey, target: object, body: string, n: number) =>
    (await as(from)('messaging.send', { target, body, clientMessageId: `demo-${PEOPLE[from].key}-${n}` })).conversationId as string;
  const convAndres = await msg('camila', { recipientId: userId('andres') }, 'Hola Andrés, ¿la Mew ex dorada tiene algún detalle en el reverso?', 1);
  tick(25);
  await msg('andres', { conversationId: convAndres }, 'Hola Camila. Está impecable, sale de un sobre que abrimos en la tienda.', 1);
  tick(5);
  await msg('andres', { conversationId: convAndres }, 'Si quieres te envío fotos por aquí mismo.', 2);
  tick(60);
  await msg('camila', { conversationId: convAndres }, '¡Sí, porfa! Y gracias por el Charizard, llegó perfecto.', 2);
  tick(10);
  await camila('messaging.markRead', { conversationId: convAndres, seq: 4 });

  // Camila's first review, of Andrés.
  await at(41);
  await camila('reputation.write', { targetUserId: userId('andres'), rating: 5, text: 'Despachó el mismo día y la carta llegó muy bien protegida. Totalmente recomendado.' });

  // Valentina's trades: an open offer, a counter waiting on Camila, a withdrawn one.
  await at(40);
  const trade = (items: { key: string; condition?: string; qty?: number }[], cashCop: number) => ({
    offeredItems: items.map((i) => ({ itemRef: card(i.key), condition: i.condition ?? 'NM', qty: i.qty ?? 1 })), cashCop, requestedQty: 1,
  });
  const offerA = await julian('trading.offer', { listingId: V.pikachucz, terms: trade([{ key: 'koraidonex' }], 20_000) });
  tick(30);
  await julian('trading.withdraw', { offerId: offerA.offerId, expectedVersion: offerA.version });

  // Mateo's trades: one completed, one rejected.
  await at(38);
  const offerB = await julian('trading.offer', { listingId: M.koraidon, terms: trade([{ key: 'miraidonex' }], 0) });
  await at(37);
  await as('mateo')('trading.accept', { offerId: offerB.offerId, expectedVersion: offerB.version });
  await at(35);
  await julian('trading.confirmCompletion', { offerId: offerB.offerId });
  tick(90);
  await as('mateo')('trading.confirmCompletion', { offerId: offerB.offerId });
  await at(34);
  await julian('reputation.write', { targetUserId: userId('mateo'), rating: 4, text: 'Buen intercambio en el centro comercial. Puntual.' });
  await at(33);
  const offerC = await camila('trading.offer', { listingId: M.pikachuex, terms: trade([], 12_000) });
  tick(120);
  await as('mateo')('trading.reject', { offerId: offerC.offerId, expectedVersion: offerC.version });

  // Dragón Rojo: an order Camila cancels.
  await at(30);
  const o2 = await order('camila', D.mewex);
  tick(45);
  await camila('orders.cancel', { orderId: o2 });

  // Andrés: a top-up he sends with the wrong reference, which the admin rejects.
  await at(28);
  const andresTopUp2 = await topUp('andres', 100_000, 'BC-ERR-77');
  await at(27);
  await admin('commission.admin.rejectTopUp', { topUpRequestId: andresTopUp2, reason: 'La referencia no aparece en el extracto bancario de esa fecha.' });

  // Julián buys from Andrés: closed, then a review.
  await at(22);
  const o3 = await order('julian', L.andresBlastoise);
  tick(30);
  await pay('julian', o3);
  await at(21);
  await as('andres')('orders.confirmPaymentReceived', { orderId: o3 });
  await at(19);
  await julian('orders.confirmItemReceived', { orderId: o3 });
  await at(18);
  await julian('reputation.write', { targetUserId: userId('andres'), rating: 4, text: 'Todo bien, aunque tardó un día más de lo que dijo en despachar.' });

  // Admin moderation: Mateo's suspiciously cheap Charizard is hidden; a spam review appears and is hidden.
  await at(16);
  await admin('inventory.admin.hide', { listingId: M.fake, reasonCode: 'Counterfeit', note: 'El precio y las fotos indican una réplica.' });
  await at(15);
  const spam = await camila('reputation.write', { targetUserId: userId('mateo'), rating: 1, text: 'Visiten mi perfil de Instagram para cartas más baratas!!!' });
  await at(14, 4);
  await admin('reputation.admin.hide', { reviewId: spam.reviewId, reasonCode: 'Spam', note: null });

  // Julián orders from Dragón Rojo and never pays: the order expires.
  await at(12);
  await order('julian', D.squirtle, 2);
  await at(9);
  await runJob('expiry-materialize', 'tick');

  // Collections and the wishlist.
  await at(11);
  const { collectionId: camila151 } = await camila('collections.create', { name: 'Mi carpeta 151' });
  const { collectionId: camilaPromos } = await camila('collections.create', { name: 'Promos y extras' });
  const day = (daysAgo: number) => new Date(end - daysAgo * DAY - 5 * HOUR).toISOString().slice(0, 10);
  for (const [key, qty, price, daysAgo] of [
    ['bulbasaur151', 2, 3_000, 200], ['charmander151', 1, 4_000, 200], ['squirtle151', 3, 2_500, 180],
    ['pikachu151', 1, 5_000, 150], ['venusaurex151', 1, 22_000, 120], ['mewex151', 1, 30_000, 95],
  ] as const) {
    await camila('collections.addEntry', { collectionId: camila151, catalogEntryId: card(key), qty, acquiredAt: day(daysAgo), acquiredPriceCop: price });
  }
  await camila('collections.addExternal', {
    collectionId: camilaPromos, url: 'https://www.pokemon.com/es/jcc-pokemon', title: 'Pikachu promo del Campeonato Nacional 2025', imageUrl: null, qty: 1, acquiredAt: day(60),
  });
  await camila('collections.setLayout', { collectionId: camila151, rows: 3, cols: 4 });
  await camila('collections.wishlist.add', { catalogEntryId: card('charizardsir151'), maxPriceCop: 500_000, note: 'La quiero para cerrar la carpeta' });
  await camila('collections.wishlist.add', { catalogEntryId: card('pikachusirss'), maxPriceCop: null, note: null });
  await camila('collections.wishlist.add', { catalogEntryId: card('magikarpir'), maxPriceCop: 250_000, note: null });

  await at(10);
  const { collectionId: julianMain } = await julian('collections.create', { name: 'Colección principal' });
  for (const [key, qty, price, daysAgo] of [
    ['miraidonex', 1, 15_000, 300], ['koraidonex', 2, 14_000, 300], ['pikachuexss', 1, 40_000, 20],
    ['charizardex151', 1, 60_000, 60], ['mewgold151', 1, 150_000, 40],
  ] as const) {
    await julian('collections.addEntry', { collectionId: julianMain, catalogEntryId: card(key), qty, acquiredAt: day(daysAgo), acquiredPriceCop: price });
  }
  await julian('collections.wishlist.add', { catalogEntryId: card('pikachucz'), maxPriceCop: 160_000, note: 'Para intercambio' });

  // The post-purchase prompts of the closed orders: Camila accepts hers, Julián dismisses his.
  await at(9, 3);
  const camilaPrompts = await camila('collections.prompts.list', { status: 'Pending' });
  for (const prompt of camilaPrompts.prompts) await camila('collections.prompts.accept', { promptId: prompt.promptId, collectionId: camila151 });
  const julianPrompts = await julian('collections.prompts.list', { status: 'Pending' });
  for (const prompt of julianPrompts.prompts) await julian('collections.prompts.dismiss', { promptId: prompt.promptId });

  // Julián writes to Dragón Rojo and mutes the conversation.
  await at(8);
  const convLucia = await msg('julian', { recipientId: userId('lucia') }, 'Buenas, ¿hacen envíos a Bogotá? ¿Cuánto cuesta?', 1);
  tick(180);
  await msg('lucia', { conversationId: convLucia }, 'Hola Julián, sí: Servientrega, $14.000 a Bogotá, llega en 2 días.', 1);
  tick(30);
  await julian('messaging.setMuted', { conversationId: convLucia, muted: true });

  // Dragón Rojo's big sale: its commission exhausts the balance, so its listings pause.
  await at(6);
  const o5 = await order('camila', D.charizardSir);
  tick(20);
  await pay('camila', o5);
  await at(5);
  await as('lucia')('orders.confirmPaymentReceived', { orderId: o5 });
  await at(4);
  await camila('orders.confirmItemReceived', { orderId: o5 });
  await at(3, 2);
  await camila('reputation.write', { targetUserId: userId('lucia'), rating: 3, text: 'La carta es original y está bien, pero tardaron en confirmar el pago.' });
  await at(3, 5);
  // Its top-up to resume selling waits in the admin queue.
  await topUp('lucia', 200_000, 'BB-55002');

  // Valentina: an offer from Julián waiting on her, and one she countered, waiting on Camila.
  await at(2);
  await julian('trading.offer', { listingId: V.magikarp, terms: trade([{ key: 'pikachuexss' }, { key: 'mewgold151' }], 50_000) });
  tick(40);
  const offerD = await camila('trading.offer', { listingId: V.mewex, terms: trade([{ key: 'venusaurex151', condition: 'LP' }], 0) });
  await at(1, 6);
  await as('valentina')('trading.counter', { offerId: offerD.offerId, expectedVersion: offerD.version, terms: trade([{ key: 'venusaurex151', condition: 'LP' }], 8_000) });
  await julian('reputation.write', { targetUserId: userId('valentina'), rating: 5, text: 'Muy amable y la carta tal cual la describió.' });

  // Pokeparadise applies: unverified until the admin decides, but it may list already.
  await at(1, 8);
  await applyAsShop('laura', { businessName: 'Tienda Pokeparadise', place: 'bogota', nitBody: '901222333', url: 'https://instagram.com/pokeparadise', bank: 'Davivienda', account: '0987654321', holder: 'Laura Gómez' });
  tick(30);
  await list('laura', 'boxss', { condition: 'Sealed', priceCop: 670_000, quantity: 5, place: 'bogota', description: 'Cajas selladas, envío a todo el país.' });
  await list('laura', 'charizardex151', { condition: 'NM', priceCop: 55_000, quantity: 2, place: 'bogota', description: 'Charizard ex de 151.' });
  tick(60);
  await msg('camila', { recipientId: userId('laura') }, 'Hola, ¿cuándo podrán vender por la app? Me interesa una caja.', 3);

  // The last day: an order paid and waiting for Andrés, and one Julián has not paid yet.
  await at(0, -20);
  const o6 = await order('camila', L.andresMewGold);
  tick(25);
  await pay('camila', o6);
  await at(0, -3);
  await order('julian', L.andresPikachuExSS);

  // Admin housekeeping at the end: reconciliation, a future commission rate, an order lookup, a capability trace.
  await at(0, -1);
  await admin('commission.reconcile', { businessId: null });
  await admin('commission.admin.setRate', { rateBps: 900, effectiveFrom: new Date(end + 30 * DAY).toISOString() });
  await admin('orders.adminLookup', { query: { buyerId: userId('camila') } });
  await admin('access.traceCapabilities', { targetUserId: userId('lucia') });
  await sweep();

  const count = async (table: string) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM "${table}"`))[0]!.n);
  return {
    users: await count('User'),
    catalogEntries: await count('CatalogEntry'),
    priceObservations: await count('ReferencePriceObservation'),
    listings: await count('Listing'),
    orders: await count('Order'),
    offers: await count('TradeOffer'),
    conversations: await count('Conversation'),
    reviews: await count('Review'),
    collections: await count('Collection'),
  };
}
