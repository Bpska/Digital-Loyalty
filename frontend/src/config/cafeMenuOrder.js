// One order for every cafe menu: most used first, least used last.
const SECTIONS = ['cafe-overview', 'billing', 'table-management', 'inventory', 'cafe-finance', 'loyalty', 'discovery-explore', 'cafe-staff-payroll'];
const ITEMS = [
  'cafe-dashboard',
  'billing-items', 'billing-tables', 'billing-history',
  'waiter-floor', 'tables-floor', 'live-orders', 'kds', 'create-table',
  'stock-manage', 'stock-items', 'inventory-add', 'stock-recipes', 'stock-vendors', 'inventory-categories', 'stock-history',
  'cafe-finance-revenue', 'cafe-finance-aov',
  'customers-dir', 'loyalty-coupons', 'customers-loyalty', 'loyalty-vip-pass', 'loyalty-rewards', 'loyalty-settings',
  'lane-vibe-global', 'lane-chat-global', 'lane-map-global', 'own-heylane-page',
  'cafe-staff-attendance', 'cafe-staff-all', 'cafe-staff-salary', 'cafe-staff-add', 'create-staff-panel',
];

// Anything not listed keeps its place after the listed entries.
const rank = (list, id) => { const index = list.indexOf(id); return index < 0 ? list.length : index; };
const byRank = (list) => (a, b) => rank(list, a.id) - rank(list, b.id);

export function orderCafeMenus(groups) {
  return [...groups].sort(byRank(SECTIONS)).map((group) => ({ ...group, items: [...(group.items || [])].sort(byRank(ITEMS)) }));
}
