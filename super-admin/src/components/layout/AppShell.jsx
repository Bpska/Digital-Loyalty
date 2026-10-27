import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const pageTitleMap = {
  '/dashboard': 'Platform Executive Overview',
  '/businesses': 'Registered Business Directory',
  '/users': 'User & Role Management',
  '/subscriptions': 'Subscription Tiers & Plans',
  '/transactions': 'Payment & Settlement Audit',
  '/loyalty': 'Global Loyalty & Reward Rules',
  '/analytics': 'Platform Growth & Analytics',
  '/notifications': 'Notification Broadcast Center',
  '/audit-logs': 'Immutable Administrator Audit Trail',
  '/settings': 'System Settings & MCP Telemetry',
};

export const AppShell = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  const currentTitle = pageTitleMap[location.pathname] || 'Super Admin Console';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
      {/* Fixed Sidebar */}
      <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />

      {/* Main Layout Area */}
      <div
        className={`flex flex-col min-h-screen transition-all duration-200 ${
          isCollapsed ? 'pl-20' : 'pl-64'
        }`}
      >
        {/* Top Navigation */}
        <TopBar pageTitle={currentTitle} isCollapsed={isCollapsed} />

        {/* Dynamic Route Content */}
        <main className="flex-1 mt-16 p-6 sm:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>

        {/* Global Footer */}
        <footer className="border-t border-slate-200/80 py-4 px-8 text-center text-xs text-slate-400 bg-white">
          <div className="flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto gap-2">
            <p>© {new Date().getFullYear()} HeyLane Super Admin Engine • Proprietary Enterprise Architecture</p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500">
              <span>Security Tier: <strong>LEVEL-4</strong></span>
              <span>•</span>
              <span>API Gateway: <strong>Connected (:4000)</strong></span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
