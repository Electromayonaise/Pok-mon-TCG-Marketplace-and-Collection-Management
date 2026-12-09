// Driven adapters (persistence) — catalog. The Solu-1 stubs below are bound to the retired migration
// 003_create_catalog.sql (git 853449c:docs/solu-1/planning/schemas/); the Solu-2 PgCatRepository at
// the end is bound to _bmad-output/planning-artifacts/detailed-design/schemas.
import { NotImplementedError } from '../../../shared-kernel/errors.js';
import type { CatalogProduct, FeedSourceSet } from '../../../shared-kernel/external.js';
import type { Sql, Tx } from '../../../shared-kernel/ports.js';
import type { CuidId, IsoDate, IsoInstant } from '../../../shared-kernel/types.js';
import type { Breaker, BreakerState } from '../domain/breaker.js';
import type { RunKey } from '../domain/cat.js';
import type { BrowseCatalogResponse, CatalogEntryDTO, CatalogFilters, FeedRunDTO, ObservedPriceDTO, ValidFeedRow } from '../dto/cat.v2.dto.js';
import type { BatchCounts, CatRepository, FeedRunStatus, FxRateRow, LockedBreaker, ObservationRow, QuarantineListRow, QuarantineRow, RunState, StoredEntry, StoredPrice } from '../ports/cat.v2.js';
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

/**
 * An observation's columns as stored; BIGINT and DATE are read as text, so nothing is parsed or rounded on the way (AD-CAT-2
 * rule 5). Decision log Impl-2 #57: the TRM the row names and its euros with their ECB rate ride along, so a client can
 * explain the COP figure. Unqualified, so the list works over any relation with the observation's columns.
 */
const OBSERVED_COLUMNS = `"usdCents"::text AS "usdCents", cop::text AS cop, "observedAt", coalesce("confirmedAt", "observedAt") AS "confirmedAt", source, "copDerivation", "fxRateDate"::text AS "fxRateDate",
  (SELECT f."copPerUsdCentavos"::text FROM "FxRate" f WHERE f."validFrom" = "fxRateDate") AS "copPerUsdCentavos",
  "eurCents"::text AS "eurCents", "usdPerEurMicros"::text AS "usdPerEurMicros", "eurRateDate"::text AS "eurRateDate"`;
type ObservedRow = {
  usdCents: string | null; cop: string; observedAt: Date; confirmedAt: Date; source: string; copDerivation: ObservedPriceDTO['copDerivation']; fxRateDate: string | null;
  copPerUsdCentavos: string | null; eurCents: string | null; usdPerEurMicros: string | null; eurRateDate: string | null;
};
const num = (v: string | null): number | null => (v === null ? null : Number(v));
const observed = (r: ObservedRow): ObservedPriceDTO => ({
  usdCents: num(r.usdCents), cop: Number(r.cop), observedAt: r.observedAt.toISOString(), confirmedAt: r.confirmedAt.toISOString(),
  source: r.source, copDerivation: r.copDerivation, fxRateDate: r.fxRateDate, copPerUsdCentavos: num(r.copPerUsdCentavos),
  eurCents: num(r.eurCents), usdPerEurMicros: num(r.usdPerEurMicros), eurRateDate: r.eurRateDate,
});
function groupObserved(rows: (ObservedRow & { catalogEntryId: CuidId })[]): Map<CuidId, ObservedPriceDTO[]> {
  const series = new Map<CuidId, ObservedPriceDTO[]>();
  for (const r of rows) {
    const list = series.get(r.catalogEntryId) ?? [];
    list.push(observed(r));
    series.set(r.catalogEntryId, list);
  }
  return series;
}
const FX_COLUMNS = `"copPerUsdCentavos"::text AS "copPerUsdCentavos", "validFrom"::text AS "validFrom", "validTo"::text AS "validTo"`;
type FxRow = { copPerUsdCentavos: string; validFrom: string; validTo: string };
const fxRate = (r: FxRow | undefined): FxRateRow | null => (r ? { ...r, copPerUsdCentavos: Number(r.copPerUsdCentavos) } : null);

