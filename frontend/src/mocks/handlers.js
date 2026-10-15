import { http, HttpResponse } from 'msw';

// In-memory store for notifications so mutations (mark as read, clear) work realistically
let notificationsState = [
  {
    id: 'notif_1',
    category: 'orders',
    title: 'New Dine-In Order #K-208',
    message: 'Table T-4 added 3 items: Paneer Tikka (x1), Butter Naan (x2), Masala Chai (x2). Sent to KDS.',
    time: '2m ago',
    unread: true,
    link: '/restaurant/live-orders',
    type: 'teal'
  },
  {
    id: 'notif_2',
    category: 'alerts',
    title: 'Low Stock Reorder Alert',
    message: 'Paracetamol 500mg (Batch EXP-2026) reached reorder threshold (14 strips remaining).',
    time: '12m ago',
    unread: true,
    link: '/inventory/expiry',
    type: 'amber'
  },
  {
    id: 'notif_3',
    category: 'hotel',
    title: 'Hotel Check-out Due',
    message: 'Room 302 (Ramesh Kothari) check-out scheduled for 11:00 AM. Unsettled folio ₹4,250.',
    time: '24m ago',
    unread: true,
    link: '/hotel/front-desk/today',
    type: 'blue'
  },
  {
    id: 'notif_4',
    category: 'loyalty',
    title: 'Loyalty Reward Redeemed',
    message: 'Rahul Patnaik redeemed "Free Cappuccino" voucher at Counter 1 (OTP verified).',
    time: '1h ago',
    unread: false,
    link: '/loyalty/rewards',
    type: 'purple'
  },
  {
    id: 'notif_5',
    category: 'alerts',
    title: 'Thermal Printer Offline',
    message: 'Receipt Printer "Kitchen 80mm KOT" disconnected from IP 192.168.1.104.',
    time: '2h ago',
    unread: false,
    link: '/settings/printers',
    type: 'red'
  }
];

