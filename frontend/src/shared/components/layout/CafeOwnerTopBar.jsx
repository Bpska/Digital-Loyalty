import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { useCafeThemeStore } from '@/shared/store/cafeThemeStore';
import { setStoredNavbarPosition } from '@/shared/hooks/useNavbarPosition';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import httpClient from '@/core/api/httpClient';
import {
  Home,
  LayoutGrid,
  Package,
  CreditCard,
  Users,
  UtensilsCrossed,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Layers,
  PlusCircle,
  Boxes,
  ShoppingBag,
  Receipt,
  History,
  FileText,
  Award,
  Ticket,
  Send,
  ChefHat,
  UserPlus,
  Settings,
  Smartphone,
  MapPin,
  Sparkles,
  Menu,
  X,
  Coffee,
  ClipboardList,
  Palette,
  Type,
  User,
  SlidersHorizontal,
  LogOut,
  Building2,
  Check,
  Bell,
  MessageSquare,
  PanelLeft,
} from 'lucide-react';

/** Rich SVG mini-illustrations for each dropdown header banner */
function DropdownIllustration({ type }) {
  if (type === 'inventory') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        {/* Back box */}
        <path d="M28 10L48 3L66 10V30L48 37L28 30V10Z" fill="#E6A15C" />
        <path d="M28 10L48 17L66 10" stroke="#B86B28" strokeWidth="1.4" />
        <path d="M48 17V37" stroke="#B86B28" strokeWidth="1.4" />
        <path d="M48 37L66 30V10L48 17V37Z" fill="#CE823A" />
        {/* Front left box */}
        <path d="M8 22L26 15L44 22V43L26 50L8 43V22Z" fill="#F2B879" />
        <path d="M26 29L44 22V43L26 50V29Z" fill="#DA8E47" />
        <path d="M8 22L26 29L44 22" stroke="#A85D1E" strokeWidth="1.4" />
        <path d="M26 29V50" stroke="#A85D1E" strokeWidth="1.4" />
        {/* Tape strip */}
        <path d="M17 18.5L35 25.5V31L29 33V27.5L11 20.5L17 18.5Z" fill="#FFF3E0" opacity="0.85" />
      </svg>
    );
  }
  if (type === 'pos') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="14" y="10" width="44" height="30" rx="6" fill="#D97736" />
        <rect x="18" y="14" width="36" height="18" rx="3" fill="#FFF6EC" />
        <path d="M23 21H37M23 26H31" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="23" r="4" fill="#22C55E" />
        <path d="M10 40H62L58 49H14L10 40Z" fill="#A34914" />
      </svg>
    );
  }
  if (type === 'tables') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <ellipse cx="36" cy="22" rx="22" ry="8" fill="#E59856" />
        <path d="M33 30H39V46H33V30Z" fill="#8C4318" />
        <ellipse cx="36" cy="47" rx="12" ry="3.5" fill="#6E320F" />
        <rect x="6" y="24" width="10" height="16" rx="3" fill="#C97432" />
        <rect x="56" y="24" width="10" height="16" rx="3" fill="#C97432" />
      </svg>
    );
  }
  if (type === 'loyalty') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="10" y="14" width="52" height="32" rx="7" fill="#E07A2E" />
        <circle cx="26" cy="30" r="8" fill="#FFF3E0" />
        <path d="M26 25L27.8 28.6L31.8 29.2L28.9 32L29.6 36L26 34.1L22.4 36L23.1 32L20.2 29.2L24.2 28.6L26 25Z" fill="#D97706" />
        <path d="M40 26H54M40 33H50" stroke="#FFF3E0" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'discovery') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="14" y="20" width="44" height="28" rx="4" fill="#F6D5B0" />
        <path d="M10 20L16 10H56L62 20H10Z" fill="#D95D1E" />
        <rect x="28" y="30" width="16" height="18" rx="2" fill="#8C4318" />
        <circle cx="52" cy="14" r="6" fill="#FACC15" />
      </svg>
    );
  }
  if (type === 'staff') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <path d="M36 8L56 16V29C56 40 47.5 47.5 36 51C24.5 47.5 16 40 16 29V16L36 8Z" fill="#E38B42" />
        <path d="M29 29L34 34L44 24" stroke="#FFF8F0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
      <rect x="12" y="28" width="10" height="18" rx="2.5" fill="#F2B274" />
      <rect x="28" y="18" width="10" height="28" rx="2.5" fill="#E48335" />
      <rect x="44" y="10" width="10" height="36" rx="2.5" fill="#C25915" />
    </svg>
  );
}

