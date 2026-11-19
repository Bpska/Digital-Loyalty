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
  Sparkles
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';

export default function AppSidebar({
  mobileOpen,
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
    setBusinessCategory,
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
      className={`fixed inset-y-0 left-0 bg-surface text-text-primary flex flex-col border-r border-border font-sans transition-[width,transform] duration-250 ease-in-out ${
        mobileOpen
          ? 'translate-x-0 w-[256px] z-50 shadow-2xl'
          : '-translate-x-full md:translate-x-0'
      } ${
        isExpanded
          ? 'md:w-[256px] z-50 md:shadow-xl md:shadow-black/10'
          : 'md:w-[68px] z-40'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-14 border-b border-border shrink-0 bg-surface flex items-center transition-all duration-200 ${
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
          <div className="h-9 w-9 rounded-xl bg-surface border border-border p-1 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-xs">
            <img
              src="/brand/01-SVG/HeyLane-Symbol.svg"
              alt="HeyLane"
              className="w-full h-full object-contain"
            />
          </div>
          {isExpanded && (
            <div className="truncate animate-in fade-in duration-200 flex flex-col justify-center">
              <img
                src="/brand/01-SVG/HeyLane-Business.svg"
                alt="HeyLane Business"
                className="h-6 w-auto object-contain object-left"
              />
              <p className="text-[10px] text-text-secondary truncate mt-0.5 font-medium">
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
                ? 'text-primary bg-primary-container hover:bg-primary-container/80'
                : 'text-text-secondary hover:text-text-primary hover:bg-canvas'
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
      <div className="px-3 pt-3 pb-2 border-b border-border">
        {isExpanded ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenCommand}
              className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-canvas hover:bg-surface border border-border text-text-secondary text-xs transition-colors"
              title="Search screens and actions (Ctrl+K)"
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                <span className="truncate">Quick jump...</span>
              </div>
              <KeyHint combo="Ctrl K" />
            </button>

            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-lg bg-canvas hover:bg-surface border border-border text-text-secondary hover:text-text-primary transition-colors shrink-0"
              title="Notifications & Alerts"
            >
              <Bell className="w-4 h-4" />
              {badges?.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger ring-1 ring-surface" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 items-center">
            <button
              onClick={onOpenCommand}
              className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-canvas transition-colors"
              title="Search (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-canvas transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {badges?.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger ring-1 ring-surface" />
              )}
            </button>
          </div>
        )}

        {/* Offline Alert if disconnected */}
        {!isOnline && (
          <div className={`mt-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold flex items-center gap-1.5 ${
            isExpanded ? 'px-2 py-1' : 'p-1.5 justify-center'
          }`}>
            <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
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
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 group/hdr ${
                        hasActiveChild
                          ? 'bg-primary/10 text-primary border-l-2 border-primary shadow-2xs font-extrabold'
                          : 'text-[#1F2937] hover:text-primary hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {group.icon &&
                          React.createElement(group.icon, {
                            className: `w-4 h-4 shrink-0 transition-colors duration-200 ${
                              hasActiveChild
                                ? 'text-primary'
                                : 'text-[#4B5563] group-hover/hdr:text-primary'
                            }`,
                          })}
                        <span className="truncate">
                          {group.title}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                          hasActiveChild
                            ? 'text-primary'
                            : 'text-[#4B5563] group-hover/hdr:text-primary'
                        } ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                      />
                    </button>
                  );
                })()
              ) : (
                <div
                  className="h-px bg-border my-2 mx-1"
                  title={group.title}
                />
              )}

              {(isOpen || !isExpanded) && (
                <div className={`space-y-0.5 ${isExpanded ? 'ml-3 pl-2.5 border-l border-border/80 my-1' : ''}`}>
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
                        className={`relative flex items-center rounded-lg text-xs transition-all duration-200 ease-out group ${
                          isExpanded
                            ? 'justify-between px-2.5 py-1.5'
                            : 'justify-center py-2 px-0'
                        } ${
                          isActive
                            ? 'bg-primary-container text-on-primary-container font-semibold shadow-2xs'
                            : !isAllowed
                            ? 'text-text-secondary/40 hover:text-text-secondary hover:bg-canvas font-normal'
                            : 'text-[#4B5563] hover:bg-[#F7F8FA] hover:text-primary font-normal'
                        }`}
                      >
                        {/* Sub-item Indicator / Pill */}
                        <span
                          className={`absolute -left-[11px] top-1/2 -translate-y-1/2 rounded-full transition-all duration-200 ease-out ${
                            !isExpanded
                              ? 'hidden'
                              : isActive
                              ? 'w-1.5 h-1.5 bg-primary ring-2 ring-primary-container'
                              : 'w-1 h-1 bg-border group-hover:bg-primary/50'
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
                                ? 'text-on-primary-container'
                                : !isAllowed
                                ? 'text-text-secondary/40'
                                : 'text-[#4B5563] group-hover:text-primary group-hover:scale-105'
                            }`}
                          />
                          {isExpanded && (
                            <span
                              className={`truncate transition-colors duration-200 text-[11.5px] ${
                                isActive
                                  ? 'text-on-primary-container font-semibold'
                                  : 'text-[#4B5563] group-hover:text-primary'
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
                                      ? 'bg-primary text-white'
                                      : item.badgeVariant === 'danger' ||
                                        item.badgeVariant === 'rose'
                                      ? 'bg-danger/10 text-danger border border-danger/20'
                                      : item.badgeVariant === 'amber'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-primary-container text-on-primary-container border border-primary/20'
                                  }`}
                                >
                                  {badgeValue}
                                </span>
                              )}

                            {!isAllowed && (
                              <Lock className="w-3 h-3 text-text-secondary/50 shrink-0" />
                            )}

                            {isAllowed && !isActive && (
                              <ChevronRight className="w-3.5 h-3.5 text-text-secondary/50 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-primary transition-all duration-200 shrink-0" />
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
        className={`p-2.5 border-t border-border bg-canvas shrink-0 transition-all duration-200 relative ${
          isExpanded ? 'px-3' : 'px-0 flex justify-center'
        }`}
      >
        {/* Profile Popover Menu */}
        {profileDropdownOpen && isExpanded && (
          <div className="absolute bottom-full left-2 right-2 mb-2 rounded-xl bg-surface shadow-xl border border-border py-1 z-50 text-xs animate-in fade-in duration-100">
            <div className="px-3 py-2 border-b border-border">
              <div className="font-semibold text-text-primary truncate">{userName}</div>
              <div className="text-[10px] text-text-secondary font-mono truncate">{user?.email || 'owner@heylane.com'}</div>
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
            <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-200">
              {userInitials}
            </div>
            {isExpanded && (
              <div className="truncate animate-in fade-in duration-150">
                <div className="text-xs font-semibold text-text-primary truncate group-hover:text-primary transition-colors">
                  {userName}
                </div>
                <div className="text-[10px] text-text-secondary truncate">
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
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-danger hover:bg-danger/10 text-xs font-semibold transition-all"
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
