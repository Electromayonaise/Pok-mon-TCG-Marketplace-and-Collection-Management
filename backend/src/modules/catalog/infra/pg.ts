// Driven adapters (persistence) — catalog. The Solu-1 stubs below are bound to the retired migration
// 003_create_catalog.sql (git 853449c:docs/solu-1/planning/schemas/); the Solu-2 PgCatRepository at
// the end is bound to _bmad-output/planning-artifacts/detailed-design/schemas.
import { NotImplementedError } from '../../../shared-kernel/errors.js';
import type { FeedSourceSet } from '../../../shared-kernel/external.js';
import type { Sql, Tx } from '../../../shared-kernel/ports.js';
import type { CuidId, IsoDate, IsoInstant } from '../../../shared-kernel/types.js';
import type { Breaker, BreakerState } from '../domain/breaker.js';
import type { RunKey } from '../domain/cat.js';
import type { BrowseCatalogResponse, CatalogEntryDTO, CatalogFilters, FeedRunDTO, ObservedPriceDTO, ValidFeedRow } from '../dto/cat.v2.dto.js';
import type { BatchCounts, CatRepository, FeedRunStatus, FxRateRow, LockedBreaker, ObservationRow, QuarantineListRow, QuarantineRow, RunState, StoredEntry } from '../ports/cat.v2.js';
import type { ReferencePriceDTO } from '../dto/cat.dto.js';
import type { ICatalogEntryRepository, IFeedRunRepository, IReferencePriceRepository } from '../ports/cat.js';

export class PgFeedRunRepository implements IFeedRunRepository {
  constructor(protected readonly sql: Sql) {}
  async failAbandoned(): Promise<number> {
    throw new NotImplementedError('PgFeedRunRepository.failAbandoned');
  }
  async insertRunning(): Promise<'inserted' | 'conflict'> {
    throw new NotImplementedError('PgFeedRunRepository.insertRunning');
  }
  async findRunning(): Promise<null> {
    throw new NotImplementedError('PgFeedRunRepository.findRunning');
  }
}

export class PgCatalogEntryRepository implements ICatalogEntryRepository {
  constructor(protected readonly sql: Sql) {}
  async upsertByExternalKey(): Promise<never> {
    throw new NotImplementedError('PgCatalogEntryRepository.upsertByExternalKey');
  }
  async insertRevision(): Promise<void> {
    throw new NotImplementedError('PgCatalogEntryRepository.insertRevision');
  }
}

export class PgReferencePriceRepository implements IReferencePriceRepository {
  constructor(protected readonly sql: Sql) {}
  async latestAsOf(): Promise<ReferencePriceDTO | null> {
    throw new NotImplementedError('PgReferencePriceRepository.latestAsOf');
  }
}

// ---------------------------------------------------------------- Solu-2 (AD-CAT-1, AD-CAT-2)

type RunRow = { runId: CuidId; status: FeedRunStatus; cursor: number; startedAt: Date; leaseUntil: Date | null };
const RUN_COLUMNS = `id AS "runId", status, cursor, "startedAt", "leaseUntil"`;
const runState = (r: RunRow): RunState => ({ ...r, startedAt: r.startedAt.toISOString(), leaseUntil: r.leaseUntil?.toISOString() ?? null });

/** An observation's columns as stored; BIGINT and DATE are read as text, so nothing is parsed or rounded on the way (AD-CAT-2 rule 5). */
const OBSERVED_COLUMNS = `"usdCents"::text AS "usdCents", cop::text AS cop, "observedAt", source, "copDerivation", "fxRateDate"::text AS "fxRateDate"`;
type ObservedRow = { usdCents: string | null; cop: string; observedAt: Date; source: string; copDerivation: ObservedPriceDTO['copDerivation']; fxRateDate: string | null };
const observed = (r: ObservedRow): ObservedPriceDTO => ({
  usdCents: r.usdCents === null ? null : Number(r.usdCents), cop: Number(r.cop), observedAt: r.observedAt.toISOString(),
  source: r.source, copDerivation: r.copDerivation, fxRateDate: r.fxRateDate,
});
const FX_COLUMNS = `"copPerUsdCentavos"::text AS "copPerUsdCentavos", "validFrom"::text AS "validFrom", "validTo"::text AS "validTo"`;
type FxRow = { copPerUsdCentavos: string; validFrom: string; validTo: string };
const fxRate = (r: FxRow | undefined): FxRateRow | null => (r ? { ...r, copPerUsdCentavos: Number(r.copPerUsdCentavos) } : null);

