// `tezg-frontend/boundaries`: the import rules of FRONTEND_PLAN.md §5 and §7, checked on every relative
// import under src/.
//   - A feature imports only from api/, ui/, theme/, lib/, i18n/ and itself: features never import each other.
//   - ui/ imports downward only: patterns → fx → ascii → primitives → reactbits. Product code never imports
//     ui/reactbits/ directly; it goes through the ui/fx/ adapters.
//   - api/, lib/, i18n/ and theme/ import no screen code (app/, pages/, features/).
import path from 'node:path';

const UI_LAYERS = ['patterns', 'fx', 'ascii', 'primitives', 'reactbits'];
const FOUNDATION = new Set(['api', 'lib', 'i18n', 'theme']);
const SCREENS = new Set(['app', 'pages', 'features']);

/** `{ area, sub }` of a path under src/, or null outside it. */
function place(file) {
  const parts = file.split(/[\\/]/);
  const i = parts.lastIndexOf('src');
  if (i < 0) return null;
  return { area: parts[i + 1] ?? '', sub: parts[i + 2] ?? '' };
}

function problem(from, to) {
  if (from.area === 'features' && to.area === 'features' && to.sub !== from.sub) {
    return `features never import each other: "${from.sub}" imports "${to.sub}"`;
  }
  if (from.area === 'features' && !['api', 'ui', 'theme', 'lib', 'i18n', 'features'].includes(to.area)) {
    return `a feature imports only from api/, ui/, theme/, lib/ and i18n/, not ${to.area}/`;
  }
  if (to.area === 'ui' && to.sub === 'reactbits' && !(from.area === 'ui' && (from.sub === 'fx' || from.sub === 'reactbits'))) {
    return 'import React Bits through its ui/fx/ adapter, never from ui/reactbits/ directly';
  }
  if (from.area === 'ui' && to.area === 'ui') {
    const a = UI_LAYERS.indexOf(from.sub);
    const b = UI_LAYERS.indexOf(to.sub);
    if (a >= 0 && b >= 0 && b < a) return `ui/${from.sub}/ may not import the layer above it, ui/${to.sub}/`;
  }
  if (from.area === 'ui' && SCREENS.has(to.area)) return `ui/ may not import screen code from ${to.area}/`;
  if (FOUNDATION.has(from.area) && SCREENS.has(to.area)) return `${from.area}/ may not import screen code from ${to.area}/`;
  return null;
}

const boundaries = {
  meta: { type: 'problem', schema: [], docs: { description: 'The import boundaries of FRONTEND_PLAN.md §5 and §7' } },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const from = place(filename);
    if (from === null) return {};
    const check = (node) => {
      const spec = node.source?.value;
      if (typeof spec !== 'string' || !spec.startsWith('.')) return;
      const to = place(path.resolve(path.dirname(filename), spec));
      if (to === null) return;
      const message = problem(from, to);
      if (message) context.report({ node: node.source, message });
    };
    return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check, ImportExpression: check };
  },
};

export default { rules: { boundaries } };
export { problem };
