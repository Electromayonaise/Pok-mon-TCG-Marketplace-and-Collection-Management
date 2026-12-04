// The error model (FRONTEND_PLAN.md §2, EXPERIENCE.md → State Patterns). A failed call is one of two
// things, and screens treat them differently:
//
//   - a Refusal: the server decided no. It carries the platform's ErrorBody, whose `decision.humanMessage`
//     is the es-CO text to show; the frontend never maps codes to copy. The page stays usable under an
//     explainability banner.
//   - a TransportError: the request did not complete (no connection, a timeout, a 5xx, a body that is not
//     the contract's). The screen names what failed and offers "Reintentar".
import type { components } from './schema.gen';

export type ErrorBody = components['schemas']['ErrorBody'];
export type ErrorCode = ErrorBody['code'];
export type Decision = components['schemas']['Decision'];
export type ErrorIssue = components['schemas']['ErrorIssue'];

export class Refusal extends Error {
  override readonly name = 'Refusal';
  readonly body: ErrorBody;

  constructor(body: ErrorBody) {
    super(body.decision.humanMessage);
    this.body = body;
  }

  get code(): ErrorCode { return this.body.code; }
  get status(): number { return this.body.httpStatus; }
  get decision(): Decision { return this.body.decision; }
  /** One entry per field for RequestValidationFailed and MissingRequiredField; empty otherwise. */
  get issues(): ErrorIssue[] { return this.body.issues ?? []; }
}

export type TransportFailure = 'offline' | 'timeout' | 'server' | 'malformed';

export class TransportError extends Error {
  override readonly name = 'TransportError';
  readonly failure: TransportFailure;
  readonly status: number;
  readonly body: ErrorBody | null;

  constructor(failure: TransportFailure, status: number, body: ErrorBody | null = null) {
    super(`${failure} (${status})`);
    this.failure = failure;
    this.status = status;
    this.body = body;
  }
}

export const isRefusal = (error: unknown): error is Refusal => error instanceof Refusal;
export const isTransportError = (error: unknown): error is TransportError => error instanceof TransportError;

/**
 * Refusals that mean "this is not yours to see". They render the Not available page, never a banner, and
 * never distinguish "does not exist" from "not yours" (EXPERIENCE.md → Navigation & resilience).
 */
const NOT_AVAILABLE: ReadonlySet<ErrorCode> = new Set<ErrorCode>([
  'AdminOnly',
  'ListingNotFound',
  'CatalogEntryNotFound',
  'OrderNotVisibleToCaller',
  'TradeOfferNotVisibleToCaller',
  'ConversationNotVisibleToCaller',
  'TopUpNotVisibleToCaller',
  'ApplicationNotFound',
  'CollectionNotFound',
  'TargetNotFound',
]);

export const isNotAvailable = (error: unknown): boolean => isRefusal(error) && NOT_AVAILABLE.has(error.code);

/** A value is an ErrorBody when it has the shape the contract promises; anything else is malformed. */
export function asErrorBody(value: unknown): ErrorBody | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Partial<ErrorBody>;
  const d = v.decision as Partial<Decision> | undefined;
  return typeof v.code === 'string' && typeof v.httpStatus === 'number' && typeof d?.humanMessage === 'string' && Array.isArray(d.citations)
    ? (value as ErrorBody)
    : null;
}
