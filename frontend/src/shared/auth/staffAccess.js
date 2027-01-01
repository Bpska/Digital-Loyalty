export function staffLanding(panel, fallback = '/states/permission-denied') {
  const paths = panel?.allowedPaths || [];
  const preferred = panel?.preferredPath || panel?.homePath || panel?.landingPath;
  if (preferred && paths.includes(preferred)) return preferred;
  const isManager = String(panel?.roleTag || panel?.role || '').toUpperCase() === 'MANAGER';
  const hasHotelDashboard = panel?.allowedItems?.includes('hotel-dashboard') || panel?.allowedSections?.includes('hotel-dashboard');
  if (isManager && hasHotelDashboard && paths.includes('/hotel/dashboard')) return '/hotel/dashboard';
  return paths[0] || fallback;
}

export function staffCanNavigate(panel, pathname) {
  if (!panel) return true;
  const rawPath = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const aliases = { '/hotel/front-desk/check-in': '/hotel/front-desk/bookings', '/hotel/front-desk/guests': '/hotel/front-desk/bookings', '/hotel/front-desk/revenue-reports': '/hotel/front-desk/revenue-dashboard', '/hotel/revenue': '/hotel/dashboard/revenue', '/hotel/pricing/reports': '/hotel/dashboard/revenue', '/hotel/pricing/revenue-dashboard': '/hotel/dashboard/revenue', '/hotel/pricing/booking-sources': '/hotel/dashboard/revenue' };
  const path = aliases[rawPath] || rawPath;
  if (path === '/account/profile' || path === '/help' || path === '/states/permission-denied') return true;
  if (['/pos/bill', '/billing/bill', '/pos/standalone/bill'].includes(path)) return panel.allowedItems?.some(id => ['billing-items', 'billing-tables', 'billing-bill'].includes(id)) || false;
  if (path.startsWith('/customers/') && panel.allowedItems?.includes('salon-loyalty-members')) return true;
  // Cafe and restaurant addresses open the same pages, so either form of a permitted path counts.
  const forms = [path, path.replace(/^\/cafe(?=\/)/, '/restaurant'), path.replace(/^\/restaurant(?=\/)/, '/cafe')];
  const match = (panel.routeCatalog || []).filter(item => forms.some(form => form === item.path || form.startsWith(`${item.path}/`))).sort((a, b) => b.path.length - a.path.length)[0];
  return Boolean(match && (panel.allowedItems?.includes(match.id) || (match.id === 'hotel-frontdesk-bookings' && panel.allowedItems?.some(id => ['hotel-frontdesk-guests', 'hotel-frontdesk-checkin'].includes(id))) || (match.id === 'hotel-frontdesk-revenue-dash' && panel.allowedItems?.includes('hotel-frontdesk-revenue-reports'))));
}

export function filterStaffMenus(menus, panel) {
  if (!panel) return menus;
  const allowed = new Set((panel.allowedItems || []).map(id => ['hotel-frontdesk-guests', 'hotel-frontdesk-checkin'].includes(id) ? 'hotel-frontdesk-bookings' : id === 'hotel-frontdesk-revenue-reports' ? 'hotel-frontdesk-revenue-dash' : id));
  return menus.map(group => ({ ...group, items: (group.items || []).filter(item => allowed.has(item.staffId || item.id)) })).filter(group => group.items.length);
}

export function staffSidebarGroups(panel, icon) {
  return (panel.navigation || []).map(group => ({ ...group, title: group.label, icon, items: group.items.map(item => ({ ...item, icon })) }));
}
