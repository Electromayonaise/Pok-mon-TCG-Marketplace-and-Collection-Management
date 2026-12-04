// The ESLint configuration of the frontend. It lives in tools/ so its packages resolve from tools/node_modules,
// the isolated toolchain on TypeScript 5.9 (TypeScript 7 has no JavaScript API for typescript-eslint).
import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import boundaries from './boundaries.mjs';

export const base = tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'tools/node_modules/**', 'src/api/schema.gen.ts', 'src/ui/reactbits/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y, 'tezg-frontend': boundaries },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.strict.rules,
      'tezg-frontend/boundaries': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // User content is never rendered as raw HTML (FRONTEND_PLAN.md §10 → Security).
      'no-restricted-properties': ['error', { property: 'dangerouslySetInnerHTML', message: 'No raw HTML rendering.' }],
      'no-restricted-syntax': ['error', { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'No raw HTML rendering (FRONTEND_PLAN.md §10 → Security).' }],
    },
  },
  {
    files: ['**/*.{js,mjs}', 'vite.config.ts', 'playwright.config.ts', 'e2e/**'],
    languageOptions: { globals: { ...globals.node } },
  },
);
