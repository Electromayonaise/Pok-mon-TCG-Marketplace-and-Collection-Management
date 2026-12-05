-- Migration: 007_catalog_english_name.sql
-- Decision log Impl-2 #64: a Japanese card shows its English name beside the Japanese one, since not everyone reads
-- Japanese. Like the twin of 006, the name is derived after each completed load (CAT-1.twins), never read from the
-- feed, so it is not an attribute of the entry and writes no revision.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3)
-- ===========================================================================

-- The card's English name: its image twin's, else the one name every English card of its Pokémon, name class and
-- regional form shares. Null for an English card, a Trainer or Energy (no Pokémon to match), and an ambiguous match.
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS "englishName" TEXT NULL;
