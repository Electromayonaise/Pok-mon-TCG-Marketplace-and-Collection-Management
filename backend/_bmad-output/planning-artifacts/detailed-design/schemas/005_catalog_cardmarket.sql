-- Migration: 005_catalog_cardmarket.sql
-- Decision log Impl-2 #54: Cardmarket prices beside TCGplayer's. Cardmarket quotes euros, so a price is converted
-- EUR → USD at the European Central Bank's reference rate of its date, then USD → COP at the TRM, as every other price
-- (AD-CAT-2 rule 1). Both rates stay on the observation, so the COP figure can always be explained. 001 is never
-- edited in place (scripts/lib/migrations.mjs), so the table and the columns arrive here.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3); the ECB's EUR/USD reference rate (decision log Impl-2 #54)
-- ===========================================================================

-- One row per ECB business day, as the ECB publishes it (USD per EUR, in millionths: 1.0823 → 1 082 300). A published
-- rate never changes, so a row is immutable; a day without one (a weekend, a TARGET holiday) reads the latest earlier day.
CREATE TABLE IF NOT EXISTS "EurUsdRate" (            -- immutable
  "rateDate"         DATE PRIMARY KEY,
  "usdPerEurMicros"  BIGINT NOT NULL CHECK ("usdPerEurMicros" > 0),
  source             TEXT NOT NULL,
  "fetchedAt"        TIMESTAMPTZ NOT NULL,
  "createdAt"        TIMESTAMPTZ NOT NULL
);

GRANT SELECT, INSERT ON "EurUsdRate" TO tezg_app;

-- A price read in euros keeps its euros, the ECB rate it was converted at and that rate's date. All three or none, and
-- a euro price always carries its derived USD (which the TRM then converts, so reference_price_fx_provenance holds).
ALTER TABLE "ReferencePriceObservation" ADD COLUMN IF NOT EXISTS "eurCents" BIGINT NULL CHECK ("eurCents" >= 0);
ALTER TABLE "ReferencePriceObservation" ADD COLUMN IF NOT EXISTS "usdPerEurMicros" BIGINT NULL CHECK ("usdPerEurMicros" > 0);
ALTER TABLE "ReferencePriceObservation" ADD COLUMN IF NOT EXISTS "eurRateDate" DATE NULL;
DO $$ BEGIN
  ALTER TABLE "ReferencePriceObservation" ADD CONSTRAINT reference_price_eur_provenance CHECK (
    ("eurCents" IS NULL) = ("usdPerEurMicros" IS NULL) AND ("eurCents" IS NULL) = ("eurRateDate" IS NULL)
    AND ("eurCents" IS NULL OR "usdCents" IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
