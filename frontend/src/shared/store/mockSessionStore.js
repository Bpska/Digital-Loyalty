import { create } from 'zustand';
import { useAuthStore } from './authStore';

export const ROLES = {
  OWNER: {
    id: 'OWNER',
    label: 'Business Owner',
    badge: 'Owner (All Access)',
    color: 'teal',
    permissions: ['*']
  },
  ADMIN: {
    id: 'ADMIN',
    label: 'Administrator',
    badge: 'Administrator',
    color: 'teal',
    permissions: ['*']
  },
  STAFF: {
    id: 'STAFF',
    label: 'Staff',
    badge: 'Staff',
    color: 'sky',
    permissions: ['dashboard:view', 'restaurant:orders', 'hotel:front-desk', 'hotel:bookings', 'inventory:view']
  },
  MANAGER: {
    id: 'MANAGER',
    label: 'Branch Manager',
    badge: 'Manager',
    color: 'blue',
    permissions: [
      'dashboard:view',
      'reports:view',
      'pos:access',
      'billing:invoices',
      'restaurant:tables',
      'restaurant:orders',
      'restaurant:kds',
      'hotel:front-desk',
      'hotel:manage',
      'hotel:rates',
      'hotel:bookings',
      'hotel:housekeeping',
      'inventory:view',
      'inventory:manage',
      'customers:view',
      'loyalty:view',
      'loyalty:checkin',
      'loyalty:approvals',
      'loyalty:manage'
    ]
  },
  CASHIER: {
    id: 'CASHIER',
    label: 'Cashier / Billing Counter',
    badge: 'Cashier',
    color: 'emerald',
    permissions: [
      'pos:access',
      'billing:invoices',
      'restaurant:tables',
      'restaurant:orders',
      'hotel:front-desk',
      'hotel:bookings',
      'dashboard:view',
      'inventory:view',
      'customers:view',
      'loyalty:view',
      'loyalty:checkin'
    ]
  },
  FRONT_DESK: {
    id: 'FRONT_DESK',
    label: 'Hotel Front Desk Agent',
    badge: 'Front Desk',
    color: 'amber',
    permissions: [
      'hotel:view',
      'hotel:front-desk',
      'hotel:bookings',
      'hotel:inbox',
      'hotel:kyc',
      'hotel:billing',
      'hotel:disputes',
      'hotel:housekeeping',
      'customers:view',
      'pos:access',
      'loyalty:view',
      'loyalty:checkin'
    ]
  },
  NIGHT_AUDITOR: {
    id: 'NIGHT_AUDITOR',
    label: 'Night Auditor & Cashier',
    badge: 'Night Auditor',
    color: 'indigo',
    permissions: [
      'hotel:view',
      'hotel:front-desk',
      'hotel:night_audit',
      'hotel:shift_handover',
      'hotel:billing',
      'billing:invoices',
      'pos:access',
      'hotel:bookings'
    ]
  },
  HOUSEKEEPING: {
    id: 'HOUSEKEEPING',
    label: 'Housekeeping Supervisor',
    badge: 'Housekeeping',
    color: 'teal',
    permissions: [
      'hotel:housekeeping',
      'hotel:maintenance'
    ]
  },
  MAINTENANCE: {
    id: 'MAINTENANCE',
    label: 'Maintenance Technician',
    badge: 'Maintenance',
    color: 'slate',
    permissions: [
      'hotel:maintenance'
    ]
  },
  KITCHEN: {
    id: 'KITCHEN',
    label: 'Kitchen Master / Chef',
    badge: 'Kitchen Staff',
    color: 'orange',
    permissions: [
      'restaurant:kds',
      'restaurant:orders',
      'inventory:view'
    ]
  },
  AUDITOR: {
    id: 'AUDITOR',
    label: 'Chartered Accountant / Auditor',
    badge: 'Auditor (Read Only)',
    color: 'purple',
    permissions: [
      'dashboard:view',
      'reports:view',
      'billing:invoices',
      'inventory:view',
      'settings:audit'
    ]
  }
};

import { branchesApi, settingsApi } from '@/lib/api';

export const BRANCHES = [];

const DEFAULT_MODULES = {
  restaurant: true,
  hotel: false,
  retail: true,
  pharmacy: true,
  clinic: false
};

const DEFAULT_BADGES = {
  approvals: 0,
  liveOrders: 0,
  checkins: 0,
  expiryAlerts: 0,
  hotelPending: 0,
  hotelInboxUnread: 0,
  unreadNotifications: 0
};

