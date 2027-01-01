import { getSalonBreadcrumbs } from './salonBreadcrumbRoutes.js';
import {
  brandFoodPanelText,
  getFoodPanelBrand,
  isHotelStayCategory,
  isRestroCafeCategory,
  isRestroHotelCategory,
  normalizeBusinessCategory,
} from '@/shared/utils/businessPanel';

export function getOwnerPanelKind(category = '') {
  const value = normalizeBusinessCategory(category);
  if (/SALON|SPA|PARLOUR|BEAUTY/.test(value)) return 'SALON';
  if (isRestroCafeCategory(value)) return 'CAFE';
  if (isRestroHotelCategory(value)) return 'RESTAURANT';
  if (isHotelStayCategory(value)) return 'HOTEL';
  if (/CAFE|COFFEE|BAKERY/.test(value)) return 'CAFE';
  if (/RESTAURANT|REST|DINE/.test(value)) return 'RESTAURANT';
  return null;
}

const SECTION_HOME = {
  CAFE: {
    'discovery-explore': '/restaurant/lane-map',
    'cafe-overview': '/restaurant/dashboard',
    inventory: '/restaurant/stock/count',
    'table-management': '/restaurant/tables',
    billing: '/pos/tables',
    'cafe-finance': '/restaurant/finance/revenue',
    loyalty: '/customers',
    'cafe-staff-payroll': '/restaurant/staff',
  },
  HOTEL: {
    'discovery-explore': '/hotel/lane-map',
    'hotel-overview': '/hotel/dashboard',
    'front-office': '/hotel/front-desk/dashboard',
    'rooms-inventory': '/hotel/rooms',
    'billing-backoffice': '/hotel/finance/guest-bills',
    'hotel-loyalty': '/customers/loyalty',
    'hotel-staff-payroll': '/hotel/staff',
  },
};

const PROFILE_PAGES = {
  '/account': 'Owner Profile', '/account/profile': 'Owner Profile',
  '/settings/business': 'My Business Profile', '/settings/profile': 'My Business Profile',
  '/business/profile': 'My Business Profile', '/settings/heylane-page': 'My Business Profile',
  '/my-heylane-page': 'My Business Profile',
};
const SETTINGS_PAGES = {
  '/settings/custom-theme': 'Custom Theme', '/settings/custom-font': 'Custom Font',
  '/settings/staff-panels': 'Staff Login Panels', '/settings/create-staff-panel': 'Staff Login Panels',
  '/settings/staff': 'Staff & Roles', '/settings/printers': 'Printers & Terminals',
  '/settings/audit': 'Audit Log', '/account/notifications': 'Notifications',
  '/shared/command-palette': 'Quick Navigation',
};
const DETAIL_LABELS = {
  edit: 'Edit', new: 'Add New', replies: 'Replies', broadcasts: 'Broadcasts',
  'auto-replies': 'Auto Replies', messages: 'Guest Messages', ledger: 'Ledger',
  commissions: 'Commissions', settlements: 'Settlements', verifications: 'ID Verifications',
  rules: 'Rules', 'police-register': 'Police Register', 'no-shows': 'No-Shows',
  cancellations: 'Cancellations', claims: 'Damage Claims',
  deals: 'Deals', campaigns: 'Campaigns', coupons: 'Coupons',
  'extra-pax': 'Extra Guests', addons: 'Add-ons', 'stop-sell': 'Stop-Sell',
};

