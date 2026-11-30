import type { UserRole } from '@/hooks/use-auth';
import type { ActiveOrg } from '@/hooks/use-org';

/**
 * The role that decides navigation, combining the platform role with the role in
 * the active organisation:
 * - platform admins stay admins;
 * - inside an organisation, owners, admins and teachers get the teaching area,
 *   even if their platform role is student;
 * - org learners get the learner area, even if they teach in the marketplace.
 * The API still enforces every permission; this only picks menus and routes.
 */
export function effectiveRole(platformRole: UserRole | undefined, org: ActiveOrg | null): UserRole {
  if (platformRole === 'admin') return 'admin';
  if (org) return org.role === 'LEARNER' ? 'student' : 'teacher';
  return platformRole ?? 'student';
}
