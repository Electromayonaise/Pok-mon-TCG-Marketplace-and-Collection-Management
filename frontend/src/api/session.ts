// Who is signed in, for navigation and the route guards: Better Auth's session (is anyone signed in, and their
// email), then `access.me` (BE-1) for the roles: display name, emailVerified, isAdmin, seller kind, verification
// status and the six capabilities. The server stays the authority on every rule; the viewer only decides what
// to render before asking it.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSession, signIn, signOut } from './auth';
import { call, type OutputOf } from './client';

export const SESSION_KEY = ['auth', 'session'] as const;

type Me = OutputOf<'access.me'>;

export interface Viewer {
  userId: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
  sellerKind: 'individual' | 'business' | null;
  /** The latest business application's status, or 'none'. */
  verification: Me['verification'];
  capabilities: {
    canBuy: boolean;
    canListAsIndividual: boolean;
    canListAsBusiness: boolean;
    isVerifiedBusiness: boolean;
    canReceiveInAppMessages: boolean;
    canModerate: boolean;
  };
}

export function viewerFrom(email: string, me: Me): Viewer {
  const cap = (name: keyof Viewer['capabilities']) => me.capabilities[name] === true;
  return {
    userId: me.userId,
    displayName: me.displayName || email,
    email,
    emailVerified: me.emailVerified,
    isAdmin: me.isAdmin,
    sellerKind: me.sellerKind === 'none' ? null : me.sellerKind,
    verification: me.verification,
    capabilities: {
      canBuy: cap('canBuy'),
      canListAsIndividual: cap('canListAsIndividual'),
      canListAsBusiness: cap('canListAsBusiness'),
      isVerifiedBusiness: cap('isVerifiedBusiness'),
      canReceiveInAppMessages: cap('canReceiveInAppMessages'),
      canModerate: cap('canModerate'),
    },
  };
}

async function fetchViewer(signal?: AbortSignal): Promise<Viewer | null> {
  const session = await getSession(signal);
  if (session === null) return null;
  return viewerFrom(session.user.email, await call('access.me', {}, { signal }));
}

/** The signed-in viewer, or null when signed out. Refetched on focus, so a sign-out in another tab shows up here. */
export function useViewer() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: ({ signal }) => fetchViewer(signal),
    staleTime: 60_000,
  });
}

/** Signs in and, on success, reloads the viewer before the caller navigates. */
export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const result = await signIn(email, password);
      if (result.ok) await client.fetchQuery({ queryKey: SESSION_KEY, queryFn: ({ signal }) => fetchViewer(signal), staleTime: 0 });
      return result;
    },
  });
}

/** Signs out and drops every cached answer, so nothing of the previous account stays on screen. */
export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.clear();
      client.setQueryData(SESSION_KEY, null);
    },
  });
}
