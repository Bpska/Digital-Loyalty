import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';

/**
 * Route guard that requires active authentication.
 */
export function AuthGuard({ children, redirectTo = '/login' }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  if (!user && !token) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
}

export default AuthGuard;
