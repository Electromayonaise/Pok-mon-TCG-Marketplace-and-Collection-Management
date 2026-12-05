-- Migration: 006_catalog_twin_image.sql
-- Decision log Impl-2 #56: a Japanese card the source has no image for borrows the image of its international twin,
-- the English printing of the same card, while the source has none of its own; the client says so on the card. The link
-- is derived after each completed load (CAT-1.twins), never read from the feed, so it is not an attribute of the
-- entry and writes no revision. 001 is never edited in place (scripts/lib/migrations.mjs), so the column arrives here.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3)
-- ===========================================================================

-- The English entry whose image a Japanese entry without its own shows. Null when the entry has its own image, when
-- no twin was found, or when more than one candidate matched (a wrong image is worse than none). The entry's own
-- "imageUrl" always wins at read, so the source's image replaces the twin's the day it arrives.
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS "imageTwinEntryId" TEXT NULL REFERENCES "CatalogEntry"(id);
DO $$ BEGIN
  ALTER TABLE "CatalogEntry" ADD CONSTRAINT catalog_entry_twin_not_self CHECK ("imageTwinEntryId" IS NULL OR "imageTwinEntryId" <> id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
-- The twin search reads the English cards with an image by Pokémon and artist.
CREATE INDEX IF NOT EXISTS catalog_entry_twin_lookup ON "CatalogEntry"(pokemon, artist) WHERE language = 'en' AND "imageUrl" IS NOT NULL;
