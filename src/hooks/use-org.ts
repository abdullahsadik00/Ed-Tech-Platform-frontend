import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type OrgRole = 'ORG_OWNER' | 'ORG_ADMIN' | 'TEACHER' | 'LEARNER';

export type ActiveOrg = { id: number; name: string; role: OrgRole };

type OrgState = {
  /** The organisation the user is working in, or null for the public marketplace. */
  active: ActiveOrg | null;
  /** Which user `active` belongs to, so one user's choice never carries over to another. */
  ownerUserId: string | null;
  select: (org: ActiveOrg | null, userId: string) => void;
  reset: () => void;
};

/**
 * Active-organisation selection. It's only a hint: the API verifies membership on
 * every request carrying X-Org-Id (CLAUDE.md §3).
 */
export const useOrg = create<OrgState>()(
  persist(
    (set) => ({
      active: null,
      ownerUserId: null,
      select: (org, userId) => set({ active: org, ownerUserId: userId }),
      reset: () => set({ active: null, ownerUserId: null }),
    }),
    { name: 'active-org' }
  )
);
