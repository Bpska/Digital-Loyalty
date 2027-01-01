import '@/shared/hooks/useUnsavedWarning';
import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import Loader from '@/shared/components/Loader';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import { useGlobalKeyboardShortcuts } from '@/shared/hooks/useKeyboardNavigation';
import { LandingGuard } from './app/routes/guards/LandingGuard';
import { getKlyroRoutes } from './routes/klyroRoutes.jsx';
import { useAuthStore } from '@/shared/store/authStore';
import { useTranslation } from '@/shared/lib/appLanguage';

// ── Layouts ────────────────────────────────────────────────────────
import RootLayout from './pages/layout.js';

// ── Auth & Public ──────────────────────────────────────────────────
const Login = React.lazy(() => import('./modules/auth/pages/LoginPage.jsx'));
const VerifyEmail = React.lazy(() => import('./pages/(auth)/verify-email/page.js'));
const ForgotPassword = React.lazy(() => import('./pages/(auth)/forgot-password/page.js'));
const RegisterBusiness = React.lazy(() => import('./modules/auth/pages/RegisterBusinessPage.jsx'));
const PrivacyPolicy = React.lazy(() => import('./pages/privacy-policy.js'));
const PrivacyCenter = React.lazy(() => import('./pages/privacy-center.jsx'));
const TermsOfService = React.lazy(() => import('./pages/terms-of-service.js'));
const DesignSystemPage = React.lazy(() => import('./pages/dev/design-system.jsx'));
const PublicDirectoryPage = React.lazy(() => import('./modules/public-directory/pages/PublicDirectoryPage.jsx'));
const PublicPlaceProfilePage = React.lazy(() => import('./modules/public-directory/pages/PublicPlaceProfilePage.jsx'));

// ── Creator Partner Program Pages ─────────────────────────────────
const CreatorAuth = React.lazy(() => import('./pages/creator-auth.jsx'));
const CreatorDashboard = React.lazy(() => import('./pages/creator-dashboard.jsx'));

// ── Scroll Restoration & Global Keyboard Navigation ───────────────
function ScrollRestorationManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollKey = `scroll:${location.key || location.pathname}`;

  useGlobalKeyboardShortcuts();

  React.useEffect(() => {
    let rafId = null;
    const saveScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        try {
          sessionStorage.setItem(scrollKey, String(Math.round(window.scrollY)));
        } catch {
          // Ignore storage quota errors
        }
      });
    };

    if (navigationType === 'POP') {
      const saved = Number(sessionStorage.getItem(scrollKey) || 0);
      if (Number.isFinite(saved) && saved > 0) {
        requestAnimationFrame(() => window.scrollTo(0, saved));
      }
    } else {
      window.scrollTo(0, 0);
    }

    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', saveScroll);
      if (rafId) cancelAnimationFrame(rafId);
      try {
        sessionStorage.setItem(scrollKey, String(Math.round(window.scrollY)));
      } catch {
        // Ignore storage quota errors
      }
    };
  }, [scrollKey, navigationType]);

  return null;
}

function RoutedErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname}>
      <div key={pathname} className="animate-page-enter">
        {children}
      </div>
    </ErrorBoundary>
  );
}

// ── Loading fallback ──────────────────────────────────────────────
function PageLoader() {
  return <Loader />;
}

export default function App() {
  const { lang } = useTranslation();
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);

  React.useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  React.useEffect(() => {
    fetchCurrentUser?.();
  }, [fetchCurrentUser]);
  return (
    <ErrorBoundary isRoot>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <ScrollRestorationManager />
        <main id="main-content" tabIndex={-1} className="outline-none">
          <RoutedErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Root Layout */}
                <Route element={<RootLayout />}>
                  {/* Public & Auth Routes */}
                  <Route path="/" element={<LandingGuard fallback={RegisterBusiness} />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/auth/login" element={<Navigate to="/login" replace />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/register-business" element={<RegisterBusiness />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/privacy-center" element={<PrivacyCenter />} />
                  <Route path="/terms-of-service" element={<TermsOfService />} />
                  <Route path="/directory" element={<PublicDirectoryPage />} />
                  <Route path="/in/:city" element={<PublicDirectoryPage />} />
                  <Route path="/in/:city/:category" element={<PublicDirectoryPage />} />
                  <Route path="/place/:slug" element={<PublicPlaceProfilePage />} />
                  {import.meta.env.DEV && <Route path="/dev/design-system" element={<DesignSystemPage />} />}

                  {/* KLYRO Business Admin Routes */}
                  {getKlyroRoutes()}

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
                  <Route path="/dashboard/business/profile" element={<Navigate to="/settings/business" replace />} />
                  <Route path="/dashboard/business/notifications" element={<Navigate to="/account/notifications" replace />} />
                  <Route path="/dashboard/business/posters" element={<Navigate to="/loyalty/coupons" replace />} />

                  {/* Creator Partner Program Routes */}
                  <Route path="/partner-program" element={<CreatorAuth />} />
                  <Route path="/dashboard/creator" element={<CreatorDashboard />} />

                  {/* Fallback Catch-all Route */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </RoutedErrorBoundary>
        </main>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