// The set's code and name ride along on every entry (decision log Impl-2 #45); correlated, so the column list works over
// "CatalogEntry" and over any CTE that keeps its "setId".
const ENTRY_COLUMNS = `id AS "catalogEntryId", "setId", (SELECT cs.code FROM "CatalogSet" cs WHERE cs.id = "setId") AS "setCode", (SELECT cs.name FROM "CatalogSet" cs WHERE cs.id = "setId") AS "setName", (SELECT cs."nameEs" FROM "CatalogSet" cs WHERE cs.id = "setId") AS "setNameEs", kind, name, number, pokemon, colour, style, artist, "imageUrl", language, rarity`;
const BROWSE_ORDER = `"setId", "numberSort", id`;

/**
 * S-FR-CAT-1's filter as a parameterized predicate: only the filters present are appended, never
 * `OR $n IS NULL`, so each shape keeps its own plan. `nameQuery` is a prefix of the unaccented,
 * lower-cased name, with LIKE's wildcards escaped.
 */
function catalogPredicate(filters: CatalogFilters, params: unknown[]): string {
  const where = ['TRUE'];
  if (filters.setIds !== undefined) where.push(`"setId" = ANY($${params.push(filters.setIds)})`);
  for (const column of ['pokemon', 'colour', 'style', 'artist', 'kind', 'language'] as const) {
    if (filters[column] !== undefined) where.push(`${column} = $${params.push(filters[column])}`);
  }
  if (filters.nameQuery !== undefined) {
    // The name, or the Pokémon's English name (decision log Impl-2 #53): each prefix match has its own index.
    const prefix = `tezg_unaccent_lower($${params.push(filters.nameQuery.replace(/[\\%_]/g, '\\$&'))}) || '%'`;
    where.push(`("nameKey" LIKE ${prefix} ESCAPE '\\' OR tezg_unaccent_lower(pokemon) LIKE ${prefix} ESCAPE '\\')`);
  }
  return where.join(' AND ');
}

/** CAT's repository port over `_bmad-output/planning-artifacts/detailed-design/schemas` (AD-8). */
export class PgCatRepository implements CatRepository {
  async failAbandonedRuns(tx: Tx, cutoff: IsoInstant, now: IsoInstant): Promise<CuidId[]> {
    const { rows } = await tx.query<{ id: CuidId }>(
      `UPDATE "FeedIngestionRun" SET status = 'Failed', "endedAt" = $2, "updatedAt" = $2, "leaseUntil" = NULL, "leaseToken" = NULL
       WHERE status = 'Running' AND COALESCE("leaseUntil", "startedAt") < $1 RETURNING id`,
      [cutoff, now],
    );
    return rows.map((r) => r.id);
  }

  async insertRunningRun(tx: Tx, runId: CuidId, now: IsoInstant): Promise<boolean> {
    // The partial unique index is the lock (AD-CAT-1 rule 1); the savepoint keeps `tx` usable
    // after a 23505, so the caller can still cite the live run.
    await tx.query('SAVEPOINT cat_insert_run');
    try {
      await tx.query(
        `INSERT INTO "FeedIngestionRun" (id, status, cursor, "startedAt", "createdAt", "updatedAt") VALUES ($1, 'Running', 0, $2, $2, $2)`,
        [runId, now],
      );
    } catch (error) {
      const pgError = error as { code?: string; constraint?: string };
      if (pgError.code !== '23505' || pgError.constraint !== 'feed_run_single_running') throw error;
      await tx.query('ROLLBACK TO SAVEPOINT cat_insert_run');
      return false;
    }
    await tx.query('RELEASE SAVEPOINT cat_insert_run');
    return true;
  }

  async readRunningRun(tx: Tx): Promise<RunState | null> {
    const { rows } = await tx.query<RunRow>(`SELECT ${RUN_COLUMNS} FROM "FeedIngestionRun" WHERE status = 'Running'`);
    return rows[0] ? runState(rows[0]) : null;
  }

