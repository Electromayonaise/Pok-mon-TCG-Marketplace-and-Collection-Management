// One command per environment, with no URL on the command line (root package.json):
//   npm run dev        the development stack: PostgreSQL in Docker, the backend (`next dev`) and the frontend (Vite),
//                      on the ports of .env; installs dependencies, migrates and, on a first run, seeds the demo data.
//   npm run prod       the production stack in Docker: PostgreSQL, the backend image and the frontend image (nginx).
//   npm run prod:stop  stops the production stack.
// Settings live in .env (copied from .env.example on first run, secrets generated); the backend's own settings in
// backend/.env (created the same way). Every URL is derived from the ports. Uses only Node built-ins, so it runs on a
// fresh clone.
// The frontend is its own repository (FRONTEND_REPOSITORY). The stack expects its clone at TEZG_FRONTEND_DIR, by default
// ../tezg-frontend next to this repository, and clones it there on first run when it is missing.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND = path.join(ROOT, 'backend');
const FRONTEND_REPOSITORY = 'https://github.com/Electromayonaise/tezg-frontend.git';
const WIN = process.platform === 'win32';
const secret = () => randomBytes(32).toString('base64url');
const say = (msg) => console.log(`\x1b[35m[tezg]\x1b[0m ${msg}`);
const fail = (msg) => { console.error(`\x1b[31m[tezg]\x1b[0m ${msg}`); process.exit(1); };

/** Copies `example` to `target` when it does not exist, filling every empty or placeholder secret. */
function ensureEnvFile(target, example, secrets) {
  if (fs.existsSync(target)) return false;
  let text = fs.readFileSync(example, 'utf8');
  for (const key of secrets) {
    text = text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${secret()}`);
  }
  fs.writeFileSync(target, text);
  return true;
}

function readEnv(file) {
  return fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {};
}

function run(command, cwd, env = {}) {
  const result = spawnSync(command, { cwd, stdio: 'inherit', shell: true, env: { ...process.env, ...env } });
  if (result.status !== 0) fail(`"${command}" failed in ${path.relative(ROOT, cwd) || '.'}`);
}

function needsInstall(dir) {
  return !fs.existsSync(path.join(dir, 'node_modules'));
}

function dockerUp() {
  return spawnSync('docker info', { shell: true, stdio: 'ignore' }).status === 0;
}

// ---------------------------------------------------------------- settings
if (ensureEnvFile(path.join(ROOT, '.env'), path.join(ROOT, '.env.example'), ['BETTER_AUTH_SECRET', 'IP_HMAC_KEY', 'JOBS_SECRET'])) {
  say('created .env from .env.example, with new secrets');
}
const env = { ...readEnv(path.join(ROOT, '.env')) };
const mode = process.argv[2] ?? 'dev';
const FRONTEND = path.resolve(ROOT, env.TEZG_FRONTEND_DIR || '../tezg-frontend');

/** Makes sure the frontend's clone is there: clones it on first run at the default place, refuses a wrong setting. */
function ensureFrontend() {
  if (fs.existsSync(path.join(FRONTEND, 'package.json'))) return;
  if (env.TEZG_FRONTEND_DIR) fail(`TEZG_FRONTEND_DIR in .env is ${env.TEZG_FRONTEND_DIR}, and there is no frontend at ${FRONTEND}.`);
  if (fs.existsSync(FRONTEND)) fail(`${FRONTEND} exists but is not the frontend. Move it, or set TEZG_FRONTEND_DIR in .env to the frontend's clone.`);
  say(`the frontend is not cloned yet: cloning ${FRONTEND_REPOSITORY} into ${FRONTEND} (first run)…`);
  run(`git clone ${FRONTEND_REPOSITORY} "${FRONTEND}"`, ROOT);
}

if (mode === 'prod' || mode === 'prod:stop') {
  if (!dockerUp()) fail('Docker is not running. Start Docker Desktop and run the command again.');
  if (mode === 'prod:stop') {
    run('docker compose down', ROOT);
    process.exit(0);
  }
  ensureFrontend();
  const port = env.TEZG_PROD_PORT || '8080';
  say(`building and starting the production stack; it will be served on ${env.TEZG_PUBLIC_URL || `http://localhost:${port}`}`);
  run('docker compose up --build -d --wait', ROOT);
  say(`TEZG is up: ${env.TEZG_PUBLIC_URL || `http://localhost:${port}`}   (stop it with: npm run prod:stop)`);
  say('This stack starts with an empty database and without the development adapters, as production does.');
  process.exit(0);
}

if (mode !== 'dev') fail(`unknown mode "${mode}"; use dev, prod or prod:stop`);

// ---------------------------------------------------------------- development stack
const frontendPort = env.TEZG_FRONTEND_PORT || '5173';
const backendPort = env.TEZG_BACKEND_PORT || '3000';
const appUrl = `http://localhost:${frontendPort}`;

/** Whether nothing listens on the port yet, so the server about to start can take it. */
function portFree(port) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.once('listening', () => probe.close(() => resolve(true)));
    probe.listen(Number(port));
  });
}

