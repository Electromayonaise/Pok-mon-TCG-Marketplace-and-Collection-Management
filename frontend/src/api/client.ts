// The typed client of the tRPC wire (FRONTEND_PLAN.md §2, §5). One HTTP request per procedure, no
// batching: a query is GET /api/trpc/<name>?input=<json>, a mutation a POST of the JSON input. Success is
// { result: { data } }; a refusal is { error: ErrorBody }. The types come from contract/openapi.yaml
// through scripts/gen-api-types.mjs, so a contract change breaks the callers at compile time.
import { asErrorBody, Refusal, TransportError } from './errors';
import { PROCEDURES, type ProcedureTypes } from './schema.gen';

export type ProcedureName = keyof ProcedureTypes;
export type InputOf<P extends ProcedureName> = ProcedureTypes[P]['input'];
export type OutputOf<P extends ProcedureName> = ProcedureTypes[P]['output'];
export type QueryName = { [P in ProcedureName]: (typeof PROCEDURES)[P]['kind'] extends 'query' ? P : never }[ProcedureName];
export type MutationName = Exclude<ProcedureName, QueryName>;
export type Access = (typeof PROCEDURES)[ProcedureName]['access'];

export { PROCEDURES };

/** A request that has not answered in this long is a transport failure. Commands are never retried automatically. */
export const REQUEST_TIMEOUT_MS = 30_000;

export interface CallOptions {
  signal?: AbortSignal | undefined;
}

/** `input` is left out for a procedure that takes none (its input type is `void`). */
export type CallArgs<P extends ProcedureName> = [InputOf<P>] extends [void]
  ? [input?: undefined, options?: CallOptions]
  : [input: InputOf<P>, options?: CallOptions];

export async function call<P extends ProcedureName>(name: P, ...[input, options]: CallArgs<P>): Promise<OutputOf<P>> {
  const { kind } = PROCEDURES[name];
  const url = kind === 'query' && input !== undefined
    ? `/api/trpc/${name}?input=${encodeURIComponent(JSON.stringify(input))}`
    : `/api/trpc/${name}`;
  const init: RequestInit = kind === 'query'
    ? { method: 'GET', cache: 'no-store', credentials: 'same-origin' }
    : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input ?? {}) };
  const body = await send(url, init, options?.signal);
  return (body as { result: { data: OutputOf<P> } }).result.data;
}

/**
 * Sends one request and returns its parsed success body, or throws a Refusal or a TransportError.
 * The auth helpers share it with their own `isSuccess`, as Better Auth does not use the tRPC envelope.
 */
export async function send(url: string, init: RequestInit, signal?: AbortSignal, isSuccess: (body: unknown) => boolean = hasResult): Promise<unknown> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (error) {
    if (signal?.aborted) throw error; // the caller cancelled: nothing to show
    throw new TransportError(timeout.aborted ? 'timeout' : 'offline', 0);
  }
  const body: unknown = await res.json().catch(() => undefined);
  if (res.ok && isSuccess(body)) return body;
  const error = asErrorBody((body as { error?: unknown } | undefined)?.error);
  if (res.status >= 500) throw new TransportError('server', res.status, error);
  if (error) throw new Refusal(error);
  throw new TransportError('malformed', res.status);
}

const hasResult = (body: unknown): boolean => typeof body === 'object' && body !== null && 'result' in body;
