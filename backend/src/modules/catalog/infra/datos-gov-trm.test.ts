// The datos.gov.co TRM adapter (decision log Impl-2 #51) against a fake fetch: the SODA query, the row it hands to
// fetchTrm, and the failures fetchTrm counts as the source being unavailable. No network.
import { describe, expect, it } from 'vitest';
import { DatosGovTrm } from './datos-gov-trm.js';

function fakeSoda(answer: unknown, status = 200) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  const fetch = (async (input: string | URL, init?: RequestInit) => {
    calls.push({ url: new URL(String(input)), headers: (init?.headers ?? {}) as Record<string, string> });
    return status === 200 ? Response.json(answer) : new Response('error', { status });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

describe('DatosGovTrm', () => {
  it('asks for the row whose validity covers the day and passes valor on as a string', async () => {
    const soda = fakeSoda([{ valor: '4123.45', unidad: 'COP', vigenciadesde: '2026-12-04T00:00:00.000', vigenciahasta: '2026-12-04T00:00:00.000' }]);
    const trm = new DatosGovTrm({ fetch: soda.fetch, appToken: 'token' });
    expect(await trm.getRateCovering('2026-12-04')).toEqual({ valor: '4123.45', validFrom: '2026-12-04', validTo: '2026-12-04', source: 'datos.gov.co/32sa-8pi3' });
    const { url, headers } = soda.calls[0]!;
    expect(url.pathname).toBe('/resource/32sa-8pi3.json');
    expect(url.searchParams.get('$where')).toBe(`vigenciadesde <= '2026-12-04T00:00:00.000' AND vigenciahasta >= '2026-12-04T00:00:00.000'`);
    expect(url.searchParams.get('$order')).toBe('vigenciadesde DESC');
    expect(url.searchParams.get('$limit')).toBe('1');
    expect(headers['X-App-Token']).toBe('token');
  });

  it('a weekend TRM covers the days of its window; a number valor stays exact as text', async () => {
    const soda = fakeSoda([{ valor: 4098.1, vigenciadesde: '2026-12-05T00:00:00.000', vigenciahasta: '2026-12-08T00:00:00.000' }]);
    expect(await new DatosGovTrm({ fetch: soda.fetch }).getRateCovering('2026-12-06')).toMatchObject({ valor: '4098.1', validFrom: '2026-12-05', validTo: '2026-12-08' });
  });

  it('answers null when no published row covers the day yet', async () => {
    expect(await new DatosGovTrm({ fetch: fakeSoda([]).fetch }).getRateCovering('2026-12-04')).toBeNull();
  });

  it('throws on an HTTP error, an unreachable host, a malformed row or a bad date', async () => {
    await expect(new DatosGovTrm({ fetch: fakeSoda(null, 503).fetch }).getRateCovering('2026-12-04')).rejects.toMatchObject({ code: 'TrmSourceUnavailable' });
    const offline = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    await expect(new DatosGovTrm({ fetch: offline }).getRateCovering('2026-12-04')).rejects.toMatchObject({ code: 'TrmSourceUnavailable' });
    await expect(new DatosGovTrm({ fetch: fakeSoda([{ valor: '4100', vigenciadesde: 'ayer' }]).fetch }).getRateCovering('2026-12-04')).rejects.toMatchObject({ code: 'TrmSourceMalformed' });
    await expect(new DatosGovTrm({ fetch: fakeSoda([]).fetch }).getRateCovering("2026-12-04' OR 1=1")).rejects.toThrow(/no calendar date/);
  });

  it('reads every rate in force on or after a day, oldest first, for the 90-day fill (decision log Impl-2 #68)', async () => {
    const soda = fakeSoda([
      { valor: '4100.5', vigenciadesde: '2026-09-05T00:00:00.000', vigenciahasta: '2026-09-08T00:00:00.000' },
      { valor: 4102, vigenciadesde: '2026-09-09T00:00:00.000', vigenciahasta: '2026-09-09T00:00:00.000' },
    ]);
    expect(await new DatosGovTrm({ fetch: soda.fetch }).getRatesSince('2026-09-07')).toEqual([
      { valor: '4100.5', validFrom: '2026-09-05', validTo: '2026-09-08', source: 'datos.gov.co/32sa-8pi3' },
      { valor: '4102', validFrom: '2026-09-09', validTo: '2026-09-09', source: 'datos.gov.co/32sa-8pi3' },
    ]);
    const { url } = soda.calls[0]!;
    expect(url.searchParams.get('$where')).toBe(`vigenciahasta >= '2026-09-07T00:00:00.000'`);
    expect(url.searchParams.get('$order')).toBe('vigenciadesde ASC');
    expect(url.searchParams.get('$limit')).toBe('400');
    await expect(new DatosGovTrm({ fetch: fakeSoda(null, 503).fetch }).getRatesSince('2026-09-07')).rejects.toMatchObject({ code: 'TrmSourceUnavailable' });
    await expect(new DatosGovTrm({ fetch: fakeSoda([]).fetch }).getRatesSince("2026-09-07' OR 1=1")).rejects.toThrow(/no calendar date/);
  });
});
