import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Loader from './components/Loader';

import { getKlyroRoutes } from './routes/klyroRoutes.jsx';

// ── Layouts (eagerly loaded — shared shell for all child pages) ───
import RootLayout from './pages/layout.js';

// Lazy-load all layouts and pages to enable route-level code splitting.
// Each lazy() call becomes a separate JS chunk only downloaded when visited.

// ── Auth & Public ────────────────────────────────────────────────
const CustomerLayout     = React.lazy(() => import('./pages/(customer)/layout.js'));
const BusinessAdminLayout = React.lazy(() => import('./pages/(business-admin)/layout.js'));
const SuperAdminLayout   = React.lazy(() => import('./pages/(super-admin)/layout.js'));

const MarketingSite     = React.lazy(() => import('./marketing/MarketingSite.jsx'));
const Login              = React.lazy(() => import('./pages/(auth)/login/page.jsx'));
const VerifyEmail        = React.lazy(() => import('./pages/(auth)/verify-email/page.js'));
const ForgotPassword     = React.lazy(() => import('./pages/(auth)/forgot-password/page.js'));
const RegisterBusiness   = React.lazy(() => import('./pages/(auth)/register-business/page.jsx'));
const PrivacyPolicy      = React.lazy(() => import('./pages/privacy-policy.js'));
const TermsOfService     = React.lazy(() => import('./pages/terms-of-service.js'));
const DesignSystemPage   = React.lazy(() => import('./pages/dev/design-system.jsx'));

// ── Customer Pages ───────────────────────────────────────────────
const CustomerDashboard      = React.lazy(() => import('./pages/(customer)/dashboard/page.js'));
const CustomerHistory        = React.lazy(() => import('./pages/(customer)/history/page.js'));
const CustomerProfile        = React.lazy(() => import('./pages/(customer)/profile/page.js'));
const CustomerCheckin        = React.lazy(() => import('./pages/(customer)/checkin/page.js'));
const CustomerLoyaltyHistory = React.lazy(() => import('./pages/(customer)/loyalty-history/page.js'));
const CustomerReview         = React.lazy(() => import('./pages/(customer)/review/page.js'));
const CustomerHotelBookings  = React.lazy(() => import('./pages/(customer)/hotel-bookings/page.jsx'));

// ── Business Admin Pages ─────────────────────────────────────────
const BusinessDashboard             = React.lazy(() => import('./pages/(business-admin)/dashboard/business/page.js'));
const BusinessCounterBilling        = React.lazy(() => import('./pages/(business-admin)/dashboard/business/billing/page.jsx'));
const BusinessInventory             = React.lazy(() => import('./pages/(business-admin)/dashboard/business/inventory/page.jsx'));
const BusinessRestaurantTables      = React.lazy(() => import('./pages/(business-admin)/dashboard/business/restaurant/page.jsx'));
const BusinessKitchenDisplay        = React.lazy(() => import('./pages/(business-admin)/dashboard/business/kitchen/page.jsx'));
const BusinessHotel                 = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/page.jsx'));
const BusinessHotelCalendar         = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/calendar.jsx'));
const BusinessHotelPricing          = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/pricing.jsx'));
const BusinessHotelBookings         = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/bookings.jsx'));
const BusinessHotelPayments         = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/payments.jsx'));
const BusinessHotelOperations       = React.lazy(() => import('./pages/(business-admin)/dashboard/business/hotel/operations.jsx'));
const BusinessAnalytics             = React.lazy(() => import('./pages/(business-admin)/dashboard/business/analytics/page.js'));
const BusinessBranches              = React.lazy(() => import('./pages/(business-admin)/dashboard/business/branches/page.js'));
const BusinessCoupons               = React.lazy(() => import('./pages/(business-admin)/dashboard/business/coupons/page.js'));
const BusinessLoyalty               = React.lazy(() => import('./pages/(business-admin)/dashboard/business/loyalty/page.js'));
const BusinessRewards               = React.lazy(() => import('./pages/(business-admin)/dashboard/business/rewards/page.js'));
const BusinessCheckins              = React.lazy(() => import('./pages/(business-admin)/dashboard/business/checkins/page.js'));
const BusinessApprovals             = React.lazy(() => import('./pages/(business-admin)/dashboard/business/approvals/page.js'));
const BusinessLoyaltyConfig         = React.lazy(() => import('./pages/(business-admin)/dashboard/business/loyalty-config/page.js'));
const BusinessRedemptions           = React.lazy(() => import('./pages/(business-admin)/dashboard/business/redemptions/page.js'));
const BrandCustomizationPage        = React.lazy(() => import('./pages/(business-admin)/dashboard/business/branding/page.js'));
const BusinessProfile               = React.lazy(() => import('./pages/(business-admin)/dashboard/business/profile/page.jsx'));
const BusinessCustomerNotifications = React.lazy(() => import('./pages/(business-admin)/dashboard/business/notifications/page.js'));
const BusinessPosterDesigner        = React.lazy(() => import('./pages/(business-admin)/dashboard/business/posters/page.jsx'));

