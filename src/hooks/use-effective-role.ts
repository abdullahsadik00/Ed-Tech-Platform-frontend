import { useAuth } from './use-auth';
import { useOrg } from './use-org';
import { effectiveRole } from '@/lib/effective-role';

/** Navigation role for the signed-in user in the active organisation (see lib/effective-role). */
export function useEffectiveRole() {
  const user = useAuth((s) => s.user);
  const active = useOrg((s) => s.active);
  return user ? effectiveRole(user.role, active) : undefined;
}
