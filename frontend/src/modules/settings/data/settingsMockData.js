export const initialBusinessArchetypes = [
  {
    id: 'cafe',
    name: 'Café',
    subtitle: 'Quick Service Counter',
    icon: 'coffee',
    description: 'Fast counter service, hot/cold beverage modifiers, quick bakery billing, take-away tokens.',
    active: true,
    capabilities: ['Beverage modifier engine', 'Quick POS presets', 'Token display', 'Takeaway slips'],
    activeOutlets: 'Active in 2 Outlets',
    outletsSummary: 'Spice Route Café, Roastery Puri'
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    subtitle: 'Fine & Casual Dine-In',
    icon: 'restaurant',
    description: 'Dine-in floor plan, table management, KOT routing, split billing, steward app.',
    active: true,
    capabilities: ['Visual floor plan', 'Kitchen display (KDS)', 'Captains ordering', 'Table reservations', 'Split checks'],
    activeOutlets: 'Active in 1 Outlet',
    outletsSummary: 'Kalinga Heritage Dining'
  },
  {
    id: 'hotel',
    name: 'Hotel PMS',
    subtitle: 'Hospitality & Front Desk',
    icon: 'hotel',
    description: 'Tape chart, night audit, guest folios, housekeeping status, room service posting, seasonal rates.',
    active: true,
    capabilities: ['Room Tape Chart', 'Folio billing', 'Housekeeping grid', 'ID / C-Form capture', 'Channel Sync'],
    activeOutlets: 'Active in 1 Outlet',
    outletsSummary: 'Kalinga Residency Puri Beach'
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy & Dispensary',
    subtitle: 'Prescription & Batch Expiry',
    icon: 'medication',
    description: 'Batch expiry enforcement, scheduled drug register, doctor prescription tags, strip loose dispensing.',
    active: true,
    capabilities: ['Batch expiry tracking', 'Schedule H1 ledger', 'Doctor master', 'Near-expiry alerts', 'Strip breakdown'],
    activeOutlets: 'Active in 1 Outlet',
    outletsSummary: 'Sanjeevani MedStore Puri'
  },
  {
    id: 'supermarket',
    name: 'Supermarket / Retail',
    subtitle: 'High Velocity Barcode POS',
    icon: 'local_mall',
    description: 'GS1 barcode scanning, scale integration, multi-pack barcodes, cashier shift reconciliation.',
    active: true,
    capabilities: ['High-speed barcode lookup', 'Weighing scale driver', 'Cash drawer kick', 'Customer display pole'],
    activeOutlets: 'Active in 1 Outlet',
    outletsSummary: 'Kalinga SuperStore Puri'
  },
  {
    id: 'clinic',
    name: 'Clinic & Wellness Spa',
    subtitle: 'Appointments & Sessions',
    icon: 'spa',
    description: 'Therapist scheduling, room utilization, package memberships, consultation notes, token buzzer.',
    active: false,
    capabilities: ['Therapist scheduling', 'Session package deductions', 'Consultation bills', 'Treatment rooms'],
    activeOutlets: 'Inactive (0 Outlets)',
    outletsSummary: 'Available on Pro Tier'
  }
];

export const initialOperationalModules = [
  {
    id: 'mod_kot',
    name: 'Kitchen Order Tickets (KOT)',
    category: 'Dining & Kitchen',
    icon: 'soup_kitchen',
    description: 'Print multi-station kitchen tickets (Wok, Tandoor, Pantry, Bar) with auto-split routing.',
    enabled: true,
    badge: 'Core Food'
  },
  {
    id: 'mod_folio',
    name: 'Guest Room Folio Posting',
    category: 'Hospitality',
    icon: 'receipt',
    description: 'Permit F&B and room-service billing to post directly onto active guest hotel folios.',
    enabled: true,
    badge: 'Hotel PMS'
  },
  {
    id: 'mod_batch',
    name: 'Batch & Expiry Enforcement',
    category: 'Inventory',
    icon: 'alarm',
    description: 'Block billing or require supervisor override when selecting expired or quarantined batches.',
    enabled: true,
    badge: 'Pharma & Grocery'
  },
  {
    id: 'mod_loyalty',
    name: 'Customer Loyalty & Points Redemption',
    category: 'Marketing',
    icon: 'loyalty',
    description: 'Allow customers to earn points per ₹100 spent and redeem OTP-verified reward vouchers.',
    enabled: true,
    badge: 'Growth Engine'
  },
  {
    id: 'mod_cloud_sync',
    name: 'Offline-First Cluster Sync',
    category: 'Infrastructure',
    icon: 'cloud_sync',
    description: 'Maintain seamless offline counter operation and auto-sync ledger transactions on reconnect.',
    enabled: true,
    badge: 'High Reliability'
  },
  {
    id: 'mod_audit_trail',
    name: 'Tamper-Evident Audit Ledger',
    category: 'Compliance',
    icon: 'verified_user',
    description: 'Enforce cryptographic audit logs for every discount, voided bill, and price modification.',
    enabled: true,
    badge: 'GST & ISO 27001'
  }
];

