// The registry gate (FRONTEND_PLAN.md §7): every PLAN.md component is in the registry, numbered as the plan
// numbers it, with its vendored file; nothing outside ui/fx imports ui/reactbits (the lint rule enforces that).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REACT_BITS, REGISTRY } from './registry';

const planMd = fs.readFileSync(path.resolve(import.meta.dirname, '../../docs/PLAN.md'), 'utf8');
const planNames = [...planMd.matchAll(/@react-bits\/(\w+)-(?:JS|TS)-CSS/g)].map((m) => m[1]!);

describe('component registry', () => {
  it('lists every PLAN.md component once, in the plan\'s order, numbered 1 to 57', () => {
    expect(planNames).toHaveLength(57);
    expect(REACT_BITS.map((e) => e.name)).toEqual(planNames);
    expect(REACT_BITS.map((e) => e.plan)).toEqual(planNames.map((_, i) => i + 1));
  });

  it('has a vendored file for every React Bits entry', () => {
    for (const e of REACT_BITS) expect(fs.existsSync(path.resolve(import.meta.dirname, 'reactbits', `${e.name}.tsx`)), e.name).toBe(true);
  });

  it('names each entry once', () => {
    expect(new Set(REGISTRY.map((e) => e.name)).size).toBe(REGISTRY.length);
  });
});
