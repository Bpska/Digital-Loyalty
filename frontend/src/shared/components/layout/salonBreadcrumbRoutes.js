const SALON_SECTION_HOME = {
  'discovery-explore': '/salon/lane-map',
  'salon-overview': '/salon/dashboard',
  'salon-services': '/salon/services',
  'salon-bookings-section': '/salon/bookings',
  'salon-payments-section': '/salon/payments',
  'salon-loyalty-section': '/salon/loyalty/members',
  'salon-staff': '/salon/staff',
};

const LOYALTY_ALIASES = {
  '/salon/loyalty': ['VIP Client Members', '/salon/loyalty/members'],
  '/salon/loyalty/settings': ['Loyalty Rules & Tiers', '/salon/loyalty/rules'],
  '/salon/loyalty/rewards': ['Rewards', '/salon/loyalty/rewards'],
  '/salon/loyalty/checkins': ['Client Check-ins', '/salon/loyalty/checkins'],
};

/** Resolve actual navigation labels and destinations, never raw IDs as page names. */
export function getSalonBreadcrumbs(pathname, menus) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const root = { label: 'Salon Owner Panel', path: '/salon/dashboard' };
  if (path === '/salon/weekly-report') return [root, { label: 'Profile', path: '/account/profile' }, { label: 'Weekly Report', path }];
  if (path === '/salon' || path === '/salon/dashboard') {
    return [root, { label: 'Salon Dashboard', path: '/salon/dashboard' }];
  }
  const match = menus.flatMap(group => (group.items || []).map(item => ({ group, item })))
    .filter(({ item }) => path === item.path || path.startsWith(`${item.path}/`))
    .sort((a, b) => b.item.path.length - a.item.path.length)[0];
  if (match) {
    const { group, item } = match;
    const trail = [root,
      { label: group.label, path: SALON_SECTION_HOME[group.id] || group.directPath || group.items[0].path },
      { label: item.label, path: item.path },
    ];
    if (path !== item.path) trail.push({ label: item.id === 'salon-staff-salary' ? 'Salary Details' : 'Details', path });
    return trail;
  }
  if (LOYALTY_ALIASES[path]) {
    const [label, destination] = LOYALTY_ALIASES[path];
    return [root, { label: 'VIP Loyalty & Offers', path: '/salon/loyalty/members' }, { label, path: destination }];
  }
  const profiles = {
    '/account': 'Owner Profile',
    '/account/profile': 'Owner Profile',
    '/settings/business': 'My Business Profile',
    '/settings/profile': 'My Business Profile',
    '/business/profile': 'My Business Profile',
    '/settings/heylane-page': 'My Business Profile',
    '/my-heylane-page': 'My Business Profile',
  };
  if (profiles[path]) return [root, { label: 'Profile', path: '/account/profile' }, { label: profiles[path], path }];
  const settings = {
    '/settings/custom-theme': 'Custom Theme',
    '/settings/custom-font': 'Custom Font',
    '/settings/create-staff-panel': 'Staff Login Panels',
    '/settings/staff': 'Staff & Roles',
    '/settings/printers': 'Printers & Terminals',
    '/settings/audit': 'Audit Log',
    '/account/notifications': 'Notifications',
    '/shared/command-palette': 'Quick Navigation',
  };
  return [root, { label: 'Business Settings', path: '/settings/business' }, { label: settings[path] || 'Settings', path }];
}