export const initialStaffMembers = [
  {
    id: 'STF-01',
    name: 'Rakesh Mohanty',
    email: 'rakesh@kalingagroup.in',
    phone: '+91 98765 43210',
    role: 'Proprietor / Admin',
    branch: 'All Outlets (Primary Cluster)',
    status: 'Active',
    pinSet: true,
    lastActive: 'Just now',
    avatarBg: 'bg-primary text-on-primary'
  },
  {
    id: 'STF-02',
    name: 'Debasish Panda',
    email: 'debasish@kalingagroup.in',
    phone: '+91 98765 11223',
    role: 'Store Manager',
    branch: 'Kalinga Residency Puri Beach',
    status: 'Active',
    pinSet: true,
    lastActive: '12m ago',
    avatarBg: 'bg-secondary text-on-secondary'
  },
  {
    id: 'STF-03',
    name: 'Sunita Dash',
    email: 'sunita.dash@kalingagroup.in',
    phone: '+91 94371 99882',
    role: 'Head Pharmacist',
    branch: 'Sanjeevani MedStore Puri',
    status: 'Active',
    pinSet: true,
    lastActive: '28m ago',
    avatarBg: 'bg-tertiary-container text-on-tertiary'
  },
  {
    id: 'STF-04',
    name: 'Amitabh Sen',
    email: 'amitabh.pos@kalingagroup.in',
    phone: '+91 91234 56789',
    role: 'Cashier / Terminal Lead',
    branch: 'Spice Route Café',
    status: 'Active',
    pinSet: true,
    lastActive: '5m ago',
    avatarBg: 'bg-primary-container text-on-primary'
  },
  {
    id: 'STF-05',
    name: 'Ramesh Barik',
    email: 'ramesh.cap@kalingagroup.in',
    phone: '+91 90901 23456',
    role: 'Captain / Steward',
    branch: 'Kalinga Heritage Dining',
    status: 'Active',
    pinSet: true,
    lastActive: '1h ago',
    avatarBg: 'bg-surface-container-high text-on-surface'
  },
  {
    id: 'STF-06',
    name: 'Priyanka Rout',
    email: 'priyanka.r@kalingagroup.in',
    phone: '+91 99370 44556',
    role: 'Front Desk Associate',
    branch: 'Kalinga Residency Puri Beach',
    status: 'Invited',
    pinSet: false,
    lastActive: 'Pending Onboarding',
    avatarBg: 'bg-surface-container-highest text-on-surface-variant'
  }
];

