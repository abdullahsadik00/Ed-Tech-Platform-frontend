import type { UserRole } from '@/hooks/use-auth';

/** Where each role lands after signing in. */
export function homeFor(role: UserRole | undefined): string {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  return '/student';
}

// Areas each role may be sent back to after login. Shared pages (catalog, course
// detail, player) are open to every signed-in user.
// /invite: returning to an invitation after signing in to accept it.
const SHARED = ['/courses', '/learn', '/invite'];
const AREAS: Record<UserRole, string[]> = {
  student: ['/student', ...SHARED],
  parent: ['/student', ...SHARED],
  teacher: ['/teacher', ...SHARED],
  admin: ['/admin', '/teacher', '/student', ...SHARED],
};

const within = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`);

/**
 * The path to go to after login: the remembered `from` path if it belongs to the
 * user's role, otherwise their home. Only plain internal paths are honoured
 * (no `//host`, backslashes or schemes), so this can't become an open redirect.
 */
export function postLoginPath(role: UserRole | undefined, from: unknown): string {
  const home = homeFor(role);
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || from.includes('\\')) return home;
  const allowed = AREAS[role ?? 'student'] ?? AREAS.student;
  return allowed.some((prefix) => within(from, prefix)) ? from : home;
}