  async readRun(tx: Tx, runId: CuidId): Promise<RunState | null> {
    const { rows } = await tx.query<RunRow>(`SELECT ${RUN_COLUMNS} FROM "FeedIngestionRun" WHERE id = $1`, [runId]);
    return rows[0] ? runState(rows[0]) : null;
  }

  async claimLease(tx: Tx, runId: CuidId, token: string, now: IsoInstant, until: IsoInstant): Promise<boolean> {
    const { rowCount } = await tx.query(
      `UPDATE "FeedIngestionRun" SET "leaseUntil" = $3, "leaseToken" = $2, "updatedAt" = $4
       WHERE id = $1 AND status = 'Running' AND ("leaseUntil" IS NULL OR "leaseUntil" < $4)`,
      [runId, token, until, now],
    );
    return rowCount === 1;
  }

  async renewLease(tx: Tx, runId: CuidId, token: string, now: IsoInstant, until: IsoInstant): Promise<boolean> {
    const { rowCount } = await tx.query(
      `UPDATE "FeedIngestionRun" SET "leaseUntil" = $3, "updatedAt" = $4 WHERE id = $1 AND "leaseToken" = $2 AND status = 'Running'`,
      [runId, token, until, now],
    );
    return rowCount === 1;
  }

  async advanceRun(tx: Tx, runId: CuidId, token: string, cursor: number, c: BatchCounts, done: boolean, now: IsoInstant): Promise<void> {
    await tx.query(
      `UPDATE "FeedIngestionRun" SET cursor = $3, created = created + $4, updated = updated + $5, unchanged = unchanged + $6,
         quarantined = quarantined + $7, "deferredNoFx" = "deferredNoFx" + $8, "updatedAt" = $9,
         status = CASE WHEN $10 THEN 'Completed' ELSE status END,
         "endedAt" = CASE WHEN $10 THEN $9::timestamptz ELSE "endedAt" END,
         "leaseUntil" = CASE WHEN $10 THEN NULL ELSE "leaseUntil" END,
         "leaseToken" = CASE WHEN $10 THEN NULL ELSE "leaseToken" END
       WHERE id = $1 AND "leaseToken" = $2`,
      [runId, token, cursor, c.created, c.updated, c.unchanged, c.quarantined, c.deferredNoFx, now, done],
    );
  }

  async releaseLease(tx: Tx, runId: CuidId, token: string, now: IsoInstant): Promise<void> {
    await tx.query(
      `UPDATE "FeedIngestionRun" SET "leaseUntil" = $3::timestamptz - interval '1 millisecond', "updatedAt" = $3 WHERE id = $1 AND "leaseToken" = $2`,
      [runId, token, now],
    );
  }

  async failRun(tx: Tx, runId: CuidId, token: string, now: IsoInstant): Promise<boolean> {
    const { rowCount } = await tx.query(
      `UPDATE "FeedIngestionRun" SET status = 'Failed', "endedAt" = $3, "updatedAt" = $3, "leaseUntil" = NULL, "leaseToken" = NULL
       WHERE id = $1 AND "leaseToken" = $2 AND status = 'Running'`,
      [runId, token, now],
    );
    return rowCount === 1;
  }

  async listRuns(tx: Tx, after: RunKey | null, limit: number): Promise<FeedRunDTO[]> {
    // Two statements, not `OR $1 IS NULL` (Story 1.5 deferral).
    const select = `SELECT id AS "runId", status, cursor, created, updated, unchanged, quarantined, "deferredNoFx", "startedAt", "endedAt" FROM "FeedIngestionRun"`;
    type Row = Omit<FeedRunDTO, 'startedAt' | 'endedAt'> & { startedAt: Date; endedAt: Date | null };
    const { rows } = after === null
      ? await tx.query<Row>(`${select} ORDER BY "startedAt" DESC, id DESC LIMIT $1`, [limit])
      : await tx.query<Row>(`${select} WHERE ("startedAt", id) < ($1, $2) ORDER BY "startedAt" DESC, id DESC LIMIT $3`, [after.startedAt, after.id, limit]);
    return rows.map((r) => ({ ...r, startedAt: r.startedAt.toISOString(), endedAt: r.endedAt?.toISOString() ?? null }));
  }