const SEARCH_CATALOGUE = [
  // Screens
  { type: 'screen', title: 'Executive Dashboard', path: '/dashboard', section: 'Core', keywords: 'kpi revenue sales today covers' },
  { type: 'screen', title: "Today's Shift Performance", path: '/dashboard/today', section: 'Core', keywords: 'live real-time today shift register' },
  { type: 'screen', title: 'Fast Billing & POS Terminal', path: '/pos/terminal', section: 'Billing', keywords: 'barcode checkout scanner split payment invoice cash upi', shortcut: 'F2' },
  { type: 'screen', title: 'Counter Quick Billing', path: '/pos/counter', section: 'Billing', keywords: 'quick bill token order express' },
  { type: 'screen', title: 'Pharmacy Retail POS (Sanjeevani)', path: '/pos/pharmacy', section: 'Billing', keywords: 'rx medicine prescription batch expiry doctor' },
  { type: 'screen', title: 'Clinic OPD Billing', path: '/pos/clinic', section: 'Billing', keywords: 'consultation doctor token opd patient vitals' },
  { type: 'screen', title: 'Tax & Invoices Master Ledger', path: '/billing/invoices', section: 'Billing', keywords: 'gst invoices credit notes receipts e-way gstr-1' },
  { type: 'screen', title: 'Tables & Floor Plan Seating', path: '/restaurant/tables', section: 'Restaurant', keywords: 'dine-in table floor plan seating merge table' },
  { type: 'screen', title: 'Live Orders Kanban Board', path: '/restaurant/live-orders', section: 'Restaurant', keywords: 'active running kot kitchen orders delivery swiggy' },
  { type: 'screen', title: 'Kitchen Display Terminal (KDS)', path: '/restaurant/kds', section: 'Restaurant', keywords: 'chef cooks screen fullscreen station orders' },
  { type: 'screen', title: 'Hotel Front Desk & Rooms Grid', path: '/hotel/front-desk', section: 'Hotel PMS', keywords: 'checkin checkout vacant occupied clean dirty guest folio' },
  { type: 'screen', title: 'Rooms & Types Configuration', path: '/hotel/rooms-types', section: 'Hotel PMS', keywords: 'deluxe suite standard rates inventory pricing' },
  { type: 'screen', title: 'Rates & Availability Matrix', path: '/hotel/rates-availability', section: 'Hotel PMS', keywords: 'tariff bulk update calendar stop sell min stay' },
  { type: 'screen', title: 'Hotel Bookings Directory', path: '/hotel/bookings', section: 'Hotel PMS', keywords: 'reservation direct ota agoda booking.com mmt' },
  { type: 'screen', title: 'Housekeeping Board', path: '/hotel/housekeeping', section: 'Hotel PMS', keywords: 'maids cleaning inspect maintenance out of order' },
  { type: 'screen', title: 'Room Assignment Tape Chart', path: '/hotel/tape-chart', section: 'Hotel PMS', keywords: 'gantt timeline drag drop rooms stay' },
  { type: 'screen', title: 'Items Inventory Directory', path: '/inventory/items', section: 'Inventory', keywords: 'products stock sku hsn sac cost gst slab' },
  { type: 'screen', title: 'Stock Levels & Reorder Ledger', path: '/inventory/stock', section: 'Inventory', keywords: 'low stock minimum quantity valuation' },
  { type: 'screen', title: 'Pharmacy Expiry Alert Dashboard', path: '/inventory/expiry', section: 'Inventory', keywords: 'batch near expiry 30 60 90 days returns rtv' },
  { type: 'screen', title: 'Suppliers & Vendor Accounts', path: '/inventory/suppliers', section: 'Inventory', keywords: 'vendors purchase payable ledger' },
  { type: 'screen', title: 'Purchase Orders & Inbound GRN', path: '/inventory/purchases', section: 'Inventory', keywords: 'po grn invoice inwards receiving' },
  { type: 'screen', title: 'Customers Directory & CRM', path: '/customers', section: 'Loyalty', keywords: 'phone vips wallets visits points balance' },
  { type: 'screen', title: 'Loyalty Program Rules', path: '/loyalty/settings', section: 'Loyalty', keywords: 'cashback tiers bronze silver gold expiration' },
  { type: 'screen', title: 'Offers & Promo Coupons', path: '/loyalty/coupons', section: 'Loyalty', keywords: 'discount voucher campaign flat pct' },
  { type: 'screen', title: 'Rewards Catalogue', path: '/loyalty/rewards', section: 'Loyalty', keywords: 'free items redeem counter catalog' },
  { type: 'screen', title: 'Check-ins Queue (Fraud Engine)', path: '/loyalty/checkins', section: 'Loyalty', keywords: 'suspicious radius geolocation scan repeat' },
  { type: 'screen', title: 'Manual Approvals Queue', path: '/loyalty/approvals', section: 'Loyalty', keywords: 'pending request credit points bill upload' },
  { type: 'screen', title: 'Business Modules & Multi-Verticals', path: '/settings/modules', section: 'Settings', keywords: 'toggle cafe restaurant hotel pharmacy clinic retail' },
  { type: 'screen', title: 'Staff, Roles & Permissions Matrix', path: '/settings/staff', section: 'Settings', keywords: 'rbac cashier manager pin security access' },
  { type: 'screen', title: 'Printers & POS Hardware', path: '/settings/printers', section: 'Settings', keywords: 'thermal 80mm kot usb lan bluetooth printer' },
  { type: 'screen', title: 'Audit Trail & Event Logs', path: '/settings/audit', section: 'Settings', keywords: 'void discount price change refund logs' },

  // Live Records (Indian Context)
  { type: 'customer', title: 'Rahul Patnaik', subtitle: '+91 98450 12345 · Gold VIP (1,450 pts)', path: '/customers/c_01', section: 'Customers', keywords: 'rahul patnaik vip 9845012345' },
  { type: 'customer', title: 'Priya Sundaram', subtitle: '+91 98201 54321 · Platinum Guest (3,200 pts)', path: '/customers/c_02', section: 'Customers', keywords: 'priya sundaram 9820154321' },
  { type: 'customer', title: 'Dr. Arvind Rao', subtitle: '+91 94480 88219 · Regular Visitor', path: '/customers/c_03', section: 'Customers', keywords: 'arvind rao doctor' },
  { type: 'item', title: 'Masala Chai 150ml', subtitle: '₹25 · SKU: BEV-001 · Tax: 5%', path: '/inventory/items', section: 'Inventory', keywords: 'masala chai tea beverage' },
  { type: 'item', title: 'Paneer Butter Masala', subtitle: '₹280 · SKU: DINE-104 · Kitchen: Hot Curry', path: '/inventory/items', section: 'Inventory', keywords: 'paneer butter masala main course' },
  { type: 'item', title: 'Paracetamol 500mg (Strip of 10)', subtitle: '₹32 · Batch: PAR-2026A · HSN: 3004', path: '/inventory/expiry', section: 'Pharmacy', keywords: 'paracetamol medicine tablet fev' },
  { type: 'booking', title: 'Room 302 - Ramesh Kothari', subtitle: 'Deluxe King · 10-12 Oct · ₹8,500 Paid', path: '/hotel/bookings/HTL-9402', section: 'Hotel Bookings', keywords: 'room 302 ramesh kothari htl-9402' },
  { type: 'invoice', title: 'Invoice #INV-2026-0891', subtitle: '₹1,450 · Indiranagar Flagship · Paid (UPI)', path: '/billing/invoices', section: 'Invoices', keywords: 'inv-2026-0891 1450 bill' }
];

export const handlers = [
  // Global Search Handler
  http.get('/api/v1/search', ({ request }) => {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();

    if (!q) {
      return HttpResponse.json({
        query: '',
        results: SEARCH_CATALOGUE.slice(0, 8),
        total: SEARCH_CATALOGUE.length
      });
    }

    const filtered = SEARCH_CATALOGUE.filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.section.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });

    return HttpResponse.json({
      query: q,
      results: filtered.slice(0, 15),
      total: filtered.length
    });
  }),

  // Notifications API
  http.get('/api/v1/notifications', () => {
    const unreadCount = notificationsState.filter((n) => n.unread).length;
    return HttpResponse.json({
      notifications: notificationsState,
      unreadCount
    });
  }),

  http.patch('/api/v1/notifications/:id/read', ({ params }) => {
    const { id } = params;
    notificationsState = notificationsState.map((n) =>
      n.id === id ? { ...n, unread: false } : n
    );
    return HttpResponse.json({
      success: true,
      unreadCount: notificationsState.filter((n) => n.unread).length
    });
  }),

  http.post('/api/v1/notifications/read-all', () => {
    notificationsState = notificationsState.map((n) => ({ ...n, unread: false }));
    return HttpResponse.json({
      success: true,
      unreadCount: 0
    });
  }),

  http.delete('/api/v1/notifications', () => {
    notificationsState = [];
    return HttpResponse.json({
      success: true,
      unreadCount: 0
    });
  }),

  // Badges & Real-time Metrics API
  http.get('/api/v1/session/badges', () => {
    return HttpResponse.json({
      approvals: 5,
      liveOrders: 4,
      checkins: 8,
      expiryAlerts: 3,
      hotelPending: 2,
      unreadNotifications: notificationsState.filter((n) => n.unread).length
    });
  })
];
