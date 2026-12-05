// The migration step of a Vercel build (docs/DEPLOY.md; decision log Impl-2 #59). A production build applies the pending
// migrations before `next build`, so a deployment is never promoted over a schema it does not match; a failed migration
// fails the build and the previous deployment keeps serving. Preview and development builds skip it: they must not
// touch the production database.
//
// Neon's pooled URL (DATABASE_URL) goes through PgBouncer in transaction mode, which drops the session advisory lock
// db-migrate.mjs holds, so the migration uses the direct URL (DATABASE_URL_UNPOOLED, set by Neon's Vercel
// integration) when there is one.
//
// Usage (vercel.json buildCommand): node scripts/vercel-migrate.mjs
const environment = process.env.VERCEL_ENV;
if (environment !== 'production') {
  console.log(`vercel-migrate: skipped (VERCEL_ENV=${environment ?? 'unset'})`);
} else {
  if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
  await import('./db-migrate.mjs');
}
