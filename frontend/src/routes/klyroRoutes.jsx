import React from 'react';
import { Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import AppShell from '@/shared/components/layout/AppShell';
import PosLayout from '@/shared/components/layout/PosLayout';
import FullscreenLayout from '@/shared/components/layout/FullscreenLayout';
import AuthLayout from '@/shared/components/layout/AuthLayout';
import { AuthGuard } from '@/app/routes/guards/AuthGuard';

import { getAuthRoutes } from '@/modules/auth/routes';
import { getPosStandaloneRoutes, getPosRoutes } from '@/modules/pos/routes';
import { getRestaurantPosRoutes, getRestaurantFullscreenRoutes, getRestaurantAppRoutes } from '@/modules/restaurant/routes';
import { getHotelRoutes } from '@/modules/hotel/routes';
import { getKiranaRoutes } from '@/modules/kirana/routes';
import { getPharmacyRoutes } from '@/modules/pharmacy/routes';
import { getCustomRoutes } from '@/modules/custom/routes';
import { getDashboardRoutes } from '@/modules/dashboard/routes';
import { getInventoryRoutes } from '@/modules/inventory/routes';
import { getCustomersRoutes } from '@/modules/customers/routes';
import { getLoyaltyRoutes } from '@/modules/loyalty/routes';
import { getMarketingRoutes } from '@/modules/marketing/routes';
import { getReportsRoutes } from '@/modules/reports/routes';
import { getSettingsRoutes } from '@/modules/settings/routes';
import { getStatesRoutes } from '@/modules/states/routes';

export function getKlyroRoutes() {
  return (
    <>
      {/* ──────────────── 1. AUTH LAYOUT ──────────────── */}
      <Route
        element={
          <ErrorBoundary>
            <AuthLayout />
          </ErrorBoundary>
        }
      >
        {getAuthRoutes()}
      </Route>

      {/* ──────────────── 2. DEDICATED POS TERMINAL LAYOUT ──────────────── */}
      <Route
        element={
          <AuthGuard requireBusiness>
            <ErrorBoundary>
              <PosLayout />
            </ErrorBoundary>
          </AuthGuard>
        }
      >
        {getPosStandaloneRoutes()}
        {getRestaurantPosRoutes()}
      </Route>

      {/* ──────────────── 3. FULLSCREEN KDS & TAPE CHART LAYOUT ──────────── */}
      <Route
        element={
          <AuthGuard requireBusiness>
            <ErrorBoundary>
              <FullscreenLayout />
            </ErrorBoundary>
          </AuthGuard>
        }
      >
        {getRestaurantFullscreenRoutes()}
      </Route>

      {/* ──────────────── 4. MAIN APP SHELL LAYOUT ──────────────── */}
      <Route
        element={
          <AuthGuard requireBusiness>
            <ErrorBoundary>
              <AppShell />
            </ErrorBoundary>
          </AuthGuard>
        }
      >
        {getDashboardRoutes()}
        {getReportsRoutes()}
        {getPosRoutes()}
        {getRestaurantAppRoutes()}
        {getKiranaRoutes()}
        {getPharmacyRoutes()}
        {getCustomRoutes()}
        {getHotelRoutes()}
        {getInventoryRoutes()}
        {getCustomersRoutes()}
        {getLoyaltyRoutes()}
        {getMarketingRoutes()}
        {getSettingsRoutes()}
        {getStatesRoutes()}
      </Route>
    </>
  );
}

export default getKlyroRoutes;
