import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useMockSessionStore, ROLES } from '@/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import { getSidebarGroupsForCategory, INDUSTRY_PANELS, SIDEBAR_GROUPS, getStaffPrimaryRoute } from '@/config/sidebarConfig';
import {
  ChevronDown,
  ChevronRight,
  Lock,
  LogOut,
  Shield,
  Building2,
  SlidersHorizontal,
  Pin,
  PinOff,
  Search,
  Bell,
  Plus,
  WifiOff,
  Check,
  User,
  MapPin,
  Sparkles,
  PanelTop
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { setStoredNavbarPosition } from '@/shared/hooks/useNavbarPosition';

export default function AppSidebar({
  mobileOpen,
  mobileOnly = false,
  onCloseMobile,
  isPinned = false,
  onTogglePin,
  onOpenCommand,
  onOpenNotifications
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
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
    isOnline
  } = useMockSessionStore();

  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  const [isHovered, setIsHovered] = useState(false);
  const isExpanded = mobileOpen || isPinned || isHovered;

  // Real-time synchronization for Custom Workspace sections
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

  // Determine active business category (CAFE, RESTAURANT, HOTEL, PHARMACY, KIRANA)
  const userRealCategory = (
    user?.businessCategory ||
    user?.business?.category ||
    user?.memberships?.[0]?.business?.category ||
    ''
  ).toUpperCase();
  const isUserCafe = userRealCategory.includes('CAFE') || userRealCategory.includes('COFFEE') || userRealCategory.includes('BAKERY');
  const isHotelPath = pathname.startsWith('/hotel') || pathname.startsWith('/reports/hotel');
  const isRestaurantPath = pathname.startsWith('/restaurant');
  const isCafePath = pathname.startsWith('/cafe');
  const isKiranaPath = pathname.startsWith('/kirana');
  const isSalonPath = pathname.startsWith('/salon');
  const activeCategory = (
    (isCafePath ? 'CAFE' : null) ||
    (isRestaurantPath ? (isUserCafe ? 'CAFE' : 'RESTAURANT') : null) ||
    (isSalonPath ? 'SALON' : null) ||
    (isKiranaPath ? 'KIRANA' : null) ||
    (isHotelPath ? 'HOTEL' : null) ||
    userRealCategory ||
    storeCategory ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE'
  ).toUpperCase();

  const panelInfo = INDUSTRY_PANELS[activeCategory] || INDUSTRY_PANELS.CAFE;
  const rawSidebarGroups = getSidebarGroupsForCategory(activeCategory, modules);

  // Active Staff Panel listener (Filters sidebar when logged in as cashier, kitchen chef, etc.)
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

  // Filter sidebar groups based on active staff panel allowed sections!
  // Shows ONLY the exact sections explicitly assigned to this staff member
  const sidebarGroups = React.useMemo(() => {
    if (!activeStaffPanel || !Array.isArray(activeStaffPanel.allowedSections) || activeStaffPanel.allowedSections.length === 0) {
      return rawSidebarGroups;
    }
    const allowed = activeStaffPanel.allowedSections;
    return rawSidebarGroups
      .map((group) => {
        // Staff members NEVER have access to Staff & Role Management or system configuration
        if (group.id === 'hotel-config' || group.id === 'settings') {
          return null;
        }

        // ONLY keep items whose exact ID or group ID is explicitly granted to this staff member
        const isGroupAllowed = allowed.includes(group.id);
        const filteredItems = (group.items || []).filter(
          (item) => isGroupAllowed || allowed.includes(item.id)
        );
        if (filteredItems.length > 0) {
          return { ...group, items: filteredItems };
        }
        return null;
      })
      .filter(Boolean);
  }, [rawSidebarGroups, activeStaffPanel]);

  // Dynamic user & business details
  const userName = user?.name || user?.business?.name || 'Business Owner';
  const customShop = typeof window !== 'undefined' ? localStorage.getItem('klyro_custom_shop_details') : null;
  const parsedShop = customShop ? (() => { try { return JSON.parse(customShop); } catch (_) { return null; } })() : null;
  const businessName = parsedShop?.shopName || user?.business?.name || activeBranch?.city || 'My Store';
  const userInitials = userName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'BO';

  // Collapsible nav groups default state - all 5 sections open for Cafe
  const [openSections, setOpenSections] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_sidebar_sections');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          'cafe-overview': true,
          'restaurant-overview': true,
          inventory: true,
          billing: true,
          loyalty: true,
          dining: true,
          settings: true,
          restaurant: true,
          ...parsed
        };
      }
    } catch {}
    return {
      'cafe-overview': true,
      'restaurant-overview': true,
      inventory: true,
      billing: true,
      loyalty: true,
      dining: true,
      settings: true,
      restaurant: true,
    };
  });

  // Always auto-expand the section containing the current active route
  useEffect(() => {
    sidebarGroups.forEach((group) => {
      const hasActive = group.items.some(
        (item) =>
          pathname === item.path ||
          (item.path !== '/dashboard' && pathname.startsWith(item.path + '/'))
      );
      if (hasActive) {
        setOpenSections((prev) => {
          if (prev[group.id] === true) return prev;
          const updated = { ...prev, [group.id]: true };
          try {
            localStorage.setItem(
              'klyro_sidebar_sections',
              JSON.stringify(updated)
            );
          } catch {}
          return updated;
        });
      }
    });
  }, [pathname, sidebarGroups]);

  const toggleSection = (key) => {
    setOpenSections((prev) => {
      const current = prev[key] !== false;
      const updated = { ...prev, [key]: !current };
      try {
        localStorage.setItem(
          'klyro_sidebar_sections',
          JSON.stringify(updated)
        );
      } catch {}
      return updated;
    });
  };

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`fixed inset-y-0 left-0 bg-gradient-to-b from-[#01261a] via-[#023323] to-[#011c13] text-white flex flex-col border-r border-[#034d35]/70 font-sans transition-[width,transform] duration-250 ease-in-out shadow-2xl shadow-emerald-950/40 ${
        mobileOnly ? 'md:hidden ' : ''
      }${
        mobileOpen
          ? 'translate-x-0 w-[256px] z-50 shadow-2xl'
          : '-translate-x-full md:translate-x-0'
      } ${
        isExpanded
          ? 'md:w-[256px] z-50 md:shadow-xl md:shadow-emerald-950/50'
          : 'md:w-[68px] z-40'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-14 border-b border-[#034d35]/80 shrink-0 bg-[#012015]/90 backdrop-blur-sm flex items-center transition-all duration-200 ${
          isExpanded ? 'px-3 justify-between' : 'px-0 justify-center'
        }`}
      >
        <div
          className={`flex items-center min-w-0 group cursor-pointer ${
            isExpanded ? 'gap-2.5' : 'justify-center'
          }`}
          onClick={() => {
            if (activeStaffPanel) {
              const target = getStaffPrimaryRoute(activeStaffPanel, '/pos/counter');
              navigate(target);
            } else if (activeCategory === 'CAFE' || activeCategory === 'RESTAURANT') {
              navigate('/restaurant/dashboard');
            } else {
              navigate('/dashboard');
            }
          }}
          title={activeStaffPanel ? `${activeStaffPanel.panelName} (${activeStaffPanel.staffName})` : "HeyLane Business Dashboard"}
        >
          <div className="h-9 w-9 rounded-xl bg-white border border-emerald-500/40 p-1 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm">
            <img
              src="/brand/01-SVG/HeyLane-Symbol.svg"
              alt="HeyLane"
              className="w-full h-full object-contain"
            />
          </div>
          {isExpanded && (
            <div className="truncate animate-in fade-in duration-200 flex flex-col justify-center">
              <img
                src="/brand/01-SVG/HeyLane-Business-Reverse.svg"
                alt="HeyLane Business"
                className="h-6 w-auto object-contain object-left"
              />
              <p className="text-[10px] text-emerald-300 truncate mt-0.5 font-medium">
                {activeBranch?.name || 'No branch configured'}
              </p>
            </div>
          )}
        </div>

        {isExpanded && onTogglePin && (
          <button
            type="button"
            onClick={onTogglePin}
            title={
              isPinned
                ? 'Auto-hide sidebar (expand on mouse hover)'
                : 'Pin sidebar expanded'
            }
            className={`p-1.5 rounded-lg transition-colors duration-150 animate-in fade-in duration-200 ${
              isPinned
                ? 'text-emerald-300 bg-emerald-800/80 hover:bg-emerald-800'
                : 'text-emerald-300/80 hover:text-white hover:bg-emerald-800/40'
            }`}
          >
            {isPinned ? (
              <Pin className="w-3.5 h-3.5 rotate-45" />
            ) : (
              <PinOff className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Search & Notification Bar at Top */}
      <div className="px-3 pt-3 pb-2.5 border-b border-[#034d35]/80 bg-[#011d14]/40">
        {isExpanded ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenCommand}
              className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#01170f]/90 hover:bg-[#022c1d] border border-emerald-800/70 hover:border-emerald-600/70 text-emerald-300 hover:text-emerald-100 text-xs transition-all shadow-inner"
              title="Search screens and actions (Ctrl+K)"
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate text-emerald-300/90">Quick jump...</span>
              </div>
              <KeyHint combo="Ctrl K" />
            </button>

            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-xl bg-[#01170f]/90 hover:bg-[#022c1d] border border-emerald-800/70 hover:border-emerald-600/70 text-emerald-300 hover:text-white transition-all shrink-0 shadow-inner"
              title="Notifications & Alerts"
            >
              <Bell className="w-4 h-4" />
              {badges?.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-1 ring-[#01170f]" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 items-center">
            <button
              onClick={onOpenCommand}
              className="p-2 rounded-xl text-emerald-300 hover:text-white hover:bg-emerald-800/40 transition-colors"
              title="Search (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-xl text-emerald-300 hover:text-white hover:bg-emerald-800/40 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {badges?.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-1 ring-[#01170f]" />
              )}
            </button>
          </div>
        )}

        {/* Offline Alert if disconnected */}
        {!isOnline && (
          <div className={`mt-2 rounded-lg bg-amber-950/80 border border-amber-600/60 text-amber-300 text-[10px] font-semibold flex items-center gap-1.5 ${
            isExpanded ? 'px-2 py-1' : 'p-1.5 justify-center'
          }`}>
            <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            {isExpanded && <span className="truncate">Offline Mode</span>}
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1 scrollbar-thin">
        {sidebarGroups.map((group) => {
          if (group.module && !modules[group.module]) return null;

          const visibleItems = group.items.filter((item) => {
            if (item.module && !modules[item.module]) return false;
            return true;
          });

          if (visibleItems.length === 0) return null;

          const isOpen = openSections[group.id] !== false;

          return (
            <div key={group.id} className="space-y-1">
              {isExpanded ? (
                (() => {
                  const hasActiveChild = visibleItems.some((item) => {
                    if (item.path.includes('?')) {
                      const [basePath, itemQuery] = item.path.split('?');
                      const currentTab = new URLSearchParams(search).get('tab');
                      const itemTab = new URLSearchParams(itemQuery).get('tab');
                      if (pathname === basePath) {
                        return currentTab ? currentTab === itemTab : itemTab === 'rooms';
                      }
                      return false;
                    }
                    return (
                      pathname === item.path ||
                      (item.path !== '/dashboard' &&
                        item.path !== '/customers' &&
                        pathname.startsWith(item.path + '/')) ||
                      (item.path === '/customers' &&
                        pathname.startsWith('/customers/') &&
                        !pathname.startsWith('/customers/loyalty'))
                    );
                  });

                  return (
                    <button
                      type="button"
                      onClick={() => toggleSection(group.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 group/hdr ${
                        hasActiveChild
                          ? 'bg-gradient-to-r from-emerald-800/80 via-emerald-800/50 to-transparent text-emerald-100 border-l-3 border-emerald-400 font-extrabold shadow-2xs'
                          : 'text-emerald-200/80 hover:text-white hover:bg-emerald-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {group.icon &&
                          React.createElement(group.icon, {
                            className: `w-4 h-4 shrink-0 transition-colors duration-200 ${
                              hasActiveChild
                                ? 'text-emerald-300'
                                : 'text-emerald-400/90 group-hover/hdr:text-emerald-200'
                            }`,
                          })}
                        <span className="truncate">
                          {group.title}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                          hasActiveChild
                            ? 'text-emerald-300'
                            : 'text-emerald-400/80 group-hover/hdr:text-emerald-200'
                        } ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                      />
                    </button>
                  );
                })()
              ) : (
                <div
                  className="h-px bg-emerald-800/60 my-2 mx-1"
                  title={group.title}
                />
              )}

              {(isOpen || !isExpanded) && (
                <div className={`space-y-0.5 ${isExpanded ? 'ml-3 pl-2.5 border-l border-emerald-800/60 my-1' : ''}`}>
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const access = checkAccess(item.path);
                    const isAllowed =
                      access.allowed && hasPermission(item.permission);
                    let isActive = false;
                    if (item.path.includes('?')) {
                      const [basePath, itemQuery] = item.path.split('?');
                      const currentTab = new URLSearchParams(search).get('tab');
                      const itemTab = new URLSearchParams(itemQuery).get('tab');
                      if (pathname === basePath) {
                        isActive = currentTab ? currentTab === itemTab : itemTab === 'rooms';
                      }
                    } else {
                      isActive =
                        pathname === item.path ||
                        (item.path !== '/dashboard' &&
                          item.path !== '/customers' &&
                          pathname.startsWith(item.path + '/')) ||
                        (item.path === '/customers' &&
                          pathname.startsWith('/customers/') &&
                          !pathname.startsWith('/customers/loyalty'));
                    }

                    const badgeValue = item.badgeKey
                      ? badges[item.badgeKey]
                      : null;

                    return (
                      <NavLink
                        key={item.path}
                        to={
                          isAllowed
                            ? item.path
                            : `/states/permission-denied?restrictedPath=${encodeURIComponent(
                                item.path
                              )}`
                        }
                        onClick={() => {
                          if (mobileOpen && onCloseMobile) onCloseMobile();
                        }}
                        title={!isExpanded ? item.label : undefined}
                        className={`relative flex items-center rounded-xl text-xs transition-all duration-200 ease-out group ${
                          isExpanded
                            ? 'justify-between px-2.5 py-1.5'
                            : 'justify-center py-2 px-0'
                        } ${
                          isActive
                            ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-extrabold shadow-sm shadow-emerald-950/40 ring-1 ring-emerald-400/40'
                            : !isAllowed
                            ? 'text-emerald-300/30 hover:text-emerald-300/60 font-normal'
                            : 'text-emerald-100/80 hover:bg-emerald-800/40 hover:text-white font-medium'
                        }`}
                      >
                        {/* Sub-item Indicator / Pill */}
                        <span
                          className={`absolute -left-[11px] top-1/2 -translate-y-1/2 rounded-full transition-all duration-200 ease-out ${
                            !isExpanded
                              ? 'hidden'
                              : isActive
                              ? 'w-2 h-2 bg-emerald-300 ring-2 ring-emerald-400/60 shadow-xs'
                              : 'w-1 h-1 bg-emerald-700/60 group-hover:bg-emerald-400/80'
                          }`}
                        />

                        {/* Icon & Label */}
                        <div
                          className={`flex items-center min-w-0 ${
                            isExpanded
                              ? 'gap-2 truncate transition-transform duration-200 ease-out group-hover:translate-x-0.5'
                              : 'justify-center'
                          }`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 transition-all duration-200 ${
                              isActive
                                ? 'text-white'
                                : !isAllowed
                                ? 'text-emerald-300/30'
                                : 'text-emerald-400/90 group-hover:text-emerald-200 group-hover:scale-105'
                            }`}
                          />
                          {isExpanded && (
                            <span
                              className={`truncate transition-colors duration-200 text-[11.5px] ${
                                isActive
                                  ? 'text-white font-extrabold'
                                  : 'text-emerald-100/80 group-hover:text-white'
                              }`}
                            >
                              {item.label}
                            </span>
                          )}
                        </div>

                        {/* Collapsed dot badge */}
                        {!isExpanded &&
                          badgeValue !== null &&
                          badgeValue !== undefined &&
                          badgeValue > 0 && (
                            <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-danger ring-2 ring-surface" />
                          )}

                        {/* Expanded details (badges, lock, arrow) */}
                        {isExpanded && (
                          <div className="flex items-center gap-1.5 shrink-0 ml-1 animate-in fade-in duration-150">
                            {badgeValue !== null &&
                              badgeValue !== undefined &&
                              badgeValue > 0 && (
                                <span
                                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold transition-transform duration-200 group-hover:scale-105 ${
                                    isActive
                                      ? 'bg-white/20 text-white border border-white/30'
                                      : item.badgeVariant === 'danger' ||
                                        item.badgeVariant === 'rose'
                                      ? 'bg-rose-950 text-rose-300 border border-rose-700/50'
                                      : item.badgeVariant === 'amber'
                                      ? 'bg-amber-950 text-amber-300 border border-amber-700/50'
                                      : 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                                  }`}
                                >
                                  {badgeValue}
                                </span>
                              )}

                            {!isAllowed && (
                              <Lock className="w-3 h-3 text-emerald-400/40 shrink-0" />
                            )}

                            {isAllowed && !isActive && (
                              <ChevronRight className="w-3.5 h-3.5 text-emerald-400/60 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-emerald-200 transition-all duration-200 shrink-0" />
                            )}
                          </div>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer User Profile & Switcher */}
      <div
        ref={profileDropdownRef}
        className={`p-2.5 border-t border-[#034d35]/80 bg-[#011a11] shrink-0 transition-all duration-200 relative ${
          isExpanded ? 'px-3' : 'px-0 flex justify-center'
        }`}
      >
        {/* Profile Popover Menu */}
        {profileDropdownOpen && isExpanded && (
          <div className="absolute bottom-full left-2 right-2 mb-2 rounded-2xl bg-[#023120] shadow-2xl border border-emerald-700/80 py-1.5 z-50 text-xs animate-in fade-in duration-100 text-emerald-100">
            <div className="px-3 py-2 border-b border-emerald-800/80">
              <div className="font-bold text-white truncate">{userName}</div>
              <div className="text-[10px] text-emerald-300 font-mono truncate">{user?.email || 'owner@heylane.com'}</div>
              <div className="mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-800/60 text-emerald-200 border border-emerald-600/40">
                {user?.business?.name || currentRole.badge}
              </div>
            </div>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                navigate('/account/profile');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-200 hover:bg-emerald-800/60 hover:text-white transition-colors text-left"
            >
              <User className="w-3.5 h-3.5 text-emerald-400" />
              <span>My Account</span>
            </button>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                navigate('/settings/business');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-200 hover:bg-emerald-800/60 hover:text-white transition-colors text-left"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Business Profile</span>
            </button>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                navigate('/lane-map');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-200 hover:bg-emerald-800/60 hover:text-white transition-colors text-left"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>Set Business Location</span>
            </button>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                navigate('/settings/modules');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-200 hover:bg-emerald-800/60 hover:text-white transition-colors text-left"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
              <span>Business Modules</span>
            </button>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                setStoredNavbarPosition('top');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-200 hover:bg-emerald-800/60 hover:text-white transition-colors text-left"
            >
              <PanelTop className="w-3.5 h-3.5 text-emerald-400" />
              <span>Switch to Top Navbar</span>
            </button>

            <div className="border-t border-emerald-800/80 my-1"></div>

            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                logout();
                navigate('/login');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-rose-300 hover:bg-rose-950/60 hover:text-rose-100 transition-colors text-left font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <div
          className={`flex items-center ${
            isExpanded ? 'justify-between' : 'justify-center'
          }`}
        >
          <div
            className={`flex items-center min-w-0 group cursor-pointer transition-transform duration-200 ${
              isExpanded ? 'gap-2.5 hover:translate-x-1' : 'justify-center'
            }`}
            onClick={() => {
              if (isExpanded) {
                setProfileDropdownOpen(!profileDropdownOpen);
              } else {
                navigate('/account/profile');
              }
            }}
            title={`${userName} (Account Profile)`}
          >
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center font-extrabold text-xs shrink-0 ring-2 ring-emerald-400/40 shadow-md group-hover:scale-105 transition-transform duration-200">
              {userInitials}
            </div>
            {isExpanded && (
              <div className="truncate animate-in fade-in duration-150">
                <div className="text-xs font-bold text-white truncate group-hover:text-emerald-200 transition-colors">
                  {userName}
                </div>
                <div className="text-[10px] text-emerald-300/80 truncate">
                  {businessName}
                </div>
              </div>
            )}
          </div>
          {isExpanded && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-rose-300 hover:bg-rose-950/60 hover:text-rose-100 text-xs font-semibold transition-all border border-transparent hover:border-rose-800/40"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
