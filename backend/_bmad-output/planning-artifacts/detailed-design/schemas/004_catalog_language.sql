-- Migration: 004_catalog_language.sql
-- Decision log Impl-2 #53: the catalog holds every Scarlet & Violet and Mega Evolution card in English, Spanish and
-- Japanese, read from TCGdex. A printing in another language is another card to a collector (its own listings, its own
-- collection rows, its own price), so the language is part of the entry, never a translation of it. 001 is never edited
-- in place (scripts/lib/migrations.mjs), so the columns arrive here.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3)
-- ===========================================================================

-- A set's Spanish name beside its English one, so a reader picks the language of set names apart from the page's.
-- Null when the source has no Spanish name (a Japanese-only set, a set not printed in Spanish).
ALTER TABLE "CatalogSet" ADD COLUMN IF NOT EXISTS "nameEs" TEXT NULL CHECK ("nameEs" IS NULL OR char_length("nameEs") BETWEEN 1 AND 200);

-- The language the card is printed in. Set at insert and never changed by an upsert: the feed's externalKey carries
-- it ("tcgdex-es-sv03.5-199"), so another language is another entry. Rows from before this migration are English.
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'es', 'ja'));
-- The rarity as the source prints it in English ("Special illustration rare"), whatever the card's language, so the
-- client can name it in the reader's language and pick the card's finish from it. Null when the source has none.
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS rarity TEXT NULL CHECK (rarity IS NULL OR char_length(rarity) BETWEEN 1 AND 60);
CREATE INDEX IF NOT EXISTS catalog_entry_language ON "CatalogEntry"(language, "setId", "numberSort");
-- A name search also matches the Pokémon, which the feed writes in English for every language, so "charizard" finds
-- リザードンex and "Mega Charizard X ex"; prefix-matched like "nameKey".
CREATE INDEX IF NOT EXISTS catalog_entry_pokemon_key ON "CatalogEntry"(tezg_unaccent_lower(pokemon) text_pattern_ops);
