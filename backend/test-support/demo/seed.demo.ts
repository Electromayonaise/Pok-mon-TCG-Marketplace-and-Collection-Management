// `npm run seed:demo` (scripts/seed-demo.mjs) resets and migrates the database DEMO_DATABASE_URL names, then runs
// this one test (Vitest project `demo-seed`), which loads the demo marketplace into it and checks what it wrote.
import pg from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { repeatsPrice, type ComparablePrice } from '../../src/modules/catalog/domain/cat.js';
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
    const q = async <R>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];
    // Eleven feed runs read every entry, but decision log Impl-2 #68 stores a price only when it changes: a repeat
    // moves the stored row's confirmedAt instead. How many rows that leaves depends on the TRM of the seed's dates,
    // so the check is the rule itself: no stored price repeats the one before it, and every entry was read up to
    // the last run.
    const observations = await q<{ catalogEntryId: string; source: string; observedAt: Date; confirmedAt: Date | null; usdCents: string | null; cop: string; eurCents: string | null; copDerivation: ComparablePrice['copDerivation'] }>(
      `SELECT "catalogEntryId", source, "observedAt", "confirmedAt", "usdCents"::text AS "usdCents", cop::text AS cop,
         "eurCents"::text AS "eurCents", "copDerivation"
       FROM "ReferencePriceObservation" ORDER BY "catalogEntryId", source, "observedAt", id`,
    );
    expect(observations).toHaveLength(seeded.priceObservations);
    expect(seeded.priceObservations).toBeGreaterThan(18);
    expect(seeded.priceObservations).toBeLessThanOrEqual(18 * 11);
    const comparable = (o: (typeof observations)[number]): ComparablePrice => ({
      observedAt: o.observedAt.toISOString(), usdCents: o.usdCents === null ? null : Number(o.usdCents), cop: Number(o.cop),
      eurCents: o.eurCents === null ? null : Number(o.eurCents), copDerivation: o.copDerivation,
    });
    const lastSeen = new Map<string, number>();
    observations.forEach((o, i) => {
      const before = observations[i - 1];
      if (before?.catalogEntryId === o.catalogEntryId && before.source === o.source) {
        expect(repeatsPrice(comparable(before), comparable(o)), `${o.catalogEntryId} ${o.observedAt.toISOString()} repeats the price before it`).toBe(false);
      }
      lastSeen.set(`${o.catalogEntryId} ${o.source}`, Math.max(o.observedAt.getTime(), o.confirmedAt?.getTime() ?? 0));
    });
    expect(lastSeen.size).toBe(18);
    expect(new Set(lastSeen.values()).size, 'every entry was read, stored or confirmed, by the last run').toBe(1);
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