// ── Super Admin Pages ────────────────────────────────────────────
const SuperDashboard  = React.lazy(() => import('./pages/(super-admin)/dashboard/super/page.js'));
const SuperBusinesses = React.lazy(() => import('./pages/(super-admin)/dashboard/super/businesses/page.js'));
const SuperFraud      = React.lazy(() => import('./pages/(super-admin)/dashboard/super/fraud/page.js'));
const SuperSupport    = React.lazy(() => import('./pages/(super-admin)/dashboard/super/support/page.js'));
const SuperAds        = React.lazy(() => import('./pages/(super-admin)/dashboard/super/ads/page.js'));
const SuperPosterManager = React.lazy(() => import('./pages/(super-admin)/dashboard/super/posters/page.jsx'));
const SuperAdminCreators = React.lazy(() => import('./pages/(super-admin)/dashboard/super/creators/page.jsx'));
const SuperPayments = React.lazy(() => import('./pages/(super-admin)/dashboard/super/payments/page.jsx'));

// ── Creator Partner Program Pages ───────────────────────────────
const CreatorAuth      = React.lazy(() => import('./pages/creator-auth.jsx'));
const CreatorDashboard = React.lazy(() => import('./pages/creator-dashboard.jsx'));

// ── Scroll to top on route change ───────────────────────────────
function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// ── Redirect based on role ───────────────────────────────────────
function LandingGuard() {
  const user = useAuthStore((state) => state.user);

  if (user) {
    const isBusiness =
      user.role === 'BUSINESS_ADMIN' ||
      !!user.businessId ||
      ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF'].includes(user.role) ||
      ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'STAFF'].includes(user.membershipRole);

    if (user.role === 'SUPER_ADMIN') {
      return <Navigate to="/dashboard/super" replace />;
    } else if (isBusiness) {
      return <Navigate to="/dashboard/business" replace />;
    } else {
      if (typeof window !== 'undefined') {
        const pending = sessionStorage.getItem('pendingCheckin');
        if (pending) {
          try {
            const { businessId, branchId, token } = JSON.parse(pending);
            sessionStorage.removeItem('pendingCheckin');
            return <Navigate to={`/checkin?businessId=${businessId}&branchId=${branchId}&token=${token}`} replace />;
          } catch (e) {
            // Ignore
          }
        }
      }
      return <Navigate to="/customer/dashboard" replace />;
    }
  }

  return <MarketingSite path="/" />;
}

// ── Loading fallback shown while a lazy chunk is downloading ─────
function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loader />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Root Layout */}
          <Route element={<RootLayout />}>
            {/* Public Routes */}
            <Route path="/" element={<LandingGuard />} />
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
            <Route path="/dev/design-system" element={<DesignSystemPage />} />

            {/* KLYRO Business Admin Routes: AppShell, PosLayout, FullscreenLayout, AuthLayout */}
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

            {/* Legacy Business Admin route aliases redirecting to unified KLYRO routes */}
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

            {/* Creator Program Routes */}
            <Route path="/partner-program" element={<CreatorAuth />} />
            <Route path="/dashboard/creator" element={<CreatorDashboard />} />
            <Route path="*" element={<MarketingSite path={window.location.pathname} />} />
            <Route path="*" element={<MarketingSite path={window.location.pathname} />} />
            <Route path="*" element={<MarketingSite path={window.location.pathname} />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}



