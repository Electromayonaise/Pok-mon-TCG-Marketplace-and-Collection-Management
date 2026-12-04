// Vendors the backend's generated contract into contract/openapi.yaml. The frontend's only knowledge
// of the backend is that file (FRONTEND_PLAN.md §3): nothing under src/ imports backend code.
//
// Usage: node scripts/sync-contract.mjs          copy the backend's openapi.yaml here
//        node scripts/sync-contract.mjs --check  exit 1 if the vendored copy differs from the backend's
//
// After a repository split there is no ../backend; --check then says so and passes, and the contract is
// updated from a backend release instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.resolve(ROOT, '../backend/_bmad-output/planning-artifacts/detailed-design/schemas/openapi.yaml');
const TARGET = path.join(ROOT, 'contract/openapi.yaml');
const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

if (!fs.existsSync(SOURCE)) {
  console.log(`contract: no backend at ${path.relative(ROOT, SOURCE)}; the vendored contract is the source of truth`);
  process.exit(0);
}

const source = read(SOURCE);
if (process.argv.includes('--check')) {
  const vendored = fs.existsSync(TARGET) ? read(TARGET) : null;
  if (vendored !== source) {
    console.error('contract: frontend/contract/openapi.yaml differs from the backend\'s generated file; run `npm run contract:sync && npm run gen:api`');
    process.exit(1);
  }
  console.log('contract: frontend/contract/openapi.yaml matches the backend');
} else {
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.writeFileSync(TARGET, source);
  console.log(`contract: copied ${source.split('\n').length} lines to contract/openapi.yaml`);
}
