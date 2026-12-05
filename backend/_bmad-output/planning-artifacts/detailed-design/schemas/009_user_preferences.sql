-- Migration: 009_user_preferences.sql
-- Decision log Impl-2 #67: each account keeps the language of the interface and the language of set names.
-- The browser keeps both as well, so a visitor who never signs in still chooses; signed in, the account's values
-- follow the person to another device. A set's name is shown in English or in Spanish ("CatalogSet"."nameEs", 004)
-- apart from the page's language; English is the default, as the catalog has shown set names until now.

-- ===========================================================================
-- identity — IDN (ARCH §6.1)
-- ===========================================================================

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "uiLanguage" TEXT NOT NULL DEFAULT 'es' CHECK ("uiLanguage" IN ('es', 'en'));
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "setNameLanguage" TEXT NOT NULL DEFAULT 'en' CHECK ("setNameLanguage" IN ('en', 'es'));
