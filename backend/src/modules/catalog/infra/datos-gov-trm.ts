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
/** The most rows one range read asks for. */
const RANGE_LIMIT = 400;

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
  async getRateCovering(date: IsoDate): Promise<TrmRate | null> {
    if (!DAY.test(date)) throw new Error(`DatosGovTrm: ${date} is no calendar date`);
    const day = `${date}T00:00:00.000`;
    const rows = await this.query({ $where: `vigenciadesde <= '${day}' AND vigenciahasta >= '${day}'`, $order: 'vigenciadesde DESC', $limit: '1' });
    return rows[0] ? rate(rows[0]) : null;
  }

  /**
   * Decision log Impl-2 #68: every TRM in force on or after `from`, oldest first. A rate covers one business day or a
   * weekend with its holidays, so 90 days take about 65 rows; the limit leaves room for a year.
   */
  async getRatesSince(from: IsoDate): Promise<TrmRate[]> {
    if (!DAY.test(from)) throw new Error(`DatosGovTrm: ${from} is no calendar date`);
    const rows = await this.query({ $where: `vigenciahasta >= '${from}T00:00:00.000'`, $order: 'vigenciadesde ASC', $limit: String(RANGE_LIMIT) });
    return rows.map(rate);
  }

  private async query(params: Record<string, string>): Promise<TrmRow[]> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (this.options.appToken) headers['X-App-Token'] = this.options.appToken;
    let response: Response;
    try {
      response = await this.fetch(`${this.baseUrl}/resource/${DATASET}.json?${new URLSearchParams(params)}`, { headers, signal: AbortSignal.timeout(this.timeoutMs) });
    } catch (error) {
      throw Object.assign(new Error('datos.gov.co unreachable', { cause: error }), { code: 'TrmSourceUnavailable' });
    }
    if (!response.ok) throw Object.assign(new Error(`datos.gov.co answered ${response.status}`), { code: 'TrmSourceUnavailable' });
    const rows = (await response.json()) as TrmRow[];
    return Array.isArray(rows) ? rows : [];
  }
}

type TrmRate = { valor: string; validFrom: IsoDate; validTo: IsoDate; source: string };

/** One dataset row as the port gives it; a row without a value or with a malformed date is refused. */
function rate(row: TrmRow): TrmRate {
  const validFrom = row.vigenciadesde?.slice(0, 10) ?? '';
  const validTo = row.vigenciahasta?.slice(0, 10) ?? '';
  if (row.valor === undefined || !DAY.test(validFrom) || !DAY.test(validTo)) {
    throw Object.assign(new Error('datos.gov.co returned a malformed TRM row'), { code: 'TrmSourceMalformed' });
  }
  return { valor: String(row.valor), validFrom, validTo, source: `datos.gov.co/${DATASET}` };
}