const getStoredSession = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('klyro_dev_session');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const saveSession = (state) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      'klyro_dev_session',
      JSON.stringify({
        role: state.role,
        businessCategory: state.businessCategory,
        modules: state.modules,
        activeBranchId: state.activeBranchId,
        isOnline: state.isOnline
      })
    );
    if (state.businessCategory) {
      localStorage.setItem('klyro_business_category', state.businessCategory);
    }
  } catch (e) {}
};

const getStoredUserCategory = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('user');
    if (raw && raw !== 'null' && raw !== 'undefined') {
      const u = JSON.parse(raw);
      const cat = u?.businessCategory || u?.business?.category || u?.memberships?.[0]?.business?.category || u?.category;
      if (cat) return String(cat).trim().toUpperCase();
    }
  } catch (e) {}
  return null;
};

const getCategoryModules = (cat) => {
  const norm = String(cat || '').toUpperCase();
  if (norm === 'HOTEL' || norm.includes('HOTEL') || norm.includes('RESORT') || norm.includes('LODGE')) {
    return { restaurant: false, hotel: true, retail: false, pharmacy: false, clinic: false };
  }
  if (norm === 'RESTAURANT' || norm.includes('REST') || norm.includes('DINE')) {
    return { restaurant: true, hotel: false, retail: false, pharmacy: false, clinic: false };
  }
  if (norm === 'CAFE' || norm.includes('CAFE') || norm.includes('COFFEE') || norm.includes('BAKERY')) {
    return { restaurant: true, hotel: false, retail: true, pharmacy: false, clinic: false };
  }
  if (norm === 'PHARMACY' || norm.includes('PHARM')) {
    return { restaurant: false, hotel: false, retail: false, pharmacy: true, clinic: true };
  }
  if (norm === 'KIRANA' || norm === 'RETAIL' || norm.includes('KIRANA') || norm.includes('RETAIL')) {
    return { restaurant: false, hotel: false, retail: true, pharmacy: false, clinic: false };
  }
  if (norm === 'SALON' || norm.includes('SALON') || norm.includes('SPA') || norm.includes('PARLOUR')) {
    return { restaurant: false, hotel: false, retail: false, pharmacy: false, clinic: false, salon: true };
  }
  return { restaurant: true, hotel: false, retail: false, pharmacy: false, clinic: false };
};

const userCategory = getStoredUserCategory();
const explicitCategory = typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null;
const initialSaved = getStoredSession();

let rawCategory = (
  userCategory ||
  explicitCategory ||
  initialSaved?.businessCategory ||
  'CAFE'
).toUpperCase();

const initialCategory = rawCategory || 'CAFE';

const initialModules = getCategoryModules(initialCategory);

let _branchesInFlight = null;
let _lastBranchesFetchAt = 0;

