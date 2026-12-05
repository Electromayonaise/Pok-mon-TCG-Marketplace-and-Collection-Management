// The ECB reference-rate adapter (decision log Impl-2 #54) against a fake fetch: the USD rate of each day of the
// 90-day file, kept as text, and the failures the refresh counts as the source being unavailable. No network.
import { describe, expect, it } from 'vitest';
import { EcbRates, usdRatesOf } from './ecb.js';

const XML = `<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
<gesmes:subject>Reference rates</gesmes:subject><Cube>
<Cube time="2026-12-04"><Cube currency="USD" rate="1.0801"/><Cube currency="JPY" rate="173.95"/></Cube>
<Cube time="2026-12-03"><Cube currency="JPY" rate="174.1"/><Cube currency="USD" rate="1.0779"/></Cube>
<Cube time="2026-12-02"><Cube currency="JPY" rate="174.2"/></Cube>
</Cube></gesmes:Envelope>`;

const answering = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch;

describe('EcbRates', () => {
  it('reads the USD rate of every day that has one, newest first, as the decimal text the file writes', () => {
    expect(usdRatesOf(XML)).toEqual([{ rateDate: '2026-12-04', usdPerEur: '1.0801' }, { rateDate: '2026-12-03', usdPerEur: '1.0779' }]);
  });

  it('names its source and hands the rates on', async () => {
    expect(await new EcbRates({ fetch: answering(XML) }).getRecentRates()).toEqual({
      sourceName: 'ecb.europa.eu/eurofxref', rates: [{ rateDate: '2026-12-04', usdPerEur: '1.0801' }, { rateDate: '2026-12-03', usdPerEur: '1.0779' }],
    });
  });

  it('throws on an HTTP error, an unreachable host or a file without a USD rate', async () => {
    await expect(new EcbRates({ fetch: answering('', 503) }).getRecentRates()).rejects.toMatchObject({ code: 'EurRateSourceUnavailable' });
    const offline = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
    await expect(new EcbRates({ fetch: offline }).getRecentRates()).rejects.toMatchObject({ code: 'EurRateSourceUnavailable' });
    await expect(new EcbRates({ fetch: answering('<html>maintenance</html>') }).getRecentRates()).rejects.toMatchObject({ code: 'EurRateSourceMalformed' });
  });
});
