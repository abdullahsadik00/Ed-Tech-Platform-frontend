// src/components/ProtectedRoute.tsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { ReactNode, useEffect } from 'react';
import { isTokenExpired } from '@/lib/session';

type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

// interface User {
//   role?: UserRole;
//   // Add other user properties as needed
// }
interface ProtectedRouteProps {
  children?: ReactNode;
  allowedRoles?: UserRole[];
  redirectPath?: string;
  fallback?: ReactNode;  
}

export const ProtectedRoute = ({
  children,
  allowedRoles,
  redirectPath = '/login',
  fallback = null,
}: ProtectedRouteProps) => {
  const { isAuthenticated, user, token, logout } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  // A persisted session whose token has expired is treated as signed out (BUG-04).
  const expired = isAuthenticated && isTokenExpired(token);
  useEffect(() => {
    if (expired) logout();
  }, [expired, logout]);

  // If not authenticated, redirect to login
  if (!isAuthenticated || expired) {
    return (
      <Navigate
        to={redirectPath}
        state={{
          from: currentPath,
          message: 'Please login to access this page',
        }}
        replace
      />
    );
  }

  // If roles are specified but user doesn't have required role
  if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to="/unauthorized"
        state={{
          attemptedPath: currentPath,
          requiredRoles: allowedRoles,
          userRole: user.role,
        }}
        replace
      />
    );
  }

  // If loading state (optional)
  if (user === undefined) {
    return fallback;
  }

  // Render children or outlet
  return children ? <>{children}</> : <Outlet />;
};
