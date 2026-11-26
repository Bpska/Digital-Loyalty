import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Receipt,
  Gift,
  BarChart3,
  Bell,
  ScrollText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Server
} from 'lucide-react';
import { useAuth } from '../../store/authStore';

const navigationItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Businesses', path: '/businesses', icon: Building2 },
  { name: 'Users & Roles', path: '/users', icon: Users },
  { name: 'Subscriptions', path: '/subscriptions', icon: CreditCard },
  { name: 'Transactions', path: '/transactions', icon: Receipt },
  { name: 'Loyalty & Rewards', path: '/loyalty', icon: Gift },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Notifications', path: '/notifications', icon: Bell },
  { name: 'Audit Logs', path: '/audit-logs', icon: ScrollText },
  { name: 'Switch Moderation', path: '/switch-moderation', icon: Sparkles },
  { name: 'System Settings', path: '/settings', icon: Settings },
];

export const Sidebar = ({ isCollapsed, onToggle }) => {
  const { user } = useAuth();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-slate-900 border-r border-slate-800 text-slate-300 transition-all duration-200 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800/80">
        {!isCollapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-teal-700 via-brand-teal-600 to-brand-teal-500 flex items-center justify-center shadow-lg shadow-brand-teal-700/30">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-heading font-bold text-white tracking-tight flex items-center gap-1.5">
                <span>HeyLane</span>
                <span className="text-[10px] font-semibold bg-brand-teal-700/60 text-brand-teal-200 px-1.5 py-0.5 rounded border border-brand-teal-500/40">
                  ROOT
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Super Admin Console</p>
            </div>
          </div>
        ) : (
          <div className="mx-auto w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-teal-700 to-brand-teal-500 flex items-center justify-center shadow-md">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
        )}

        <button
          onClick={onToggle}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ${
            isCollapsed ? 'hidden' : 'block'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {!isCollapsed ? 'Platform Modules' : '•'}
        </div>

        {navigationItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={isCollapsed ? item.name : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-xs transition-all ${
                  isActive
                    ? 'bg-brand-teal-700 text-white shadow-md shadow-brand-teal-700/25 font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                } ${isCollapsed ? 'justify-center px-2' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 transition-colors shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / System Status */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-900/50">
        {!isCollapsed ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Backend v1.4
              </span>
              <span className="font-mono text-[10px] text-slate-400">Port 4000</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/60 border border-slate-700/50">
              <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs text-brand-teal-400">
                {user?.fullName?.charAt(0) || 'A'}
              </div>
              <div className="truncate text-left flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[10px] text-brand-teal-300 font-mono truncate">{user?.role}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={onToggle}
              title="Expand sidebar"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div
              className="w-2.5 h-2.5 rounded-full bg-emerald-500"
              title="Backend Healthy"
            />
          </div>
        )}
      </div>
    </aside>
  );
};
