// Dependency gate (FRONTEND_PLAN.md §5): every manifest entry is pinned to an exact version and is on the
// approved list below, and `npm audit --omit=dev` finds nothing high or critical. The list is the stack of
// FRONTEND_PLAN.md §5; adding a package means a line here with its reason, reviewed like any other change.
//
// Usage: node scripts/check-deps.mjs   exit 1 on any finding
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const APPROVED = {
  '.': {
    react: '§5 Build (React 19.3, the backend\'s version)',
    'react-dom': '§5 Build',
    'react-router': '§5 Routing (React Router 8)',
    '@tanstack/react-query': '§5 Server state (TanStack Query 5)',
    'react-hook-form': '§5 Forms',
    '@hookform/resolvers': '§5 Forms (zod resolver)',
    zod: '§5 Forms (zod 4, the backend\'s version)',
    vite: '§5 Build (Vite 8)',
    '@vitejs/plugin-react': '§5 Build',
    typescript: '§5 Build (TypeScript 7.0.2 strict, the backend\'s version)',
    '@types/react': 'types for react',
    '@types/react-dom': 'types for react-dom',
    '@types/node': 'types for the build scripts and config (Node.js 22)',
    vitest: '§5 Tests (Vitest 5, the backend\'s version)',
    jsdom: '§5 Tests (the DOM of the component tests)',
    '@testing-library/react': '§5 Tests (Testing Library)',
    '@testing-library/dom': '§5 Tests (peer of jest-dom 7)',
    '@testing-library/jest-dom': '§5 Tests (DOM matchers)',
    '@testing-library/user-event': '§5 Tests (Testing Library)',
    msw: '§5 Tests (MSW 3), and `npm run dev:mock`',
    '@playwright/test': '§5 Tests (Playwright, the backend\'s version)',
    '@axe-core/playwright': '§5 Tests (axe-core, the backend\'s version)',
    motion: '§5 Motion (what the React Bits components import; 12.x, as the registry declares)',
    gsap: '§5 Motion (React Bits)',
    ogl: '§5 Motion (React Bits WebGL backgrounds)',
    'matter-js': '§5 Motion (React Bits physics: Shredder)',
    '@types/matter-js': 'types for matter-js',
    '@hugeicons/react': '§5 Motion (React Bits icons)',
    '@hugeicons/core-free-icons': '§5 Motion (React Bits icons)',
    '@fontsource-variable/inter': 'THEMES.md §3 Type (Inter, self-hosted under its open licence)',
    '@fontsource-variable/jetbrains-mono': 'THEMES.md §3, §4 Type (JetBrains Mono, self-hosted)',
    '@fontsource/vt323': 'THEMES.md §4 Type (VT323, self-hosted)',
  },
  tools: {
    eslint: 'lint (9.x: eslint-plugin-jsx-a11y does not support ESLint 10 yet)',
    '@eslint/js': 'lint',
    'typescript-eslint': 'lint (parser only)',
    typescript: 'TypeScript 5.9 for the tools: TypeScript 7 has no JavaScript API',
    'eslint-plugin-jsx-a11y': '§11 lint with jsx-a11y',
    'eslint-plugin-react-hooks': 'lint (hook rules)',
    globals: 'lint (browser and Node globals)',
    'openapi-typescript': '§5 API client (types from openapi.yaml)',
    'js-yaml': 'reads contract/openapi.yaml for gen-api-types.mjs',
  },
};

const EXACT = /^\d+\.\d+\.\d+$/;
const problems = [];
let checked = 0;

for (const [dir, approved] of Object.entries(APPROVED)) {
  const cwd = path.join(ROOT, dir);
  const manifest = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const [name, version] of Object.entries(manifest[field] ?? {})) {
      checked++;
      const where = `${dir}/package.json ${field}.${name}`;
      if (!EXACT.test(version)) problems.push(`${where}: "${version}" is not an exact version`);
      if (!(name in approved)) problems.push(`${where}: not on the approved list in scripts/check-deps.mjs`);
    }
  }

  const audit = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['audit', '--omit=dev', '--json'], { cwd, encoding: 'utf8', shell: process.platform === 'win32' });
  let report;
  try {
    report = JSON.parse(audit.stdout);
  } catch {
    problems.push(`${dir}: npm audit did not return JSON (${(audit.stderr || audit.stdout).trim().split('\n')[0]})`);
    continue;
  }
  if (report.error) {
    problems.push(`${dir}: npm audit failed (${report.error.summary ?? report.error.code})`);
    continue;
  }
  for (const [name, v] of Object.entries(report.vulnerabilities ?? {})) {
    if (v.severity === 'high' || v.severity === 'critical') problems.push(`${dir}: ${v.severity} vulnerability in ${name} (${v.range})`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${checked} dependencies in ${Object.keys(APPROVED).length} manifests: exact, approved, no high or critical advisory`);
