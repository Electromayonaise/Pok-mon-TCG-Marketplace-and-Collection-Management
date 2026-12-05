-- Migration: 008_catalog_cardmarket_link.sql
-- Decision log Impl-2 #64: each printing's Cardmarket product, the card Cardmarket files it under and its English name.
-- TCGdex names the product of every card (thirdParty.cardmarket); Cardmarket's public product catalog gives the
-- product's metacard, shared by every printing of one card in every language, and its English name. The twin pass
-- matches a Japanese card to its English printing by metacard, artist and rarity, which reaches Trainer and Energy
-- cards too, and "englishName" (007) reads the Cardmarket name when there is no twin: a Trainer or an Energy is no
-- longer left unnamed. Links to another catalog, like "imageTwinEntryId": written without a revision.

-- ===========================================================================
-- catalog — CAT (ARCH §6.3)
-- ===========================================================================

ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS "cardmarketProductId" INTEGER NULL;
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS "cardmarketMetacardId" INTEGER NULL;
ALTER TABLE "CatalogEntry" ADD COLUMN IF NOT EXISTS "cardmarketName" TEXT NULL;
CREATE INDEX IF NOT EXISTS catalog_entry_cardmarket_product ON "CatalogEntry" ("cardmarketProductId") WHERE "cardmarketProductId" IS NOT NULL;
