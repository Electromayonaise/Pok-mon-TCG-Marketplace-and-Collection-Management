// Server state through TanStack Query (FRONTEND_PLAN.md §5). The freshness rules of EXPERIENCE.md →
// Freshness map onto its options: screens showing another party's actions poll every 30 s while
// visible, pause when hidden and refetch on focus. Commands (mutations) are never retried
// automatically; a query is retried at most twice, and only after a transport failure.
import { QueryClient, useMutation, useQuery, type UseMutationOptions, type UseQueryOptions } from '@tanstack/react-query';
import { call, type CallArgs, type InputOf, type MutationName, type OutputOf, type QueryName } from './client';
import { isTransportError } from './errors';

/** The cache key of one procedure call: the procedure name, then its input. */
export const procedureKey = <P extends QueryName>(name: P, input?: InputOf<P>) =>
  (input === undefined ? [name] : [name, input]) as readonly unknown[];

/** For `refetchInterval` on screens that show another party's actions (orders, trades, inbox, admin queues). */
export const POLL_MS = 30_000;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => isTransportError(error) && error.failure !== 'malformed' && failures < 2,
        refetchOnWindowFocus: true,
        refetchIntervalInBackground: false,
        staleTime: 10_000,
      },
      mutations: { retry: false },
    },
  });
}

type QueryOpts<P extends QueryName> = Omit<UseQueryOptions<OutputOf<P>, Error, OutputOf<P>>, 'queryKey' | 'queryFn'>;

/** Reads one query procedure. Pass `options.poll` on screens that must show another party's actions. */
export function useProcedure<P extends QueryName>(name: P, input: InputOf<P>, options: QueryOpts<P> & { poll?: boolean } = {}) {
  const { poll, ...rest } = options;
  return useQuery<OutputOf<P>, Error, OutputOf<P>>({
    queryKey: procedureKey(name, input),
    queryFn: ({ signal }) => call(name, ...([input, { signal }] as unknown as CallArgs<P>)),
    ...(poll ? { refetchInterval: POLL_MS } : {}),
    ...rest,
  });
}

type MutationOpts<P extends MutationName> = Omit<UseMutationOptions<OutputOf<P>, Error, InputOf<P>>, 'mutationFn'>;

/** Runs one command procedure. The caller decides what to refetch on success. */
export function useCommand<P extends MutationName>(name: P, options: MutationOpts<P> = {}) {
  return useMutation<OutputOf<P>, Error, InputOf<P>>({
    mutationKey: [name],
    mutationFn: (input) => call(name, ...([input] as unknown as CallArgs<P>)),
    ...options,
  });
}
