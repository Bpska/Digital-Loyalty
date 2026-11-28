import { DiningBusinessPage } from '@/modules/discovery/pages/DiningDirectoryPage';
import DiningDirectoryPage from '@/modules/discovery/pages/DiningDirectoryPage';
import React from 'react';
import { Route, Navigate, Outlet } from 'react-router-dom';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import AppShell from '@/shared/components/layout/AppShell';
import PosLayout from '@/shared/components/layout/PosLayout';
import FullscreenLayout from '@/shared/components/layout/FullscreenLayout';
import AuthLayout from '@/shared/components/layout/AuthLayout';
import { AuthGuard } from '@/app/routes/guards/AuthGuard';
import { SetupGate } from '@/app/routes/guards/SetupGate';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';

import { getAuthRoutes } from '@/modules/auth/routes';
import { getPosStandaloneRoutes, getPosRoutes } from '@/modules/pos/routes';
import { getRestaurantPosRoutes, getRestaurantFullscreenRoutes, getRestaurantAppRoutes } from '@/modules/restaurant/routes';
import { getHotelRoutes } from '@/modules/hotel/routes';
import { getKiranaRoutes } from '@/modules/kirana/routes';
import { getPharmacyRoutes } from '@/modules/pharmacy/routes';
import { getCustomRoutes } from '@/modules/custom/routes';
import { getSalonRoutes } from '@/modules/salon/routes';
import { getDashboardRoutes } from '@/modules/dashboard/routes';
import { getInventoryRoutes } from '@/modules/inventory/routes';
import { getCustomersRoutes } from '@/modules/customers/routes';
import { getLoyaltyRoutes } from '@/modules/loyalty/routes';
import { getMarketingRoutes } from '@/modules/marketing/routes';
import { getReportsRoutes } from '@/modules/reports/routes';
import { getSettingsRoutes } from '@/modules/settings/routes';
import { getStatesRoutes } from '@/modules/states/routes';

const SetupWizardPage = React.lazy(() => import('@/modules/setup/pages/SetupWizardPage'));
const LaneMapPage = React.lazy(() => import('@/modules/discovery/pages/LaneMapPage.jsx'));
const LaneVibePage = React.lazy(() => import('@/modules/marketing/pages/LaneVibePage.jsx'));
const LaneChatPage = React.lazy(() => import('@/modules/marketing/pages/LaneChatPage.jsx'));

function SetupRedirect() {
  const activeUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  })();
  const cat = localStorage.getItem('klyro_business_category') || activeUser.businessCategory || 'CAFE';
  const target = getCategoryLandingRoute(cat);
  return <Navigate to={target} replace />;
}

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

      {/* ──────────────── 1b. FIRST-TIME SETUP (login required, no layout) ──────────────── */}
      <Route element={<AuthGuard requireBusiness><ErrorBoundary><React.Suspense fallback={null}><Outlet /></React.Suspense></ErrorBoundary></AuthGuard>}>
        <Route path="/setup" element={<SetupRedirect />} />
      </Route>

      {/* Everything below requires finished setup (branch address + GST) */}
      <Route element={<AuthGuard requireBusiness><SetupGate /></AuthGuard>}>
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
          {getSalonRoutes()}
          {getHotelRoutes()}
          {getInventoryRoutes()}
          {getCustomersRoutes()}
          {getLoyaltyRoutes()}
          {getMarketingRoutes()}
          {/* Lane Map (GMB-style business discovery) */}
          <Route path="/lane-map" element={<LaneMapPage />} />
          <Route path="/salon/lane-map" element={<LaneMapPage />} />
          <Route path="/kirana/lane-map" element={<LaneMapPage />} />
          <Route path="/restaurant/lane-map" element={<LaneMapPage />} />
          <Route path="/lane-view" element={<DiningDirectoryPage view />} />
          <Route path="/discovery/business/:businessId" element={<DiningBusinessPage />} />
          <Route path="/hotel/lane-map" element={<LaneMapPage />} />
          <Route path="/discovery/lane-map" element={<LaneMapPage />} />

          {/* Lane Vibe (Reputation & Ambience Intelligence) */}
          <Route path="/lane-vibe" element={<LaneVibePage />} />
          <Route path="/salon/lane-vibe" element={<LaneVibePage />} />
          <Route path="/kirana/lane-vibe" element={<LaneVibePage />} />
          <Route path="/restaurant/lane-vibe" element={<LaneVibePage />} />
          <Route path="/hotel/lane-vibe" element={<LaneVibePage />} />
          <Route path="/marketing/lane-vibe" element={<LaneVibePage />} />

          {/* Lane Chat (Chat, Status & Campaigns across all panels) */}
          <Route path="/lane-chat" element={<LaneChatPage />} />
          <Route path="/hotel/lane-chat" element={<LaneChatPage />} />
          <Route path="/marketing/lane-chat" element={<LaneChatPage />} />
          <Route path="/restaurant/lane-chat" element={<LaneChatPage />} />
          <Route path="/kirana/lane-chat" element={<LaneChatPage />} />
          <Route path="/salon/lane-chat" element={<LaneChatPage />} />
          <Route path="/pharmacy/lane-chat" element={<LaneChatPage />} />
          {getSettingsRoutes()}
          {getStatesRoutes()}
        </Route>
      </Route>
    </>
  );
}

export default getKlyroRoutes;
