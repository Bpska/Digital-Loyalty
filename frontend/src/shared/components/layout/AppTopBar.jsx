import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMockSessionStore, ROLES } from '@/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import {
  MapPin,
  Sparkles,
  Menu,
  Search,
  Bell,
  Plus,
  WifiOff,
  Building2,
  ChevronDown,
  Check,
  ShieldCheck,
  LogOut,
  User,
  ExternalLink,
  SlidersHorizontal
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { INDUSTRY_PANELS } from '@/config/sidebarConfig';

export default function AppTopBar({ onOpenMobile, onOpenCommand, onOpenNotifications, unreadCount = 3 }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const {
    role,
    isOnline,
    activeBranchId,
    setActiveBranch,
    branches,
    getActiveBranch,
    setDevBarOpen,
    badges,
    businessCategory
  } = useMockSessionStore();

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
  const activeIndustry = INDUSTRY_PANELS[activeCategory?.toUpperCase?.()] || INDUSTRY_PANELS.CAFE;

  const liveUnreadCount = badges?.unreadNotifications ?? unreadCount;

  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const activeBranch = getActiveBranch();
  const currentRole = ROLES[role] || ROLES.OWNER;

  // Real authenticated user details with safe fallbacks
  const userName = user?.name || user?.business?.name || 'Business Owner';
  const userEmail = user?.email || (user?.phone ? user.phone : 'owner@heylane.com');
  const userInitials = userName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'BO';

  // Derive breadcrumbs from path
  const pathParts = pathname.split('/').filter(Boolean);
  const customTitles = {
    '/pos/counter': 'Counter Billing',
    '/pos/terminal': 'Fast POS Terminal',
    '/pos/pharmacy': 'Pharmacy Billing',
    '/pos/clinic': 'Clinic Billing',
    '/billing/invoices': 'Tax & Invoices Ledger'
  };
  const pageTitle = customTitles[pathname] || (pathParts.length > 0
    ? pathParts[pathParts.length - 1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Dashboard');
  const categoryName = pathParts[0] === 'pos' || pathParts[0] === 'billing' ? 'POS & Billing' : pathParts[0];

  return (
    <header className="h-14 bg-surface border-b border-border px-4 flex items-center justify-between sticky top-0 z-30 font-sans shadow-xs">
      {/* Left side: Hamburger, Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobile}
          className="md:hidden p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-canvas transition-colors"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb path */}
        <div className="flex items-center gap-1.5 text-xs text-text-secondary min-w-0">
          <span className="font-semibold text-text-primary text-sm truncate">
            {pageTitle}
          </span>
          {pathParts.length > 1 && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-text-secondary">
              <span className="text-border">/</span>
              <span>{categoryName}</span>
            </span>
          )}
        </div>

        {/* Offline indicator banner */}
        {!isOnline && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold animate-pulse">
            <WifiOff className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">Offline Mode — Bills Queued (3)</span>
            <span className="sm:hidden">Offline</span>
          </div>
        )}
      </div>

      {/* Right side controls: Search shortcut, Branch switcher, Notifications, Profile */}
      <div className="flex items-center gap-2">
        {/* Command palette search button */}
        <button
          onClick={onOpenCommand}
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas hover:bg-surface border border-border text-text-secondary text-xs transition-colors focus-visible:ring-2 ring-primary"
          title="Search screens and actions (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-text-secondary" />
          <span className="text-text-secondary">Quick jump...</span>
          <KeyHint combo="Ctrl K" />
        </button>

        {/* Promoted TopBar Discovery Actions: Lane Map & Lane Vibe */}
        <button
          onClick={() => navigate('/lane-map')}
<<<<<<< HEAD
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-container hover:bg-primary-container/80 border border-primary/20 text-on-primary-container text-xs font-bold transition-all shadow-xs"
=======
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition-all shadow-xs"
>>>>>>> ddc8198a566f69b1f44a9d0ed237bc3b7108ec19
          title="Open Lane Map (Registered Businesses & GMB Map)"
        >
          <MapPin className="w-3.5 h-3.5 text-primary" />
          <span>Lane Map</span>
        </button>

        <button
          onClick={() => navigate('/lane-vibe')}
<<<<<<< HEAD
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-container/40 hover:bg-primary-container/70 border border-primary/20 text-on-primary-container text-xs font-bold transition-all shadow-xs"
          title="Open Lane Vibe (Guest Reviews & Vibe Pulse)"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
=======
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold transition-all shadow-xs"
          title="Open Lane Vibe (Guest Reviews & Vibe Pulse)"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
>>>>>>> ddc8198a566f69b1f44a9d0ed237bc3b7108ec19
          <span>Lane Vibe™</span>
        </button>

        {/* New Bill Button */}
        {activeCategory === 'HOTEL' ? (
          <button
            onClick={() => navigate('/hotel/front-desk/today')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-all hover:scale-[1.02] focus-visible:ring-2 ring-primary ring-offset-2"
            title="Create walk-in reservation or check-in"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">New Reservation</span>
            <KeyHint combo="Alt N" />
          </button>
        ) : (
          <button
            onClick={() => navigate('/pos/terminal')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-xs transition-all hover:scale-[1.02] focus-visible:ring-2 ring-primary ring-offset-2"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">New Bill</span>
            <KeyHint combo="F2" />
          </button>
        )}

        {/* Industry Panel Badge */}
        {activeCategory === 'HOTEL' ? (
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary-container border border-primary/20 text-on-primary-container text-xs font-bold shadow-xs">
            {activeIndustry?.icon ? (
              React.createElement(activeIndustry.icon, { className: 'w-3.5 h-3.5 text-primary shrink-0' })
            ) : (
              <span className="text-xs">🏨</span>
            )}
            <span>Hotel PMS Suite</span>
          </div>
        ) : (
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary-container border border-primary/20 text-on-primary-container text-xs font-bold shadow-xs">
            {activeIndustry?.icon ? (
              React.createElement(activeIndustry.icon, { className: 'w-3.5 h-3.5 text-primary shrink-0' })
            ) : (
              <span className="text-xs">🛒</span>
            )}
            <span>{activeIndustry?.label || 'Business Panel'}</span>
          </div>
        )}

        {/* Branch Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setBranchDropdownOpen(!branchDropdownOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-border hover:border-text-secondary/40 bg-surface text-xs font-medium text-text-primary transition-colors focus-visible:ring-2 ring-primary"
          >
            <Building2 className="w-3.5 h-3.5 text-primary" />
            <span className="hidden lg:inline truncate max-w-[140px]">{activeBranch?.name || 'No branch configured'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-text-secondary" />
          </button>

          {branchDropdownOpen && (
            <div className="absolute right-0 mt-1 w-64 rounded-xl bg-surface shadow-xl border border-border py-1 z-50 text-xs">
              <div className="px-3 py-1.5 text-[10px] font-bold text-text-secondary uppercase tracking-wider border-b border-border">
                Switch Outlet / Branch
              </div>
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setActiveBranch(b.id);
                    setBranchDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-canvas transition-colors ${b.id === activeBranchId ? 'bg-primary-container text-on-primary-container font-semibold' : 'text-text-primary'
                    }`}
                >
                  <div className="truncate">
                    <div className="truncate">{b.name}</div>
                    <div className="text-[10px] text-text-secondary">{b.type}</div>
                  </div>
                  {b.id === activeBranchId && <Check className="w-3.5 h-3.5 text-primary shrink-0 ml-2" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-canvas transition-colors"
          aria-label="Open notifications"
        >
          <Bell className="w-4 h-4" />
          {liveUnreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-danger"></span>
            </span>
          )}
        </button>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-canvas transition-colors"
          >
            <div className="h-7 w-7 rounded-full bg-primary text-white font-bold text-xs flex items-center justify-center shadow-xs">
              {userInitials}
            </div>
            <ChevronDown className="w-3 h-3 text-text-secondary" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-1 w-56 rounded-xl bg-surface shadow-xl border border-border py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-2 border-b border-border">
                <div className="font-semibold text-text-primary truncate">{userName}</div>
                <div className="text-[10px] text-text-secondary font-mono truncate">{userEmail}</div>
                <div className="mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary-container text-on-primary-container border border-primary/20">
                  {user?.business?.name || currentRole.badge}
                </div>
              </div>

              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  navigate('/account/profile');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-text-primary hover:bg-primary-container/60 hover:text-primary transition-colors text-left"
              >
                <User className="w-3.5 h-3.5 text-text-secondary" />
                <span>My Profile & Security</span>
              </button>

              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  navigate('/settings/modules');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-text-primary hover:bg-primary-container/60 hover:text-primary transition-colors text-left"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-text-secondary" />
                <span>Business Modules</span>
              </button>

              <div className="border-t border-border my-1"></div>

              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-danger hover:bg-danger/10 transition-colors text-left"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