  async readSetIds(tx: Tx): Promise<Map<string, CuidId>> {
    const { rows } = await tx.query<{ code: string; id: CuidId }>(`SELECT code, id FROM "CatalogSet"`);
    return new Map(rows.map((r) => [r.code, r.id]));
  }

  async upsertSet(tx: Tx, newId: CuidId, set: FeedSourceSet, now: IsoInstant): Promise<'inserted' | 'updated' | null> {
    // xmax = 0 only on a freshly inserted row; the WHERE leaves an unchanged set untouched, so it returns no row.
    const { rows } = await tx.query<{ inserted: boolean }>(
      `INSERT INTO "CatalogSet" AS s (id, code, name, "nameEs", era, "releaseDate", "cardCount", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $8, $4, $5::date, $6, $7, $7)
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, "nameEs" = EXCLUDED."nameEs", era = EXCLUDED.era, "releaseDate" = EXCLUDED."releaseDate",
         "cardCount" = EXCLUDED."cardCount", "updatedAt" = EXCLUDED."updatedAt"
       WHERE (s.name, s."nameEs", s.era, s."releaseDate", s."cardCount")
         IS DISTINCT FROM (EXCLUDED.name, EXCLUDED."nameEs", EXCLUDED.era, EXCLUDED."releaseDate", EXCLUDED."cardCount")
       RETURNING (xmax = 0) AS inserted`,
      [newId, set.code, set.name, set.era, set.releaseDate, set.cardCount, now, set.nameEs ?? null],
    );
    return rows[0] === undefined ? null : rows[0].inserted ? 'inserted' : 'updated';
  }

  async readRateOnOrBefore(tx: Tx, date: IsoDate): Promise<{ copPerUsdCentavos: number; validFrom: IsoDate } | null> {
    const { rows } = await tx.query<{ copPerUsdCentavos: string; validFrom: string }>(
      `SELECT "copPerUsdCentavos"::text AS "copPerUsdCentavos", "validFrom"::text AS "validFrom" FROM "FxRate"
       WHERE "validFrom" <= $1::date ORDER BY "validFrom" DESC LIMIT 1`,
      [date],
    );
    return rows[0] ? { copPerUsdCentavos: Number(rows[0].copPerUsdCentavos), validFrom: rows[0].validFrom } : null;
  }

  async upsertEurRates(tx: Tx, rates: { rateDate: IsoDate; usdPerEurMicros: number }[], source: string, now: IsoInstant): Promise<number> {
    if (rates.length === 0) return 0;
    const { rowCount } = await tx.query(
      `INSERT INTO "EurUsdRate" ("rateDate", "usdPerEurMicros", source, "fetchedAt", "createdAt")
       SELECT d, m, $3, $4, $4 FROM unnest($1::date[], $2::bigint[]) AS t(d, m) ON CONFLICT ("rateDate") DO NOTHING`,
      [rates.map((r) => r.rateDate), rates.map((r) => String(r.usdPerEurMicros)), source, now],
    );
    return rowCount ?? 0;
  }

  async readEurRateOnOrBefore(tx: Tx, date: IsoDate): Promise<{ usdPerEurMicros: number; rateDate: IsoDate } | null> {
    const { rows } = await tx.query<{ usdPerEurMicros: string; rateDate: string }>(
      `SELECT "usdPerEurMicros"::text AS "usdPerEurMicros", "rateDate"::text AS "rateDate" FROM "EurUsdRate"
       WHERE "rateDate" <= $1::date ORDER BY "rateDate" DESC LIMIT 1`,
      [date],
    );
    return rows[0] ? { usdPerEurMicros: Number(rows[0].usdPerEurMicros), rateDate: rows[0].rateDate } : null;
  }

  async readEntryByExternalKey(tx: Tx, externalKey: string): Promise<StoredEntry | null> {
    const { rows } = await tx.query<StoredEntry>(
      `SELECT id, kind, "setId", name, number, "numberSort", pokemon, colour, style, artist, "imageUrl", rarity FROM "CatalogEntry" WHERE "externalKey" = $1`,
      [externalKey],
    );
    return rows[0] ?? null;
  }

