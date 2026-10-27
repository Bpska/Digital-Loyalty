import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import AppSidebar from './AppSidebar';
import AppTopBar from './AppTopBar';
import DevToolbar from './DevToolbar';
import CommandPalette from './CommandPalette';
import NotificationsPanel from './NotificationsPanel';
import { useMockSessionStore } from '@/store/mockSessionStore';

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { pathname } = useLocation();
  const { checkAccess, loadBranches } = useMockSessionStore();

  useEffect(() => {
    loadBranches?.();
  }, [loadBranches]);

  const [sidebarPinned, setSidebarPinned] = useState(() => {
    try {
      return localStorage.getItem('klyro_sidebar_pinned') === 'true';
    } catch {
      return false;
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
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Auto-Collapsing & Hover-Expanding Sidebar */}
      <AppSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        isPinned={sidebarPinned}
        onTogglePin={togglePin}
      />

      {/* Main Content Area: 68px mini icon rail offset by default, 256px when pinned */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-[padding] duration-300 ease-in-out ${
          sidebarPinned ? 'md:pl-[256px]' : 'md:pl-[68px]'
        }`}
      >
        {/* 56px TopBar */}
        <AppTopBar
          onOpenMobile={() => setMobileOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />

        {/* Dynamic Page Content */}
        <main
          className={`flex-1 flex flex-col min-w-0 ${
            pathname.startsWith('/pos/')
              ? 'p-0 overflow-hidden h-[calc(100vh-56px)] max-h-[calc(100vh-56px)]'
              : 'p-4 md:p-6 overflow-x-hidden'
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
