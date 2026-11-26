import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import AppTopNav from './AppTopNav';
import DevToolbar from './DevToolbar';
import CommandPalette from './CommandPalette';
import NotificationsPanel from './NotificationsPanel';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import { useNavbarPosition } from '@/shared/hooks/useNavbarPosition';
import { useNavigate } from 'react-router-dom';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { Menu } from 'lucide-react';

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [navbarPosition] = useNavbarPosition();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { checkAccess, loadBranches, businessCategory, setBusinessCategory, setRole } = useMockSessionStore();
  const { user, fetchCurrentUser } = useAuthStore();

  useEffect(() => {
    loadBranches?.();
    fetchCurrentUser?.();
  }, [loadBranches, fetchCurrentUser]);

  useEffect(() => {
    if (user?.membershipRole) setRole(user.membershipRole);
  }, [user?.membershipRole, setRole]);

  // Determine active category directly from user profile, store or storage
  const isHotelPath = pathname.startsWith('/hotel') || pathname.startsWith('/reports/hotel');
  const isRestaurantPath = pathname.startsWith('/restaurant');
  const isCafePath = pathname.startsWith('/cafe');
  const isKiranaPath = pathname.startsWith('/kirana');
  const isSalonPath = pathname.startsWith('/salon');
  const activeCategory = (
    (isRestaurantPath ? 'RESTAURANT' : null) ||
    (isCafePath ? 'CAFE' : null) ||
    (isSalonPath ? 'SALON' : null) ||
    (isKiranaPath ? 'KIRANA' : null) ||
    (isHotelPath ? 'HOTEL' : null) ||
    user?.businessCategory ||
    user?.business?.category ||
    user?.memberships?.[0]?.business?.category ||
    businessCategory ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE'
  ).toUpperCase();

  // Keep mock session store in sync
  useEffect(() => {
    if (activeCategory && businessCategory !== activeCategory) {
      setBusinessCategory(activeCategory);
    }
  }, [activeCategory, businessCategory, setBusinessCategory]);

  // Active staff panel simulation listener
  const [activeStaffPanel, setActiveStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('heylane_active_staff_panel');
        setActiveStaffPanel(saved ? JSON.parse(saved) : null);
      } catch {}
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('heylane_staff_panel_changed', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('heylane_staff_panel_changed', handleSync);
    };
  }, []);

  // Dedicated route redirection for business owners and staff
  useEffect(() => {
    // If staff panel is active, restrict navigation strictly to their assigned sections
    if (activeStaffPanel) {
      const isBlockedRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business' ||
        pathname === '/hotel' ||
        pathname === '/hotel/staff' ||
        pathname === '/hotel/staff/manage' ||
        pathname === '/settings/staff' ||
        pathname.startsWith('/settings/') ||
        (pathname === '/hotel/dashboard' && !activeStaffPanel.allowedSections?.includes('hotel-dashboard'));

      if (isBlockedRoute) {
        const target = getStaffPrimaryRoute(activeStaffPanel, '/pos/counter');
        navigate(target, { replace: true });
      }
      return;
    }

    if (activeCategory === 'HOTEL' || activeCategory.includes('HOTEL') || activeCategory.includes('RESORT') || activeCategory.includes('LODGE')) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/hotel/dashboard', { replace: true });
      }
    } else if (activeCategory === 'RESTAURANT' || activeCategory.includes('REST') || activeCategory.includes('DINE')) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
        navigate('/restaurant/dashboard', { replace: true });
      }
    } else if (activeCategory === 'CAFE' || activeCategory.includes('CAFE') || activeCategory.includes('COFFEE') || activeCategory.includes('BAKERY')) {
      const isGenericRoute =
        pathname === '/dashboard' ||
        pathname === '/dashboard/business';
      if (isGenericRoute) {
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
      } catch {}
      return next;
    });
  };

  const access = checkAccess(pathname);

  // If path is forbidden for active role or disabled module, navigate to permission-denied
  if (!access.allowed && pathname !== '/states/permission-denied') {
    return (
      <Navigate
        to={`/states/permission-denied?restrictedPath=${encodeURIComponent(pathname)}`}
        replace
      />
    );
  }

  return (
    <div className={`min-h-screen bg-canvas text-text-primary font-sans antialiased flex ${navbarPosition === 'top' ? 'flex-col' : ''}`}>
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
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-[padding] duration-300 ease-in-out ${
          navbarPosition === 'side' ? (sidebarPinned ? 'md:pl-[256px]' : 'md:pl-[68px]') : ''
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
          className={`flex-1 flex flex-col min-w-0 ${
            pathname === '/pos/terminal' || pathname === '/pos/counter'
              ? 'p-0 overflow-hidden h-screen max-h-screen'
              : pathname.startsWith('/pos/') || pathname.startsWith('/billing/')
              ? 'p-0 overflow-y-auto overflow-x-hidden flex-1 h-screen'
              : 'p-4 md:p-6 overflow-y-auto overflow-x-hidden flex-1'
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Overlays & Toolbars */}
      <CommandPalette
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
      />

      <NotificationsPanel
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      <DevToolbar />
    </div>
  );
}
