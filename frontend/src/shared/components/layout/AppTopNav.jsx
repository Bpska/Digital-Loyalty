import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useMockSessionStore, ROLES } from '@/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import { getSidebarGroupsForCategory, INDUSTRY_PANELS } from '@/config/sidebarConfig';
import { useNavbarPosition } from '@/shared/hooks/useNavbarPosition';
import {
  Menu,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Building2,
  SlidersHorizontal,
  Search,
  Bell,
  WifiOff,
  Check,
  User,
  MapPin,
  PanelLeft,
} from 'lucide-react';

const DROPDOWN_WIDTH = 264;

function formatGroupTitle(title = '') {
  return String(title).replace(/^\d+\.\s*/, '').trim();
}

export default function AppTopNav({ onOpenMobile, onOpenCommand, onOpenNotifications }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [, setNavbarPosition] = useNavbarPosition();
  const {
    role,
    modules,
    businessCategory: storeCategory,
    getActiveBranch,
    checkAccess,
    hasPermission,
    badges,
    branches,
    activeBranchId,
    setActiveBranch,
    isOnline,
  } = useMockSessionStore();

  const [openGroupId, setOpenGroupId] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ left: 0, top: 0 });
  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const headerRef = useRef(null);
  const stripRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const branchDropdownRef = useRef(null);

  const closeGroup = useCallback(() => setOpenGroupId(null), []);

  // Outside click handling
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) setOpenGroupId(null);
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) setProfileDropdownOpen(false);
      if (branchDropdownRef.current && !branchDropdownRef.current.contains(e.target)) setBranchDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close floating menus on route change, resize or page scroll
  useEffect(() => {
    setOpenGroupId(null);
    setProfileDropdownOpen(false);
    setBranchDropdownOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpenGroupId(null);
    window.addEventListener('resize', closeGroup);
    window.addEventListener('scroll', closeGroup, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', closeGroup);
      window.removeEventListener('scroll', closeGroup, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [closeGroup]);

  const [customVersion, setCustomVersion] = useState(0);
  useEffect(() => {
    const handleCustomChange = () => setCustomVersion((v) => v + 1);
    window.addEventListener('klyro_custom_sections_updated', handleCustomChange);
    window.addEventListener('storage', handleCustomChange);
    return () => {
      window.removeEventListener('klyro_custom_sections_updated', handleCustomChange);
      window.removeEventListener('storage', handleCustomChange);
    };
  }, []);

  const currentRole = ROLES[role] || ROLES.OWNER;
  const activeBranch = getActiveBranch();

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
    storeCategory ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE'
  ).toUpperCase();

  const panelInfo = INDUSTRY_PANELS[activeCategory] || INDUSTRY_PANELS.CAFE;
  const rawSidebarGroups = getSidebarGroupsForCategory(activeCategory, modules);

  const [activeStaffPanel, setActiveStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handlePanelChange = () => {
      try {
        const saved = localStorage.getItem('heylane_active_staff_panel');
        setActiveStaffPanel(saved ? JSON.parse(saved) : null);
      } catch {}
    };
    window.addEventListener('storage', handlePanelChange);
    window.addEventListener('heylane_staff_panel_changed', handlePanelChange);
    return () => {
      window.removeEventListener('storage', handlePanelChange);
      window.removeEventListener('heylane_staff_panel_changed', handlePanelChange);
    };
  }, []);

  const sidebarGroups = React.useMemo(() => {
    if (!activeStaffPanel || !Array.isArray(activeStaffPanel.allowedSections) || activeStaffPanel.allowedSections.length === 0) {
      return rawSidebarGroups;
    }
    const allowed = activeStaffPanel.allowedSections;
    return rawSidebarGroups
      .map((group) => {
        if (group.id === 'hotel-config' || group.id === 'settings') return null;
        const isGroupAllowed = allowed.includes(group.id);
        const filteredItems = (group.items || []).filter((item) => isGroupAllowed || allowed.includes(item.id));
        return filteredItems.length > 0 ? { ...group, items: filteredItems } : null;
      })
      .filter(Boolean);
  }, [rawSidebarGroups, activeStaffPanel, customVersion]);

  const navGroups = sidebarGroups
    .map((group) => ({
      ...group,
      visibleItems: (group.items || []).filter((item) => !item.permission || hasPermission(item.permission)),
    }))
    .filter((group) => group.visibleItems.length > 0);

  const userName = user?.name || user?.business?.name || 'Business Owner';
  const customShop = typeof window !== 'undefined' ? localStorage.getItem('klyro_custom_shop_details') : null;
  const parsedShop = customShop ? (() => { try { return JSON.parse(customShop); } catch { return null; } })() : null;
  const businessName = parsedShop?.shopName || user?.business?.name || activeBranch?.city || 'My Store';
  const userInitials = userName.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'BO';

  const isItemActive = (itemPath) => {
    const [itemBasePath, itemQuery] = itemPath.split('?');
    if (itemQuery) return pathname === itemBasePath && search === `?${itemQuery}`;
    return pathname === itemBasePath || (itemBasePath !== '/dashboard' && pathname.startsWith(itemBasePath + '/'));
  };

  // Scroll affordances for the nav strip
  const updateScrollState = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = stripRef.current;
    if (!el) return undefined;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState, navGroups.length]);

  const scrollStrip = (dir) => {
    stripRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const toggleGroup = (groupId, event) => {
    if (openGroupId === groupId) {
      setOpenGroupId(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const maxLeft = window.innerWidth - DROPDOWN_WIDTH - 8;
    setDropdownPos({ left: Math.max(8, Math.min(rect.left, maxLeft)), top: rect.bottom + 6 });
    setOpenGroupId(groupId);
  };

  const openGroup = navGroups.find((g) => g.id === openGroupId);

  const pillBase =
    'h-8 px-3 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors border';
  const pillIdle = 'text-emerald-50/85 hover:text-white hover:bg-white/10 border-transparent';
  const pillActive = 'bg-white text-[#023323] border-white shadow-sm';

  return (
    <header ref={headerRef} className="sticky top-0 z-40 w-full font-sans shadow-md">
      {/* ── Row 1: Brand · Branch · Utilities ── */}
      <div className="h-14 bg-[#012a1d] text-white border-b border-white/10 px-3 md:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="md:hidden p-2 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 min-w-0 text-left rounded-lg focus:outline-none"
          >
            <div className="h-9 w-9 rounded-xl bg-emerald-900/80 border border-emerald-400/25 flex items-center justify-center p-1.5 shrink-0">
              <img src="/brand/01-SVG/HeyLane-Symbol.svg" alt="HeyLane" className="w-full h-full object-contain" />
            </div>
            <div className="hidden sm:flex flex-col leading-tight min-w-0">
              <span className="text-[15px] font-extrabold tracking-tight text-white">HeyLane</span>
              <span className="text-[11px] text-emerald-300/90 font-medium truncate max-w-[180px]">{businessName}</span>
            </div>
          </button>

          <span className="hidden lg:block h-7 w-px bg-white/15 mx-1" />

          {/* Branch Selector */}
          <div className="relative hidden lg:block" ref={branchDropdownRef}>
            <button
              type="button"
              onClick={() => setBranchDropdownOpen((v) => !v)}
              className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-emerald-50 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate max-w-[140px]">{activeBranch?.name || 'Main Branch'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-emerald-300/80" />
            </button>

            {branchDropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-60 bg-white text-slate-900 rounded-xl border border-slate-200 shadow-2xl py-1.5 z-50">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Branch</div>
                {branches.map((branch) => {
                  const isSelected = branch.id === activeBranchId;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => {
                        setActiveBranch(branch.id);
                        setBranchDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 ${
                        isSelected ? 'font-bold text-emerald-700 bg-emerald-50/70' : 'text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{branch.name}</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span className="hidden sm:inline-flex h-8 items-center gap-1 px-2.5 rounded-lg bg-amber-500/15 text-amber-200 text-[11px] font-bold border border-amber-400/30">
              <WifiOff className="w-3.5 h-3.5" />
              Offline
            </span>
          )}

          <button
            type="button"
            onClick={() => navigate('/lane-map')}
            title="Set your business location on Lane Map"
            className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              pathname === '/lane-map'
                ? 'bg-emerald-500/25 border-emerald-400/50 text-white'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-emerald-50 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden sm:inline">Location</span>
          </button>

          <button
            type="button"
            onClick={onOpenCommand}
            title="Quick Search (Ctrl+K)"
            className="h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-50 hover:text-white transition-colors flex items-center gap-2"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden lg:inline text-xs font-medium">Search</span>
            <kbd className="hidden lg:inline-block text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-emerald-200 font-mono leading-none">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            title="Notifications"
            className="relative h-8 w-8 flex items-center justify-center rounded-lg text-emerald-50 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {badges?.unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-[#012a1d]" />
            )}
          </button>

          {/* Profile */}
          <div className="relative" ref={profileDropdownRef}>
            <button
              type="button"
              onClick={() => setProfileDropdownOpen((v) => !v)}
              className="h-9 flex items-center gap-2 pl-1 pr-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              <div className="w-7 h-7 rounded-md bg-emerald-400 text-[#012a1d] font-black text-[11px] flex items-center justify-center shrink-0">
                {userInitials}
              </div>
              <div className="hidden lg:flex flex-col items-start leading-tight">
                <span className="text-xs font-semibold text-white max-w-[130px] truncate">{userName}</span>
                <span className="text-[10px] text-emerald-300/80">{currentRole.badge}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-emerald-200" />
            </button>

            {profileDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white text-slate-900 rounded-xl border border-slate-200 shadow-2xl py-1.5 z-50">
                <div className="px-3.5 py-2.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900 truncate">{userName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-0.5 truncate">
                    {panelInfo?.label || activeCategory} · {currentRole.badge}
                  </p>
                  {(user?.business?.businessCode || user?.memberships?.[0]?.business?.businessCode) && (
                    <p className="mt-1 inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Business ID: {user?.business?.businessCode || user?.memberships?.[0]?.business?.businessCode}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    navigate('/account/profile');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>My Account</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    navigate('/settings/business');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <span>Business Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    navigate('/lane-map');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>Set Business Location</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    navigate('/settings/modules');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                  <span>Modules & Configuration</span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    setNavbarPosition('side');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2.5"
                >
                  <PanelLeft className="w-4 h-4 text-emerald-600" />
                  <span>Switch to Side Navbar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    logout?.();
                    navigate('/login', { replace: true });
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Row 2: Single-line navigation strip (desktop) ── */}
      <div className="hidden md:block relative bg-[#023323] border-b border-black/20">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollStrip(-1)}
            className="absolute left-0 inset-y-0 z-10 w-9 flex items-center justify-center bg-gradient-to-r from-[#023323] via-[#023323] to-transparent text-emerald-100 hover:text-white"
            aria-label="Scroll navigation left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <nav
          ref={stripRef}
          className="h-11 px-3 md:px-5 flex flex-nowrap items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: 'none' }}
        >
          {navGroups.map((group) => {
            const { visibleItems } = group;
            const groupTitle = formatGroupTitle(group.title || group.label || group.id);
            const GroupIcon = group.icon;
            const groupHasActive = visibleItems.some((item) => isItemActive(item.path));
            const isOpen = openGroupId === group.id;

            if (visibleItems.length === 1) {
              const single = visibleItems[0];
              const SingleIcon = single.icon || GroupIcon;
              const access = checkAccess(single.path);
              return (
                <NavLink
                  key={group.id}
                  to={access.allowed ? single.path : `/states/permission-denied?restrictedPath=${encodeURIComponent(single.path)}`}
                  className={`${pillBase} ${groupHasActive ? pillActive : pillIdle}`}
                >
                  {SingleIcon && <SingleIcon className={`w-4 h-4 shrink-0 ${groupHasActive ? 'text-emerald-700' : 'text-emerald-300'}`} />}
                  <span>{groupTitle}</span>
                </NavLink>
              );
            }

            return (
              <button
                key={group.id}
                type="button"
                onClick={(e) => toggleGroup(group.id, e)}
                aria-expanded={isOpen}
                className={`${pillBase} ${groupHasActive ? pillActive : isOpen ? 'bg-white/15 text-white border-white/20' : pillIdle}`}
              >
                {GroupIcon && <GroupIcon className={`w-4 h-4 shrink-0 ${groupHasActive ? 'text-emerald-700' : 'text-emerald-300'}`} />}
                <span>{groupTitle}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''} ${
                    groupHasActive ? 'text-emerald-700' : 'text-emerald-300/80'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollStrip(1)}
            className="absolute right-0 inset-y-0 z-10 w-9 flex items-center justify-center bg-gradient-to-l from-[#023323] via-[#023323] to-transparent text-emerald-100 hover:text-white"
            aria-label="Scroll navigation right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Floating dropdown (fixed so it is never clipped by the scroll strip) ── */}
      {openGroup && (
        <div
          className="fixed z-50 bg-white text-slate-900 rounded-xl border border-slate-200 shadow-2xl py-1.5"
          style={{ left: dropdownPos.left, top: dropdownPos.top, width: DROPDOWN_WIDTH }}
        >
          <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
            {formatGroupTitle(openGroup.title || openGroup.label || openGroup.id)}
          </div>
          <div className="max-h-[65vh] overflow-y-auto px-1.5 space-y-0.5">
            {openGroup.visibleItems.map((item) => {
              const Icon = item.icon;
              const access = checkAccess(item.path);
              const isLocked = !access.allowed;
              const badgeVal = item.badgeKey ? badges[item.badgeKey] : null;
              const active = isItemActive(item.path);

              return (
                <NavLink
                  key={item.id}
                  to={isLocked ? `/states/permission-denied?restrictedPath=${encodeURIComponent(item.path)}` : item.path}
                  onClick={closeGroup}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : isLocked
                      ? 'text-slate-400 hover:bg-slate-50'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {Icon && <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />}
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {isLocked && <Lock className="w-3 h-3 text-slate-400" />}
                    {!isLocked && badgeVal > 0 && (
                      <span className="px-1.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">{badgeVal}</span>
                    )}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
