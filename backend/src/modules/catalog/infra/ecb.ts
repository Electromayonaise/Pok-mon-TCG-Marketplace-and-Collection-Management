// Driven adapter: the European Central Bank's euro foreign exchange reference rates (decision log Impl-2 #54), read from
// the public 90-day history file. Free, keyless and published every TARGET business day around 16:00 CET. Only the USD
// rate is kept, as the decimal string the file writes; the catalog parses it once (parseUsdPerEur).
import type { EurRateSource } from '../../../shared-kernel/external.js';
import type { IsoDate } from '../../../shared-kernel/types.js';

export interface EcbRatesOptions {
  fetch?: typeof fetch;
  url?: string;
  timeoutMs?: number;
}

const URL_90D = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml';
const SOURCE = 'ecb.europa.eu/eurofxref';
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const RATE = /^\d+(?:\.\d+)?$/;

/** The USD rate of every `<Cube time="…">` day of an ECB eurofxref file, newest first as the file lists them. */
export function usdRatesOf(xml: string): { rateDate: IsoDate; usdPerEur: string }[] {
  const out: { rateDate: IsoDate; usdPerEur: string }[] = [];
  for (const day of xml.matchAll(/<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>([\s\S]*?)<\/Cube>/g)) {
    const usd = /<Cube\s+currency=["']USD["']\s+rate=["']([^"']+)["']/.exec(day[2]!);
    if (usd && DAY.test(day[1]!) && RATE.test(usd[1]!)) out.push({ rateDate: day[1]!, usdPerEur: usd[1]! });
  }
  return out;
}

export class EcbRates implements EurRateSource {
  private readonly fetch: typeof fetch;
  private readonly url: string;
  private readonly timeoutMs: number;

  constructor(options: EcbRatesOptions = {}) {
    this.fetch = options.fetch ?? globalThis.fetch;
    this.url = options.url ?? URL_90D;
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  async getRecentRates(): Promise<{ sourceName: string; rates: { rateDate: IsoDate; usdPerEur: string }[] }> {
    let response: Response;
    try {
      response = await this.fetch(this.url, { headers: { accept: 'application/xml' }, signal: AbortSignal.timeout(this.timeoutMs) });
    } catch (error) {
      throw Object.assign(new Error('the ECB is unreachable', { cause: error }), { code: 'EurRateSourceUnavailable' });
    }
    if (!response.ok) throw Object.assign(new Error(`the ECB answered ${response.status}`), { code: 'EurRateSourceUnavailable' });
    const rates = usdRatesOf(await response.text());
    if (rates.length === 0) throw Object.assign(new Error('the ECB file held no USD rate'), { code: 'EurRateSourceMalformed' });
    return { sourceName: SOURCE, rates };
  }
}
