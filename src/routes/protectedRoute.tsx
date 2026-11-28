import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { useAuth, type UserRole } from '@/hooks/use-auth';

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

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to="/unauthorized"
        state={{ attemptedPath: currentPath, requiredRoles: allowedRoles, userRole: user.role }}
        replace
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
};
