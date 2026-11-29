import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { useAuth, type UserRole } from '@/hooks/use-auth';
import { useEffectiveRole } from '@/hooks/use-effective-role';
import { homeFor } from '@/lib/redirect';

interface ProtectedRouteProps {
  children?: ReactNode;
  /**
   * Roles that may open this area. This is a navigation aid only: the API
   * enforces permissions on every request (CLAUDE.md §6).
   */
  allowedRoles?: UserRole[];
  redirectPath?: string;
}

function SessionCheck() {
  return (
    <div className="flex h-screen items-center justify-center text-sm text-muted-foreground" role="status">
      Checking your session…
    </div>
  );
}

export const ProtectedRoute = ({ children, allowedRoles, redirectPath = '/login' }: ProtectedRouteProps) => {
  const { status, user } = useAuth();
  // Platform role combined with the role in the active organisation.
  const role = useEffectiveRole();
  const location = useLocation();
  const currentPath = location.pathname + location.search;

  // The session is confirmed with the server on load (cookies aren't readable by JS).
  if (status === 'unknown') return <SessionCheck />;

  if (status !== 'authenticated' || !user) {
    return (
      <Navigate
        to={redirectPath}
        state={{ from: currentPath, message: 'Please login to access this page' }}
        replace
      />
    );
  }

  // Outside your area (e.g. a student opening /teacher, or right after switching
  // organisation changes your role): go to your own area rather than a dead end.
  // Each role's home is always allowed for that role, so this can't loop.
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to={homeFor(role)} state={{ attemptedPath: currentPath }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
