// The demo marketplace (frontend/docs/FRONTEND_PLAN.md §4, BE-3): drops and recreates the database
// DATABASE_URL names (the development database, `tezg_dev`, by default), migrates it, and loads the demo
// accounts and data through the real procedures (test-support/demo/demo-seed.ts, run as the Vitest project
// `demo-seed`). Development only: refused when NODE_ENV is production.
//
// Usage: npm run db:up && npm run seed:demo
//        DATABASE_URL=postgresql://tezg:tezg@127.0.0.1:55432/tezg_demo npm run seed:demo
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('seed:demo: DATABASE_URL is not set (copy .env.example to .env)');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production') {
  console.error('seed:demo: refused when NODE_ENV is production');
  process.exit(1);
}

const run = (command, env = {}) => {
  const result = spawnSync(command, { stdio: 'inherit', shell: true, cwd: ROOT, env: { ...process.env, ...env } });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

console.log(`seed:demo: resetting ${new URL(url).pathname.slice(1)} and loading the demo marketplace`);
run('node scripts/db-migrate.mjs --reset');
run('npx vitest run --project demo-seed', { DEMO_DATABASE_URL: url });
console.log('seed:demo: done. Start the app against this database and sign in with any account above.');