for (const [name, port] of [['frontend', frontendPort], ['backend', backendPort]]) {
  if (!(await portFree(port))) {
    fail(`port ${port} (the ${name}) is already in use, probably by a dev server still running. Stop it, or set TEZG_${name.toUpperCase()}_PORT in .env.`);
  }
}
if (!dockerUp()) fail('Docker is not running. Start Docker Desktop (the development database runs in it) and run the command again.');
if (ensureEnvFile(path.join(BACKEND, '.env'), path.join(BACKEND, '.env.example'), ['BETTER_AUTH_SECRET', 'IP_HMAC_KEY', 'JOBS_SECRET'])) {
  say('created backend/.env from backend/.env.example, with new secrets');
}
if (needsInstall(BACKEND)) { say('installing backend dependencies (first run)…'); run('npm ci', BACKEND); }
ensureFrontend();
if (needsInstall(FRONTEND)) { say('installing frontend dependencies (first run)…'); run('npm ci', FRONTEND); }

say('starting PostgreSQL and applying migrations…');
run('npm run db:up', BACKEND);
run('npm run db:migrate', BACKEND);

if (env.TEZG_SEED_DEMO === '1') {
  const { DATABASE_URL } = readEnv(path.join(BACKEND, '.env'));
  const pg = createRequire(path.join(BACKEND, 'package.json'))('pg');
  const client = new pg.Client({ connectionString: DATABASE_URL });
  let users = 0;
  try {
    await client.connect();
    users = (await client.query('SELECT count(*)::int AS n FROM "User"')).rows[0].n;
  } finally {
    await client.end().catch(() => {});
  }
  if (users === 0) {
    say('the database has no accounts yet: loading the demo marketplace…');
    run('npm run seed:demo', BACKEND);
  }
}

const backendEnv = {
  ...process.env,
  // The browser reaches the backend through the frontend's proxy, so Better Auth must expect the frontend's origin.
  BETTER_AUTH_URL: appUrl,
  ...(env.TEZG_DEV_ADAPTERS === '1' ? { TEZG_DEV_ADAPTERS: '1' } : {}),
};
const frontendEnv = { ...process.env, TEZG_BACKEND_URL: `http://localhost:${backendPort}`, TEZG_FRONTEND_PORT: frontendPort };

// Next.js 16.4.1 has a published security advisory (fixed after 16.4.4). Its dev server prints an upgrade notice and
// exits, once, the first time it serves a request; started again it keeps running. The stack shows the notice as one
// line, restarts the backend once, and leaves the upgrade itself to the team (backend/README.md, follow-ups).
const NEXT_NOTICE = /affected by a known security vulnerability/;
const MAX_NOTICE_RESTARTS = 2;

const children = new Map();
function start(name, color, command, cwd, childEnv, restarts = 0) {
  const child = spawn(command, { cwd, shell: true, env: childEnv });
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  let notice = false;
  const pipe = (stream, out) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!notice && NEXT_NOTICE.test(line)) {
          notice = true;
          say('Next.js 16.4.1 reports a known security vulnerability; upgrading Next.js in backend/ is a pending follow-up.');
        }
        if (!notice) out.write(prefix + line + '\n');
      }
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (stopping) return;
    if (notice && restarts < MAX_NOTICE_RESTARTS) {
      say(`${name} stopped after the upgrade notice; starting it again…`);
      start(name, color, command, cwd, childEnv, restarts + 1);
      return;
    }
    say(`${name} stopped (exit ${code}); stopping the stack.`);
    stop(code ?? 1);
  });
  children.set(name, child);
}

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children.values()) {
    if (WIN) spawnSync(`taskkill /pid ${child.pid} /T /F`, { shell: true, stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
  process.exit(code);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

start('backend', 36, `npx next dev --port ${backendPort}`, BACKEND, backendEnv);
start('frontend', 33, 'npx vite', FRONTEND, frontendEnv);

for (let i = 0; i < 180; i++) {
  const ready = await fetch(`${appUrl}/api/health/ready`).then((r) => r.ok, () => false);
  if (ready) {
    say(`TEZG is ready: ${appUrl}`);
    if (env.TEZG_SEED_DEMO === '1') say('demo accounts: camila.demo@tezg.test / clave-demo-camila · admin.demo@tezg.test / clave-demo-admin (all in the frontend README)');
    say('stop with Ctrl+C');
    break;
  }
  await new Promise((r) => setTimeout(r, 1000));
}
