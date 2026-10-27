import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';

/**
 * Route guard that validates user role / permissions.
 * @param {Array<string>} allowedRoles
 * @param {string} fallbackPath
 */
export function RoleGuard({ allowedRoles = [], fallbackPath = '/states/permission-denied', children }) {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const role = user.role;
  const membershipRole = user.membershipRole;

  const hasAccess =
    allowedRoles.length === 0 ||
    allowedRoles.includes(role) ||
    (membershipRole && allowedRoles.includes(membershipRole));

  if (!hasAccess) {
    return <Navigate to={fallbackPath} replace />;
  }

  return children ? children : <Outlet />;
}

export default RoleGuard;
