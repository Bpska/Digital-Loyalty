import React, { useState, useEffect } from 'react';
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
  PinOff
} from 'lucide-react';

export default function AppSidebar({
  mobileOpen,
  onCloseMobile,
  isPinned = false,
  onTogglePin
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const {
    role,
    modules,
    businessCategory: storeCategory,
    setBusinessCategory,
    getActiveBranch,
    checkAccess,
    hasPermission,
    badges
  } = useMockSessionStore();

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

  // Keep store in sync if activeCategory from authenticated user differs from storeCategory
  useEffect(() => {
    if (activeCategory && storeCategory !== activeCategory) {
      setBusinessCategory(activeCategory);
    }
  }, [activeCategory, storeCategory, setBusinessCategory]);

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
      className={`fixed inset-y-0 left-0 bg-slate-900 text-slate-200 flex flex-col border-r border-slate-800 font-sans transition-[width,transform] duration-250 ease-in-out ${
        mobileOpen
          ? 'translate-x-0 w-[256px] z-50 shadow-2xl'
          : '-translate-x-full md:translate-x-0'
      } ${
        isExpanded
          ? 'md:w-[256px] z-50 md:shadow-2xl md:shadow-black/70'
          : 'md:w-[68px] z-40'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-14 border-b border-slate-800 shrink-0 bg-slate-950/40 flex items-center transition-all duration-200 ${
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
            } else {
              navigate('/dashboard');
            }
          }}
          title={activeStaffPanel ? `${activeStaffPanel.panelName} (${activeStaffPanel.staffName})` : "HeyLane Business Dashboard"}
        >
          <div className="h-9 w-9 rounded-xl bg-slate-950 border border-slate-700/80 p-1 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-md shadow-emerald-950/40">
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
              <p className="text-[10px] text-slate-400 truncate mt-0.5 font-medium">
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
                ? 'text-teal-300 bg-teal-500/20 hover:bg-teal-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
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

      {/* Role Pill Banner / Active Staff Panel Banner */}
      <div
        className={`py-2 bg-slate-850 border-b border-slate-800/80 flex items-center transition-all duration-200 ${
          isExpanded ? 'px-3 justify-between text-xs' : 'px-0 justify-center'
        }`}
      >
        <div
          className="flex items-center gap-1.5 truncate"
          title={`Role: ${activeStaffPanel ? activeStaffPanel.panelName : currentRole.label}`}
        >
          <Shield className={`w-3.5 h-3.5 shrink-0 ${activeStaffPanel ? 'text-amber-400' : 'text-teal-400'}`} />
          {isExpanded && (
            <span className="text-[11px] font-semibold text-slate-300 truncate animate-in fade-in duration-150">
              {activeStaffPanel ? `${activeStaffPanel.panelName} (${activeStaffPanel.staffName})` : currentRole.label}
            </span>
          )}
        </div>
        {isExpanded && (
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold border animate-in fade-in duration-150 ${
            activeStaffPanel
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              : 'bg-teal-500/20 text-teal-300 border-teal-500/30'
          }`}>
            {activeStaffPanel ? 'STAFF' : role}
          </span>
        )}
      </div>

      {/* Staff Panel Mode Indicator */}
      {activeStaffPanel && isExpanded && (
        <div className="mx-2 mt-1 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-[11px] text-amber-300 animate-in fade-in">
          <span className="truncate font-semibold text-[10px]">{activeStaffPanel.panelName}</span>
          <span className="text-[10px] font-mono text-amber-400/80">{activeStaffPanel.staffName}</span>
        </div>
      )}

      {/* Dedicated Business Vertical Indicator */}
      <div className="px-2 pt-2 pb-1">
        <div className={`rounded-xl bg-slate-950/80 border border-slate-800/90 flex items-center transition-all duration-200 ${
          isExpanded ? 'px-2.5 py-2 justify-between' : 'p-2 justify-center'
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              activeCategory === 'HOTEL'
                ? 'bg-teal-500/20 border border-teal-500/40 text-teal-300'
                : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
            }`}>
              {React.createElement(panelInfo.icon, { className: 'w-3.5 h-3.5' })}
            </div>
            {isExpanded && (
              <div className="flex flex-col truncate">
                <span className={`text-[11px] font-bold tracking-tight truncate ${
                  activeCategory === 'HOTEL' ? 'text-teal-300' : 'text-amber-300'
                }`}>
                  {activeCategory === 'HOTEL' ? 'Hotel PMS Suite' : panelInfo.label}
                </span>
                <span className="text-[9px] text-slate-400 font-medium">
                  {activeCategory === 'HOTEL' ? '6 Operational Sections' : 'Vertical Mode'}
                </span>
              </div>
            )}
          </div>
          {isExpanded && (
            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
              activeCategory === 'HOTEL'
                ? 'bg-teal-500/25 text-teal-200 border border-teal-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            }`}>
              {activeCategory === 'HOTEL' ? 'HOTEL PMS' : panelInfo.shortLabel}
            </span>
          )}
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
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
                <button
                  type="button"
                  onClick={() => toggleSection(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-400 uppercase tracking-wider hover:text-slate-200 hover:bg-slate-800/40 transition-all duration-200 group/hdr"
                >
                  <div className="flex items-center gap-2 truncate">
                    {group.icon && React.createElement(group.icon, { className: 'w-3.5 h-3.5 text-slate-400 group-hover/hdr:text-teal-400 shrink-0' })}
                    <span className="transition-colors duration-200 group-hover/hdr:text-slate-200 truncate">
                      {group.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 group-hover/hdr:text-teal-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>
              ) : (
                <div
                  className="h-px bg-slate-800/80 my-2 mx-1"
                  title={group.title}
                />
              )}

              {(isOpen || !isExpanded) && (
                <div className="space-y-0.5">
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
                        className={`relative flex items-center rounded-xl text-xs font-medium transition-all duration-200 ease-out group ${
                          isExpanded
                            ? 'justify-between px-3 py-2'
                            : 'justify-center py-2.5 px-0'
                        } ${
                          isActive
                            ? 'bg-teal-600 text-white font-semibold shadow-md shadow-teal-950/40'
                            : !isAllowed
                            ? 'text-slate-500 hover:text-slate-400 hover:bg-slate-800/30'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        {/* Glowing Left Accent Indicator */}
                        <span
                          className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full transition-all duration-200 ease-out ${
                            isActive
                              ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] opacity-100 scale-y-100'
                              : 'bg-teal-400 opacity-0 group-hover:opacity-100 scale-y-50 group-hover:scale-y-100 shadow-[0_0_6px_rgba(45,212,191,0.7)]'
                          }`}
                        />

                        {/* Icon & Label */}
                        <div
                          className={`flex items-center min-w-0 ${
                            isExpanded
                              ? 'gap-2.5 truncate transition-transform duration-200 ease-out group-hover:translate-x-1'
                              : 'justify-center'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-all duration-200 ${
                              isActive
                                ? 'text-white'
                                : !isAllowed
                                ? 'text-slate-600 group-hover:text-slate-400'
                                : 'text-slate-400 group-hover:text-teal-300 group-hover:scale-110'
                            }`}
                          />
                          {isExpanded && (
                            <span
                              className={`truncate transition-colors duration-200 animate-in fade-in duration-150 ${
                                isActive
                                  ? 'text-white font-semibold'
                                  : 'text-slate-300 group-hover:text-white'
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
                            <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-teal-400 ring-2 ring-slate-900" />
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
                                      ? 'bg-white text-teal-800'
                                      : item.badgeVariant === 'danger' ||
                                        item.badgeVariant === 'rose'
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                      : item.badgeVariant === 'amber'
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                      : 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                                  }`}
                                >
                                  {badgeValue}
                                </span>
                              )}

                            {!isAllowed && (
                              <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                            )}

                            {isAllowed && !isActive && (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-teal-300 transition-all duration-200 shrink-0" />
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
        className={`p-2.5 border-t border-slate-800 bg-slate-950/60 shrink-0 transition-all duration-200 ${
          isExpanded ? 'px-3' : 'px-0 flex justify-center'
        }`}
      >
        <div
          className={`flex items-center ${
            isExpanded ? 'justify-between' : 'justify-center'
          }`}
        >
          <div
            className={`flex items-center min-w-0 group cursor-pointer transition-transform duration-200 ${
              isExpanded ? 'gap-2.5 hover:translate-x-1' : 'justify-center'
            }`}
            onClick={() => navigate('/account/profile')}
            title={`${userName} (Account Profile)`}
          >
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-[#FF6A00] to-orange-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-200">
              {userInitials}
            </div>
            {isExpanded && (
              <div className="truncate animate-in fade-in duration-150">
                <div className="text-xs font-semibold text-white truncate group-hover:text-orange-300 transition-colors">
                  {userName}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {businessName}
                </div>
              </div>
            )}
          </div>
          {isExpanded && (
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 hover:scale-110 active:scale-95 transition-all duration-150 animate-in fade-in duration-150"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
