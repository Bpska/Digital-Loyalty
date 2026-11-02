import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';

/**
 * Route guard that requires active authentication.
 */
export function AuthGuard({ children, redirectTo = '/login', requireBusiness = false }) {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  const accessToken = useAuthStore((state) => state.accessToken);
  const location = useLocation();

  if (!initialized) return null;

  if (!user || !accessToken) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }
  if (requireBusiness && !user.businessId && !user.business?.id) {
    return <Navigate to={user.role === 'SUPER_ADMIN' ? '/dashboard/super' : '/customer/dashboard'} replace />;
  }

  return children ? children : <Outlet />;
}

export default AuthGuard;
