// Helpers that type an MSW handler from the contract (FRONTEND_PLAN.md §11 → Contract): the resolver gets the
// procedure's input type and must return its output type, so a contract change breaks the mocks at compile
// time, not at run time.
import { http, HttpResponse, type HttpHandler } from 'msw/http';
import { PROCEDURES, type InputOf, type OutputOf, type ProcedureName } from '../client';
import type { Decision, ErrorBody, ErrorCode } from '../errors';

type Resolver<P extends ProcedureName> = (input: InputOf<P>, request: Request) => OutputOf<P> | Response | Promise<OutputOf<P> | Response>;

/** A handler for one procedure, on the verb its kind uses. */
export function procedure<P extends ProcedureName>(name: P, resolve: Resolver<P>): HttpHandler {
  const path = `*/api/trpc/${name}`;
  const respond = async (input: unknown, request: Request) => {
    const result = await resolve(input as InputOf<P>, request);
    return result instanceof Response ? result : HttpResponse.json({ result: { data: result } });
  };
  return PROCEDURES[name].kind === 'query'
    ? http.get(path, ({ request }) => {
        const raw = new URL(request.url).searchParams.get('input');
        return respond(raw === null ? undefined : JSON.parse(raw), request);
      })
    : http.post(path, async ({ request }) => respond(await request.clone().json().catch(() => undefined), request));
}

/** A refusal as the server writes it: `{ error: ErrorBody }` with the body's own HTTP status. */
export function refusal(code: ErrorCode, httpStatus: number, humanMessage: string, extra: Partial<Pick<ErrorBody, 'issues'>> & { inputs?: Record<string, unknown> } = {}): Response {
  const decision: Decision = {
    outcome: 'rejected',
    reasonCode: code,
    humanMessage,
    citations: [{ rule: 'mock', inputs: extra.inputs ?? {} }] as Decision['citations'],
    occurredAt: new Date().toISOString(),
  };
  const body = { code, httpStatus, decision, ...(extra.issues ? { issues: extra.issues } : {}) } as ErrorBody;
  return HttpResponse.json({ error: body }, { status: httpStatus });
}