// The set's code and name ride along on every entry (decision log Impl-2 #45); correlated, so the column list works over
// "CatalogEntry" and over any CTE that keeps its columns, aliased `e`. Decision log Impl-2 #56: the entry's own image wins;
// without one, its English twin's, and `imageSource` says which (a TCGdex image under another language's path is that
// language's printing).
const ENTRY_COLUMNS = `e.id AS "catalogEntryId", e."setId", (SELECT cs.code FROM "CatalogSet" cs WHERE cs.id = e."setId") AS "setCode",
  (SELECT cs.name FROM "CatalogSet" cs WHERE cs.id = e."setId") AS "setName", (SELECT cs."nameEs" FROM "CatalogSet" cs WHERE cs.id = e."setId") AS "setNameEs",
  e.kind, e.name, e.number, e.pokemon, e.colour, e.style, e.artist, e.language, e.rarity,
  COALESCE(e."imageUrl", (SELECT t."imageUrl" FROM "CatalogEntry" t WHERE t.id = e."imageTwinEntryId")) AS "imageUrl",
  CASE WHEN e."imageUrl" IS NOT NULL THEN
         CASE WHEN e.language <> 'en' AND e."imageUrl" LIKE 'https://assets.tcgdex.net/en/%' THEN 'english' ELSE 'own' END
       WHEN e."imageTwinEntryId" IS NOT NULL AND EXISTS (SELECT 1 FROM "CatalogEntry" t WHERE t.id = e."imageTwinEntryId" AND t."imageUrl" IS NOT NULL) THEN 'twin'
  END AS "imageSource",
  CASE WHEN e."imageUrl" IS NULL THEN e."imageTwinEntryId" END AS "imageTwinEntryId", e."englishName" AS "nameEn"`;
/**
 * Decision log Impl-2 #56: the name class two printings of one card share in English and in Japanese: Mega, ex, and a
 * trainer's Pokémon ("Team Rocket's Mewtwo ex", ロケット団のミュウツーex). The Pokémon itself is compared by its English
 * name, which the feed writes for every language.
 */
const TWIN_CLASS = `concat_ws(',',
  CASE WHEN name ~ '^(Mega |メガ)' THEN 'mega' END,
  CASE WHEN name ~ 'ex$' THEN 'ex' END,
  CASE WHEN name ~ '''s |の' THEN 'owned' END)`;
/**
 * Decision log Impl-2 #64: the regional form a name carries in either language ("Paldean Tauros", パルデア ケンタロス).
 * The English name of a Japanese card is matched by Pokémon, name class and this form, so a regional printing never
 * makes the plain one ambiguous.
 */
const REGION = `CASE
  WHEN name ~ '^(Alolan |アローラ)' THEN 'alola'
  WHEN name ~ '^(Galarian |ガラル)' THEN 'galar'
  WHEN name ~ '^(Hisuian |ヒスイ)' THEN 'hisui'
  WHEN name ~ '^(Paldean |パルデア)' THEN 'paldea'
END`;
/**
 * Decision log Impl-2 #56 and #61: how a rarity is printed, regular, full art or gold. Printings of one Pokémon by one
 * artist in two of these styles are different pictures, so a twin is refused when both sides are known and disagree:
 * a gold Mega Hyper Rare is not the image of a silver full-art Ultra Rare. A rarity the feed leaves empty or 'None' (the
 * Japanese deck sets) is regular art; a rarity whose art varies is unknown (NULL) and decides nothing. A promo is one of
 * these (#64): an English promo reprints regular art as often as a Japanese illustration rare.
 */
const ART_STYLE = `CASE
  WHEN lower(rarity) IN ('hyper rare', 'mega hyper rare') THEN 'gold'
  WHEN lower(rarity) IN ('illustration rare', 'special illustration rare', 'ultra rare', 'mega attack rare',
    'shiny ultra rare', 'secret rare', 'black white rare') THEN 'full'
  WHEN rarity IS NULL OR lower(rarity) IN ('', 'none', 'common', 'uncommon', 'rare', 'double rare', 'ace spec rare',
    'shiny rare') THEN 'regular'
END`;
const BROWSE_ORDER = `"setId", "numberSort", id`;

