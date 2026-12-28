import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
import { getCategoryForSubdomain, getSubdomainFromHostname, redirectToCategorySubdomainIfNeeded } from '@/config/panelSubdomains';

const BUSINESS_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF', 'BUSINESS_ADMIN'];

/**
 * Intelligent root route guard that directs authenticated users to their respective
 * industry subdomain/panel, or renders the fallback auth/registration page for guests.
 */
export function LandingGuard({ fallback: FallbackComponent }) {
  const user = useAuthStore((state) => state.user);
  const subdomainCategory = getCategoryForSubdomain(getSubdomainFromHostname());

  if (user) {
    const isBusiness =
      user.role === 'BUSINESS_ADMIN' ||
      Boolean(user.businessId) ||
      BUSINESS_ROLES.includes(user.role) ||
      BUSINESS_ROLES.includes(user.membershipRole);

    if (isBusiness) {
      const cat = user.businessCategory || user.business?.category || subdomainCategory || 'CAFE';
      const route = getCategoryLandingRoute(cat);
      if (redirectToCategorySubdomainIfNeeded(cat, route)) {
        return null;
      }
      return <Navigate to={route} replace />;
    }
  }

  if (subdomainCategory) {
    return <Navigate to="/login" replace />;
  }

  return FallbackComponent ? <FallbackComponent /> : <Navigate to="/register-business" replace />;
}

export default LandingGuard;
