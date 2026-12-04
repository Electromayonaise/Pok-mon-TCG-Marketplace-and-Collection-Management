import { describe, expect, it } from 'vitest';
import { cop, dia, distance, fecha, hora, percent, relative, usd } from './format';

// Spaces in the output are non-breaking; compare with plain spaces.
const plain = (s: string) => s.replace(/\u00A0/g, ' ');

describe('money (EXPERIENCE.md → Formats)', () => {
  it('writes COP with a dot for thousands and no space after the sign', () => {
    expect(cop(45000)).toBe('$45.000');
    expect(cop(1310500)).toBe('$1.310.500');
    expect(cop(0)).toBe('$0');
  });

  it('writes a negative amount with U+2212', () => {
    expect(cop(-2200)).toBe('\u2212$2.200');
  });

  it('adds COP where USD is also on screen', () => {
    expect(plain(cop(45000, { suffix: true }))).toBe('$45.000 COP');
  });

  it('writes USD with its TRM date', () => {
    expect(usd(12.34, '2026-09-29T15:00:00Z')).toBe('US$12,34 · TRM al 29 sep 2026');
  });
});

describe('percent and distance', () => {
  it('signs a percentage and keeps two decimals', () => {
    expect(plain(percent(12.5))).toBe('+12,50 %');
    expect(plain(percent(-3.2))).toBe('\u22123,20 %');
    expect(plain(percent(0))).toBe('0,00 %');
    expect(plain(percent(-0.001))).toBe('0,00 %');
  });

  it('writes a distance with one decimal', () => {
    expect(plain(distance(4.94))).toBe('4,9 km');
  });
});

describe('dates, in Bogotá time whatever the device zone', () => {
  it('writes the spec date, not ICU\'s "29 de sept de 2026"', () => {
    expect(plain(fecha('2026-09-29T20:00:00Z'))).toBe('29 sep 2026, 3:00 p. m.');
    expect(dia('2026-10-06T12:00:00Z')).toBe('6 oct 2026');
  });

  it('writes morning, noon and midnight hours', () => {
    expect(plain(hora('2026-10-01T14:40:00.000Z'))).toBe('9:40 a. m.');
    expect(plain(hora('2026-10-02T03:05:00.000Z'))).toBe('10:05 p. m.');
    expect(plain(hora('2026-10-01T17:00:00Z'))).toBe('12:00 p. m.');
    expect(plain(hora('2026-10-01T05:00:00Z'))).toBe('12:00 a. m.');
  });

  it('takes the Bogotá calendar day near midnight UTC', () => {
    expect(dia('2026-10-07T03:00:00Z')).toBe('6 oct 2026');
  });

  it('writes relative times for lists', () => {
    const now = Date.parse('2026-11-18T12:00:00Z');
    expect(relative(now - 2 * 3600_000, now)).toBe('hace 2 horas');
    expect(relative(now - 30_000, now)).toBe('ahora');
    expect(relative(now - 86_400_000, now)).toBe('ayer');
  });
});