/** Menu labels are the source of truth, including for routes shared by owner panels. */
export function getOwnerBreadcrumbs(pathname, category, menus) {
  const kind = getOwnerPanelKind(category);
  if (kind === 'SALON') return getSalonBreadcrumbs(pathname, menus);
  if (!kind) return [];
  const hotel = kind === 'HOTEL';
  const home = hotel ? '/hotel/dashboard' : '/restaurant/dashboard';
  const foodBrand = getFoodPanelBrand(category);
  const root = {
    label: hotel
      ? 'Hotel Owner Panel'
      : isRestroCafeCategory(category) || isRestroHotelCategory(category)
        ? foodBrand.ownerPanelLabel
        : kind === 'RESTAURANT'
          ? 'Restaurant Owner Panel'
          : 'Café Owner Panel',
    path: home,
  };
  const labelFor = (text) => (hotel ? text : brandFoodPanelText(text, category));
  let path = pathname.replace(/\/+$/, '') || '/';
  if (!hotel) path = path.replace(/^\/cafe(?=\/|$)/, '/restaurant').replace(/^\/billing\//, '/pos/');
  const aliases = hotel ? {
    '/hotel': home,
    '/hotel/bookings': '/hotel/front-desk/bookings',
    '/hotel/front-desk': '/hotel/front-desk/room-allocation',
    '/hotel/front-desk/allocation': '/hotel/front-desk/room-allocation',
    '/hotel/front-desk/today': '/hotel/front-desk/dashboard',
    '/hotel/finance': '/hotel/finance/guest-bills',
    '/hotel/payments': '/hotel/finance/guest-bills',
    '/hotel/rooms-types': '/hotel/rooms',
    '/hotel/kyc-compliance': '/hotel/front-desk/police-register',
    '/hotel/settings/staff-roles': '/hotel/staff',
    '/hotel/settings/create-staff-panel': '/settings/staff-panels',
  } : { '/restaurant': home, '/pos/bill-history': '/pos/history', '/inventory/items': '/inventory/items/new', '/restaurant/stock': '/restaurant/stock/count' };
  path = aliases[path] || path;
  if (!hotel && ['/pos/bill', '/pos/standalone/bill'].includes(path)) {
    return [root, { label: 'POS & Billing', path: '/pos/items' }, { label: 'Checkout', path }];
  }
  if (path === home) return [root, { label: hotel ? 'Hotel Dashboard' : 'Operations Dashboard', path: home }];
  if (!hotel && path === '/restaurant/weekly-report') return [root, { label: 'Profile', path: '/account/profile' }, { label: 'Weekly Report', path }];
  if (hotel && path === '/hotel/weekly-report') return [root, { label: 'Profile', path: '/account/profile' }, { label: 'Weekly Report', path }];

  // Booking IDs and table IDs stay in destinations, never in the visible labels.
  if (hotel && /^\/hotel\/bookings\/[^/]+(?:\/(grc|folio))?$/.test(path)) {
    const bookingPath = path.split('/').slice(0, 4).join('/');
    const trail = [root, { label: 'Front Desk', path: '/hotel/front-desk/dashboard' },
      { label: 'Bookings & Guests', path: '/hotel/front-desk/bookings' },
      { label: 'Booking Details', path: bookingPath }];
    if (path.endsWith('/grc')) trail.push({ label: 'Guest Registration', path });
    if (path.endsWith('/folio')) trail.push({ label: 'Guest Folio & Checkout', path });
    return trail;
  }
  if (!hotel && /^\/restaurant\/tables\/[^/]+\/order$/.test(path)) {
    return [root, { label: 'Table Management', path: '/restaurant/tables' }, { label: 'Table Order', path }];
  }
  const match = menus.flatMap(group => (group.items || []).map(item => ({ group, item })))
    .filter(({ item }) => path === item.path || path.startsWith(`${item.path}/`))
    .sort((a, b) => b.item.path.length - a.item.path.length)[0];
  if (match) {
    const { group, item } = match;
    const trail = [root,
      { label: labelFor(group.label), path: SECTION_HOME[hotel ? 'HOTEL' : 'CAFE'][group.id] || group.directPath || group.items[0].path },
      { label: labelFor(item.label), path: item.path }];
    if (path !== item.path) {
      const last = path.split('/').at(-1);
      const label = DETAIL_LABELS[last] || (item.id === 'customers-dir' ? 'Customer Profile' : 'Details');
      trail.push({ label, path });
    }
    return trail;
  }
  if (PROFILE_PAGES[path]) return [root, { label: 'Profile', path: '/account/profile' }, { label: PROFILE_PAGES[path], path }];
  const extraPages = hotel ? {
    '/hotel/rates-availability': ['Room Management', '/hotel/rooms', 'Rates & Availability'],
    '/hotel/rates/bulk-update': ['Room Management', '/hotel/rooms', 'Bulk Rate Update'],
    '/reports/hotel': ['Finance & Accounts', '/hotel/finance/guest-bills', 'Performance Reports'],
    '/hotel/operations/night-audit': ['Finance & Accounts', '/hotel/finance/guest-bills', 'Night Audit'],
    '/hotel/operations/shift-handover': ['Finance & Accounts', '/hotel/finance/guest-bills', 'Shift Handover'],
    '/hotel/operations/maintenance': ['Room Management', '/hotel/rooms', 'Maintenance'],
    '/hotel/disputes': ['Finance & Accounts', '/hotel/finance/refunds-damage', 'Disputes & Claims'],
    '/hotel/kyc-compliance': ['Front Desk', '/hotel/front-desk/dashboard', 'Guest ID Verification'],
    '/hotel/hourly-stays': ['Room Management', '/hotel/rooms', 'Extra Guests & Add-ons'],
    '/hotel/restrictions': ['Room Management', '/hotel/rooms', 'Restrictions & Stop-Sell'],
    '/customers': ['VIP Loyalty & Offers', '/customers/loyalty', 'Guests Directory'],
    '/loyalty/approvals': ['VIP Loyalty & Offers', '/customers/loyalty', 'Loyalty Approvals'],
  } : {
    '/restaurant/pos': ['POS & Billing System', '/pos/tables', 'Restaurant POS'],
    '/restaurant/customer-display': ['POS & Billing System', '/pos/tables', 'Customer Display'],
    '/restaurant/recipes': ['Inventory System', '/inventory/categories', 'Recipes'],
    '/restaurant/erp-sync': ['Inventory System', '/inventory/categories', 'ERP Sync'],
    '/pos/counter': ['POS & Billing System', '/pos/tables', 'Counter Checkout'],
    '/pos/terminal': ['POS & Billing System', '/pos/tables', 'Billing Terminal'],
    '/loyalty/rewards': ['Customer & Loyalty', '/customers', 'Rewards'],
    '/loyalty/checkins': ['Customer & Loyalty', '/customers', 'QR Check-ins'],
    '/loyalty/approvals': ['Customer & Loyalty', '/customers', 'Loyalty Approvals'],
  };
  const extraPath = Object.keys(extraPages).filter(key => path === key || path.startsWith(`${key}/`)).sort((a, b) => b.length - a.length)[0];
  if (extraPath) {
    const [section, destination, label] = extraPages[extraPath];
    const trail = [root, { label: section, path: destination }, { label, path: extraPath }];
    if (path !== extraPath) trail.push({ label: DETAIL_LABELS[path.split('/').at(-1)] || 'Details', path });
    return trail;
  }
  return [root, { label: 'Business Settings', path: '/settings/business' }, { label: SETTINGS_PAGES[path] || 'Settings', path }];
}
