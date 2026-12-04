// Running a command from a page (EXPERIENCE.md → Forms, State Patterns): the button is pending only while its own
// request runs; a refusal becomes an explainability banner above the control, announced assertively (render it with
// `focusOnMount`, so focus moves to it); a lost connection or a 5xx becomes a transport message with no automatic retry. Field issues
// (RequestValidationFailed, MissingRequiredField) come back per field for the form to show.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { call, type InputOf, type MutationName, type OutputOf } from '../../api/client';
import { isRefusal, type Decision, type ErrorIssue } from '../../api/errors';
import { t } from '../../i18n/es-CO';
import { useAnnouncer } from '../primitives/LiveRegion';
import { transportMessage } from './TransportErrorPanel';

export interface ActionState {
  pending: boolean;
  /** The refusal's Decision, for an ExplainabilityBanner above the control. */
  refusal: Decision | null;
  /** A transport failure, in words. */
  failure: string | null;
  /** Server field issues, keyed by field. */
  issues: ErrorIssue[];
}

export interface ActionOptions<P extends MutationName> {
  /** Query keys (their first element, the procedure name) to refetch after success. */
  invalidates?: readonly string[];
  /** The polite confirmation after success ("Enviaste tu oferta a Valentina"). */
  success?: string | ((output: OutputOf<P>) => string);
  /** What the command is, for a transport failure: "tu oferta". */
  what?: string;
}

export function useAction<P extends MutationName>(name: P, options: ActionOptions<P> = {}) {
  const client = useQueryClient();
  const { announce } = useAnnouncer();
  const [state, setState] = useState<ActionState>({ pending: false, refusal: null, failure: null, issues: [] });
  const optionsRef = useRef(options);
  useEffect(() => { optionsRef.current = options; });

  const run = useCallback(async (input: InputOf<P>): Promise<OutputOf<P> | null> => {
    const opts = optionsRef.current;
    setState({ pending: true, refusal: null, failure: null, issues: [] });
    try {
      const output = await (call as unknown as (n: P, i: InputOf<P>) => Promise<OutputOf<P>>)(name, input);
      setState({ pending: false, refusal: null, failure: null, issues: [] });
      await Promise.all((opts.invalidates ?? []).map((key) => client.invalidateQueries({ queryKey: [key] })));
      const message = typeof opts.success === 'function' ? opts.success(output) : opts.success;
      if (message) announce(message, 'polite');
      return output;
    } catch (error) {
      if (isRefusal(error)) {
        const issues = error.issues;
        setState({ pending: false, refusal: issues.length > 0 ? null : error.decision, failure: null, issues });
        announce(issues.length > 0 ? t.form.summary(issues.length) : error.decision.humanMessage, 'assertive');
      } else {
        const failure = transportMessage(error, opts.what ?? 'esta acción').replace('No pudimos cargar', 'No pudimos completar');
        setState({ pending: false, refusal: null, failure, issues: [] });
        announce(failure, 'assertive');
      }
      return null;
    }
  }, [client, announce, name]);

  const reset = useCallback(() => setState({ pending: false, refusal: null, failure: null, issues: [] }), []);
  return { ...state, run, reset };
}
