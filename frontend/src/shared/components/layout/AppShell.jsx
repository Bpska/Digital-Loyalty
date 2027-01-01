import BusinessNotificationHost from '@/shared/notifications/BusinessNotificationHost';
import { Skeleton } from '@/shared/components/ui/LoadingSkeleton';
import { notificationOwnerKey } from '@/shared/notifications/businessNotificationStore';
import { staffCanNavigate, staffLanding } from '@/shared/auth/staffAccess';
import React, { Suspense, useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import AppTopNav from './AppTopNav';
import CafeOwnerTopBar from './CafeOwnerTopBar';
import BusinessIdFooter from './BusinessIdFooter';
import BusinessBreadcrumbs from './BusinessBreadcrumbs';
import { getOwnerPanelKind } from './ownerBreadcrumbRoutes';
import DevToolbar from './DevToolbar';
import CommandPalette from './CommandPalette';
import NotificationsPanel from './NotificationsPanel';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import { useNavbarPosition } from '@/shared/hooks/useNavbarPosition';
import { useCafeThemeStore, applyCafeThemeToDocument } from '@/shared/store/cafeThemeStore';
import { useCafeFontStore, applyCafeFontToDocument } from '@/shared/store/cafeFontStore';
import { useNavigate } from 'react-router-dom';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { isFoodDiningCategory, isHotelStayCategory, normalizeBusinessCategory } from '@/shared/utils/businessPanel';
import { Menu } from 'lucide-react';
import FloatingChatButton from './FloatingChatButton';

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [navbarPosition] = useNavbarPosition();
  const shellRef = useRef(null);
  const [topBarHeight, setTopBarHeight] = useState(59);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { checkAccess, loadBranches, businessCategory, setBusinessCategory, setRole } = useMockSessionStore();
  const { user, fetchCurrentUser } = useAuthStore();
  const cafeTheme = useCafeThemeStore((s) => s.theme);
  const cafeFont = useCafeFontStore((s) => s.fontConfig);

  useEffect(() => {
    applyCafeThemeToDocument(cafeTheme);
  }, [cafeTheme]);

  useEffect(() => {
    applyCafeFontToDocument(cafeFont);
  }, [cafeFont]);

  useEffect(() => {
    if (navbarPosition !== 'top') {
      setTopBarHeight(0);
      return undefined;
    }
    const measure = () => {
      const header = shellRef.current?.querySelector('header.sticky');
      if (header) {
        setTopBarHeight(Math.round(header.getBoundingClientRect().height));
      }
    };
    measure();
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      const header = shellRef.current?.querySelector('header.sticky');
      if (header) {
        observer = new ResizeObserver(measure);
        observer.observe(header);
      }
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [navbarPosition, pathname]);

  useEffect(() => {
    const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview) return;
    loadBranches?.();
    fetchCurrentUser?.();
  }, [loadBranches, fetchCurrentUser]);

  useEffect(() => {
    if (user?.membershipRole) setRole(user.membershipRole);
  }, [user?.membershipRole, setRole]);

  // Determine active category directly from user profile, store or storage
  const userRealCategory = normalizeBusinessCategory(
    user?.businessCategory ||
    user?.business?.category ||
    user?.memberships?.[0]?.business?.category ||
    ''
  );
  const isHotelPath = pathname.startsWith('/hotel') || pathname.startsWith('/reports/hotel');
  const isRestaurantPath = pathname.startsWith('/restaurant');
  const isCafePath = pathname.startsWith('/cafe');
  const isKiranaPath = pathname.startsWith('/kirana');
  const isSalonPath = pathname.startsWith('/salon');
  const activeCategory = normalizeBusinessCategory(
    (isCafePath ? (isFoodDiningCategory(userRealCategory) ? userRealCategory : 'CAFE') : null) ||
    (isRestaurantPath ? (isFoodDiningCategory(userRealCategory) ? userRealCategory : 'RESTAURANT') : null) ||
    (isSalonPath ? 'SALON' : null) ||
    (isKiranaPath ? 'KIRANA' : null) ||
    (isHotelPath ? 'HOTEL' : null) ||
    userRealCategory ||
    businessCategory ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE'
  );
  const showBusinessBreadcrumbs = Boolean(getOwnerPanelKind(activeCategory));
  const notificationScope = notificationOwnerKey(user, activeCategory);

  // Keep mock session store in sync
  useEffect(() => {
    if (activeCategory && businessCategory !== activeCategory) {
      setBusinessCategory(activeCategory);
    }
  }, [activeCategory, businessCategory, setBusinessCategory]);

  // Active staff panel simulation listener
  const activeStaffPanel = user?.staffPanel || null;

  useEffect(() => {
    if (!activeStaffPanel) return;
    const refresh = () => { if (document.visibilityState === 'visible') fetchCurrentUser?.(); };
    const interval = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, [Boolean(activeStaffPanel), fetchCurrentUser]);

  // Dedicated route redirection for business owners and staff
  useEffect(() => {
    // If staff panel is active, restrict navigation strictly to their assigned sections
    if (activeStaffPanel) return;

    if (isHotelStayCategory(activeCategory)) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/hotel/dashboard', { replace: true });
      }
    } else if (isFoodDiningCategory(activeCategory)) {
      const isNonDiningRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/today' ||
        pathname === '/dashboard/business' ||
        pathname === '/reports' ||
        pathname === '/reports/sales' ||
        pathname === '/inventory/stock' ||
        pathname === '/inventory/stock/adjust' ||
        pathname === '/pos/pharmacy' ||
        pathname === '/pos/clinic' ||
        pathname === '/inventory/expiry';
      if (isNonDiningRoute) {
        navigate('/restaurant/dashboard', { replace: true });
      }
    } else if (activeCategory === 'CAFE' || activeCategory.includes('CAFE') || activeCategory.includes('COFFEE') || activeCategory.includes('BAKERY')) {
      const isNonCafeRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/today' ||
        pathname === '/dashboard/business' ||
        pathname === '/reports' ||
        pathname === '/reports/sales' ||
        pathname === '/inventory/stock' ||
        pathname === '/inventory/stock/adjust' ||
        pathname === '/pos/pharmacy' ||
        pathname === '/pos/clinic' ||
        pathname === '/inventory/expiry';
      if (isNonCafeRoute) {
        navigate('/restaurant/dashboard', { replace: true });
      }
    } else if (
      activeCategory === 'KIRANA' ||
      activeCategory === 'RETAIL' ||
      activeCategory.includes('KIRANA') ||
      activeCategory.includes('GROCERY') ||
      activeCategory.includes('SUPERMARKET')
    ) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/kirana/dashboard', { replace: true });
      }
    } else if (
      activeCategory === 'PHARMACY' ||
      activeCategory.includes('PHARM') ||
      activeCategory.includes('CHEMIST') ||
      activeCategory.includes('DRUG') ||
      activeCategory.includes('CLINIC')
    ) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/pharmacy/dashboard', { replace: true });
      }
    } else if (activeCategory === 'SALON' || activeCategory.includes('SALON') || activeCategory.includes('SPA') || activeCategory.includes('PARLOUR')) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/salon/dashboard', { replace: true });
      }
    }
  }, [activeCategory, pathname, navigate, activeStaffPanel]);

  const [sidebarPinned, setSidebarPinned] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_sidebar_pinned');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });


  const togglePin = () => {
    setSidebarPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('klyro_sidebar_pinned', String(next));
      } catch { }
      return next;
    });
  };

  const access = activeStaffPanel ? { allowed: true } : checkAccess(pathname);

  // Keyboard shortcut Ctrl+K / Cmd+K and custom trigger event for Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    const onCustomOpen = () => setCommandOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('heylane_open_command_palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('heylane_open_command_palette', onCustomOpen);
    };
  }, []);

  if (activeStaffPanel && !staffCanNavigate(activeStaffPanel, pathname)) {
    return <Navigate to={staffLanding(activeStaffPanel)} replace />;
  }

  // If path is forbidden for active role or disabled module, navigate to permission-denied
  if (!access.allowed && pathname !== '/states/permission-denied') {
    return (
      <Navigate
        to={`/states/permission-denied?restrictedPath=${encodeURIComponent(pathname)}`}
        replace
      />
    );
  }

  const isCafePanel = /CAFE|COFFEE|BAKERY|REST|DINE/.test(activeCategory);

  const isCafeTopNavLayout =
    activeCategory === 'CAFE' ||
    activeCategory === 'RESTAURANT' ||
    activeCategory === 'SALON' ||
    activeCategory === 'KIRANA' ||
    activeCategory === 'RETAIL' ||
    activeCategory === 'HOTEL' ||
    activeCategory === 'STAY' ||
    activeCategory.includes('CAFE') ||
    activeCategory.includes('COFFEE') ||
    activeCategory.includes('BAKERY') ||
    activeCategory.includes('REST') ||
    activeCategory.includes('DINE') ||
    activeCategory.includes('SALON') ||
    activeCategory.includes('SPA') ||
    activeCategory.includes('PARLOUR') ||
    activeCategory.includes('BEAUTY') ||
    activeCategory.includes('KIRANA') ||
    activeCategory.includes('GROCERY') ||
    activeCategory.includes('SUPERMARKET') ||
    activeCategory.includes('RETAIL') ||
    activeCategory.includes('HOTEL') ||
    activeCategory.includes('STAY') ||
    activeCategory.includes('RESORT') ||
    activeCategory.includes('LODGE');

  if (isCafeTopNavLayout && navbarPosition === 'top') {
    const isFixedPosViewport = pathname === '/pos/terminal' || pathname === '/pos/counter';
    // Table and takeaway billing fill a laptop screen exactly; their columns scroll on their own.
    const fitsScreen = pathname === '/pos/tables' || pathname === '/pos/items' || pathname === '/pos/bill' || pathname === '/restaurant/tables' || pathname === '/cafe/tables' || pathname === '/restaurant/live-orders' || pathname === '/cafe/live-orders' || /^\/(restaurant|cafe)\/stock(\/|$)/.test(pathname);
    return (
      <div
        ref={shellRef}
        className={`cafe-themed-shell font-sans antialiased flex flex-col ${isCafePanel ? 'max-lg:pb-16 ' : ''}${isFixedPosViewport ? 'h-screen max-h-screen overflow-hidden' : 'min-h-screen'
          }${fitsScreen ? ' lg:h-screen lg:overflow-hidden' : ''}`}
        style={{
          backgroundColor: 'var(--cafe-page-bg, #F6F7F8)',
          color: 'var(--cafe-text, #0D0D0D)',
          '--owner-sticky-top': `${topBarHeight}px`,
        }}
      >
        <CafeOwnerTopBar
          activeCategory={activeCategory}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />

        <main
          data-owner-panel-layout={showBusinessBreadcrumbs ? '' : undefined}
          data-owner-content-gutters={showBusinessBreadcrumbs ? (pathname.startsWith('/pos/') || pathname.startsWith('/billing/') ? 'page' : 'shell') : undefined}
          className={`flex-1 flex flex-col min-w-0 min-h-0 ${isFixedPosViewport
              ? 'p-0 overflow-hidden'
              : pathname.startsWith('/pos/') || pathname.startsWith('/billing/')
                ? 'p-0 overflow-y-auto overflow-x-clip'
                : `px-3 sm:px-5 lg:px-6 xl:px-8 py-4 md:py-5 overflow-x-clip ${fitsScreen ? 'lg:py-3' : 'lg:py-6'}`
            }`}
        >
          <div
            className={
              isFixedPosViewport
                ? 'w-full flex-1 min-h-0 flex flex-col overflow-hidden'
                : pathname.startsWith('/pos/') || pathname.startsWith('/billing/')
                  ? `w-full h-full ${fitsScreen ? 'lg:flex lg:flex-col lg:min-h-0' : ''}`
                  : `max-w-[1640px] w-full mx-auto ${fitsScreen ? 'lg:flex lg:min-h-0 lg:flex-1 lg:flex-col' : ''}`
            }
          >
            {showBusinessBreadcrumbs && !pathname.endsWith('/lane-chat') && <BusinessBreadcrumbs category={activeCategory} className={pathname.startsWith('/pos/') || pathname.startsWith('/billing/') ? 'mx-3 mt-4 sm:mx-5 lg:mx-6' : ''} />}
            <Suspense fallback={<div role="status" aria-label="Loading page" className="space-y-3 p-4"><Skeleton className="h-12 w-full rounded-xl" /><Skeleton className="h-64 w-full rounded-2xl" /></div>}>
              <Outlet
                context={{
                  hasOwnerBreadcrumbs: showBusinessBreadcrumbs,
                  onOpenCommand: () => setCommandOpen(true),
                  onOpenNotifications: () => setNotificationsOpen(true),
                }}
              />
            </Suspense>
          </div>
        </main>

        <BusinessIdFooter compact={isFixedPosViewport || fitsScreen} />

        <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} />
        <BusinessNotificationHost scope={notificationScope} panelOpen={notificationsOpen} />
        <NotificationsPanel isOpen={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
        {isCafePanel && <FloatingChatButton className="!bottom-20 lg:hidden" />}
        {typeof window !== 'undefined' && !window.location.search.includes('themePreview=1') && <DevToolbar />}
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className={`min-h-screen ${isCafeTopNavLayout ? 'cafe-themed-shell' : 'bg-canvas text-text-primary'} font-sans antialiased flex ${navbarPosition === 'top' ? 'flex-col' : ''}`}
      style={
        isCafeTopNavLayout
          ? {
            backgroundColor: 'var(--cafe-page-bg, #F6F7F8)',
            color: 'var(--cafe-text, #0D0D0D)',
            '--owner-sticky-top': navbarPosition === 'top' ? `${topBarHeight}px` : '0px',
          }
          : { '--owner-sticky-top': navbarPosition === 'top' ? `${topBarHeight}px` : '0px' }
      }
    >
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Top Navigation Bar (Default) */}
      {navbarPosition === 'top' && (
        <AppTopNav
          onOpenMobile={() => setMobileOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />
      )}

      {/* Auto-Collapsing & Hover-Expanding Sidebar (Desktop when 'side', or mobile drawer when 'top') */}
      <AppSidebar
        mobileOpen={mobileOpen}
        mobileOnly={navbarPosition === 'top'}
        onCloseMobile={() => setMobileOpen(false)}
        isPinned={sidebarPinned}
        onTogglePin={togglePin}
        onOpenCommand={() => setCommandOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      {/* Main Content Area: full-width in top mode, 68px/256px left offset in side mode */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-[padding] duration-300 ease-in-out ${navbarPosition === 'side' ? (sidebarPinned ? 'md:pl-[256px]' : 'md:pl-[68px]') : ''
          }`}
      >
        {/* Mobile Header Bar (Only visible in side mode on small mobile screens; top mode uses AppTopNav) */}
        {navbarPosition === 'side' && (
          <div className="md:hidden h-12 bg-surface border-b border-border px-3 flex items-center justify-between sticky top-0 z-20">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-canvas transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/brand/01-SVG/HeyLane-Business.svg"
              alt="HeyLane Business"
              className="h-5 w-auto object-contain"
            />
            <div className="w-8" />
          </div>
        )}

        {/* Dynamic Page Content */}
        <main
          data-owner-panel-layout={showBusinessBreadcrumbs ? '' : undefined}
          data-owner-content-gutters={showBusinessBreadcrumbs ? (pathname.startsWith('/pos/') || pathname.startsWith('/billing/') ? 'page' : 'shell') : undefined}
          className={`flex-1 flex flex-col min-w-0 ${pathname === '/pos/terminal' || pathname === '/pos/counter'
              ? 'p-0 overflow-hidden h-screen max-h-screen'
              : pathname.startsWith('/pos/') || pathname.startsWith('/billing/')
                ? 'p-0 overflow-y-auto overflow-x-clip flex-1 h-screen'
                : 'px-3 sm:px-5 lg:px-6 xl:px-8 py-4 md:py-6 overflow-x-clip flex-1'
            }`}
        >
          <div
            className={
              pathname === '/pos/terminal' || pathname === '/pos/counter' || pathname.startsWith('/pos/') || pathname.startsWith('/billing/')
                ? 'w-full flex-1 min-h-0 flex flex-col'
                : 'max-w-[1640px] w-full mx-auto flex-1'
            }
          >
          {showBusinessBreadcrumbs && !pathname.endsWith('/lane-chat') && <BusinessBreadcrumbs category={activeCategory} className={pathname.startsWith('/pos/') || pathname.startsWith('/billing/') ? 'mx-4 mt-4 md:mx-6' : ''} />}
          <Outlet
            context={{
              hasOwnerBreadcrumbs: showBusinessBreadcrumbs,
              onOpenCommand: () => setCommandOpen(true),
              onOpenNotifications: () => setNotificationsOpen(true),
            }}
          />
          </div>
        </main>
        <BusinessIdFooter compact={pathname === '/pos/terminal' || pathname === '/pos/counter'} />
      </div>

      {/* Overlays & Toolbars */}
      <CommandPalette
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
      />

      <BusinessNotificationHost scope={notificationScope} panelOpen={notificationsOpen} />
      <NotificationsPanel
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      {isCafePanel && <FloatingChatButton />}
      <DevToolbar />
    </div>
  );
}