/**
 * QA 2026-12, BL-41: words of a search that name a finish, not a card ("charizard brillante" found nothing). Each maps to
 * a fixed predicate on the printing; the other words stay the name's prefix. Keys are unaccented and lower-cased.
 */
const SHINY = `lower(rarity) LIKE '%shiny%'`;
const HOLO_OR_SHINY = `(style = 'holo' OR ${SHINY})`;
const FINISH_WORDS: Readonly<Record<string, string>> = {
  brillante: HOLO_OR_SHINY, brillantes: HOLO_OR_SHINY, brillo: HOLO_OR_SHINY,
  holo: HOLO_OR_SHINY, holografica: HOLO_OR_SHINY, holograficas: HOLO_OR_SHINY, holografico: HOLO_OR_SHINY, holograficos: HOLO_OR_SHINY, foil: HOLO_OR_SHINY,
  shiny: SHINY, variocolor: SHINY, variocolores: SHINY,
};
const fold = (word: string) => word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** A search split into its finish predicates and the name prefix left once they are taken out (BL-41). */
export function splitNameQuery(nameQuery: string): { finishes: string[]; name: string } {
  const words = nameQuery.trim().split(/\s+/).filter((w) => w !== '');
  const finishes = [...new Set(words.flatMap((w) => { const f = FINISH_WORDS[fold(w)]; return f === undefined ? [] : [f]; }))];
  return { finishes, name: words.filter((w) => FINISH_WORDS[fold(w)] === undefined).join(' ') };
}