  async upsertEntry(tx: Tx, newId: CuidId, row: ValidFeedRow, setId: CuidId, sort: number, now: IsoInstant): Promise<{ id: CuidId; inserted: boolean } | null> {
    // CAT-2 Q1: the SET list never names id, "externalKey", kind, language or "createdAt" (AD-7, decision log Impl-2 #53).
    const { rows } = await tx.query<{ id: CuidId; inserted: boolean }>(
      `INSERT INTO "CatalogEntry" (id, "externalKey", "setId", kind, name, number, "numberSort", pokemon, colour, style, artist, "imageUrl", language, rarity, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $14, $15, $13, $13)
       ON CONFLICT ("externalKey") DO UPDATE SET
         "setId" = EXCLUDED."setId", name = EXCLUDED.name, number = EXCLUDED.number, "numberSort" = EXCLUDED."numberSort",
         pokemon = EXCLUDED.pokemon, colour = EXCLUDED.colour, style = EXCLUDED.style, artist = EXCLUDED.artist,
         "imageUrl" = EXCLUDED."imageUrl", rarity = EXCLUDED.rarity, "updatedAt" = EXCLUDED."updatedAt"
       WHERE ("CatalogEntry"."setId", "CatalogEntry".name, "CatalogEntry".number, "CatalogEntry"."numberSort", "CatalogEntry".pokemon,
              "CatalogEntry".colour, "CatalogEntry".style, "CatalogEntry".artist, "CatalogEntry"."imageUrl", "CatalogEntry".rarity)
         IS DISTINCT FROM (EXCLUDED."setId", EXCLUDED.name, EXCLUDED.number, EXCLUDED."numberSort", EXCLUDED.pokemon,
              EXCLUDED.colour, EXCLUDED.style, EXCLUDED.artist, EXCLUDED."imageUrl", EXCLUDED.rarity)
       RETURNING id, (xmax = 0) AS inserted`,
      [newId, row.externalKey, setId, row.kind, row.name, row.number, sort, row.pokemon, row.colour, row.style, row.artist, row.imageUrl, now, row.language ?? 'en', row.rarity ?? null],
    );
    return rows[0] ?? null;
  }