export const useMockSessionStore = create((set, get) => ({
  role: import.meta.env.DEV ? (initialSaved?.role || 'OWNER') : 'OWNER',
  businessCategory: initialCategory,
  modules: initialModules,
  activeBranchId: initialSaved?.activeBranchId || null,
  branches: BRANCHES,
  isOnline: initialSaved?.isOnline !== undefined ? initialSaved.isOnline : true,
  queuedBillsCount: 0,
  devBarOpen: false,
  badges: DEFAULT_BADGES,

  loadBranches: async (force = false) => {
    const now = Date.now();
    if (!force && get().branches?.length > 0 && now - _lastBranchesFetchAt < 5000) {
      return get().branches;
    }
    if (_branchesInFlight) {
      return _branchesInFlight;
    }
    _branchesInFlight = (async () => {
      try {
        const res = await branchesApi.getBranches();
        const list = Array.isArray(res) ? res : (res?.data || []);
        _lastBranchesFetchAt = Date.now();
        if (list && list.length > 0) {
          const formatted = list.map((b) => ({
            id: b.id,
            name: b.name,
            addressLine1: b.addressLine1 || '',
            city: b.city || b.location || '',
            state: b.state || '',
            postalCode: b.postalCode || '',
            latitude: b.latitude !== null && b.latitude !== undefined && b.latitude !== '' ? Number(b.latitude) : null,
            longitude: b.longitude !== null && b.longitude !== undefined && b.longitude !== '' ? Number(b.longitude) : null,
            gstin: b.gstin || '',
            type: b.type || '',
            activeRegisters: b.activeRegisters || 0
          }));
          set({ branches: formatted });
          if (!list.some((b) => b.id === get().activeBranchId)) {
            set({ activeBranchId: formatted[0].id });
          }
        }
      } catch (err) {
        console.warn('Could not load remote branches:', err);
      } finally {
        _branchesInFlight = null;
      }
    })();
    return _branchesInFlight;
  },

  setRole: (role) => {
    const authenticatedRole = useAuthStore.getState().user?.membershipRole;
    const nextRole = import.meta.env.DEV ? role : authenticatedRole;
    if (!nextRole || !ROLES[nextRole]) return;
    set({ role: nextRole });
    saveSession(get());
  },

  setBusinessCategory: (rawCategory) => {
    const category = String(rawCategory || 'CAFE').trim().toUpperCase();
    let tunedModules = { ...get().modules };
    if (category === 'CAFE' || category.includes('CAFE')) {
      tunedModules = { restaurant: true, hotel: false, retail: false, pharmacy: false, clinic: false };
    } else if (category === 'CUSTOM') {
      tunedModules = { restaurant: true, hotel: false, retail: true, pharmacy: true, clinic: false };
    } else if (category === 'HOTEL' || category.includes('HOTEL') || category.includes('RESORT') || category.includes('LODGE')) {
      tunedModules = { restaurant: false, hotel: true, retail: false, pharmacy: false, clinic: false };
    } else if (category === 'PHARMACY' || category.includes('PHARMACY')) {
      tunedModules = { restaurant: false, hotel: false, retail: false, pharmacy: true, clinic: true };
    } else if (category === 'KIRANA' || category === 'RETAIL' || category.includes('KIRANA')) {
      tunedModules = { restaurant: false, hotel: false, retail: true, pharmacy: false, clinic: false };
    } else if (category === 'SALON' || category.includes('SALON') || category.includes('SPA') || category.includes('PARLOUR')) {
      tunedModules = { restaurant: false, hotel: false, retail: false, pharmacy: false, clinic: false, salon: true };
    } else if (category === 'RESTAURANT') {
      tunedModules = { restaurant: true, hotel: false, retail: false, pharmacy: false, clinic: false };
    }
    set({ businessCategory: category, modules: tunedModules });
    saveSession(get());
  },

  toggleModule: (moduleKey) => {
    const nextModules = {
      ...get().modules,
      [moduleKey]: !get().modules[moduleKey]
    };
    set({ modules: nextModules });
    saveSession(get());
  },

  setActiveBranch: (activeBranchId) => {
    set({ activeBranchId });
    saveSession(get());
  },

  setIsOnline: (isOnline) => {
    set({ isOnline });
    saveSession(get());
  },

  toggleOnline: () => {
    const next = !get().isOnline;
    set({ isOnline: next });
    saveSession(get());
  },

  setDevBarOpen: (devBarOpen) => set({ devBarOpen }),

  setBadge: (key, count) => {
    set((state) => ({
      badges: { ...state.badges, [key]: count }
    }));
  },

  setBadges: (badges) => {
    set((state) => ({
      badges: { ...state.badges, ...badges }
    }));
  },

  getActiveBranch: () => {
    const { activeBranchId, branches } = get();
    return branches.find((b) => b.id === activeBranchId) || branches[0];
  },

  hasPermission: (permission) => {
    if (!permission) return true;
    const { role } = get();
    const roleDef = ROLES[role];
    if (!roleDef) return false;
    if (roleDef.permissions.includes('*') || roleDef.permissions.includes('all')) return true;
    return roleDef.permissions.includes(permission);
  },

  checkAccess: (path, sessionRole) => {
    const { role: currentRole, modules, businessCategory } = get();
    const role = sessionRole || currentRole;
    if (role === 'OWNER' || role === 'ADMIN') return { allowed: true };

    if (path.startsWith('/settings/staff') || path.startsWith('/settings/create-staff-panel') ||
        path.startsWith('/hotel/staff') || path.startsWith('/hotel/settings/staff') ||
        path.startsWith('/hotel/settings/create-staff-panel') || path.startsWith('/salon/staff')) {
      return { allowed: false, reason: 'Staff management requires an owner or administrator account.' };
    }

    if (path === '/salon/services/new' && role !== 'MANAGER') {
      return { allowed: false, reason: 'Adding Salon services requires a manager or administrator account.' };
    }

    // 1. Module requirement checks
    if (path.startsWith('/hotel') && !modules.hotel) {
      return {
        allowed: false,
        reason: 'The Hotel PMS module is currently disabled for your store. Enable it under Business Types & Modules in Settings.',
        moduleRequired: 'hotel'
      };
    }
    if (path.startsWith('/restaurant') && !modules.restaurant) {
      return {
        allowed: false,
        reason: 'The Restaurant & Dine-in module is currently disabled. Enable it under Settings to access Floor Plan, Tables and KDS.',
        moduleRequired: 'restaurant'
      };
    }
    if (path.startsWith('/pos/pharmacy') && !modules.pharmacy) {
      return {
        allowed: false,
        reason: 'The Pharmacy Retail module is disabled for this outlet.',
        moduleRequired: 'pharmacy'
      };
    }
    if (path.startsWith('/pos/clinic') && !modules.clinic) {
      return {
        allowed: false,
        reason: 'The Clinic OPD module is disabled for this outlet.',
        moduleRequired: 'clinic'
      };
    }

    // 2. Role-specific route mapping & permission checks
    if (role === 'CASHIER') {
      const allowedCashierPaths = [
        '/dashboard',
        '/pos',
        '/restaurant/tables',
        '/billing/invoices',
        '/customers',
        '/loyalty/rewards',
        '/loyalty/coupons',
        '/loyalty/checkins',
        ...(/SALON|SPA|PARLOUR|BEAUTY/.test(businessCategory) ? ['/salon/services'] : []),
        ...(/KIRANA|RETAIL|GROCERY|SUPERMARKET/.test(businessCategory) ? ['/kirana/instant-bill', '/kirana/products', '/kirana/bill-history'] : []),
        ...(/HOTEL|STAY|RESORT|LODGE/.test(businessCategory) ? ['/hotel/front-desk'] : [])
      ];
      const isAllowed = allowedCashierPaths.some(
        (prefix) => path === prefix || path.startsWith(prefix + '/')
      );
      if (!isAllowed) {
        return {
          allowed: false,
          reason: 'Your Cashier account does not have authorization to view financial analytics, inventory ordering, staff records, or system settings.',
          roleRestricted: 'CASHIER'
        };
      }
    }

    if (role === 'FRONT_DESK') {
      const allowedFrontDeskPaths = [
        '/dashboard',
        '/hotel',
        '/pos/counter',
        '/customers',
        '/loyalty/checkins',
        '/loyalty/coupons'
      ];
      const isAllowed = allowedFrontDeskPaths.some(
        (prefix) => path === prefix || path.startsWith(prefix + '/')
      );
      if (!isAllowed) {
        return {
          allowed: false,
          reason: 'Front Desk staff have permissions for Hotel operations, Room Check-in / Folios, and guest loyalty lookups only.',
          roleRestricted: 'FRONT_DESK'
        };
      }
    }

    if (role === 'KITCHEN' && /CAFE|RESTAURANT|DINING|COFFEE|BAKERY/.test(businessCategory)) {
      const allowedKitchenPaths = [
        '/restaurant/kds',
        '/restaurant/live-orders',
        '/inventory/stock'
      ];
      const isAllowed = allowedKitchenPaths.some(
        (prefix) => path === prefix || path.startsWith(prefix + '/')
      );
      if (!isAllowed) {
        return {
          allowed: false,
          reason: 'Kitchen Display Terminal is locked exclusively to Kitchen Orders, KDS, and stock availability view.',
          roleRestricted: 'KITCHEN'
        };
      }
    }

    if (role === 'AUDITOR') {
      const forbiddenAuditorPaths = [
        '/pos/terminal',
        '/pos/counter',
        '/hotel/rates/bulk-update',
        '/restaurant/tables',
        '/settings/modules',
        '/settings/staff',
        '/inventory/items/new',
        '/inventory/stock/adjust'
      ];
      const isForbidden = forbiddenAuditorPaths.some(
        (prefix) => path === prefix || path.startsWith(prefix + '/')
      );
      if (isForbidden) {
        return {
          allowed: false,
          reason: 'Auditors hold read-only ledger audit permissions. Active point-of-sale entries, rate changes, and operational edits are restricted.',
          roleRestricted: 'AUDITOR'
        };
      }
    }

    return { allowed: true };
  }
}));