/** BL-41: a search lists the cards without a picture after the ones with one; a set's browse keeps its numbering. */
const NO_IMAGE = `(e."imageUrl" IS NULL AND NOT EXISTS (SELECT 1 FROM "CatalogEntry" t WHERE t.id = e."imageTwinEntryId" AND t."imageUrl" IS NOT NULL))`;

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
    const { finishes, name } = splitNameQuery(filters.nameQuery);
    where.push(...finishes);
    if (name !== '' || finishes.length === 0) {
      // The name, or the Pokémon's English name (decision log Impl-2 #53): each prefix match has its own index.
      const prefix = `tezg_unaccent_lower($${params.push(name.replace(/[\\%_]/g, '\\$&'))}) || '%'`;
      where.push(`("nameKey" LIKE ${prefix} ESCAPE '\\' OR tezg_unaccent_lower(pokemon) LIKE ${prefix} ESCAPE '\\')`);
    }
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

  async latestBySource(tx: Tx, ids: CuidId[], asOf: IsoInstant): Promise<Map<CuidId, ObservedPriceDTO[]>> {
    const { rows } = await tx.query<ObservedRow & { catalogEntryId: CuidId }>(
      `SELECT "catalogEntryId", ${OBSERVED_COLUMNS} FROM (
         SELECT DISTINCT ON ("catalogEntryId", source) * FROM "ReferencePriceObservation"
         WHERE "catalogEntryId" = ANY($1) AND "observedAt" <= $2 ORDER BY "catalogEntryId", source, "observedAt" DESC, id
       ) o ORDER BY "catalogEntryId", source`,
      [ids, asOf],
    );
    return groupObserved(rows);
  }

  async cardPriceHistory(tx: Tx, id: CuidId, from: IsoInstant, to: IsoInstant): Promise<ObservedPriceDTO[]> {
    const { rows } = await tx.query<ObservedRow>(
      `SELECT ${OBSERVED_COLUMNS} FROM (
         SELECT * FROM "ReferencePriceObservation" WHERE "catalogEntryId" = $1 AND "observedAt" BETWEEN $2 AND $3
         UNION ALL
         (SELECT DISTINCT ON (source) * FROM "ReferencePriceObservation" WHERE "catalogEntryId" = $1 AND "observedAt" < $2
          ORDER BY source, "observedAt" DESC, id)
       ) o ORDER BY "observedAt", source, id`,
      [id, from, to],
    );
    return rows.map(observed);
  }

  async linkProducts(tx: Tx, links: { externalKey: string; productId: number }[]): Promise<void> {
    if (links.length === 0) return;
    await tx.query(
      `UPDATE "CatalogEntry" c SET "cardmarketProductId" = v.pid
       FROM unnest($1::text[], $2::int[]) AS v(key, pid)
       WHERE c."externalKey" = v.key AND c."cardmarketProductId" IS DISTINCT FROM v.pid`,
      [links.map((l) => l.externalKey), links.map((l) => l.productId)],
    );
  }

  async applyProductCatalog(tx: Tx, products: CatalogProduct[]): Promise<number> {
    const { rows } = await tx.query<{ pid: number }>(
      `SELECT DISTINCT "cardmarketProductId" AS pid FROM "CatalogEntry" WHERE "cardmarketProductId" IS NOT NULL`,
    );
    const linked = new Set(rows.map((r) => r.pid));
    const hits = new Map<number, CatalogProduct>();
    for (const product of products) if (linked.has(product.productId)) hits.set(product.productId, product);
    if (hits.size === 0) return 0;
    const list = [...hits.values()];
    await tx.query(
      `UPDATE "CatalogEntry" c SET "cardmarketMetacardId" = v.meta, "cardmarketName" = v.name
       FROM unnest($1::int[], $2::int[], $3::text[]) AS v(pid, meta, name)
       WHERE c."cardmarketProductId" = v.pid
         AND (c."cardmarketMetacardId" IS DISTINCT FROM v.meta OR c."cardmarketName" IS DISTINCT FROM v.name)`,
      [list.map((p) => p.productId), list.map((p) => p.metacardId), list.map((p) => p.name)],
    );
    const { rows: covered } = await tx.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM "CatalogEntry" WHERE "cardmarketProductId" = ANY($1::int[])`,
      [list.map((p) => p.productId)],
    );
    return covered[0]!.n;
  }

  async assignImageTwins(tx: Tx): Promise<{ linked: number; changed: number; named: number }> {
    const { rows } = await tx.query<{ linked: number; changed: number }>(
      `WITH card AS (
         SELECT id, "setId", language, "imageUrl", pokemon, lower(trim(artist)) AS artist, lower(rarity) AS rarity,
           "cardmarketMetacardId" AS meta, ${TWIN_CLASS} AS cls, ${ART_STYLE} AS art
         FROM "CatalogEntry"
         WHERE kind = 'card' AND language IN ('ja', 'en')
           AND ((pokemon IS NOT NULL AND artist IS NOT NULL) OR "cardmarketMetacardId" IS NOT NULL)
       ),
       en AS (SELECT * FROM card WHERE language = 'en'),
       ja AS (SELECT * FROM card WHERE language = 'ja'),
       -- Decision log Impl-2 #64: one card on both sides. Cardmarket's metacard, when both printings carry one, names
       -- the card in every language (trainers and energies included), and the artist must agree, or both be unknown;
       -- without it, the Pokémon, the artist and the name class of #56.
       pair AS (
         SELECT j.id AS "jaId", j."setId" AS "jaSet", j."imageUrl" AS "jaImage", j.rarity AS "jaRarity", j.art AS "jaArt",
           e.id AS "enId", e."setId" AS "enSet", e.rarity AS "enRarity", e.art AS "enArt", TRUE AS "byMeta"
         FROM ja j JOIN en e ON e.meta = j.meta AND e.artist IS NOT DISTINCT FROM j.artist
         UNION ALL
         SELECT j.id, j."setId", j."imageUrl", j.rarity, j.art, e.id, e."setId", e.rarity, e.art, FALSE
         FROM ja j JOIN en e ON e.pokemon = j.pokemon AND e.artist = j.artist AND e.cls = j.cls
         WHERE j.meta IS NULL OR e.meta IS NULL
       ),
       -- Each Japanese set's English counterpart: the set sharing the most such cards, at least 3.
       setmap AS (
         SELECT DISTINCT ON ("jaSet") "jaSet", "enSet" FROM pair
         GROUP BY "jaSet", "enSet" HAVING count(DISTINCT "jaId") >= 3
         ORDER BY "jaSet", count(DISTINCT "jaId") DESC, "enSet"
       ),
       cand AS (
         SELECT p."jaId", p."enId", COALESCE(p."enSet" = m."enSet", FALSE) AS "inSet", p."jaRarity" IS NOT DISTINCT FROM p."enRarity" AS "sameRarity",
           -- #64: one card by one artist in regular art (a Japanese promo or deck card counts as regular), printed again.
           p."byMeta" AND p."enArt" = 'regular' AND COALESCE(p."jaArt", 'regular') = 'regular' AS reprint, s."releaseDate" AS released,
           -- #64: a Japanese rarity of 'None' (a deck or collection card) is regular art, but collections also reprint
           -- illustration rares under it: the same card by its artist in another style, only when nothing regular matches.
           NOT (p."jaArt" IS NULL OR p."enArt" IS NULL OR p."jaArt" = p."enArt") AS lenient
         FROM pair p LEFT JOIN setmap m ON m."jaSet" = p."jaSet" JOIN "CatalogSet" s ON s.id = p."enSet"
         WHERE p."jaImage" IS NULL
           AND (p."jaArt" IS NULL OR p."enArt" IS NULL OR p."jaArt" = p."enArt" OR (p."byMeta" AND p."jaRarity" = 'none'))
       ),
       kept AS (
         SELECT * FROM (SELECT *, bool_and(lenient) OVER (PARTITION BY "jaId") AS "onlyLenient" FROM cand) c
         WHERE NOT lenient OR "onlyLenient"
       ),
       -- The narrowest unique match: in the mapped set, then narrowed by rarity; else across sets, then by rarity; else
       -- (#64) the first English printing of a regular-art reprint, the picture every reprint repeats.
       pick AS (
         SELECT "jaId", CASE
           WHEN count(*) FILTER (WHERE "inSet") = 1 THEN min("enId") FILTER (WHERE "inSet")
           WHEN count(*) FILTER (WHERE "inSet") > 1 THEN
             CASE WHEN count(*) FILTER (WHERE "inSet" AND "sameRarity") = 1 THEN min("enId") FILTER (WHERE "inSet" AND "sameRarity") END
           WHEN count(*) = 1 THEN min("enId")
           WHEN count(*) FILTER (WHERE "sameRarity") = 1 THEN min("enId") FILTER (WHERE "sameRarity")
           ELSE (array_agg("enId" ORDER BY released NULLS LAST, "enId") FILTER (WHERE reprint))[1]
         END AS twin
         FROM kept GROUP BY "jaId"
       ),
       target AS (
         SELECT c.id, CASE WHEN c."imageUrl" IS NULL THEN p.twin END AS twin
         FROM "CatalogEntry" c LEFT JOIN pick p ON p."jaId" = c.id WHERE c.language = 'ja'
       ),
       moved AS (
         UPDATE "CatalogEntry" c SET "imageTwinEntryId" = t.twin FROM target t
         WHERE c.id = t.id AND c."imageTwinEntryId" IS DISTINCT FROM t.twin RETURNING c.id
       )
       SELECT (SELECT count(*)::int FROM target WHERE twin IS NOT NULL) AS linked, (SELECT count(*)::int FROM moved) AS changed`,
    );
    // Decision log Impl-2 #64: the English name, after the twins it reads. The twin's name is the same card's; without a
    // twin, the English name Cardmarket files the card's product under; without one, the one name every English card of
    // the Pokémon, name class and regional form shares; two names, none.
    const { rows: named } = await tx.query<{ named: number }>(
      `WITH card AS (
         SELECT id, language, pokemon, name, "imageTwinEntryId", ${TWIN_CLASS} AS cls, COALESCE(${REGION}, '') AS region
         FROM "CatalogEntry" WHERE kind = 'card' AND language IN ('ja', 'en') AND pokemon IS NOT NULL
       ),
       shared AS (
         SELECT pokemon, cls, region, min(name) AS name FROM card WHERE language = 'en'
         GROUP BY pokemon, cls, region HAVING count(DISTINCT name) = 1
       ),
       target AS (
         SELECT c.id, COALESCE(t.name, c."cardmarketName", s.name) AS english
         FROM "CatalogEntry" c LEFT JOIN "CatalogEntry" t ON t.id = c."imageTwinEntryId"
         LEFT JOIN card j ON j.id = c.id LEFT JOIN shared s ON (s.pokemon, s.cls, s.region) = (j.pokemon, j.cls, j.region)
         WHERE c.language = 'ja'
       ),
       moved AS (
         UPDATE "CatalogEntry" c SET "englishName" = t.english FROM target t
         WHERE c.id = t.id AND c."englishName" IS DISTINCT FROM t.english RETURNING c.id
       )
       SELECT (SELECT count(*)::int FROM target WHERE english IS NOT NULL) AS named`,
    );
    return { ...rows[0]!, named: named[0]!.named };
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

  async uncoveredFxDays(tx: Tx, from: IsoDate, to: IsoDate): Promise<number> {
    const { rows } = await tx.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM generate_series($1::date, $2::date, interval '1 day') AS d(day)
       WHERE NOT EXISTS (SELECT 1 FROM "FxRate" f WHERE f."validFrom" <= d.day::date AND f."validTo" >= d.day::date)`,
      [from, to],
    );
    return rows[0]!.n;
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
    const imagesFirst = filters.nameQuery !== undefined ? '"noImage", ' : '';
    const page = `SELECT ${ENTRY_COLUMNS}, e."numberSort", ${NO_IMAGE} AS "noImage" FROM m e ORDER BY ${imagesFirst}${BROWSE_ORDER} LIMIT $${params.push(limit)} OFFSET $${params.push(offset)}`;
    const facet = (column: string) =>
      `(SELECT COALESCE(json_agg(json_build_object('value', v, 'count', c) ORDER BY v), '[]') FROM (SELECT ${column} AS v, count(*)::int AS c FROM m GROUP BY 1) f)`;
    const { rows } = await tx.query<{ total: number; entries: (CatalogEntryDTO & { numberSort: number; noImage: boolean })[]; setFacet: BrowseCatalogResponse['facets'][number]['values']; kindFacet: BrowseCatalogResponse['facets'][number]['values'] }>(
      `WITH m AS (SELECT * FROM "CatalogEntry" WHERE ${where})
       SELECT (SELECT count(*)::int FROM m) AS total,
              (SELECT COALESCE(json_agg(p ORDER BY ${imagesFirst ? 'p."noImage", ' : ''}p."setId", p."numberSort", p."catalogEntryId"), '[]') FROM (${page}) p) AS entries,
              ${facet('"setId"')} AS "setFacet", ${facet('kind')} AS "kindFacet"`,
      params,
    );
    const r = rows[0]!;
    return { entries: r.entries.map(({ numberSort: _sort, noImage: _noImage, ...entry }) => entry), total: r.total, facets: [{ name: 'setId', values: r.setFacet }, { name: 'kind', values: r.kindFacet }] };
  }

  async matchIds(tx: Tx, filters: CatalogFilters, limit: number): Promise<CuidId[]> {
    const params: unknown[] = [];
    const where = catalogPredicate(filters, params);
    const { rows } = await tx.query<{ id: CuidId }>(`SELECT id FROM "CatalogEntry" WHERE ${where} ORDER BY ${BROWSE_ORDER} LIMIT $${params.push(limit)}`, params);
    return rows.map((r) => r.id);
  }

  async entriesByIds(tx: Tx, ids: CuidId[]): Promise<CatalogEntryDTO[]> {
    const { rows } = await tx.query<CatalogEntryDTO>(`SELECT ${ENTRY_COLUMNS} FROM "CatalogEntry" e WHERE e.id = ANY($1)`, [ids]);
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
    return groupObserved(rows);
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

  async latestStoredPrices(tx: Tx, ids: CuidId[]): Promise<StoredPrice[]> {
    const { rows } = await tx.query<{
      id: CuidId; catalogEntryId: CuidId; source: string; observedAt: Date; confirmedAt: Date | null;
      usdCents: string | null; cop: string; eurCents: string | null; copDerivation: StoredPrice['copDerivation'];
    }>(
      `SELECT DISTINCT ON ("catalogEntryId", source) id, "catalogEntryId", source, "observedAt", "confirmedAt",
         "usdCents"::text AS "usdCents", cop::text AS cop, "eurCents"::text AS "eurCents", "copDerivation"
       FROM "ReferencePriceObservation" WHERE "catalogEntryId" = ANY($1) ORDER BY "catalogEntryId", source, "observedAt" DESC, id DESC`,
      [ids],
    );
    return rows.map((r) => ({
      id: r.id, catalogEntryId: r.catalogEntryId, source: r.source, observedAt: r.observedAt.toISOString(), confirmedAt: r.confirmedAt?.toISOString() ?? null,
      usdCents: num(r.usdCents), cop: Number(r.cop), eurCents: num(r.eurCents), copDerivation: r.copDerivation,
    }));
  }

  async confirmObservations(tx: Tx, rows: { id: CuidId; confirmedAt: IsoInstant }[]): Promise<void> {
    if (rows.length === 0) return;
    await tx.query(
      `UPDATE "ReferencePriceObservation" r SET "confirmedAt" = greatest(coalesce(r."confirmedAt", r."observedAt"), v.at)
       FROM unnest($1::text[], $2::timestamptz[]) AS v(id, at) WHERE r.id = v.id`,
      [rows.map((r) => r.id), rows.map((r) => r.confirmedAt)],
    );
  }

  async pruneReferencePrices(tx: Tx, dailyUntil: IsoInstant, weeklyUntil: IsoInstant): Promise<{ deleted: number; extended: number }> {
    // Weeks and months are Bogotá's (Monday-led weeks), as the price chart draws them; a week that spans two months keeps
    // its last price of each, so both the weekly and the monthly chart read the same series as before.
    const { rows } = await tx.query<{ deleted: number; extended: number }>(
      `WITH cand AS (
         SELECT id, "catalogEntryId" AS e, source AS s, "observedAt" AS t, coalesce("confirmedAt", "observedAt") AS c,
           row_number() OVER (
             PARTITION BY "catalogEntryId", source,
               CASE WHEN "observedAt" >= $2 THEN date_trunc('week', "observedAt" AT TIME ZONE 'America/Bogota') END,
               date_trunc('month', "observedAt" AT TIME ZONE 'America/Bogota')
             ORDER BY "observedAt" DESC, id DESC) AS last_in_bucket,
           row_number() OVER (PARTITION BY "catalogEntryId", source ORDER BY "observedAt", id) AS first_ever
         FROM "ReferencePriceObservation" WHERE "observedAt" < $1
       ),
       marked AS (SELECT *, (last_in_bucket = 1 OR first_ever = 1) AS keep FROM cand),
       carried AS (SELECT *, max(CASE WHEN keep THEN t END) OVER (PARTITION BY e, s ORDER BY t, id) AS kept_t FROM marked),
       bump AS (SELECT e, s, kept_t, max(c) AS c FROM carried WHERE NOT keep GROUP BY e, s, kept_t),
       upd AS (
         UPDATE "ReferencePriceObservation" r SET "confirmedAt" = b.c FROM bump b
         WHERE r."catalogEntryId" = b.e AND r.source = b.s AND r."observedAt" = b.kept_t AND b.c > coalesce(r."confirmedAt", r."observedAt")
         RETURNING 1
       ),
       del AS (DELETE FROM "ReferencePriceObservation" r USING carried d WHERE r.id = d.id AND NOT d.keep RETURNING 1)
       SELECT (SELECT count(*) FROM del)::int AS deleted, (SELECT count(*) FROM upd)::int AS extended`,
      [dailyUntil, weeklyUntil],
    );
    return rows[0]!;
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
