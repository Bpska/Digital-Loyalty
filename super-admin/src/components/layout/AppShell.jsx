import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { TopNavigation } from "./TopNavigation";
import { navigation } from "./navigation";
import { ControlProvider, useControl } from "../../store/controlStore";
function Shell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navigationLayout, setNavigationLayout] = useState(() => {
    try { return localStorage.getItem('heylane_superadmin_navigation') === 'top' ? 'top' : 'side'; }
    catch { return 'side'; }
  });
  const changeNavigationLayout = (layout) => {
    setNavigationLayout(layout);
    setMobileOpen(false);
    try { localStorage.setItem('heylane_superadmin_navigation', layout); }
    catch { /* Keep the choice for this session if browser storage is unavailable. */ }
  };
  const location = useLocation();
  const { error, refresh } = useControl();
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", close);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);
  const title =
    navigation.find((item) => item.path === location.pathname)?.name ||
    "Master panel";
  return (
    <div className={`master-shell ${collapsed ? "sidebar-collapsed" : ""} ${navigationLayout === 'top' ? 'top-navigation-layout' : ''}`}>
      <a className="skip-link" href="#master-content">
        Skip to content
      </a>
      <Sidebar
        isCollapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="master-workspace">
        <div className="master-navigation-header">
          <TopBar
            pageTitle={title}
            onMenu={() => setMobileOpen((open) => !open)}
            mobileOpen={mobileOpen}
            navigationLayout={navigationLayout}
            onNavigationLayoutChange={changeNavigationLayout}
          />
          {navigationLayout === 'top' && <TopNavigation />}
        </div>
        <main id="master-content" className="master-content">
          {error && (
            <div className="master-error" role="status">
              Backend connection needs attention. {error}
              <button onClick={refresh}>Retry connection</button>
            </div>
          )}
          <Outlet />
        </main>
        <footer className="master-footer">
          <span>HeyLane Master Panel</span>
          <span>Platform access is verified by the backend.</span>
          <span>{new Date().getFullYear()} HeyLane</span>
        </footer>
      </div>
    </div>
  );
}
export const AppShell = () => (
  <ControlProvider>
    <Shell />
  </ControlProvider>
);
