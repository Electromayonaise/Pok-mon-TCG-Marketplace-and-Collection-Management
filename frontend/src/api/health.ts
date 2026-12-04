// The two health probes: plain GET routes outside tRPC (contract: /api/health/live, /api/health/ready).
import type { paths } from './schema.gen';

export type Readiness = paths['/api/health/ready']['get']['responses'][200]['content']['application/json'];

export interface HealthReport {
  /** The process answered /api/health/live. */
  live: boolean;
  /** The readiness report, or null when it could not be read. A not-ready server answers 503 with the same body. */
  readiness: Readiness | null;
}

async function json(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { cache: 'no-store', ...(signal ? { signal } : {}) }).catch(() => null);
  return res === null ? null : res.json().catch(() => null);
}

export async function checkHealth(signal?: AbortSignal): Promise<HealthReport> {
  const [live, ready] = await Promise.all([json('/api/health/live', signal), json('/api/health/ready', signal)]);
  return {
    live: (live as { status?: unknown } | null)?.status === 'ok',
    readiness: typeof (ready as Readiness | null)?.ready === 'boolean' ? (ready as Readiness) : null,
  };
}
