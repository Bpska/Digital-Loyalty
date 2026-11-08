import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Loader from '@/shared/components/Loader';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import { LandingGuard } from './app/routes/guards/LandingGuard';
import { getKlyroRoutes } from './routes/klyroRoutes.jsx';
import { useAuthStore } from '@/shared/store/authStore';

// ── Layouts ────────────────────────────────────────────────────────
import RootLayout from './pages/layout.js';

// Lazy-load layouts and pages to enable route-level code splitting
const CustomerLayout = React.lazy(() => import('./pages/(customer)/layout.js'));
const SuperAdminLayout = React.lazy(() => import('./pages/(super-admin)/layout.js'));

// ── Auth & Public ──────────────────────────────────────────────────
const MarketingSite = React.lazy(() => import('./marketing/MarketingSite.jsx'));
const Login = React.lazy(() => import('./modules/auth/pages/LoginPage.jsx'));
const VerifyEmail = React.lazy(() => import('./pages/(auth)/verify-email/page.js'));
const ForgotPassword = React.lazy(() => import('./pages/(auth)/forgot-password/page.js'));
const RegisterBusiness = React.lazy(() => import('./pages/(auth)/register-business/page.jsx'));
const PrivacyPolicy = React.lazy(() => import('./pages/privacy-policy.js'));
const TermsOfService = React.lazy(() => import('./pages/terms-of-service.js'));
const DesignSystemPage = React.lazy(() => import('./pages/dev/design-system.jsx'));

// ── Customer Pages ─────────────────────────────────────────────────
const CustomerDashboard = React.lazy(() => import('./pages/(customer)/dashboard/page.js'));
const CustomerHistory = React.lazy(() => import('./pages/(customer)/history/page.js'));
const CustomerProfile = React.lazy(() => import('./pages/(customer)/profile/page.js'));
const CustomerCheckin = React.lazy(() => import('./pages/(customer)/checkin/page.js'));
const CustomerLoyaltyHistory = React.lazy(() => import('./pages/(customer)/loyalty-history/page.js'));
const CustomerReview = React.lazy(() => import('./pages/(customer)/review/page.js'));
const CustomerHotelBookings = React.lazy(() => import('./pages/(customer)/hotel-bookings/page.jsx'));

// ── Super Admin Pages ──────────────────────────────────────────────
const SuperDashboard = React.lazy(() => import('./pages/(super-admin)/dashboard/super/page.js'));
const SuperBusinesses = React.lazy(() => import('./pages/(super-admin)/dashboard/super/businesses/page.js'));
const SuperFraud = React.lazy(() => import('./pages/(super-admin)/dashboard/super/fraud/page.js'));
const SuperSupport = React.lazy(() => import('./pages/(super-admin)/dashboard/super/support/page.js'));
const SuperAds = React.lazy(() => import('./pages/(super-admin)/dashboard/super/ads/page.js'));
const SuperPosterManager = React.lazy(() => import('./pages/(super-admin)/dashboard/super/posters/page.jsx'));
const SuperAdminCreators = React.lazy(() => import('./pages/(super-admin)/dashboard/super/creators/page.jsx'));
const SuperPayments = React.lazy(() => import('./pages/(super-admin)/dashboard/super/payments/page.jsx'));

// ── Creator Partner Program Pages ─────────────────────────────────
const CreatorAuth = React.lazy(() => import('./pages/creator-auth.jsx'));
const CreatorDashboard = React.lazy(() => import('./pages/creator-dashboard.jsx'));

// ── Scroll to top on route change ─────────────────────────────────
function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// ── Loading fallback ──────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loader />
    </div>
  );
}

