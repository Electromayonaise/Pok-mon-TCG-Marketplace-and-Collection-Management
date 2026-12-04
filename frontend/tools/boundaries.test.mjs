// node --test tools/boundaries.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problem } from './boundaries.mjs';

const at = (area, sub = '') => ({ area, sub });

test('features never import each other', () => {
  assert.match(problem(at('features', 'orders'), at('features', 'trading')), /never import each other/);
  assert.equal(problem(at('features', 'orders'), at('features', 'orders')), null);
});

test('a feature imports only the foundation and the UI library', () => {
  for (const area of ['api', 'ui', 'theme', 'lib', 'i18n']) assert.equal(problem(at('features', 'orders'), at(area, 'x')), null);
  assert.match(problem(at('features', 'orders'), at('pages')), /only from/);
  assert.match(problem(at('features', 'orders'), at('app')), /only from/);
});

test('React Bits is reached only through ui/fx/', () => {
  assert.match(problem(at('features', 'catalog'), at('ui', 'reactbits')), /ui\/fx\//);
  assert.match(problem(at('ui', 'patterns'), at('ui', 'reactbits')), /ui\/fx\//);
  assert.equal(problem(at('ui', 'fx'), at('ui', 'reactbits')), null);
});

test('ui/ imports downward only', () => {
  assert.equal(problem(at('ui', 'patterns'), at('ui', 'primitives')), null);
  assert.match(problem(at('ui', 'primitives'), at('ui', 'patterns')), /layer above/);
  assert.match(problem(at('ui', 'primitives'), at('app')), /screen code/);
});

test('the foundation imports no screen code', () => {
  assert.match(problem(at('api'), at('pages')), /screen code/);
  assert.equal(problem(at('pages'), at('api')), null);
});
