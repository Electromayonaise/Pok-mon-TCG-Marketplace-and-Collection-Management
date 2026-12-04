import { describe, expect, it } from 'vitest';
import { DEFAULT_DESTINATION, returnPath, signInPath } from './return-path';

const ORIGIN = 'http://localhost:5173';

describe('returnPath: back to the same page, never off the site', () => {
  it('keeps a path of this site with its query and hash', () => {
    expect(returnPath('/pedidos/abc?x=1#pago', ORIGIN)).toBe('/pedidos/abc?x=1#pago');
  });

  it.each([
    ['missing', null],
    ['empty', ''],
    ['relative', 'pedidos'],
    ['protocol-relative', '//evil.com'],
    ['backslash', '/\\evil.com'],
    ['absolute', 'https://evil.com/x'],
    ['javascript', 'javascript:alert(1)'],
    ['tab trick', '/\t/evil.com'],
    ['newline', '/a\nb'],
    ['the sign-in page itself', '/ingresar?siguiente=/x'],
  ])('falls back for a %s value', (_, value) => {
    expect(returnPath(value, ORIGIN)).toBe(DEFAULT_DESTINATION);
  });
});

describe('signInPath', () => {
  it('carries the page to return to', () => {
    expect(signInPath('/cuenta?tab=1')).toBe('/ingresar?siguiente=%2Fcuenta%3Ftab%3D1');
  });

  it('carries nothing from the home page', () => {
    expect(signInPath('/')).toBe('/ingresar');
  });
});
