import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  LogOut,
  Shield,
  ExternalLink,
  RefreshCw,
  Cpu,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../store/authStore';

export const TopBar = ({ pageTitle = 'Dashboard', isCollapsed }) => {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header
      className={`fixed top-0 right-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-all duration-200 flex items-center justify-between px-6 ${
        isCollapsed ? 'left-20' : 'left-64'
      }`}
    >
      {/* Page Title & Breadcrumb */}
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-heading font-bold text-slate-900 tracking-tight">
          {pageTitle}
        </h1>
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Production Environment
        </div>
        <div className="hidden lg:flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono text-brand-teal-700 bg-brand-teal-50 border border-brand-teal-200/70">
          <Cpu className="w-3 h-3 text-brand-teal-700" />
          <span>MCP: Connected</span>
        </div>
      </div>

      {/* Global Actions */}
      <div className="flex items-center gap-3" ref={dropdownRef}>
        {/* Global Search */}
        <div className="relative hidden md:block w-64 lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Search businesses, users, transactions..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal-700/20 focus:border-brand-teal-700 transition-all"
          />
        </div>

        {/* Reload / Refresh */}
        <button
          onClick={() => window.location.reload()}
          title="Reload system metrics"
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Notifications Icon */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setProfileOpen(false);
            }}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors relative"
            title="System alerts"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-amber-500 rounded-full" />
          </button>

          {/* Quick Notifications Dropdown */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">System Alerts</span>
                <span className="text-[10px] font-mono text-brand-teal-700">3 unread</span>
              </div>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                <div className="p-3 hover:bg-slate-50 text-xs">
                  <p className="font-medium text-slate-800">New Business Registered</p>
                  <p className="text-[11px] text-slate-500">Kalinga Kitchen & Restro onboarded</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">5 minutes ago</span>
                </div>
                <div className="p-3 hover:bg-slate-50 text-xs">
                  <p className="font-medium text-slate-800">High Volume Reward Redemption</p>
                  <p className="text-[11px] text-slate-500">12 redemptions processed in 10 mins</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">22 minutes ago</span>
                </div>
                <div className="p-3 hover:bg-slate-50 text-xs">
                  <p className="font-medium text-slate-800">API Health Metric Normal</p>
                  <p className="text-[11px] text-slate-500">Latency 18ms across all micro-routes</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">1 hour ago</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Separator */}
        <div className="h-6 w-px bg-slate-200" />

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen(!profileOpen);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-teal-700 to-brand-teal-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              {user?.fullName?.charAt(0) || 'S'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-800 leading-tight">
                {user?.fullName || 'Super Administrator'}
              </p>
              <p className="text-[10px] text-slate-400 font-mono">root@heylane.com</p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
                <p className="text-[11px] text-brand-teal-700 font-mono">{user?.role}</p>
              </div>
              <a
                href="#/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <Shield className="w-4 h-4 text-slate-400" />
                Security & Credentials
              </a>
              <button
                onClick={() => {
                  logout();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