  async insertRevision(tx: Tx, r: { id: CuidId; catalogEntryId: CuidId; runId: CuidId; changedFields: string[]; before: object; after: object }, now: IsoInstant): Promise<void> {
    await tx.query(
      `INSERT INTO "CatalogEntryRevision" (id, "catalogEntryId", "runId", "changedFields", before, after, "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [r.id, r.catalogEntryId, r.runId, r.changedFields, JSON.stringify(r.before), JSON.stringify(r.after), now],
    );
  }

  async quarantineRow(tx: Tx, r: QuarantineRow, now: IsoInstant): Promise<void> {
    await tx.query(
      `INSERT INTO "QuarantinedFeedRow" (id, "runId", "rowNumber", "externalKey", "reasonCode", "rawRow", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT ("runId", "rowNumber") DO NOTHING`,
      [r.id, r.runId, r.rowNumber, r.externalKey, r.reasonCode, JSON.stringify(r.rawRow), now],
    );
  }

  async listQuarantined(tx: Tx, runId: CuidId, reasonCode: string | null, afterRow: number | null, limit: number): Promise<QuarantineListRow[]> {
    // The filters are appended, never `OR $n IS NULL`, so the (runId, rowNumber) unique index serves each page.
    const params: unknown[] = [runId];
    let where = '"runId" = $1';
    if (reasonCode !== null) where += ` AND "reasonCode" = $${params.push(reasonCode)}`;
    if (afterRow !== null) where += ` AND "rowNumber" > $${params.push(afterRow)}`;
    const { rows } = await tx.query<QuarantineListRow>(
      `SELECT "rowNumber", "externalKey", "reasonCode" FROM "QuarantinedFeedRow" WHERE ${where} ORDER BY "rowNumber" LIMIT $${params.push(limit)}`,
      params,
    );
    return rows;
  }

  async existingEntryIds(tx: Tx, ids: CuidId[]): Promise<Set<CuidId>> {
    const { rows } = await tx.query<{ id: CuidId }>(`SELECT id FROM "CatalogEntry" WHERE id = ANY($1)`, [ids]);
    return new Set(rows.map((r) => r.id));
  }

  /**
   * Per entry, its latest observation at or before `asOf` (ties by source, then id), or none. Decision log Impl-2 #54: an
   * entry's headline is its price read without a euro conversion when it has one by `asOf`, else its euro-derived one, so a
   * trend never compares TCGplayer with Cardmarket. Each class is one `LIMIT 1` walk of
   * `reference_price_as_of` ("catalogEntryId", "observedAt" DESC, source, id) per distinct id, so the read touches one row
   * per entry instead of sorting every observation of the batch (decision log Impl-2 #36: a 480-entry batch sorted 43,200
   * rows, spilling to disk, to keep 480). An entry with no observation by `asOf` has no row: no price is made up.
   */
  async latestObservations(tx: Tx, ids: CuidId[], asOf: IsoInstant): Promise<Map<CuidId, ObservedPriceDTO>> {
    const { rows } = await tx.query<ObservedRow & { catalogEntryId: CuidId }>(
      `SELECT e.id AS "catalogEntryId", ${OBSERVED_COLUMNS}
       FROM (SELECT DISTINCT unnest($1::text[]) AS id) e
       CROSS JOIN LATERAL (
         SELECT * FROM (
           (SELECT * FROM "ReferencePriceObservation" r
            WHERE r."catalogEntryId" = e.id AND r."observedAt" <= $2 AND r."eurCents" IS NULL
            ORDER BY r."observedAt" DESC, r.source, r.id LIMIT 1)
           UNION ALL
           (SELECT * FROM "ReferencePriceObservation" r
            WHERE r."catalogEntryId" = e.id AND r."observedAt" <= $2 AND r."eurCents" IS NOT NULL
            ORDER BY r."observedAt" DESC, r.source, r.id LIMIT 1)
         ) c ORDER BY (c."eurCents" IS NOT NULL) LIMIT 1
       ) o`,
      [ids, asOf],
    );
    return new Map(rows.map((r) => [r.catalogEntryId, observed(r)]));
  }

  async readRateCovering(tx: Tx, date: IsoDate): Promise<FxRateRow | null> {
    const { rows } = await tx.query<FxRow>(`SELECT ${FX_COLUMNS} FROM "FxRate" WHERE "validFrom" <= $1::date AND "validTo" >= $1::date`, [date]);
    return fxRate(rows[0]);
  }

  async readRateBefore(tx: Tx, date: IsoDate): Promise<FxRateRow | null> {
    const { rows } = await tx.query<FxRow>(`SELECT ${FX_COLUMNS} FROM "FxRate" WHERE "validTo" < $1::date ORDER BY "validTo" DESC LIMIT 1`, [date]);
    return fxRate(rows[0]);
  }

  async insertFxRate(tx: Tx, r: FxRateRow & { id: CuidId; source: string }, now: IsoInstant): Promise<boolean> {
    await tx.query('SAVEPOINT cat_insert_fx');
    try {
      await tx.query(
        `INSERT INTO "FxRate" (id, "copPerUsdCentavos", "validFrom", "validTo", source, "fetchedAt", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $6)`,
        [r.id, r.copPerUsdCentavos, r.validFrom, r.validTo, r.source, now],
      );
    } catch (error) {
      const pgError = error as { code?: string; constraint?: string };
      if (pgError.code !== '23P01' || pgError.constraint !== 'fx_rate_no_overlap') throw error;
      await tx.query('ROLLBACK TO SAVEPOINT cat_insert_fx');
      return false;
    }
    await tx.query('RELEASE SAVEPOINT cat_insert_fx');
    return true;
  }

  async readOverlappingRate(tx: Tx, validFrom: IsoDate, validTo: IsoDate): Promise<(FxRateRow & { id: CuidId }) | null> {
    const { rows } = await tx.query<FxRow & { id: CuidId }>(
      `SELECT id, ${FX_COLUMNS} FROM "FxRate" WHERE daterange("validFrom", "validTo", '[]') && daterange($1::date, $2::date, '[]') ORDER BY "validFrom" LIMIT 1`,
      [validFrom, validTo],
    );
    return rows[0] ? { ...rows[0], copPerUsdCentavos: Number(rows[0].copPerUsdCentavos) } : null;
  }

  async browse(tx: Tx, filters: CatalogFilters, limit: number, offset: number): Promise<BrowseCatalogResponse> {
    const params: unknown[] = [];
    const where = catalogPredicate(filters, params);
    const page = `SELECT ${ENTRY_COLUMNS}, "numberSort" FROM m ORDER BY ${BROWSE_ORDER} LIMIT $${params.push(limit)} OFFSET $${params.push(offset)}`;
    const facet = (column: string) =>
      `(SELECT COALESCE(json_agg(json_build_object('value', v, 'count', c) ORDER BY v), '[]') FROM (SELECT ${column} AS v, count(*)::int AS c FROM m GROUP BY 1) f)`;
    const { rows } = await tx.query<{ total: number; entries: (CatalogEntryDTO & { numberSort: number })[]; setFacet: BrowseCatalogResponse['facets'][number]['values']; kindFacet: BrowseCatalogResponse['facets'][number]['values'] }>(
      `WITH m AS (SELECT * FROM "CatalogEntry" WHERE ${where})
       SELECT (SELECT count(*)::int FROM m) AS total,
              (SELECT COALESCE(json_agg(p ORDER BY p."setId", p."numberSort", p."catalogEntryId"), '[]') FROM (${page}) p) AS entries,
              ${facet('"setId"')} AS "setFacet", ${facet('kind')} AS "kindFacet"`,
      params,
    );
    const r = rows[0]!;
    return { entries: r.entries.map(({ numberSort: _sort, ...entry }) => entry), total: r.total, facets: [{ name: 'setId', values: r.setFacet }, { name: 'kind', values: r.kindFacet }] };
  }

  async matchIds(tx: Tx, filters: CatalogFilters, limit: number): Promise<CuidId[]> {
    const params: unknown[] = [];
    const where = catalogPredicate(filters, params);
    const { rows } = await tx.query<{ id: CuidId }>(`SELECT id FROM "CatalogEntry" WHERE ${where} ORDER BY ${BROWSE_ORDER} LIMIT $${params.push(limit)}`, params);
    return rows.map((r) => r.id);
  }

  async entriesByIds(tx: Tx, ids: CuidId[]): Promise<CatalogEntryDTO[]> {
    const { rows } = await tx.query<CatalogEntryDTO>(`SELECT ${ENTRY_COLUMNS} FROM "CatalogEntry" WHERE id = ANY($1)`, [ids]);
    return rows;
  }

  async priceHistory(tx: Tx, ids: CuidId[], from: IsoInstant, to: IsoInstant): Promise<Map<CuidId, ObservedPriceDTO[]>> {
    const { rows } = await tx.query<ObservedRow & { catalogEntryId: CuidId }>(
      `SELECT "catalogEntryId", ${OBSERVED_COLUMNS} FROM (
         SELECT u.*, bool_or(u."eurCents" IS NULL) OVER (PARTITION BY u."catalogEntryId") AS "hasDirect" FROM (
           SELECT * FROM "ReferencePriceObservation" WHERE "catalogEntryId" = ANY($1) AND "observedAt" BETWEEN $2 AND $3
           UNION ALL
           (SELECT DISTINCT ON ("catalogEntryId", "eurCents" IS NULL) * FROM "ReferencePriceObservation" WHERE "catalogEntryId" = ANY($1) AND "observedAt" < $2
            ORDER BY "catalogEntryId", "eurCents" IS NULL, "observedAt" DESC, source, id)
         ) u
       ) o WHERE o."eurCents" IS NULL OR NOT o."hasDirect" ORDER BY "catalogEntryId", "observedAt", source, id`,
      [ids, from, to],
    );
    const series = new Map<CuidId, ObservedPriceDTO[]>();
    for (const r of rows) {
      const list = series.get(r.catalogEntryId) ?? [];
      list.push(observed(r));
      series.set(r.catalogEntryId, list);
    }
    return series;
  }

  async setSummaries(tx: Tx, setIds: CuidId[]): Promise<{ setId: CuidId; name: string; nameEs: string | null; cardEntryCount: number }[]> {
    const { rows } = await tx.query<{ setId: CuidId; name: string; nameEs: string | null; cardEntryCount: number }>(
      `SELECT s.id AS "setId", s.name, s."nameEs", count(e.id) FILTER (WHERE e.kind = 'card')::int AS "cardEntryCount"
       FROM "CatalogSet" s LEFT JOIN "CatalogEntry" e ON e."setId" = s.id WHERE s.id = ANY($1) GROUP BY s.id, s.name, s."nameEs"`,
      [setIds],
    );
    return rows;
  }

  async insertObservation(tx: Tx, o: ObservationRow, now: IsoInstant): Promise<void> {
    await tx.query(
      `INSERT INTO "ReferencePriceObservation" (id, "catalogEntryId", source, "observedAt", "usdCents", cop, "copDerivation", "fxRateDate", "runId", "createdAt", "eurCents", "usdPerEurMicros", "eurRateDate")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) ON CONFLICT ("catalogEntryId", source, "observedAt") DO NOTHING`,
      [o.id, o.catalogEntryId, o.source, o.observedAt, o.usdCents, o.cop, o.copDerivation, o.fxRateDate, o.runId, now, o.eur?.eurCents ?? null, o.eur?.usdPerEurMicros ?? null, o.eur?.rateDate ?? null],
    );
  }

  async lockFxSourceBreaker(tx: Tx, now: IsoInstant): Promise<LockedBreaker> {
    // A concurrent first insert waits on the unique key and then does nothing, so both callers lock the one row.
    await tx.query(
      `INSERT INTO "FxSourceBreaker" (port, state, "consecutiveFailures", "openedAt", "retryAt", "probeToken", "createdAt", "updatedAt")
       VALUES ($1, 'closed', 0, NULL, NULL, NULL, $2, $2) ON CONFLICT (port) DO NOTHING`,
      [FX_PORT, now],
    );
    const { rows } = await tx.query<BreakerRow & { version: number }>(`SELECT ${BREAKER_COLUMNS}, version FROM "FxSourceBreaker" WHERE port = $1 FOR UPDATE`, [FX_PORT]);
    return { breaker: breakerOf(rows[0]!), version: rows[0]!.version };
  }

  async saveFxSourceBreaker(tx: Tx, from: LockedBreaker, b: Breaker, now: IsoInstant): Promise<boolean> {
    // AD-SYS-5 rule 1 (architecture audit F2): the from-state and version predicate, under the row lock; the version bumps.
    const { rows } = await tx.query(
      `UPDATE "FxSourceBreaker" SET state = $2, "consecutiveFailures" = $3, "openedAt" = $4, "retryAt" = $5, "probeToken" = $6, "updatedAt" = $7, version = version + 1
       WHERE port = $1 AND state = $8 AND version = $9 RETURNING version`,
      [FX_PORT, b.state, b.consecutiveFailures, b.openedAt, b.retryAt, b.probeToken, now, from.breaker.state, from.version],
    );
    return rows.length === 1;
  }

  async readFxSourceBreaker(tx: Tx): Promise<Breaker | null> {
    const { rows } = await tx.query<BreakerRow>(`SELECT ${BREAKER_COLUMNS} FROM "FxSourceBreaker" WHERE port = $1`, [FX_PORT]);
    return rows[0] ? breakerOf(rows[0]) : null;
  }
}

/** Story 4.6: the one port the breaker guards in V1 (the table's CHECK). */
const FX_PORT = 'FxRateSource';
const BREAKER_COLUMNS = `state, "consecutiveFailures", "openedAt", "retryAt", "probeToken"`;
type BreakerRow = { state: BreakerState; consecutiveFailures: number; openedAt: Date | null; retryAt: Date | null; probeToken: string | null };
const breakerOf = (r: BreakerRow): Breaker => ({
  state: r.state, consecutiveFailures: r.consecutiveFailures, openedAt: r.openedAt?.toISOString() ?? null, retryAt: r.retryAt?.toISOString() ?? null, probeToken: r.probeToken,
});