export const CAFE_NAV_MENUS = [
  {
    id: 'discovery-explore',
    label: 'Discovery & Storefront',
    shortLabel: 'Discovery',
    subtitle: 'Manage your public café page & map visibility',
    icon: Home,
    illustration: 'discovery',
    items: [
      {
        id: 'own-heylane-page',
        label: 'My Store Profile',
        description: 'Edit café cover photos, hours & public page',
        path: '/settings/heylane-page',
        icon: Smartphone,
      },
      {
        id: 'lane-map-global',
        label: 'Lane Map™ Explorer',
        description: 'View live neighbourhood map & discovery pin',
        path: '/lane-map',
        icon: MapPin,
      },
      {
        id: 'lane-vibe-global',
        label: 'Lane Vibe™ & Reviews',
        description: 'Customer ratings, ambience pulse & feedback',
        path: '/lane-vibe',
        icon: Sparkles,
      },
      {
        id: 'lane-chat-global',
        label: 'Lane Chat™ (Chat, Status & Campaign)',
        description: 'Direct customer chat, 24h Status updates & campaigns',
        path: '/lane-chat',
        icon: MessageSquare,
      },
    ],
  },
  {
    id: 'cafe-overview',
    label: 'Operations Dashboard',
    shortLabel: 'Dashboard',
    subtitle: 'Live sales, KPIs, table occupancy & analytics',
    icon: LayoutGrid,
    illustration: 'dashboard',
    directPath: '/restaurant/dashboard',
    items: [
      {
        id: 'cafe-dashboard',
        label: 'Café Control Dashboard',
        description: 'Real-time sales, top items & operational metrics',
        path: '/restaurant/dashboard',
        icon: LayoutGrid,
      },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory System',
    shortLabel: 'Inventory',
    subtitle: 'Manage your café inventory',
    icon: Package,
    illustration: 'inventory',
    items: [
      {
        id: 'inventory-categories',
        label: 'Add Category',
        description: 'Create and manage item categories',
        path: '/inventory/categories',
        icon: Layers,
      },
      {
        id: 'inventory-add',
        label: 'Add Item',
        description: 'Add new menu items to inventory',
        path: '/inventory/items/new',
        icon: PlusCircle,
      },
    ],
  },
  {
    id: 'table-management',
    label: 'Table Management',
    shortLabel: 'Tables',
    subtitle: 'Floor plan, QR table stands, live orders & KDS',
    icon: UtensilsCrossed,
    illustration: 'tables',
    items: [
      {
        id: 'tables-floor',
        label: 'Table Management',
        description: 'Create tables, visual floor plan, live occupancy & table orders',
        path: '/restaurant/tables',
        icon: UtensilsCrossed,
      },
      {
        id: 'live-orders',
        label: 'Live Orders Board',
        description: 'Real-time incoming QR & dine-in order kanban',
        path: '/restaurant/live-orders',
        icon: ClipboardList,
      },
      {
        id: 'kds',
        label: 'Kitchen Display (KDS)',
        description: 'Barista & kitchen preparation ticket screen',
        path: '/restaurant/kds',
        icon: ChefHat,
      },
    ],
  },
  {
    id: 'billing',
    label: 'POS & Billing System',
    shortLabel: 'POS & Billing',
    subtitle: 'Fast café counter billing, table tabs & invoices',
    icon: CreditCard,
    illustration: 'pos',
    items: [
      {
        id: 'billing-tables',
        label: 'Table Billing',
        description: 'Settle open dine-in table orders & split bills',
        path: '/pos/tables',
        icon: UtensilsCrossed,
      },
      {
        id: 'billing-items',
        label: 'Quick Item POS',
        description: 'Fast counter takeaway & beverage billing',
        path: '/pos/items',
        icon: ShoppingBag,
      },
      {
        id: 'billing-bill',
        label: 'Active Bill Checkout',
        description: 'Print thermal receipts & collect UPI/Cash',
        path: '/pos/bill',
        icon: Receipt,
      },
      {
        id: 'billing-history',
        label: 'Bill History',
        description: 'Browse settled café bills & reprints',
        path: '/pos/history',
        icon: History,
      },
      {
        id: 'invoices',
        label: 'Tax & Invoices Ledger',
        description: 'Official GST tax invoices & compliance export',
        path: '/billing/invoices',
        icon: FileText,
      },
    ],
  },
  {
    id: 'loyalty',
    label: 'Customer & Loyalty',
    shortLabel: 'Loyalty',
    subtitle: 'Grow repeat guests with points, tiers & offers',
    icon: Users,
    illustration: 'loyalty',
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        description: 'View registered café guests & visit history',
        path: '/customers',
        icon: Users,
      },
      {
        id: 'customers-loyalty',
        label: 'Membership Tiers',
        description: 'VIP coffee passes & member point balances',
        path: '/customers/loyalty',
        icon: Award,
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        description: 'Create happy-hour deals & discount vouchers',
        path: '/loyalty/coupons',
        icon: Ticket,
      },
      {
        id: 'loyalty-rewards',
        label: 'Loyalty Settings & Rewards',
        description: 'Configure points rules & redeemable perks',
        path: '/loyalty/settings',
        icon: Award,
      },
      {
        id: 'marketing-campaigns',
        label: 'Broadcast Campaigns',
        description: 'Send promotional updates to loyal customers',
        path: '/marketing/campaigns',
        icon: Send,
      },
    ],
  },
  {
    id: 'staff-roles',
    label: 'Staff & Roles Management',
    shortLabel: 'Staff & Roles',
    subtitle: 'Control barista, cashier & captain access',
    icon: ShieldCheck,
    illustration: 'staff',
    items: [
      {
        id: 'create-staff-panel',
        label: 'Add Staff Account',
        description: 'Generate dedicated login panels for staff',
        path: '/settings/staff-panels',
        icon: UserPlus,
      },
      {
        id: 'settings-staff',
        label: 'Staff Accounts',
        description: 'Manage team members & role permissions',
        path: '/settings/staff',
        icon: Users,
      },
      {
        id: 'settings-printers',
        label: 'Printers & Terminals',
        description: 'Configure KOT & receipt thermal printers',
        path: '/settings/printers',
        icon: Settings,
      },
      {
        id: 'settings-audit',
        label: 'Security Audit Log',
        description: 'Track staff actions & billing activity',
        path: '/settings/audit',
        icon: FileText,
      },
    ],
  },
];