export const staffRolesMatrix = [
  {
    id: 'role_admin',
    title: 'Proprietor / Admin',
    badge: 'Superuser',
    userCount: 1,
    permissions: {
      billingCreate: true,
      billingVoid: true,
      applyDiscount: true,
      inventoryAdjust: true,
      purchaseApprove: true,
      viewReports: true,
      modifySettings: true,
      auditAccess: true
    }
  },
  {
    id: 'role_manager',
    title: 'Store Manager',
    badge: 'Shift Lead',
    userCount: 2,
    permissions: {
      billingCreate: true,
      billingVoid: true,
      applyDiscount: true,
      inventoryAdjust: true,
      purchaseApprove: true,
      viewReports: true,
      modifySettings: false,
      auditAccess: true
    }
  },
  {
    id: 'role_cashier',
    title: 'Cashier',
    badge: 'Terminal Bound',
    userCount: 4,
    permissions: {
      billingCreate: true,
      billingVoid: false,
      applyDiscount: false,
      inventoryAdjust: false,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  },
  {
    id: 'role_pharmacist',
    title: 'Pharmacist',
    badge: 'Licensed',
    userCount: 2,
    permissions: {
      billingCreate: true,
      billingVoid: false,
      applyDiscount: true,
      inventoryAdjust: true,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  },
  {
    id: 'role_captain',
    title: 'Captain / Waiter',
    badge: 'F&B Mobile',
    userCount: 5,
    permissions: {
      billingCreate: true,
      billingVoid: false,
      applyDiscount: false,
      inventoryAdjust: false,
      purchaseApprove: false,
      viewReports: false,
      modifySettings: false,
      auditAccess: false
    }
  }
];

export const auditLogEvents = [
  {
    id: 'AUD-88491',
    timestamp: '14 Oct 2026 • 19:38:12 IST',
    action: 'Manager Override: Discount 20% Applied',
    category: 'Billing & POS',
    severity: 'Warning',
    authorizer: 'Debasish Panda (Manager PIN 4491)',
    terminal: 'Counter #02 • Spice Route Café',
    targetRef: 'INV-2026-9921 (₹2,450 → ₹1,960)',
    notes: 'Guest loyalty VIP concession authorized by manager override.',
    ipAddress: '192.168.1.104',
    hash: 'sha256:7b4f2c90a184e...'
  },
  {
    id: 'AUD-88490',
    timestamp: '14 Oct 2026 • 19:22:04 IST',
    action: 'Bill Voided & Re-entered',
    category: 'Billing & POS',
    severity: 'Critical',
    authorizer: 'Rakesh Mohanty (Proprietor)',
    terminal: 'Counter #01 • Kalinga Heritage Dining',
    targetRef: 'INV-2026-9918 (₹4,120)',
    notes: 'Incorrect table merge requested by captain; items transferred to T09.',
    ipAddress: '192.168.1.101',
    hash: 'sha256:49c1de820ba54...'
  },
  {
    id: 'AUD-88489',
    timestamp: '14 Oct 2026 • 18:45:51 IST',
    action: 'Inventory Stock Variance Write-Off',
    category: 'Inventory',
    severity: 'Warning',
    authorizer: 'Sunita Dash (Head Pharmacist)',
    terminal: 'Dispensary Terminal #01',
    targetRef: 'SKU-MED-8812 • Paracetamol 650 (-12 strips)',
    notes: 'Water seepage transit damage recorded and scrapped per SOP.',
    ipAddress: '192.168.2.14',
    hash: 'sha256:88a31e4590fd1...'
  },
  {
    id: 'AUD-88488',
    timestamp: '14 Oct 2026 • 17:15:30 IST',
    action: 'Cash Drawer Physical Pop Without Sale',
    category: 'Security',
    severity: 'Info',
    authorizer: 'Amitabh Sen (Cashier)',
    terminal: 'Counter #02 • Spice Route Café',
    targetRef: 'Drawer Float Audit (₹5,000 float)',
    notes: 'Mid-shift change count requested for 500-rupee note denomination.',
    ipAddress: '192.168.1.104',
    hash: 'sha256:12eb99ac64510...'
  },
  {
    id: 'AUD-88487',
    timestamp: '14 Oct 2026 • 15:30:19 IST',
    action: 'Hotel Folio Manual Rate Adjustment',
    category: 'Hospitality',
    severity: 'Warning',
    authorizer: 'Debasish Panda (Manager)',
    terminal: 'Front Desk #01 • Kalinga Residency',
    targetRef: 'Booking #BK-9488 (Sea View Suite 302)',
    notes: 'Complimentary late check-out fee waiver authorized.',
    ipAddress: '192.168.1.102',
    hash: 'sha256:90d81a3bb0784...'
  },
  {
    id: 'AUD-88486',
    timestamp: '14 Oct 2026 • 14:02:10 IST',
    action: 'Staff Role Permission Updated',
    category: 'Security & Access',
    severity: 'Info',
    authorizer: 'Rakesh Mohanty (Proprietor)',
    terminal: 'Cloud Web Admin Console',
    targetRef: 'Role: Cashier (Terminal Lead)',
    notes: 'Re-enabled reprint receipt permission after audit review.',
    ipAddress: '103.21.124.9',
    hash: 'sha256:2fa981e4b8890...'
  }
];

export const initialNotifications = [
  {
    id: 'NOTIF-01',
    title: 'Critical Wait Time Exceeded: Table T4',
    category: 'Kitchen & Floor',
    type: 'urgent',
    timestamp: '18m ago',
    message: 'Murg Malai Tikka & Garlic Naan pending for 26 mins. Guest flagged steward.',
    actionLabel: 'Expedite Kitchen KOT',
    icon: 'timer',
    unread: true
  },
  {
    id: 'NOTIF-02',
    title: 'Low Stock Alert: Paneer Fresh & Commercial LPG',
    category: 'Inventory',
    type: 'warning',
    timestamp: '35m ago',
    message: 'Paneer Fresh is at 2.4 kg (reorder threshold 5 kg). High weekend depletion.',
    actionLabel: 'Create Purchase PO',
    icon: 'inventory',
    unread: true
  },
  {
    id: 'NOTIF-03',
    title: 'VIP Reservation Confirmed (#HTL-9488)',
    category: 'Hospitality',
    type: 'info',
    timestamp: '1h ago',
    message: 'Dr. Debasish Mishra checked into Sea View Suite 302 (3 nights, ₹24,600 advance).',
    actionLabel: 'View Guest Folio',
    icon: 'hotel_class',
    unread: true
  },
  {
    id: 'NOTIF-04',
    title: 'Manager Approval Required: Discount > 15%',
    category: 'Billing',
    type: 'action',
    timestamp: '2h ago',
    message: 'Counter #02 cashier requested ₹490 corporate discount override for bill #INV-9921.',
    actionLabel: 'Review & Approve',
    icon: 'vpn_key',
    unread: false
  },
  {
    id: 'NOTIF-05',
    title: 'Drug Batch Expiry Notice: Amoxicillin 500mg',
    category: 'Pharmacy',
    type: 'warning',
    timestamp: '3h ago',
    message: 'Batch #AMX-2024-B expires in 14 days. 18 strips remaining in dispensary rack A3.',
    actionLabel: 'Initiate Vendor Return',
    icon: 'medication',
    unread: false
  }
];

export const commandPaletteSearchData = [
  {
    id: 'cmd-01',
    type: 'invoice',
    badge: 'Bill & Invoice',
    title: '#INV/PUR/2026-27/004498',
    subtitle: 'Table T2 • Spice Route Café • ₹1,840 • Voided',
    action: '/pos/counter',
    icon: 'receipt_long'
  },
  {
    id: 'cmd-02',
    type: 'invoice',
    badge: 'Bill & Invoice',
    title: '#INV/HTL/2026-27/0412',
    subtitle: 'Room 204 Deluxe • Kalinga Residency • ₹14,250 • Paid',
    action: '/billing/invoices',
    icon: 'receipt'
  },
  {
    id: 'cmd-03',
    type: 'item',
    badge: 'Menu Item',
    title: 'Paneer Butter Masala (Full)',
    subtitle: 'SKU #FB-CURR-019 • ₹280 • Kitchen Station: Curries',
    action: '/inventory/items',
    icon: 'restaurant'
  },
  {
    id: 'cmd-04',
    type: 'item',
    badge: 'Pharma SKU',
    title: 'Paracetamol 650mg (Dolo 650)',
    subtitle: 'Batch #DL-994 • ₹32.50 / strip • Stock: 84 Strips',
    action: '/inventory/expiry',
    icon: 'medication'
  },
  {
    id: 'cmd-05',
    type: 'guest',
    badge: 'Customer / Guest',
    title: 'Dr. Debasish Mishra',
    subtitle: '+91 98765 22110 • VIP Loyalty Gold Tier • 1,420 pts',
    action: '/customers/directory',
    icon: 'person'
  },
  {
    id: 'cmd-06',
    type: 'booking',
    badge: 'Hotel Room',
    title: 'Sea View Suite #302',
    subtitle: 'Kalinga Residency Puri • Occupied • Check-out 17 Oct',
    action: '/hotel/rooms',
    icon: 'hotel'
  },
  {
    id: 'cmd-07',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'Open Fast Billing POS Terminal',
    subtitle: 'Launch high-speed keyboard counter billing (F2 / Ctrl+N)',
    action: '/pos/terminal',
    icon: 'point_of_sale'
  },
  {
    id: 'cmd-08',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'Live Kitchen Display (KDS)',
    subtitle: 'Monitor kitchen station orders and preparation tickets',
    action: '/restaurant/kds',
    icon: 'soup_kitchen'
  },
  {
    id: 'cmd-09',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'System Audit Log',
    subtitle: 'Inspect immutable manager overrides and event ledger',
    action: '/settings/audit',
    icon: 'verified_user'
  }
];
