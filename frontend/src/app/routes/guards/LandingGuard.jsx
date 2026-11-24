import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';

const BUSINESS_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF', 'BUSINESS_ADMIN'];

/**
 * Intelligent root route guard that directs authenticated users to their respective portals,
 * or renders the fallback auth/registration page for guests.
 */
export function LandingGuard({ fallback: FallbackComponent }) {
  const user = useAuthStore((state) => state.user);

  if (user) {
    const isBusiness =
      user.role === 'BUSINESS_ADMIN' ||
      Boolean(user.businessId) ||
      BUSINESS_ROLES.includes(user.role) ||
      BUSINESS_ROLES.includes(user.membershipRole);

    if (isBusiness) {
      return <Navigate to="/dashboard/business" replace />;
    }
  }

  return FallbackComponent ? <FallbackComponent /> : <Navigate to="/register-business" replace />;
}

export default LandingGuard;