export default function CafeOwnerTopBar({ onOpenNotifications }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { getActiveBranch, branches, activeBranchId, setActiveBranch, badges } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [openMenuId, setOpenMenuId] = useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const navRef = useRef(null);

  // Respect staff panel section restrictions if active
  const [activeStaffPanel, setActiveStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const syncStaff = () => {
      try {
        const saved = localStorage.getItem('heylane_active_staff_panel');
        setActiveStaffPanel(saved ? JSON.parse(saved) : null);
      } catch {}
    };
    window.addEventListener('storage', syncStaff);
    window.addEventListener('heylane_staff_panel_changed', syncStaff);
    return () => {
      window.removeEventListener('storage', syncStaff);
      window.removeEventListener('heylane_staff_panel_changed', syncStaff);
    };
  }, []);

  const membershipRole = useAuthStore((state) => state.user?.membershipRole);
  const canManageStaff = membershipRole === 'OWNER' || membershipRole === 'ADMIN';

  const visibleMenus = React.useMemo(() => {
    if (!activeStaffPanel || !Array.isArray(activeStaffPanel.allowedSections) || activeStaffPanel.allowedSections.length === 0) {
      return CAFE_NAV_MENUS.filter((group) => canManageStaff || group.id !== 'staff-roles');
    }
    const allowed = activeStaffPanel.allowedSections;
    return CAFE_NAV_MENUS.map((group) => {
      if (group.id === 'staff-roles') return null;
      const groupAllowed = allowed.includes(group.id);
      const items = group.items.filter((it) => groupAllowed || allowed.includes(it.id));
      return items.length > 0 ? { ...group, items } : null;
    }).filter(Boolean);
  }, [activeStaffPanel, canManageStaff]);

  // Close dropdown on outside click or route change
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const cafeTheme = useCafeThemeStore((s) => s.theme);

  useEffect(() => {
    setOpenMenuId(null);
    setSettingsMenuOpen(false);
    setMobileDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenuId(null);
        setSettingsMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setSettingsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const [liveTenant, setLiveTenant] = useState(null);
  const [primaryBranch, setPrimaryBranch] = useState(null);

  const loadLiveCafeIdentity = useCallback(async () => {
    const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview) return;
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token || token.startsWith('mock-')) return;
    try {
      const cachedBranches = useMockSessionStore.getState().branches;
      const [tenantRes, branchesRes] = await Promise.allSettled([
        httpClient.get('/tenancy/current'),
        cachedBranches?.length > 0 ? Promise.resolve(cachedBranches) : httpClient.get('/branches'),
      ]);
      if (tenantRes.status === 'fulfilled') {
        const t = tenantRes.value?.data || tenantRes.value;
        if (t?.name) setLiveTenant(t);
      }
      if (branchesRes.status === 'fulfilled') {
        const list = Array.isArray(branchesRes.value)
          ? branchesRes.value
          : Array.isArray(branchesRes.value?.data)
          ? branchesRes.value.data
          : [];
        const prim = list.find((b) => b.isPrimary) || list[0] || null;
        if (prim) setPrimaryBranch(prim);
      }
    } catch {
      // Fall back cleanly to authenticated user store state
    }
  }, []);

  useEffect(() => {
    loadLiveCafeIdentity();
  }, [loadLiveCafeIdentity, user?.id, user?.businessId]);

  useEffect(() => {
    const handleBusinessUpdated = (e) => {
      const nextName = e?.detail?.name;
      if (nextName) {
        setLiveTenant((prev) => ({ ...(prev || {}), name: nextName }));
      }
      loadLiveCafeIdentity();
    };
    window.addEventListener('heylane_business_updated', handleBusinessUpdated);
    return () => window.removeEventListener('heylane_business_updated', handleBusinessUpdated);
  }, [loadLiveCafeIdentity]);

  const matchedMembershipBusiness = React.useMemo(() => {
    if (!Array.isArray(user?.memberships) || user.memberships.length === 0) return null;
    const targetBizId = liveTenant?.id || user?.businessId || user?.business?.id;
    const found = targetBizId
      ? user.memberships.find((m) => m?.business?.id === targetBizId || m?.businessId === targetBizId)
      : null;
    return (found || user.memberships[0])?.business || null;
  }, [user?.memberships, user?.businessId, user?.business?.id, liveTenant?.id]);

  const nonGenericBranchName = React.useMemo(() => {
    const raw = primaryBranch?.name || activeBranch?.name || '';
    const trimmed = String(raw).trim();
    if (!trimmed) return '';
    if (['main branch', 'primary branch', 'default branch'].includes(trimmed.toLowerCase())) {
      return '';
    }
    return trimmed;
  }, [primaryBranch?.name, activeBranch?.name]);

  const businessName =
    primaryBranch?.metadata?.storefrontName?.trim() ||
    liveTenant?.name?.trim() ||
    matchedMembershipBusiness?.name?.trim() ||
    user?.business?.name?.trim() ||
    nonGenericBranchName ||
    'My Café';

  const cafeLogoUrl = primaryBranch?.metadata?.logoUrl || '';
  const liveCategory = String(
    liveTenant?.category || matchedMembershipBusiness?.category || user?.businessCategory || 'CAFE',
  )
    .trim()
    .toUpperCase();
  const panelSubtitle = activeStaffPanel
    ? activeStaffPanel.panelName
    : liveCategory === 'RESTAURANT'
    ? 'Restaurant Owner Panel'
    : 'Café Owner Panel';

  const isGroupActive = (group) =>
    group.items.some(
      (it) =>
        pathname === it.path ||
        (it.path !== '/restaurant/dashboard' && pathname.startsWith(it.path + '/')) ||
        (group.id === 'cafe-overview' && (pathname === '/cafe/dashboard' || pathname === '/dashboard')),
    );

  return (
    <header
      ref={navRef}
      style={{
        backgroundColor: cafeTheme?.navBg || '#0B3328',
        color: cafeTheme?.navText || '#F4F3EE',
      }}
      className="sticky top-0 z-40 w-full border-b border-white/15 shadow-[0_4px_20px_rgba(0,0,0,0.18)] select-none transition-colors duration-200"
    >
      <div className="max-w-[1640px] mx-auto min-h-[58px] py-1.5 px-2.5 sm:px-3.5 2xl:px-5 flex items-center justify-between gap-2 2xl:gap-3">
        {/* Left: Cafe Brand Identity (Full Café Name from Database) */}
        <div
          onClick={() => {
            if (activeStaffPanel) {
              navigate(getStaffPrimaryRoute(activeStaffPanel, '/pos/counter'));
            } else {
              navigate('/restaurant/dashboard');
            }
          }}
          title={businessName}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 group pr-1"
        >
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner overflow-hidden group-hover:scale-105 transition-transform shrink-0">
            <img
              src="/brand/01-SVG/HeyLane-Symbol-Reverse.svg"
              alt="HeyLane"
              className="w-full h-full object-contain p-1.5"
            />
          </div>
          <div className="min-w-0 max-w-[180px] 2xl:max-w-[260px] leading-tight">
            <div
              className="text-[13.5px] 2xl:text-[15.5px] font-extrabold tracking-tight leading-[1.18] break-words line-clamp-2"
              style={{ color: cafeTheme?.navText || '#FFFFFF' }}
            >
              {businessName}
            </div>
            <div
              className="flex items-center gap-1.5 text-[10.5px] 2xl:text-[11px] font-medium mt-0.5 opacity-75"
              style={{ color: cafeTheme?.navText || '#FFFFFF' }}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="truncate">{panelSubtitle}</span>
            </div>
          </div>
        </div>

        <div className="hidden xl:block h-7 w-px bg-white/15 shrink-0" />

        {/* Desktop Horizontal Navigation Menus */}
        <nav className="hidden xl:flex items-center justify-center flex-1 min-w-0 gap-1 2xl:gap-1.5 px-1">
          {visibleMenus.map((group) => {
            const Icon = group.icon;
            const active = isGroupActive(group);
            const isOpen = openMenuId === group.id;

            return (
              <div
                key={group.id}
                className="relative shrink-0"
                onMouseEnter={() => {
                  if (openMenuId && openMenuId !== group.id) {
                    setOpenMenuId(group.id);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSettingsMenuOpen(false);
                    if (group.id === 'cafe-overview' && pathname !== '/restaurant/dashboard') {
                      navigate('/restaurant/dashboard');
                      setOpenMenuId(null);
                      return;
                    }
                    setOpenMenuId((prev) => (prev === group.id ? null : group.id));
                  }}
                  style={
                    active || isOpen
                      ? {
                          backgroundColor: 'rgba(255, 255, 255, 0.11)',
                          borderColor: 'rgba(255, 255, 255, 0.14)',
                          color: cafeTheme?.navText || '#F4F3EE',
                          boxShadow:
                            'inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -3px 0 #F5B321, 0 2px 6px rgba(0, 0, 0, 0.24)',
                        }
                      : {
                          borderColor: 'transparent',
                          color: cafeTheme?.navText || '#F4F3EE',
                        }
                  }
                  className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-[12px] border text-[12px] font-semibold whitespace-nowrap transition-all duration-150 ${
                    active || isOpen
                      ? 'opacity-100'
                      : 'opacity-85 hover:opacity-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 opacity-95" />
                  <span>{group.shortLabel || group.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-85 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Mega Popover Dropdown */}
                {isOpen && (
                  <div
                    style={{
                      backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                      color: cafeTheme?.textColor || '#0D0D0D',
                      borderColor: cafeTheme?.borderColor || '#E4E4E7',
                    }}
                    className={`absolute top-[calc(100%+11px)] z-50 w-[365px] rounded-2xl shadow-[0_22px_55px_rgba(0,0,0,0.22)] border p-3 animate-in fade-in zoom-in-95 duration-150 ${
                      group.id === 'staff-roles' || group.id === 'loyalty'
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2'
                    }`}
                  >
                    {/* Upward Caret */}
                    <div
                      style={{
                        backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                        borderColor: cafeTheme?.borderColor || '#E4E4E7',
                      }}
                      className={`absolute -top-2 w-4 h-4 border-l border-t rotate-45 ${
                        group.id === 'staff-roles' || group.id === 'loyalty'
                          ? 'right-8'
                          : 'left-1/2 -translate-x-1/2'
                      }`}
                    />

                    {/* Featured Banner inside Dropdown */}
                    <div
                      style={{
                        backgroundColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 10%, ${cafeTheme?.sectionBg || '#FFFFFF'})`,
                        borderColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 25%, ${cafeTheme?.borderColor || '#E4E4E7'})`,
                      }}
                      className="relative rounded-xl border p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          style={{
                            backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                            borderColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 28%, ${cafeTheme?.borderColor || '#E4E4E7'})`,
                            color: cafeTheme?.accentColor || '#111111',
                          }}
                          className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs"
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div
                            style={{ color: cafeTheme?.textColor || '#0D0D0D' }}
                            className="text-[14.5px] font-extrabold truncate"
                          >
                            {group.label}
                          </div>
                          <div
                            style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                            className="text-[11.5px] leading-snug line-clamp-2"
                          >
                            {group.subtitle}
                          </div>
                        </div>
                      </div>
                      <DropdownIllustration type={group.illustration} />
                    </div>

                    {/* Menu Items List */}
                    <div
                      style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                      className="mt-2 divide-y"
                    >
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const itemActive = pathname === item.path;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              navigate(item.path);
                            }}
                            style={{
                              backgroundColor: itemActive
                                ? `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 10%, ${cafeTheme?.sectionBg || '#FFFFFF'})`
                                : 'transparent',
                            }}
                            className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 text-left rounded-xl transition-colors group hover:bg-black/[0.04]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                style={
                                  itemActive
                                    ? {
                                        backgroundColor: cafeTheme?.accentColor || '#111111',
                                        color: cafeTheme?.accentTextColor || '#FFFFFF',
                                        borderColor: cafeTheme?.accentColor || '#111111',
                                      }
                                    : {
                                        backgroundColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 8%, ${cafeTheme?.sectionBg || '#FFFFFF'})`,
                                        color: cafeTheme?.accentColor || '#111111',
                                        borderColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 24%, ${cafeTheme?.borderColor || '#E4E4E7'})`,
                                      }
                                }
                                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-colors"
                              >
                                <ItemIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div
                                  style={{ color: cafeTheme?.textColor || '#0D0D0D' }}
                                  className="text-[13.5px] font-bold transition-colors"
                                >
                                  {item.label}
                                </div>
                                <div
                                  style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                                  className="text-[11.5px] truncate"
                                >
                                  {item.description}
                                </div>
                              </div>
                            </div>
                            <ChevronRight
                              style={{ color: cafeTheme?.accentColor || '#111111' }}
                              className="w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right: Notification Bell (Left of Profile) + Profile Avatar Button */}
        {!activeStaffPanel && (
          <div className="relative z-20 flex items-center gap-2 shrink-0 pl-1">
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                setSettingsMenuOpen(false);
                onOpenNotifications?.();
              }}
              style={{ color: cafeTheme?.navText || '#FFFFFF' }}
              className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 opacity-90 hover:opacity-100 transition-all cursor-pointer flex items-center justify-center"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {(badges?.unreadNotifications ?? 1) > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-black/30" />
              )}
            </button>

            <div className="relative shrink-0">
            {(() => {
              const ownerName = user?.name || user?.fullName || 'Business Owner';
              const ownerEmail = user?.email || panelSubtitle;
              const ownerInitials =
                ownerName
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((n) => n[0]?.toUpperCase())
                  .join('') || 'BO';
              const ownerAvatar = user?.avatarUrl || user?.profileImage || '';
              const isProfileActive =
                settingsMenuOpen ||
                pathname === '/settings/custom-theme' ||
                pathname === '/settings/custom-font';

              return (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      setSettingsMenuOpen((prev) => !prev);
                    }}
                    style={
                      isProfileActive
                        ? {
                            backgroundColor: cafeTheme?.navActiveBg || '#FFFFFF',
                            color: cafeTheme?.navActiveText || '#0D0D0D',
                          }
                        : {
                            color: cafeTheme?.navText || '#FFFFFF',
                          }
                    }
                    className={`pl-1 pr-2 py-1 rounded-full transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                      isProfileActive
                        ? 'shadow-md'
                        : 'bg-white/10 hover:bg-white/20 opacity-95 hover:opacity-100'
                    }`}
                    title={`${ownerName} — Profile & Appearance`}
                    aria-label="Profile Menu"
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold overflow-hidden shrink-0 border border-white/25"
                      style={{
                        backgroundColor: isProfileActive
                          ? cafeTheme?.navBg || '#0D0D0D'
                          : 'rgba(255,255,255,0.18)',
                        color: isProfileActive
                          ? cafeTheme?.navText || '#FFFFFF'
                          : cafeTheme?.navText || '#FFFFFF',
                      }}
                    >
                      {ownerAvatar ? (
                        <img
                          src={ownerAvatar}
                          alt={ownerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{ownerInitials}</span>
                      )}
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 opacity-85 transition-transform duration-200 ${
                        settingsMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {settingsMenuOpen && (
                    <div
                      style={{
                        backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                        color: cafeTheme?.textColor || '#0D0D0D',
                        borderColor: cafeTheme?.borderColor || '#E4E4E7',
                      }}
                      className="absolute right-0 top-[calc(100%+11px)] z-50 w-68 rounded-2xl shadow-2xl border p-2 animate-in fade-in zoom-in-95 duration-150"
                    >
                      <div
                        style={{
                          backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                          borderColor: cafeTheme?.borderColor || '#E4E4E7',
                        }}
                        className="absolute -top-2 right-4 w-4 h-4 border-l border-t rotate-45"
                      />

                      {/* Profile Identity Header */}
                      <div
                        style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                        className="flex items-center gap-2.5 px-2.5 py-2 mb-1.5 border-b"
                      >
                        <div
                          style={{
                            backgroundColor: cafeTheme?.accentColor || '#111111',
                            color: cafeTheme?.accentTextColor || '#FFFFFF',
                          }}
                          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold overflow-hidden shrink-0 shadow-2xs"
                        >
                          {ownerAvatar ? (
                            <img
                              src={ownerAvatar}
                              alt={ownerName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{ownerInitials}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{ownerName}</div>
                          <div
                            style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                            className="text-[10.5px] truncate opacity-80"
                          >
                            {ownerEmail}
                          </div>
                        </div>
                      </div>

                      {/* Optional Branch Switcher */}
                      {branches?.length > 1 && (
                        <div
                          style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                          className="py-1 mb-1 border-b"
                        >
                          <div
                            style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                            className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider opacity-80"
                          >
                            Switch Café Branch
                          </div>
                          {branches.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setActiveBranch(b.id);
                                setSettingsMenuOpen(false);
                              }}
                              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/[0.04] text-left text-xs cursor-pointer"
                            >
                              <span className="flex items-center gap-2 truncate font-medium">
                                <Building2
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: cafeTheme?.accentColor || '#111111' }}
                                />
                                <span className="truncate">{b.name}</span>
                              </span>
                              {b.id === activeBranchId && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Account & Storefront Links */}
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsMenuOpen(false);
                            navigate('/settings/heylane-page');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                        >
                          <Smartphone
                            className="w-4 h-4 shrink-0"
                            style={{ color: cafeTheme?.accentColor || '#111111' }}
                          />
                          <span>My Café Storefront</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSettingsMenuOpen(false);
                            navigate('/account/profile');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                        >
                          <User
                            className="w-4 h-4 shrink-0"
                            style={{ color: cafeTheme?.accentColor || '#111111' }}
                          />
                          <span>Profile & Business Details</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSettingsMenuOpen(false);
                            navigate('/settings/modules');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                        >
                          <SlidersHorizontal
                            className="w-4 h-4 shrink-0"
                            style={{ color: cafeTheme?.accentColor || '#111111' }}
                          />
                          <span>Business Modules</span>
                        </button>
                      </div>

                      <div
                        style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                        className="my-1.5 border-t"
                      />

                      <div
                        style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                        className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider opacity-80"
                      >
                        Appearance
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsMenuOpen(false);
                          setStoredNavbarPosition('side');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                      >
                        <PanelLeft
                          className="w-4 h-4 shrink-0"
                          style={{ color: cafeTheme?.accentColor || '#111111' }}
                        />
                        <span>Switch to Side Navbar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsMenuOpen(false);
                          navigate('/settings/custom-theme');
                        }}
                        style={
                          pathname === '/settings/custom-theme'
                            ? {
                                backgroundColor: cafeTheme?.accentColor || '#111111',
                                color: cafeTheme?.accentTextColor || '#FFFFFF',
                              }
                            : {
                                color: cafeTheme?.textColor || '#0D0D0D',
                              }
                        }
                        className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-black/[0.04]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            style={
                              pathname === '/settings/custom-theme'
                                ? { backgroundColor: 'rgba(255,255,255,0.2)', color: cafeTheme?.accentTextColor || '#FFFFFF' }
                                : {
                                    backgroundColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 10%, ${cafeTheme?.sectionBg || '#FFFFFF'})`,
                                    color: cafeTheme?.accentColor || '#111111',
                                  }
                            }
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          >
                            <Palette className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold">Custom Theme</div>
                            <div className="text-[10.5px] truncate opacity-75">
                              Nav, section & text colors
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsMenuOpen(false);
                          navigate('/settings/custom-font');
                        }}
                        style={
                          pathname === '/settings/custom-font'
                            ? {
                                backgroundColor: cafeTheme?.accentColor || '#111111',
                                color: cafeTheme?.accentTextColor || '#FFFFFF',
                              }
                            : {
                                color: cafeTheme?.textColor || '#0D0D0D',
                              }
                        }
                        className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-black/[0.04] mt-1"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            style={
                              pathname === '/settings/custom-font'
                                ? { backgroundColor: 'rgba(255,255,255,0.2)', color: cafeTheme?.accentTextColor || '#FFFFFF' }
                                : {
                                    backgroundColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#111111'} 10%, ${cafeTheme?.sectionBg || '#FFFFFF'})`,
                                    color: cafeTheme?.accentColor || '#111111',
                                  }
                            }
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          >
                            <Type className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold">Custom Font</div>
                            <div className="text-[10.5px] truncate opacity-75">
                              Heading, description & UI fonts
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
                      </button>

                      <div
                        style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                        className="my-1.5 border-t"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setSettingsMenuOpen(false);
                          logout();
                          navigate('/login');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold text-left cursor-pointer transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Hamburger Trigger */}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen((v) => !v)}
          className="xl:hidden p-2 rounded-xl bg-white/10 hover:bg-white/15 text-[#FFF8F2] transition-colors"
          aria-label="Toggle café navigation menu"
        >
          {mobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Responsive Tablet/Mobile Accordion Menu */}
      {mobileDrawerOpen && (
        <div
          style={{ backgroundColor: cafeTheme?.navBg || '#0D0D0D' }}
          className="xl:hidden border-t border-white/10 px-4 py-3 max-h-[80vh] overflow-y-auto space-y-2"
        >
          {!activeStaffPanel && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  navigate('/settings/custom-theme');
                }}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
              >
                <span className="flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Custom Theme
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-80" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  navigate('/settings/custom-font');
                }}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
              >
                <span className="flex items-center gap-2">
                  <Type className="w-4 h-4" />
                  Custom Font
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>
          )}
          {visibleMenus.map((group) => {
            const Icon = group.icon;
            const isOpen = openMenuId === group.id;
            return (
              <div key={group.id} className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenMenuId(isOpen ? null : group.id)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-bold text-[#FFF8F2]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#F59E0B]" />
                    {group.label}
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="bg-[#230E05] px-2 py-1.5 space-y-1 border-t border-white/10">
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMobileDrawerOpen(false);
                            setOpenMenuId(null);
                            navigate(item.path);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-white/10"
                        >
                          <div className="flex items-center gap-2.5">
                            <ItemIcon className="w-3.5 h-3.5 text-[#F8C697]" />
                            <div>
                              <div className="text-xs font-bold text-white">{item.label}</div>
                              <div className="text-[11px] text-[#C8A389]">{item.description}</div>
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-[#C8A389]" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}
