// `npm run seed:demo` (scripts/seed-demo.mjs) resets and migrates the database DEMO_DATABASE_URL names, then runs
// this one test (Vitest project `demo-seed`), which loads the demo marketplace into it and checks what it wrote.
import pg from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { PEOPLE, ROLES, seedDemo, userId, type PersonKey } from './demo-seed.js';

const url = process.env.DEMO_DATABASE_URL;
const pool = new pg.Pool({ connectionString: url, max: 4 });

afterAll(async () => {
  await pool.end();
});

describe('demo seed — accounts for every role and a marketplace in every state', () => {
  it('loads the demo marketplace through the real procedures', async () => {
    expect(url, 'DEMO_DATABASE_URL names the database to seed').toMatch(/^postgres(ql)?:\/\/.+\/[\w-]+$/);
    const seeded = await seedDemo(pool);
    expect(seeded).toMatchObject({ users: 9, catalogEntries: 18, orders: 7, offers: 5, conversations: 3, reviews: 6, collections: 3 });
    // Eleven feed runs: one observation per entry per run.
    expect(seeded.priceObservations).toBe(18 * 11);

    const q = async <R>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];
    // Dragón Rojo's commission ran out, so its listings are paused; Cartas Andrés still sells.
    const states = await q<{ businessId: string; paused: boolean }>(`SELECT "businessId", paused FROM "SellerCommissionState"`);
    expect(Object.fromEntries(states.map((s) => [s.businessId, s.paused]))).toEqual({ [userId('andres')]: false, [userId('lucia')]: true });
    // One application per state: two approved, one rejected, one pending.
    const apps = await q<{ status: string; n: number }>(`SELECT status, count(*)::int AS n FROM "BusinessApplication" GROUP BY status ORDER BY status`);
    expect(apps).toEqual([{ status: 'Approved', n: 2 }, { status: 'Pending', n: 1 }, { status: 'Rejected', n: 1 }]);
    // Every event reached its subscribers.
    const undelivered = await q<{ n: number }>(`SELECT count(*)::int AS n FROM "EventDelivery" WHERE status <> 'delivered'`);
    expect(undelivered[0]!.n).toBe(0);

    console.log(`\nDemo seed loaded: ${JSON.stringify(seeded)}\n`);
    for (const [key, p] of Object.entries(PEOPLE) as [PersonKey, (typeof PEOPLE)[PersonKey]][]) {
      console.log(`  ${p.email.padEnd(27)} ${p.password.padEnd(22)} ${ROLES[key]}`);
    }
  }, 300_000);
});
