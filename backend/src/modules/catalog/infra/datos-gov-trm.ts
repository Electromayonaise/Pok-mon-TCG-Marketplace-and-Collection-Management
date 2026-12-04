// Driven adapter: the TRM from datos.gov.co dataset 32sa-8pi3 (ADD-§6, decision log Impl-2 #51), read through the
// Socrata (SODA) API. `valor` is passed on as the decimal string the dataset holds (AD-CAT-3 rule 3); fetchTrm parses
// it and checks the validity window covers the day asked for.
import type { FxRateSource } from '../../../shared-kernel/external.js';
import type { IsoDate } from '../../../shared-kernel/types.js';

export interface DatosGovTrmOptions {
  /** Optional Socrata `X-App-Token`: higher rate limits. Sent as a header only, never logged. */
  appToken?: string | null;
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

interface TrmRow {
  valor?: string | number;
  vigenciadesde?: string;
  vigenciahasta?: string;
}

const DATASET = '32sa-8pi3';
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class DatosGovTrm implements FxRateSource {
  private readonly fetch: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(private readonly options: DatosGovTrmOptions = {}) {
    this.fetch = options.fetch ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? 'https://www.datos.gov.co').replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  /** The TRM in force on `date` (a Bogotá calendar day); null when the dataset has none covering it yet. */
  async getRateCovering(date: IsoDate): Promise<{ valor: string; validFrom: IsoDate; validTo: IsoDate; source: string } | null> {
    if (!DAY.test(date)) throw new Error(`DatosGovTrm: ${date} is no calendar date`);
    const day = `${date}T00:00:00.000`;
    const params = new URLSearchParams({
      $where: `vigenciadesde <= '${day}' AND vigenciahasta >= '${day}'`,
      $order: 'vigenciadesde DESC',
      $limit: '1',
    });
    const headers: Record<string, string> = { accept: 'application/json' };
    if (this.options.appToken) headers['X-App-Token'] = this.options.appToken;
    let response: Response;
    try {
      response = await this.fetch(`${this.baseUrl}/resource/${DATASET}.json?${params}`, { headers, signal: AbortSignal.timeout(this.timeoutMs) });
    } catch (error) {
      throw Object.assign(new Error('datos.gov.co unreachable', { cause: error }), { code: 'TrmSourceUnavailable' });
    }
    if (!response.ok) throw Object.assign(new Error(`datos.gov.co answered ${response.status}`), { code: 'TrmSourceUnavailable' });
    const rows = (await response.json()) as TrmRow[];
    const row = Array.isArray(rows) ? rows[0] : undefined;
    if (!row) return null;
    const validFrom = row.vigenciadesde?.slice(0, 10) ?? '';
    const validTo = row.vigenciahasta?.slice(0, 10) ?? '';
    if (row.valor === undefined || !DAY.test(validFrom) || !DAY.test(validTo)) {
      throw Object.assign(new Error('datos.gov.co returned a malformed TRM row'), { code: 'TrmSourceMalformed' });
    }
    return { valor: String(row.valor), validFrom, validTo, source: `datos.gov.co/${DATASET}` };
  }
}