export default function App() {
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);

  React.useEffect(() => {
    fetchCurrentUser?.();
  }, [fetchCurrentUser]);
  return (
    <ErrorBoundary isRoot>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Root Layout */}
            <Route element={<RootLayout />}>
              {/* Public & Marketing Routes */}
              <Route path="/" element={<LandingGuard fallback={MarketingSite} />} />
              <Route path="/platform" element={<MarketingSite path="/platform" />} />
              <Route path="/platform/customer-inbox" element={<MarketingSite path="/platform/customer-inbox" />} />
              <Route path="/industries" element={<MarketingSite path="/industries" />} />
              <Route path="/industries/grocery-kirana" element={<MarketingSite path="/industries/grocery-kirana" />} />
              <Route path="/industries/retail" element={<MarketingSite path="/industries/retail" />} />
              <Route path="/industries/restaurants" element={<MarketingSite path="/industries/restaurants" />} />
              <Route path="/industries/hotels" element={<MarketingSite path="/industries/hotels" />} />
              <Route path="/industries/pharmacies" element={<MarketingSite path="/industries/pharmacies" />} />
              <Route path="/industries/clinics" element={<MarketingSite path="/industries/clinics" />} />
              <Route path="/about" element={<MarketingSite path="/about" />} />
              <Route path="/customer-app" element={<MarketingSite path="/customer-app" />} />
              <Route path="/book-demo" element={<MarketingSite path="/book-demo" />} />
              <Route path="/get-started" element={<MarketingSite path="/get-started" />} />
              <Route path="/login" element={<Login />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/register-business" element={<RegisterBusiness />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              {import.meta.env.DEV && <Route path="/dev/design-system" element={<DesignSystemPage />} />}

              {/* KLYRO Business Admin Routes */}
              {getKlyroRoutes()}

              {/* Customer Routes */}
              <Route element={<CustomerLayout />}>
                <Route path="/customer/dashboard" element={<CustomerDashboard />} />
                <Route path="/history" element={<CustomerHistory />} />
                <Route path="/profile" element={<CustomerProfile />} />
                <Route path="/checkin" element={<CustomerCheckin />} />
                <Route path="/loyalty-history" element={<CustomerLoyaltyHistory />} />
                <Route path="/review" element={<CustomerReview />} />
                <Route path="/hotel-bookings" element={<CustomerHotelBookings />} />
              </Route>

              {/* Business Admin legacy redirects to unified routes */}
              <Route path="/dashboard/business/billing" element={<Navigate to="/pos/counter" replace />} />
              <Route path="/dashboard/business/inventory" element={<Navigate to="/inventory/items" replace />} />
              <Route path="/dashboard/business/restaurant" element={<Navigate to="/restaurant/tables" replace />} />
              <Route path="/dashboard/business/kitchen" element={<Navigate to="/restaurant/kds" replace />} />
              <Route path="/dashboard/business/hotel" element={<Navigate to="/hotel/front-desk" replace />} />
              <Route path="/dashboard/business/hotel/calendar" element={<Navigate to="/hotel/rates-availability" replace />} />
              <Route path="/dashboard/business/hotel/pricing" element={<Navigate to="/hotel/settings" replace />} />
              <Route path="/dashboard/business/hotel/bookings" element={<Navigate to="/hotel/bookings" replace />} />
              <Route path="/dashboard/business/hotel/payments" element={<Navigate to="/hotel/bookings" replace />} />
              <Route path="/dashboard/business/hotel/operations" element={<Navigate to="/hotel/front-desk/today" replace />} />
              <Route path="/dashboard/business/analytics" element={<Navigate to="/reports" replace />} />
              <Route path="/dashboard/business/branches" element={<Navigate to="/dashboard/branches-comparison" replace />} />
              <Route path="/dashboard/business/coupons" element={<Navigate to="/loyalty/coupons" replace />} />
              <Route path="/dashboard/business/loyalty" element={<Navigate to="/loyalty/settings" replace />} />
              <Route path="/dashboard/business/rewards" element={<Navigate to="/loyalty/rewards" replace />} />
              <Route path="/dashboard/business/checkins" element={<Navigate to="/loyalty/checkins" replace />} />
              <Route path="/dashboard/business/approvals" element={<Navigate to="/loyalty/approvals" replace />} />
              <Route path="/dashboard/business/loyalty-config" element={<Navigate to="/loyalty/settings" replace />} />
              <Route path="/dashboard/business/redemptions" element={<Navigate to="/loyalty/rewards" replace />} />
              <Route path="/dashboard/business/branding" element={<Navigate to="/settings/modules" replace />} />
              <Route path="/dashboard/business/profile" element={<Navigate to="/account/profile" replace />} />
              <Route path="/dashboard/business/notifications" element={<Navigate to="/account/notifications" replace />} />
              <Route path="/dashboard/business/posters" element={<Navigate to="/loyalty/coupons" replace />} />

              {/* Super Admin Routes */}
              <Route element={<SuperAdminLayout />}>
                <Route path="/dashboard/super" element={<SuperDashboard />} />
                <Route path="/dashboard/super/businesses" element={<SuperBusinesses />} />
                <Route path="/dashboard/super/fraud" element={<SuperFraud />} />
                <Route path="/dashboard/super/support" element={<SuperSupport />} />
                <Route path="/dashboard/super/ads" element={<SuperAds />} />
                <Route path="/dashboard/super/posters" element={<SuperPosterManager />} />
                <Route path="/dashboard/super/creators" element={<SuperAdminCreators />} />
                <Route path="/dashboard/super/payments" element={<SuperPayments />} />
              </Route>

              {/* Creator Partner Program Routes */}
              <Route path="/partner-program" element={<CreatorAuth />} />
              <Route path="/dashboard/creator" element={<CreatorDashboard />} />

              {/* Fallback Catch-all Route */}
              <Route path="*" element={<MarketingSite path={typeof window !== 'undefined' ? window.location.pathname : '/'} />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
