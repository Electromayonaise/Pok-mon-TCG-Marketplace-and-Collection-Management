-- Migration: 011_mail_request_throttle.sql
-- Decision log Impl-2 #77 (QA 2026-12, BL-32, BL-33): a forgotten password is reset by a link by email, and a person may
-- ask for the verification link again. Each such request is a mail request, throttled like sign-up so the endpoints
-- cannot be used to flood an inbox: 3 per address and 10 per IP in an hour. The address is kept as the HMAC of the
-- lower-cased email (64 hex, like an IP's), whether or not an account has it.

-- ===========================================================================
-- identity — IDN (ARCH §6.1)
-- ===========================================================================

ALTER TABLE "AuthThrottleEvent" DROP CONSTRAINT IF EXISTS "AuthThrottleEvent_scope_check";
ALTER TABLE "AuthThrottleEvent" ADD CONSTRAINT "AuthThrottleEvent_scope_check"
  CHECK (scope IN ('signInFail', 'signUp', 'mailRequest'));
