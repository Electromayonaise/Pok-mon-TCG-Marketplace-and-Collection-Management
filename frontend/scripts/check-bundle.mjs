// Bundle budget (FRONTEND_PLAN.md §10 → Performance, §11): after `vite build`, what the first page loads (the entry
// script and every module it preloads) stays under INITIAL_KB gzipped, and no lazy chunk exceeds CHUNK_KB gzipped, so
// motion, WebGL and physics keep loading only where they are used.
//
// Usage: node scripts/check-bundle.mjs   (after npm run build) exit 1 over budget
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const INITIAL_KB = 170;
const CHUNK_KB = 60;

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const gz = (file) => gzipSync(fs.readFileSync(path.join(DIST, file))).length / 1024;
const initial = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const initialKb = initial.reduce((sum, f) => sum + gz(f), 0);
const chunks = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.js') && !initial.includes(`assets/${f}`)).map((f) => ({ f, kb: gz(`assets/${f}`) }));
const over = chunks.filter((c) => c.kb > CHUNK_KB);

const problems = [];
if (initialKb > INITIAL_KB) problems.push(`initial load ${initialKb.toFixed(1)} KB gzipped > ${INITIAL_KB} KB (${initial.length} files)`);
for (const c of over) problems.push(`${c.f} ${c.kb.toFixed(1)} KB gzipped > ${CHUNK_KB} KB`);
if (problems.length) {
  console.error(`bundle: over budget\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`bundle: initial load ${initialKb.toFixed(1)} KB of ${INITIAL_KB} KB gzipped; largest lazy chunk ${Math.max(...chunks.map((c) => c.kb)).toFixed(1)} KB of ${CHUNK_KB} KB`);
