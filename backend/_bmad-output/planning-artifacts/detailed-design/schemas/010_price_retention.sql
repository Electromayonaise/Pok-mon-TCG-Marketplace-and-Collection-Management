-- Migration: 010_price_retention.sql
-- Decision log Impl-2 #68: a reference price is stored when it changes, and a repeat of the same price confirms it.
-- The daily catalog load reads the same price for most cards day after day; one row per card, source and day fills the
-- free 1 GB database within months. A row now stands for the span its price held: "observedAt" is when the source first
-- gave it and "confirmedAt" the last time the source repeated it, so freshness reads "confirmedAt". Old rows are thinned
-- to the chart's own resolution (days for the last 30 days, weeks to 90, months before), keeping the first price of every
-- card: the price history chart and the valuation draw the same series as before.
-- The rows stay append-only for their values: the application role may set "confirmedAt" alone, and only the retention
-- role deletes.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3)
-- ===========================================================================

ALTER TABLE "ReferencePriceObservation" ADD COLUMN IF NOT EXISTS "confirmedAt" TIMESTAMPTZ NULL;

DO $$ BEGIN
  ALTER TABLE "ReferencePriceObservation" ADD CONSTRAINT reference_price_confirmed_after
    CHECK ("confirmedAt" IS NULL OR "confirmedAt" >= "observedAt");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

GRANT UPDATE ("confirmedAt") ON "ReferencePriceObservation" TO tezg_app;
GRANT SELECT, UPDATE ("confirmedAt"), DELETE ON "ReferencePriceObservation" TO tezg_retention;
