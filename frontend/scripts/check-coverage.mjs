// Procedure coverage gate (FRONTEND_PLAN.md §8, §11): every tRPC procedure in contract/openapi.yaml, and every job
// route, is named by the app's own code (a screen, a console template or the job runner), not only by the generated
// types. The /dev/api explorer can call anything, but it is not counted: a procedure must have a home.
//
// Usage: node scripts/check-coverage.mjs   exit 1 listing any procedure or job no source names
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contract = fs.readFileSync(path.join(ROOT, 'contract/openapi.yaml'), 'utf8');
const procedures = [...contract.matchAll(/^ {2}"\/api\/trpc\/([\w.]+)":/gm)].map((m) => m[1]);
const jobs = [...contract.matchAll(/^ {2}"\/api\/jobs\/([\w-]+)":/gm)].map((m) => m[1]);

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'reactbits' ? [] : sources(p);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) && e.name !== 'schema.gen.ts' && !p.includes(`${path.sep}mocks${path.sep}`) ? [p] : [];
  });
}
const code = sources(path.join(ROOT, 'src')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');

const missing = [
  ...procedures.filter((p) => !code.includes(`'${p}'`)).map((p) => `procedure ${p}`),
  ...jobs.filter((j) => !code.includes(`'${j}'`)).map((j) => `job ${j}`),
];
if (missing.length) {
  console.error(`coverage: ${missing.length} not named by any screen, console or runner:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}
console.log(`coverage: ${procedures.length} of ${procedures.length} procedures and ${jobs.length} of ${jobs.length} jobs have a home in the app`);
