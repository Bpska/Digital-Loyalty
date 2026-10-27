import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';

const BUSINESS_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF', 'BUSINESS_ADMIN'];

/**
 * Intelligent root route guard that directs authenticated users to their respective portals,
 * or renders the marketing landing page for guests.
 */
export function LandingGuard({ fallback: FallbackComponent }) {
  const user = useAuthStore((state) => state.user);

  if (user) {
    const isBusiness =
      user.role === 'BUSINESS_ADMIN' ||
      Boolean(user.businessId) ||
      BUSINESS_ROLES.includes(user.role) ||
      BUSINESS_ROLES.includes(user.membershipRole);

    if (user.role === 'SUPER_ADMIN') {
      return <Navigate to="/dashboard/super" replace />;
    }

    if (isBusiness) {
      return <Navigate to="/dashboard/business" replace />;
    }

    // Check for pending QR checkin
    if (typeof window !== 'undefined') {
      const pending = sessionStorage.getItem('pendingCheckin');
      if (pending) {
        try {
          const { businessId, branchId, token } = JSON.parse(pending);
          sessionStorage.removeItem('pendingCheckin');
          return (
            <Navigate
              to={`/checkin?businessId=${businessId}&branchId=${branchId}&token=${token}`}
              replace
            />
          );
        } catch (_) {
          // Ignore parse errors
        }
      }
    }

    return <Navigate to="/customer/dashboard" replace />;
  }

  return FallbackComponent ? <FallbackComponent path="/" /> : null;
}

export default LandingGuard;
