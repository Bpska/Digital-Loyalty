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

  const activeUser = user || (() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const activeToken = accessToken || (typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null);

  if (!initialized && !activeUser) return null;

  if (!activeUser || !activeToken) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }
  if (requireBusiness && !activeUser.businessId && !activeUser.business?.id) {
    return <Navigate to={activeUser.role === 'SUPER_ADMIN' ? '/dashboard/super' : '/customer/dashboard'} replace />;
  }

  return children ? children : <Outlet />;
}

export default AuthGuard;
