# Patches to the vendored React Bits components

The 57 components in this folder were vendored unmodified with
`npx shadcn@latest add @react-bits/<Name>-TS-CSS` (FRONTEND_PLAN.md §7), on 2026-11-18, with these dependencies pinned
exactly in `package.json`: `motion` 12.43.0, `gsap` 3.15.1, `ogl` 1.0.11, `matter-js` 0.20.0, `@hugeicons/react` 1.1.10,
`@hugeicons/core-free-icons` 4.4.0, and `@types/matter-js` 0.19.8.

Product code never imports from here. It goes through the adapters in `src/ui/fx/`, which add the theme
tokens, the reduced-motion guard, lazy loading, an accessible name and a native fallback.

## The one patch

| Files | Change | Why |
|---|---|---|
| Every `*.tsx` | A first line `// @ts-nocheck -- vendored React Bits source; ...` | The project type-checks with `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. The vendored sources were written for looser settings: they produced 1,675 errors, none of them a runtime defect we found. The pragma keeps the code byte-identical otherwise, and the declared prop types are still exported, so the `ui/fx/` adapters stay typed. ESLint skips the folder (`tools/eslint-base.mjs`). |

## Updating a component

1. Re-run the `shadcn add` command for it in a scratch project (the CLI also edits `package.json`).
2. Copy its `.tsx` and `.css` over the files here.
3. Re-apply the first-line pragma, and update this file if anything else had to change.
