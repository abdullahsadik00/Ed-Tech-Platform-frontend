import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, ApiError } from '@/lib/api';
import { useOrg } from './use-org';

export type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

export type User = {
  id: string;
  role: UserRole;
  email: string;
  name: string;
  isEmailVerified: boolean;
};

type SignUpInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  /** INSTRUCTOR opens an application for admin review; the account starts as a student. */
  role: 'STUDENT' | 'INSTRUCTOR';
  /** Agreement to the terms and privacy policy, and which version of them (SEC-17). */
  acceptTerms: true;
  termsVersion: string;
};

/** `unknown` until the session has been checked with the server on load. */
export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

type ApiUser = {
  id: number | string;
  role: string;
  email: string;
  firstName: string;
  lastName: string;
  isEmailVerified?: boolean;
};

type AuthState = {
  user: User | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  /** Checks the cookie session with the server. Called once when the app loads. */
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ ok: boolean; error?: string; applicationPending?: boolean }>;
  /** Ends the session on the server and locally. */
  logout: () => Promise<void>;
  /** Forgets the user locally only (the server already rejected the session). */
  clear: () => void;
  markEmailVerified: () => void;
};

const roleMap: Record<string, UserRole> = {
  STUDENT: 'student',
  INSTRUCTOR: 'teacher',
  ADMIN: 'admin',
  MODERATOR: 'teacher',
  SUPPORT: 'teacher',
};

export function toUser(user: ApiUser): User {
  return {
    id: String(user.id),
    role: roleMap[user.role] ?? 'student',
    email: user.email,
    name: `${user.firstName} ${user.lastName}`,
    isEmailVerified: user.isEmailVerified ?? false,
  };
}

// A different person signing in on this device must not inherit the previous
// person's organisation selection.
function keepOrgOnlyFor(user: User) {
  const org = useOrg.getState();
  if (org.ownerUserId !== user.id) org.reset();
}

const signedIn = (user: User) => {
  keepOrgOnlyFor(user);
  return { user, status: 'authenticated' as const, isAuthenticated: true };
};
const signedOut = { user: null, status: 'anonymous' as const, isAuthenticated: false };

const message = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      status: 'unknown',
      isAuthenticated: false,

      hydrate: async () => {
        // Nobody has signed in on this device: there is no session to check, so skip
        // the /me + refresh round trip (and its two 401s) for anonymous visitors.
        if (!get().user) {
          set(signedOut);
          return;
        }
        try {
          const res = await api.get<{ data: { user: ApiUser } }>('/api/auth/me');
          set(signedIn(toUser(res.data.user)));
        } catch (error) {
          // Only a definite "no session" signs out; a network blip keeps the last known state.
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) set(signedOut);
          else set((s) => ({ status: s.user ? 'authenticated' : 'anonymous', isAuthenticated: !!s.user }));
        }
      },

      login: async (email, password) => {
        try {
          const res = await api.post<{ data: { user: ApiUser } }>('/api/auth/login', { email, password });
          set(signedIn(toUser(res.data.user)));
          return { ok: true };
        } catch (error) {
          return { ok: false, error: message(error, 'Login failed') };
        }
      },

      signUp: async (input) => {
        try {
          const res = await api.post<{ data: { user: ApiUser; instructorApplication?: { status: string } } }>(
            '/api/auth/signup',
            input
          );
          set(signedIn(toUser(res.data.user)));
          return { ok: true, applicationPending: res.data.instructorApplication?.status === 'PENDING' };
        } catch (error) {
          const first = error instanceof ApiError ? error.errors[0]?.message : undefined;
          return { ok: false, error: first ?? message(error, 'Sign up failed') };
        }
      },

      logout: async () => {
        try {
          await api.post('/api/auth/logout');
        } catch {
          // Even if the server can't be reached, forget the user on this device.
        }
        useOrg.getState().reset();
        set(signedOut);
      },

      clear: () => {
        useOrg.getState().reset();
        set(signedOut);
      },

      markEmailVerified: () => set((s) => (s.user ? { user: { ...s.user, isEmailVerified: true } } : {})),
    }),
    {
      name: 'auth-storage',
      // v1: the session moved to httpOnly cookies. Only a display copy of the user is
      // kept, so the UI can render instantly; the server confirms it on load.
      version: 1,
      partialize: (state) => ({ user: state.user }),
      // Older versions stored the JWT here. Drop it so no token stays readable by scripts.
      migrate: (persisted) => ({ user: (persisted as { user?: User | null })?.user ?? null }),
    }
  )
);
