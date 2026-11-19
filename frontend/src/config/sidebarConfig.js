import {
  MapPin,
  Boxes,
  PlusCircle,
  CreditCard,
  FileText,
  Users,
  UserPlus,
  Award,
  Ticket,
  Send,
  UtensilsCrossed,
  ChefHat,
  Layers,
  Shield,
  Settings,
  Hotel,
  BedDouble,
  CalendarDays,
  Pill,
  ShoppingBag,
  Store,
  Coffee,
  LayoutDashboard,
  BarChart3,
  Receipt,
  Sparkles,
  ClipboardCheck,
  Sliders,
  Building2,
  TrendingUp,
  Truck,
  Stethoscope,
  HeartHandshake,
  Clock,
  Zap,
  Smartphone,
  History,
  AlertTriangle,
  MessageSquare,
  Scale,
  Monitor,
  Moon,
  Wrench,
  ShieldCheck,
  DollarSign,
  IndianRupee,
  Scissors,
  Image,
  Tag,
  Gift,
  QrCode,
  Crown,
  PackageMinus,
  PackageCheck,
  FileSpreadsheet
} from 'lucide-react';

// ── GLOBAL DISCOVERY & CITY EXPLORATION (Promoted Top-Level Section) ──
export const DISCOVERY_SIDEBAR_GROUP = {
  id: 'discovery-explore',
  title: 'Discovery & Storefront',
  icon: MapPin,
  items: [
    {
      id: 'own-heylane-page',
      label: '📱 My Store Profile / Landing Page',
      path: '/settings/heylane-page',
      icon: Smartphone,
      permission: 'dashboard:view',
    },
    {
      id: 'lane-map-global',
      label: '🗺️ Lane Map™ (All Businesses)',
      path: '/lane-map',
      icon: MapPin,
      permission: 'dashboard:view',
    },
    {
      id: 'lane-vibe-global',
      label: '✨ Lane Vibe™ (Pulse & Reviews)',
      path: '/lane-vibe',
      icon: Sparkles,
      permission: 'dashboard:view',
    },
  ],
};
export const CAFE_SIDEBAR_GROUPS = [
  {
    id: 'inventory',
    title: '1. Inventory System',
    icon: Boxes,
    items: [
      {
        id: 'inventory-categories',
        label: 'Add Category',
        path: '/inventory/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-add',
        label: 'Add Item',
        path: '/inventory/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      }
    ]
  },
  {
    id: 'billing',
    title: '2. POS & Billing System',
    icon: CreditCard,
    items: [
      {
        id: 'billing-tables',
        label: 'Tables',
        path: '/pos/tables',
        icon: UtensilsCrossed,
        permission: 'pos:access'
      },
      {
        id: 'billing-items',
        label: 'Items',
        path: '/pos/items',
        icon: ShoppingBag,
        permission: 'pos:access'
      },
      {
        id: 'billing-bill',
        label: 'Bill',
        path: '/pos/bill',
        icon: Receipt,
        permission: 'pos:access'
      },
      {
        id: 'billing-history',
        label: 'Bill History',
        path: '/pos/history',
        icon: History,
        permission: 'pos:access'
      },
      {
        id: 'invoices',
        label: 'Tax & Invoices Ledger',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      }
    ]
  },
  {
    id: 'loyalty',
    title: '3. Customer & Loyalty',
    icon: Users,
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'customers-loyalty',
        label: 'Membership Tiers',
        path: '/customers/loyalty',
        icon: Award,
        permission: 'customers:view'
      },
      {
        id: 'loyalty-settings',
        label: 'Loyalty Settings',
        path: '/loyalty/settings',
        icon: Award,
        permission: 'loyalty:manage'
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        path: '/loyalty/coupons',
        icon: Ticket,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-rewards',
        label: 'Rewards Catalogue',
        path: '/loyalty/rewards',
        icon: Award,
        permission: 'loyalty:view'
      },
      {
        id: 'marketing-campaigns',
        label: 'Broadcast Campaigns',
        path: '/marketing/campaigns',
        icon: Send,
        permission: 'loyalty:manage'
      }
    ]
  },
  {
    id: 'table-management',
    title: '4. Table Management',
    icon: UtensilsCrossed,
    items: [
      {
        id: 'create-table',
        label: 'Create Table',
        path: '/cafe/tables',
        icon: PlusCircle,
        permission: 'restaurant:tables'
      },
      {
        id: 'tables-floor',
        label: 'Table & Orders', path: '/restaurant/tables',
        icon: UtensilsCrossed,
        permission: 'restaurant:tables'
      },
      {
        id: 'live-orders',
        label: 'Live Orders Board',
        path: '/restaurant/live-orders',
        icon: UtensilsCrossed,
        badgeKey: 'liveOrders',
        badgeVariant: 'teal',
        permission: 'restaurant:orders'
      },
      {
        id: 'kds',
        label: 'Kitchen Display (KDS)',
        path: '/restaurant/kds',
        icon: ChefHat,
        permission: 'restaurant:kds'
      }
    ]
  },
  {
    id: 'staff-roles',
    title: '5. Staff & Roles Management',
    icon: Shield,
    items: [
      {
        id: 'create-staff-panel',
        label: 'Create Staff Panel',
        path: '/settings/staff-panels',
        icon: UserPlus,
        permission: 'settings:manage'
      },
      {
        id: 'settings-staff',
        label: 'Staff & Roles Matrix',
        path: '/settings/staff',
        icon: Users,
        permission: 'settings:manage'
      },
      {
        id: 'settings-modules',
        label: 'Business Modules',
        path: '/settings/modules',
        icon: Layers,
        permission: 'settings:manage'
      },
      {
        id: 'settings-printers',
        label: 'Printers & Terminals',
        path: '/settings/printers',
        icon: Settings,
        permission: 'settings:manage'
      },
      {
        id: 'settings-audit',
        label: 'Audit Log',
        path: '/settings/audit',
        icon: FileText,
        permission: 'settings:audit'
      }
    ]
  }
];

// ── 2. RESTAURANT BUSINESS PANEL (Cafe + Hotel Hybrid) ───────────
export const RESTAURANT_SIDEBAR_GROUPS = [
  {
    id: 'restaurant-overview',
    title: 'Operations Dashboard',
    icon: LayoutDashboard,
    items: [
      {
        id: 'restaurant-dashboard',
        label: 'Restaurant Control Panel',
        path: '/restaurant/dashboard',
        icon: LayoutDashboard,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'table-management',
    title: '1. Table Management',
    icon: UtensilsCrossed,
    items: [
      {
        id: 'create-table',
        label: 'Create Table',
        path: '/cafe/tables',
        icon: PlusCircle,
        permission: 'restaurant:tables'
      },
      {
        id: 'tables-floor',
        label: 'Table & Orders', path: '/restaurant/tables',
        icon: UtensilsCrossed,
        permission: 'restaurant:tables'
      },
      {
        id: 'live-orders',
        label: 'Live Orders Board',
        path: '/restaurant/live-orders',
        icon: UtensilsCrossed,
        badgeKey: 'liveOrders',
        badgeVariant: 'teal',
        permission: 'restaurant:orders'
      },
      {
        id: 'kds',
        label: 'Kitchen Display (KDS)',
        path: '/restaurant/kds',
        icon: ChefHat,
        permission: 'restaurant:kds'
      }
    ]
  },
  {
    id: 'billing',
    title: '2. POS & Billing System',
    icon: CreditCard,
    items: [
      {
        id: 'billing-tables',
        label: 'Tables',
        path: '/pos/tables',
        icon: UtensilsCrossed,
        permission: 'pos:access'
      },
      {
        id: 'billing-items',
        label: 'Items',
        path: '/pos/items',
        icon: ShoppingBag,
        permission: 'pos:access'
      },
      {
        id: 'billing-bill',
        label: 'Bill',
        path: '/pos/bill',
        icon: Receipt,
        permission: 'pos:access'
      },
      {
        id: 'billing-history',
        label: 'Bill History',
        path: '/pos/history',
        icon: History,
        permission: 'pos:access'
      },
      {
        id: 'invoices',
        label: 'Tax & Invoices Ledger',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      }
    ]
  },
  {
    id: 'inventory',
    title: '3. Food Menu & Inventory',
    icon: Boxes,
    items: [
      {
        id: 'inventory-items',
        label: 'Menu Items Directory',
        path: '/inventory/items',
        icon: Boxes,
        permission: 'inventory:view'
      },
      {
        id: 'inventory-add',
        label: 'Add Dish / Recipe',
        path: '/inventory/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-categories',
        label: 'Food Categories',
        path: '/inventory/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-stock',
        label: 'Stock Overview',
        path: '/inventory/stock',
        icon: Boxes,
        permission: 'inventory:view'
      }
    ]
  },
  {
    id: 'loyalty',
    title: '4. Diner VIP Loyalty & CRM',
    icon: Users,
    items: [
      {
        id: 'customers-dir',
        label: 'Diner Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Membership Tiers',
        path: '/customers/loyalty',
        icon: Award,
        permission: 'customers:view'
      },
      {
        id: 'loyalty-coupons',
        label: 'Promo Codes & Offers',
        path: '/loyalty/coupons',
        icon: Ticket,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-rewards',
        label: 'Rewards Catalogue',
        path: '/loyalty/rewards',
        icon: Award,
        permission: 'loyalty:view'
      },
      {
        id: 'marketing-campaigns',
        label: 'SMS / WhatsApp Blasts',
        path: '/marketing/campaigns',
        icon: Send,
        permission: 'loyalty:manage'
      }
    ]
  },
  {
    id: 'staff-roles',
    title: '5. Staff & Roles Management',
    icon: Shield,
    items: [
      {
        id: 'create-staff-panel',
        label: 'Create Staff Panel',
        path: '/settings/staff-panels',
        icon: UserPlus,
        permission: 'settings:manage'
      },
      {
        id: 'settings-staff',
        label: 'Captain & Chef Roles',
        path: '/settings/staff',
        icon: Users,
        permission: 'settings:manage'
      },
      {
        id: 'settings-modules',
        label: 'Business Modules',
        path: '/settings/modules',
        icon: Layers,
        permission: 'settings:manage'
      },
      {
        id: 'settings-printers',
        label: 'KOT Thermal Printers',
        path: '/settings/printers',
        icon: Settings,
        permission: 'settings:manage'
      },
      {
        id: 'settings-audit',
        label: 'Shift & Audit Log',
        path: '/settings/audit',
        icon: FileText,
        permission: 'settings:audit'
      }
    ]
  }
];

// ── 3. HOTEL PMS BUSINESS PANEL (6 Exact Sections Requested) ──────────
export const HOTEL_SIDEBAR_GROUPS = [
  {
    id: 'rooms-inventory',
    title: '1. Rooms',
    icon: BedDouble,
    items: [
      {
        id: 'hotel-rooms',
        label: 'Add & Manage Rooms',
        path: '/hotel/rooms-types?tab=rooms',
        icon: PlusCircle,
        permission: 'hotel:manage'
      },
      {
        id: 'hotel-types',
        label: 'Room Types & Amenities',
        path: '/hotel/rooms-types?tab=types',
        icon: Layers,
        permission: 'hotel:manage'
      },
      {
        id: 'hotel-housekeeping',
        label: 'Housekeeping Board',
        path: '/hotel/housekeeping',
        icon: Sparkles,
        permission: 'hotel:housekeeping'
      },
      {
        id: 'hotel-maintenance',
        label: 'Maintenance & OOO',
        path: '/hotel/operations/maintenance',
        icon: Wrench,
        permission: 'hotel:maintenance'
      }
    ]
  },
  {
    id: 'front-office',
    title: '2. Front Office',
    icon: Hotel,
    items: [
      {
        id: 'hotel-dashboard',
        label: 'Dashboard & Occupancy',
        path: '/hotel/dashboard',
        icon: LayoutDashboard,
        permission: 'hotel:view'
      },
      {
        id: 'hotel-today',
        label: 'Front Desk Today',
        path: '/hotel/front-desk/today',
        icon: ClipboardCheck,
        badgeKey: 'hotelPending',
        badgeVariant: 'amber',
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-frontdesk',
        label: 'Front Desk & Rooms Grid',
        path: '/hotel/front-desk',
        icon: Hotel,
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-bookings',
        label: 'Booking List',
        path: '/hotel/bookings',
        icon: BedDouble,
        permission: 'hotel:bookings'
      },
      {
        id: 'lane-map',
        label: '🗺️ Lane Map (Local Directory)',
        path: '/lane-map',
        icon: MapPin,
        permission: 'hotel:view'
      },
      {
        id: 'hotel-tapechart',
        label: 'Room Tape Chart',
        path: '/hotel/tape-chart',
        icon: Sliders,
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-inbox',
        label: 'Guest Inbox & Chat',
        path: '/hotel/inbox',
        icon: MessageSquare,
        badgeKey: 'hotelInboxUnread',
        badgeVariant: 'teal',
        permission: 'hotel:inbox'
      },
      {
        id: 'hotel-kyc-police',
        label: 'e-KYC & Police Register',
        path: '/hotel/kyc-compliance',
        icon: ShieldCheck,
        permission: 'hotel:kyc'
      },
      {
        id: 'hotel-reviews',
        label: 'Guest Reviews & Feedback',
        path: '/hotel/reviews',
        icon: Sparkles,
        permission: 'hotel:reviews'
      }
    ]
  },
  {
    id: 'rates-growth',
    title: '3. Rates & Growth',
    icon: TrendingUp,
    items: [
      {
        id: 'hotel-bulk-rates',
        label: 'Advance / Bulk Rates Update',
        path: '/hotel/rates/bulk-update',
        icon: Sliders,
        permission: 'hotel:rates'
      },
      {
        id: 'hotel-rates',
        label: 'Rates & Availability Calendar',
        path: '/hotel/rates-availability',
        icon: CalendarDays,
        permission: 'hotel:rates'
      },
      {
        id: 'hotel-promotions',
        label: 'Offers & Coupons',
        path: '/hotel/promotions',
        icon: Tag,
        permission: 'hotel:rates'
      },
      {
        id: 'hotel-restrictions',
        label: 'Restrictions & Stop-Sell',
        path: '/hotel/restrictions',
        icon: AlertTriangle,
        permission: 'hotel:rates'
      },
      {
        id: 'hotel-storefront',
        label: 'My Store Profile / Landing Page',
        path: '/hotel/profile',
        icon: Smartphone,
        permission: 'hotel:manage'
      },
      {
        id: 'hotel-extra-pax',
        label: 'Extra Pax & Add-ons',
        path: '/hotel/hourly-stays',
        icon: Users,
        permission: 'hotel:manage'
      }
    ]
  },
  {
    id: 'loyalty',
    title: '4. Loyalty',
    icon: Award,
    items: [
      {
        id: 'loyalty-settings',
        label: 'Loyalty Program & Points Config',
        path: '/loyalty/settings',
        icon: Sparkles,
        permission: 'loyalty:manage'
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Members & Points Ledger',
        path: '/customers/loyalty',
        icon: Award,
        permission: 'customers:view'
      },
      {
        id: 'loyalty-rewards',
        label: 'Rewards Catalogue & Perks',
        path: '/loyalty/rewards',
        icon: Gift,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Promo Codes',
        path: '/loyalty/coupons',
        icon: Ticket,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-checkins',
        label: 'QR Code Poster & Scanner',
        path: '/loyalty/checkins',
        icon: QrCode,
        permission: 'loyalty:view'
      },
      {
        id: 'lane-vibe',
        label: '✨ Lane Vibe™ (Pulse & Reviews)',
        path: '/lane-vibe',
        icon: Sparkles,
        permission: 'hotel:view'
      },
      {
        id: 'hotel-reviews',
        label: 'Guest Reviews & Reputation',
        path: '/hotel/reviews',
        icon: Sparkles,
        permission: 'hotel:reviews'
      }
    ]
  },
  {
    id: 'billing-backoffice',
    title: '5. Billing & Back Office',
    icon: Receipt,
    items: [
      {
        id: 'hotel-payments',
        label: 'Folio Settlement & Payments',
        path: '/hotel/payments',
        icon: CreditCard,
        permission: 'hotel:front-desk'
      },
      {
        id: 'pos-counter',
        label: 'Front Desk Billing / POS',
        path: '/pos/counter',
        icon: Receipt,
        permission: 'pos:access'
      },
      {
        id: 'invoices',
        label: 'Tax & Invoices Ledger',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      },
      {
        id: 'hotel-payouts',
        label: 'Payouts & Commission Ledger',
        path: '/hotel/payouts',
        icon: DollarSign,
        permission: 'hotel:payouts'
      },
      {
        id: 'hotel-disputes',
        label: 'Disputes & Damage Claims',
        path: '/hotel/disputes',
        icon: Scale,
        permission: 'hotel:disputes'
      },
      {
        id: 'hotel-night-audit',
        label: 'Night Audit & Day-End Close',
        path: '/hotel/operations/night-audit',
        icon: Moon,
        permission: 'hotel:night_audit'
      },
      {
        id: 'hotel-shift-handover',
        label: 'Shift Handover & Cash Float',
        path: '/hotel/operations/shift-handover',
        icon: Clock,
        permission: 'hotel:shift_handover'
      },
      {
        id: 'hotel-expenses',
        label: 'Hotel Operational Expenses',
        path: '/hotel/operations/expenses',
        icon: Receipt,
        permission: 'hotel:expenses'
      },
      {
        id: 'hotel-performance',
        label: 'Hotel Performance Report',
        path: '/reports/hotel',
        icon: TrendingUp,
        permission: 'reports:view'
      }
    ]
  },
  {
    id: 'hotel-config',
    title: '6. Staff & Role Management',
    icon: ShieldCheck,
    items: [
      {
        id: 'hotel-staff',
        label: 'Staff',
        path: '/hotel/staff',
        icon: UserPlus,
        permission: 'settings:manage'
      },
      {
        id: 'hotel-manage-staff',
        label: 'Manage Staff',
        path: '/hotel/staff/manage',
        icon: Users,
        permission: 'settings:manage'
      },
      {
        id: 'hotel-profile',
        label: 'Hotel & Business Profile',
        path: '/hotel/profile',
        icon: Building2,
        permission: 'settings:manage'
      }
    ]
  }
];

// ── 4. PHARMACY & CLINIC BUSINESS PANEL (6 Sections Requested) ──────────
export const PHARMACY_SIDEBAR_GROUPS = [
  {
    id: 'dashboard',
    title: '1. Dashboard',
    icon: LayoutDashboard,
    items: [
      {
        id: 'pharmacy-dashboard-item',
        label: 'Pharmacy & Clinic Overview',
        path: '/pharmacy/dashboard',
        icon: LayoutDashboard,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'patients',
    title: '2. Patient & Appointment Management',
    icon: Users,
    items: [
      {
        id: 'patient-directory',
        label: 'Patient Master Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'patient-queue',
        label: 'OPD Queue & Token Manager',
        path: '/pos/clinic',
        icon: Clock,
        permission: 'pos:access'
      },
      {
        id: 'patient-appointments',
        label: 'Doctor Appointments',
        path: '/pos/clinic',
        icon: CalendarDays,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'consultation',
    title: '3. Doctor Consultation & Prescription',
    icon: Stethoscope,
    items: [
      {
        id: 'doctor-chamber',
        label: 'Doctor OPD Chamber',
        path: '/pos/clinic',
        icon: Stethoscope,
        permission: 'pos:access'
      },
      {
        id: 'rx-writer',
        label: 'Rx Prescription & Vitals',
        path: '/pos/clinic',
        icon: FileText,
        permission: 'pos:access'
      },
      {
        id: 'lab-orders',
        label: 'Diagnostic & Lab Orders',
        path: '/pos/clinic',
        icon: Sparkles,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'medicines',
    title: '4. Pharmacy & Medicine Stock',
    icon: Boxes,
    items: [
      {
        id: 'inventory-items',
        label: 'Medicine & Drug Catalogue',
        path: '/inventory/items',
        icon: Boxes,
        permission: 'inventory:view'
      },
      {
        id: 'inventory-add',
        label: '+ Add Medicine / Formulation',
        path: '/inventory/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-expiry',
        label: 'Batch & Expiry Radar',
        path: '/inventory/expiry',
        icon: AlertTriangle,
        badgeKey: 'expiryAlerts',
        badgeVariant: 'rose',
        permission: 'inventory:view'
      },
      {
        id: 'inventory-categories',
        label: 'Therapeutic Drug Categories',
        path: '/inventory/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-stock',
        label: 'Stock Balances & Reorders',
        path: '/inventory/stock',
        icon: Boxes,
        permission: 'inventory:view'
      }
    ]
  },
  {
    id: 'billing-reports',
    title: '5. Billing, Expenses & Reports',
    icon: Receipt,
    items: [
      {
        id: 'pos-pharmacy',
        label: 'Pharmacy Counter POS',
        path: '/pos/pharmacy',
        icon: Pill,
        permission: 'pos:access'
      },
      {
        id: 'pos-clinic',
        label: 'Doctor OPD & Procedures Fee',
        path: '/pos/clinic',
        icon: Stethoscope,
        permission: 'pos:access'
      },
      {
        id: 'pos-counter',
        label: 'General OTC Billing',
        path: '/pos/counter',
        icon: CreditCard,
        permission: 'pos:access'
      },
      {
        id: 'reports-sales',
        label: 'Daily Sales & Profit Report',
        path: '/reports/sales',
        icon: TrendingUp,
        permission: 'reports:view'
      },
      {
        id: 'invoices',
        label: 'GST Invoices Ledger',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      },
      {
        id: 'settings-audit',
        label: 'Expenses & Shift Audit',
        path: '/settings/audit',
        icon: FileText,
        permission: 'settings:audit'
      }
    ]
  },
  {
    id: 'loyalty',
    title: '6. Loyalty',
    icon: Award,
    items: [
      {
        id: 'customers-dir',
        label: 'Patient Care Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'customers-loyalty',
        label: 'Health Card & Loyalty Tiers',
        path: '/customers/loyalty',
        icon: Award,
        permission: 'customers:view'
      },
      {
        id: 'loyalty-coupons',
        label: 'Refill & Health Coupons',
        path: '/loyalty/coupons',
        icon: Ticket,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-rewards',
        label: 'Rewards Catalogue',
        path: '/loyalty/rewards',
        icon: Award,
        permission: 'loyalty:view'
      },
      {
        id: 'marketing-campaigns',
        label: 'WhatsApp Health & Refill Alerts',
        path: '/marketing/campaigns',
        icon: Send,
        permission: 'loyalty:manage'
      }
    ]
  }
];

// ── 5. KIRANA, SUPERMARKET & RETAIL PANEL (6 Sections Requested) ────────
export const KIRANA_SIDEBAR_GROUPS = [
  {
    id: 'dashboard',
    title: '1. Dashboard',
    icon: LayoutDashboard,
    items: [
      {
        id: 'kirana-dashboard-item',
        label: 'Kirana Store Overview',
        path: '/kirana/dashboard',
        icon: LayoutDashboard,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'billing',
    title: '2. Billing',
    icon: CreditCard,
    items: [
      {
        id: 'kirana-instant-bill',
        label: 'Instant Bill',
        path: '/kirana/instant-bill',
        icon: Zap,
        permission: 'pos:access'
      },
      {
        id: 'kirana-mobile-bill',
        label: 'Mobile Bill',
        path: '/kirana/mobile-bill',
        icon: Smartphone,
        permission: 'pos:access'
      },
      {
        id: 'kirana-bill-history',
        label: 'Bill History',
        path: '/kirana/bill-history',
        icon: History,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'inventory',
    title: '3. Product & Stocks',
    icon: Boxes,
    items: [
      {
        id: 'inventory-categories',
        label: 'Category',
        path: '/kirana/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-add-item',
        label: 'Add Item',
        path: '/kirana/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-all-products',
        label: 'All Products',
        path: '/kirana/products',
        icon: Boxes,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-stock-out',
        label: 'Stock Out',
        path: '/kirana/stock-out',
        icon: PackageMinus,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-available-stock',
        label: 'Available Stock',
        path: '/kirana/available-stock',
        icon: PackageCheck,
        permission: 'inventory:view'
      },
      {
        id: 'inventory-low-stock',
        label: 'Low Stock Alerts',
        path: '/kirana/low-stock',
        icon: AlertTriangle,
        permission: 'inventory:view'
      }
    ]
  },
  {
    id: 'suppliers',
    title: '4. Suppliers',
    icon: Truck,
    items: [
      {
        id: 'inventory-suppliers',
        label: 'All Suppliers',
        path: '/kirana/suppliers',
        icon: Truck,
        permission: 'inventory:manage'
      },
      {
        id: 'suppliers-add',
        label: 'Add New Supplier',
        path: '/kirana/suppliers/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'suppliers-purchases',
        label: 'Purchase Records',
        path: '/kirana/purchases',
        icon: FileSpreadsheet,
        permission: 'inventory:manage'
      }
    ]
  },
  {
    id: 'loyalty',
    title: '5. Loyalty',
    icon: Award,
    items: [
      {
        id: 'customers-dir',
        label: 'Customer Khata & Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'customers-loyalty',
        label: 'Khata / Loyalty Tiers',
        path: '/customers/loyalty',
        icon: Award,
        permission: 'customers:view'
      },
      {
        id: 'loyalty-coupons',
        label: 'Discount Coupons & Offers',
        path: '/loyalty/coupons',
        icon: Ticket,
        permission: 'loyalty:view'
      },
      {
        id: 'loyalty-rewards',
        label: 'Rewards Catalogue',
        path: '/loyalty/rewards',
        icon: Award,
        permission: 'loyalty:view'
      },
      {
        id: 'marketing-campaigns',
        label: 'Festive WhatsApp Campaigns',
        path: '/marketing/campaigns',
        icon: Send,
        permission: 'loyalty:manage'
      }
    ]
  }
];


// ── 7. RETAIL STORE SIDEBAR GROUPS ──────────────────────────────
export const RETAIL_SIDEBAR_GROUPS = [
  {
    id: 'retail-billing',
    title: '1. Retail POS Billing',
    icon: CreditCard,
    items: [
      {
        id: 'retail-pos-terminal',
        label: 'Fast Retail POS',
        path: '/pos/terminal',
        icon: CreditCard,
        shortcut: 'F2',
        permission: 'pos:access'
      },
      {
        id: 'retail-counter',
        label: 'Counter Checkout',
        path: '/pos/counter',
        icon: Receipt,
        permission: 'pos:access'
      },
      {
        id: 'retail-invoices',
        label: 'GST Tax Invoices',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      }
    ]
  },
  {
    id: 'retail-catalog',
    title: '2. Product & Barcode Catalog',
    icon: Boxes,
    items: [
      {
        id: 'retail-categories',
        label: 'Categories & Brands',
        path: '/inventory/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'retail-add-sku',
        label: 'Add Retail SKU',
        path: '/inventory/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'retail-items-list',
        label: 'Products Directory',
        path: '/inventory/items',
        icon: Boxes,
        permission: 'inventory:view'
      }
    ]
  },
  {
    id: 'retail-inventory',
    title: '3. Stock & Purchase Orders',
    icon: Truck,
    items: [
      {
        id: 'retail-stock-adj',
        label: 'Stock Adjustments',
        path: '/inventory/stock-adjustments',
        icon: Sliders,
        permission: 'inventory:manage'
      },
      {
        id: 'retail-suppliers',
        label: 'Vendor Suppliers Master',
        path: '/inventory/suppliers',
        icon: Truck,
        permission: 'inventory:manage'
      },
      {
        id: 'retail-purchase-orders',
        label: 'Purchase Orders',
        path: '/inventory/purchase-orders',
        icon: FileText,
        permission: 'inventory:manage'
      }
    ]
  },
  {
    id: 'retail-loyalty',
    title: '4. Customers & Loyalty',
    icon: Award,
    items: [
      {
        id: 'retail-customers',
        label: 'Customer Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'retail-tiers',
        label: 'Loyalty Points & Tiers',
        path: '/loyalty/rules',
        icon: Award,
        permission: 'loyalty:manage'
      },
      {
        id: 'retail-marketing',
        label: 'WhatsApp Review Receipts',
        path: '/marketing/reviews',
        icon: Send,
        permission: 'marketing:broadcast'
      }
    ]
  },
  {
    id: 'retail-reports',
    title: '5. Sales & GST Reports',
    icon: BarChart3,
    items: [
      {
        id: 'retail-sales',
        label: 'Daily Sales Report',
        path: '/reports/sales',
        icon: BarChart3,
        permission: 'reports:view'
      },
      {
        id: 'retail-branches',
        label: 'Branch Comparison',
        path: '/reports/branches',
        icon: Building2,
        permission: 'reports:view'
      }
    ]
  }
];

// ── 8. OWN CUSTOM PANEL SIDEBAR GROUPS ────────────────────────────
export const OWN_CUSTOM_SIDEBAR_GROUPS = [
  {
    id: 'custom-workspace-billing',
    title: '1. Modular POS & Invoicing',
    icon: CreditCard,
    items: [
      {
        id: 'own-pos-terminal',
        label: 'Universal Fast POS',
        path: '/pos/terminal',
        icon: CreditCard,
        shortcut: 'F2',
        permission: 'pos:access'
      },
      {
        id: 'own-counter-pos',
        label: 'Split Tender Counter',
        path: '/pos/counter',
        icon: Receipt,
        permission: 'pos:access'
      },
      {
        id: 'own-tax-invoices',
        label: 'GST Tax Invoices Ledger',
        path: '/billing/invoices',
        icon: FileText,
        permission: 'billing:invoices'
      },
      {
        id: 'own-offline-terminal',
        label: 'Offline Billing Resilience',
        path: '/pos/offline',
        icon: Shield,
        permission: 'pos:access'
      }
    ]
  },
  {
    id: 'custom-workspace-catalog',
    title: '2. Custom Catalog & SKUs',
    icon: Boxes,
    items: [
      {
        id: 'own-categories',
        label: 'Category Taxonomy',
        path: '/inventory/categories',
        icon: Layers,
        permission: 'inventory:manage'
      },
      {
        id: 'own-add-item',
        label: 'Add Product / Service SKU',
        path: '/inventory/items/new',
        icon: PlusCircle,
        permission: 'inventory:manage'
      },
      {
        id: 'own-inventory-master',
        label: 'Stock Ledger Directory',
        path: '/inventory/items',
        icon: Boxes,
        permission: 'inventory:view'
      }
    ]
  },
  {
    id: 'custom-workspace-retention',
    title: '3. WhatsApp Retention & Loyalty',
    icon: Award,
    items: [
      {
        id: 'own-loyalty-rules',
        label: 'Configurable Points & Rules',
        path: '/loyalty/rules',
        icon: Award,
        permission: 'loyalty:manage'
      },
      {
        id: 'own-customer-ledger',
        label: 'Customer Master Directory',
        path: '/customers',
        icon: Users,
        permission: 'customers:view'
      },
      {
        id: 'own-whatsapp-reviews',
        label: 'Direct WhatsApp Review Push',
        path: '/marketing/reviews',
        icon: Send,
        permission: 'marketing:broadcast'
      }
    ]
  },
  {
    id: 'custom-workspace-hardware',
    title: '4. Hardware, Terminals & Roles',
    icon: Settings,
    items: [
      {
        id: 'own-heylane-page',
        label: 'My HeyLane Page',
        path: '/settings/heylane-page',
        icon: Smartphone,
        permission: 'settings:manage'
      },
      {
        id: 'own-business-settings',
        label: 'Store Business Details',
        path: '/settings/business',
        icon: Building2,
        permission: 'settings:manage'
      },
      {
        id: 'own-thermal-printers',
        label: 'ESC/POS Thermal Printers',
        path: '/settings/printers',
        icon: Settings,
        permission: 'settings:manage'
      },
      {
        id: 'own-staff-roles',
        label: 'Staff Roles & Access Control',
        path: '/settings/staff',
        icon: Shield,
        permission: 'settings:manage'
      }
    ]
  }
];

// ── 9. GRANULAR FEATURES REGISTRY & CUSTOM SIDEBAR COMPOSER ───────
export const ALL_CUSTOM_FEATURES = [
  // ── Restaurant & Dining Features ──
  {
    id: 'rest-tables',
    name: 'Floor & Table Management',
    category: 'Restaurant & Dining',
    path: '/restaurant/tables',
    icon: Layers,
    description: 'Visual dining room layout, table occupancy status, section plans, and guest covers.'
  },
  {
    id: 'rest-pos',
    name: 'Table Order Taking POS',
    category: 'Restaurant & Dining',
    path: '/restaurant/pos',
    icon: UtensilsCrossed,
    description: 'Rapid dine-in KOT ordering, table transfers, course-wise billing, and seat split.'
  },
  {
    id: 'rest-kds',
    name: 'Kitchen Display System (KDS)',
    category: 'Restaurant & Dining',
    path: '/restaurant/kds',
    icon: ChefHat,
    description: 'Chef kitchen display screen with live order tickets, prep countdowns, and item dispatch.'
  },
  {
    id: 'rest-orders',
    name: 'Live Orders Kanban Board',
    category: 'Restaurant & Dining',
    path: '/restaurant/orders',
    icon: Ticket,
    description: 'Real-time kanban tracking across Preparing, Ready, Served, and Billed stages.'
  },

  // ── POS & Billing Features ──
  {
    id: 'billing-pos-terminal',
    name: 'Fast POS Terminal (F2 Blitz)',
    category: 'POS & Billing',
    path: '/pos/terminal',
    icon: CreditCard,
    description: 'Sub-second barcode scans, hotkeys, rapid split tenders (Cash/UPI/Card), and thermal prints.'
  },
  {
    id: 'billing-counter',
    name: 'Counter Billing Checkout',
    category: 'POS & Billing',
    path: '/pos/counter',
    icon: Receipt,
    description: 'Standard retail counter checkout with customer selection, discounts, and instant bill generation.'
  },
  {
    id: 'billing-invoices',
    name: 'GST Tax Invoices Ledger',
    category: 'POS & Billing',
    path: '/billing/invoices',
    icon: FileText,
    description: 'Printable GST compliant B2B/B2C tax invoices, credit notes, and invoice search ledger.'
  },
  {
    id: 'billing-offline',
    name: 'Offline Billing Resilience',
    category: 'POS & Billing',
    path: '/pos/offline',
    icon: Shield,
    description: 'Continuous offline cash register billing even when local internet connectivity drops.'
  },

  // ── Product & Inventory Features ──
  {
    id: 'inv-categories',
    name: 'Categories & Taxonomy',
    category: 'Inventory & Stocks',
    path: '/inventory/categories',
    icon: Layers,
    description: 'Create and organize hierarchical categories, menu groups, and product departments.'
  },
  {
    id: 'inv-add-item',
    name: 'Add New Product / Item SKU',
    category: 'Inventory & Stocks',
    path: '/inventory/items/new',
    icon: PlusCircle,
    description: 'Catalog new items with barcodes, HSN codes, tax slabs, sale prices, and stock units.'
  },
  {
    id: 'inv-items',
    name: 'Product & Stocks Master Ledger',
    category: 'Inventory & Stocks',
    path: '/inventory/items',
    icon: Boxes,
    description: 'Real-time on-hand stock inventory, low stock thresholds, and valuation reports.'
  },
  {
    id: 'inv-stock-adj',
    name: 'Stock Adjustments',
    category: 'Inventory & Stocks',
    path: '/inventory/stock-adjustments',
    icon: Sliders,
    description: 'Record stock shrinkage, physical audit reconciliations, wastage, and manual stock updates.'
  },
  {
    id: 'inv-suppliers',
    name: 'Suppliers & Vendor Directory',
    category: 'Inventory & Stocks',
    path: '/inventory/suppliers',
    icon: Truck,
    description: 'Master list of vendor contacts, supplier GSTINs, payment terms, and outstanding balances.'
  },
  {
    id: 'inv-purchase-orders',
    name: 'Purchase Orders & Stock Receipts',
    category: 'Inventory & Stocks',
    path: '/inventory/purchase-orders',
    icon: FileText,
    description: 'Generate vendor purchase orders, track incoming shipments, and auto-increase stocks on delivery.'
  },

  // ── Kirana & Supermarket Features ──
  {
    id: 'kirana-dash',
    name: 'Kirana Overview Dashboard',
    category: 'Kirana & Supermarket',
    path: '/kirana/dashboard',
    icon: ShoppingBag,
    description: 'Daily cash and UPI sales summary, fast-moving SKU counters, and customer khata balances.'
  },

  // ── Pharmacy & Healthcare Features ──
  {
    id: 'pharm-dash',
    name: 'Pharmacy & Clinical Overview',
    category: 'Pharmacy & Healthcare',
    path: '/pharmacy/dashboard',
    icon: LayoutDashboard,
    description: 'High-level dashboard of daily patient footfalls, active doctor chamber queues, and critical alerts.'
  },
  {
    id: 'pharm-patients',
    name: 'Patient Directory & Appointments',
    category: 'Pharmacy & Healthcare',
    path: '/customers',
    icon: Users,
    description: 'Patient master directory, doctor appointment scheduling, and OPD token queue manager.'
  },
  {
    id: 'pharm-opd',
    name: 'Doctor Consultation & Prescription (Rx)',
    category: 'Pharmacy & Healthcare',
    path: '/pos/clinic',
    icon: Stethoscope,
    description: 'Doctor OPD chamber interface for recording patient vitals, diagnosis, and digital prescriptions.'
  },
  {
    id: 'pharm-expiry',
    name: 'Medicine Stock & Batch Expiry Tracker',
    category: 'Pharmacy & Healthcare',
    path: '/pharmacy/expiry',
    icon: AlertTriangle,
    description: 'Monitor medicine batches, track expiry dates in advance, and prevent dispensing expired drugs.'
  },
  {
    id: 'pharm-rx-billing',
    name: 'Pharmacy Rx Billing',
    category: 'Pharmacy & Healthcare',
    path: '/pos/pharmacy',
    icon: Pill,
    description: 'Chemist billing counter with strip/tablet split, schedule drug warnings, and doctor attribution.'
  },

  // ── Loyalty & Customer Retention Features ──
  {
    id: 'loyalty-customers',
    name: 'Customers Master Directory',
    category: 'Loyalty & Retention',
    path: '/customers',
    icon: Users,
    description: 'Central customer contact book, purchase histories, loyalty point balances, and visit trends.'
  },
  {
    id: 'loyalty-rules',
    name: 'Loyalty Points & Tier Rules',
    category: 'Loyalty & Retention',
    path: '/loyalty/rules',
    icon: Award,
    description: 'Define points accrual formulas, reward conversion rates, and VIP tier benefits.'
  },
  {
    id: 'loyalty-whatsapp',
    name: 'WhatsApp Review Receipts & Broadcasts',
    category: 'Loyalty & Retention',
    path: '/marketing/reviews',
    icon: Send,
    description: 'Automated digital receipt delivery over WhatsApp with direct Google review prompts.'
  },

  // ── Expenses, Reports & Analytics Features ──
  {
    id: 'rep-sales',
    name: 'Daily Sales & Revenue Analytics',
    category: 'Reports & Analytics',
    path: '/reports/sales',
    icon: BarChart3,
    description: 'Detailed daily sales ledgers, tender breakdowns, tax reports, and hourly transaction trends.'
  },
  {
    id: 'rep-branches',
    name: 'Multi-Branch Revenue Comparison',
    category: 'Reports & Analytics',
    path: '/reports/branches',
    icon: Building2,
    description: 'Compare financial performance, ticket sizes, and revenue metrics across business outlets.'
  },
  {
    id: 'rep-audit',
    name: 'Security & Activity Audit Logs',
    category: 'Reports & Analytics',
    path: '/reports/audit',
    icon: FileText,
    description: 'Immutable audit trail of bill cancellations, price overrides, cash drawer openings, and refunds.'
  },

  // ── Store Configuration & Hardware Features ──
  {
    id: 'heylane-page',
    name: 'My HeyLane Page',
    category: 'Store Configuration',
    path: '/settings/heylane-page',
    icon: Smartphone,
    description: 'Edit the customer-facing Place page: photos, tagline, location, opening hours, featured offer and vibe tags.'
  },
  {
    id: 'set-profile',
    name: 'Store Business Profile & GSTIN',
    category: 'Store Configuration',
    path: '/settings/business',
    icon: Building2,
    description: 'Configure legal trade name, GSTIN, billing address, receipt footers, and currency settings.'
  },
  {
    id: 'set-printers',
    name: 'Thermal Printers & Hardware Terminals',
    category: 'Store Configuration',
    path: '/settings/printers',
    icon: Settings,
    description: 'Connect and test ESC/POS 2-inch and 3-inch USB, Bluetooth, LAN printers and cash drawers.'
  },
  {
    id: 'set-staff',
    name: 'Staff Roles & Permission Access Control',
    category: 'Store Configuration',
    path: '/settings/staff',
    icon: Shield,
    description: 'Add cashier and manager accounts, assign passcodes, and restrict sensitive configuration screens.'
  }
];

export const CATEGORY_META = {
  'Hotel & PMS': {
    title: 'Hotel Operations',
    icon: Hotel
  },
  'Restaurant & Dining': {
    title: 'Restaurant & Dining',
    icon: UtensilsCrossed
  },
  'POS & Billing': {
    title: 'POS & Billing',
    icon: CreditCard
  },
  'Inventory & Stocks': {
    title: 'Inventory & Stocks',
    icon: Boxes
  },
  'Kirana & Supermarket': {
    title: 'Kirana & Supermarket',
    icon: ShoppingBag
  },
  'Pharmacy & Healthcare': {
    title: 'Pharmacy & Healthcare',
    icon: Pill
  },
  'Loyalty & Retention': {
    title: 'Loyalty & Retention',
    icon: Award
  },
  'Reports & Analytics': {
    title: 'Reports & Analytics',
    icon: BarChart3
  },
  'Store Configuration': {
    title: 'Store Configuration',
    icon: Settings
  }
};

export const DEFAULT_CUSTOM_FEATURE_IDS = [];

export function getStoredCustomFeatures() {
  if (typeof window === 'undefined') return [];
  try {
    const confirmed = localStorage.getItem('klyro_custom_confirmed') === 'true';
    if (!confirmed) return [];
    const raw = localStorage.getItem('klyro_custom_selected_features');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) { }
  return [];
}

export function getCustomSidebarGroups(selectedFeatureIds = getStoredCustomFeatures()) {
  const groups = [
    {
      id: 'custom-hub',
      title: '⚙️ Custom Control Center',
      icon: Sliders,
      items: [
        {
          id: 'custom-dashboard',
          label: 'Custom Dashboard',
          path: '/custom/dashboard',
          icon: LayoutDashboard,
          badge: 'Active Builder',
          permission: 'dashboard:view'
        }
      ]
    }
  ];

  // Set of selected IDs
  const activeSet = new Set(
    Array.isArray(selectedFeatureIds)
      ? selectedFeatureIds
      : Object.keys(selectedFeatureIds || {}).filter((k) => selectedFeatureIds[k])
  );

  const categoriesOrder = [
    'Restaurant & Dining',
    'POS & Billing',
    'Inventory & Stocks',
    'Kirana & Supermarket',
    'Pharmacy & Healthcare',
    'Loyalty & Retention',
    'Reports & Analytics',
    'Store Configuration'
  ];

  categoriesOrder.forEach((catName) => {
    const featsInCat = ALL_CUSTOM_FEATURES.filter(
      (f) => f.category === catName && activeSet.has(f.id)
    );

    if (featsInCat.length > 0) {
      const meta = CATEGORY_META[catName] || { title: catName, icon: Boxes };
      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      groups.push({
        id: 'custom-cat-' + catSlug,
        title: meta.title,
        icon: meta.icon,
        items: featsInCat.map((feat) => ({
          id: feat.id,
          label: feat.name,
          path: feat.path,
          icon: feat.icon,
          permission: 'dashboard:view'
        }))
      });
    }
  });

  return groups;
}

// Backwards compatibility aliases
export const DEFAULT_CUSTOM_PANELS = DEFAULT_CUSTOM_FEATURE_IDS;
export const getStoredCustomPanels = getStoredCustomFeatures;
export const DEFAULT_CUSTOM_SECTIONS = DEFAULT_CUSTOM_FEATURE_IDS;
export const getStoredCustomSections = getStoredCustomFeatures;

// ── 10b. SALON & SPA BUSINESS PANEL ──────────────────────────────────
export const SALON_SIDEBAR_GROUPS = [
  {
    id: 'salon-overview',
    title: 'Salon Overview',
    icon: Sparkles,
    items: [
      {
        id: 'salon-dashboard',
        label: 'Salon Dashboard',
        path: '/salon/dashboard',
        icon: LayoutDashboard,
        permission: 'dashboard:view'
      }
    ]
  },
  {
    id: 'salon-staff',
    title: '1. Staff Management',
    icon: Users,
    items: [
      {
        id: 'salon-staff-add',
        label: 'Add Staff',
        path: '/salon/staff/new',
        icon: UserPlus,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-staff-all',
        label: 'All Staff',
        path: '/salon/staff',
        icon: Users,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-staff-attendance',
        label: 'Staff Attendance',
        path: '/salon/staff/attendance',
        icon: CalendarDays,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-staff-salary',
        label: 'Staff Salary',
        path: '/salon/staff/salary',
        icon: IndianRupee,
        permission: 'dashboard:view'
      }
    ]
  },
  {
    id: 'salon-services',
    title: '2. Services Management',
    icon: Scissors,
    items: [
      {
        id: 'salon-services-add',
        label: 'Add Service',
        path: '/salon/services/new',
        icon: PlusCircle,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-services-all',
        label: 'All Services',
        path: '/salon/services',
        icon: Scissors,
        permission: 'dashboard:view'
      }
    ]
  },
  {
    id: 'salon-bookings-section',
    title: '3. Booking Management',
    icon: CalendarDays,
    items: [
      {
        id: 'salon-bookings-all',
        label: 'All Bookings',
        path: '/salon/bookings',
        icon: CalendarDays,
        permission: 'dashboard:view'
      }
    ]
  },
  {
    id: 'salon-payments-section',
    title: '4. Payments',
    icon: Receipt,
    items: [
      {
        id: 'salon-payments-all',
        label: 'All Payments',
        path: '/salon/payments',
        icon: Receipt,
        permission: 'dashboard:view'
      }
    ]
  },
  {
    id: 'salon-loyalty-section',
    title: '5. Loyalty Management',
    icon: Award,
    items: [
      {
        id: 'salon-loyalty-rules',
        label: 'Loyalty Rules & Tiers',
        path: '/salon/loyalty/rules',
        icon: Sliders,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-loyalty-members',
        label: 'Customer Members',
        path: '/salon/loyalty/members',
        icon: Users,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-loyalty-coupons',
        label: 'Offers & Coupons',
        path: '/salon/loyalty/coupons',
        icon: Ticket,
        permission: 'dashboard:view'
      },
      {
        id: 'salon-loyalty-qr',
        label: 'Salon QR Check-in Poster',
        path: '/salon/loyalty/qr',
        icon: QrCode,
        permission: 'dashboard:view'
      }
    ]
  }
];

// ── 10. Industry Panel Definitions ──────────────────────────────────
export const INDUSTRY_PANELS = {
  CAFE: {
    id: 'CAFE',
    label: 'Café Business Panel',
    shortLabel: 'Café',
    badge: '☕ Café Panel',
    color: 'amber',
    icon: Coffee
  },
  RESTAURANT: {
    id: 'RESTAURANT',
    label: 'Restaurant Panel',
    shortLabel: 'Restaurant',
    badge: '🍽️ Restaurant Panel',
    color: 'rose',
    icon: UtensilsCrossed
  },
  HOTEL: {
    id: 'HOTEL',
    label: 'Hotel PMS Panel',
    shortLabel: 'Hotel',
    badge: '🏨 Hotel PMS Panel',
    color: 'teal',
    icon: Hotel
  },
  PHARMACY: {
    id: 'PHARMACY',
    label: 'Pharmacy & Chemist Panel',
    shortLabel: 'Pharmacy',
    badge: '💊 Pharmacy Panel',
    color: 'emerald',
    icon: Pill
  },
  KIRANA: {
    id: 'KIRANA',
    label: 'Kirana & Supermarket Panel',
    shortLabel: 'Kirana',
    badge: '🛒 Kirana Panel',
    color: 'blue',
    icon: ShoppingBag
  },
  RETAIL: {
    id: 'RETAIL',
    label: 'Retail Store Panel',
    shortLabel: 'Retail',
    badge: '🛍️ Retail Panel',
    color: 'blue',
    icon: Store
  },
  SALON: {
    id: 'SALON',
    label: 'Salon & Spa Panel',
    shortLabel: 'Salon',
    badge: '✨ Salon Panel',
    color: 'pink',
    icon: Sparkles
  },
  CUSTOM: {
    id: 'CUSTOM',
    label: 'Custom Store Panel',
    shortLabel: 'Custom',
    badge: '⚙️ Custom Panel',
    color: 'purple',
    icon: Sliders
  },
  COSTUME: {
    id: 'COSTUME',
    label: 'Custom Store Panel',
    shortLabel: 'Costume',
    badge: '⚙️ Custom Panel',
    color: 'purple',
    icon: Sliders
  }
};

/**
 * Returns dedicated, tailor-made sidebar groups for the business's industry category.
 * If Cafe, strictly returns the 5 primary groups requested.
 */
export function getSidebarGroupsForCategory(category = 'CAFE', modules = {}) {
  const norm = String(category || '').trim().toUpperCase();

  let categoryGroups = CAFE_SIDEBAR_GROUPS;

  if (norm === 'CUSTOM' || norm.includes('CUSTOM') || norm === 'COSTUME' || norm.includes('COSTUME')) {
    categoryGroups = getCustomSidebarGroups(getStoredCustomSections());
  } else if (norm === 'CAFE' || norm.includes('CAFE') || norm.includes('COFFEE')) {
    categoryGroups = CAFE_SIDEBAR_GROUPS;
  } else if (norm === 'HOTEL' || norm.includes('HOTEL') || norm.includes('RESORT') || norm.includes('LODGE')) {
    categoryGroups = HOTEL_SIDEBAR_GROUPS;
  } else if (norm === 'PHARMACY' || norm.includes('PHARMACY') || norm.includes('CHEMIST') || norm.includes('DRUG')) {
    categoryGroups = PHARMACY_SIDEBAR_GROUPS;
  } else if (norm === 'KIRANA' || norm === 'RETAIL' || norm.includes('KIRANA') || norm.includes('GROCERY') || norm.includes('SUPERMARKET')) {
    categoryGroups = KIRANA_SIDEBAR_GROUPS;
  } else if (norm === 'RESTAURANT' || norm.includes('REST') || norm.includes('DINE') || norm.includes('FNB') || norm.includes('BAR')) {
    categoryGroups = RESTAURANT_SIDEBAR_GROUPS;
  } else if (norm === 'SALON' || norm.includes('SALON') || norm.includes('SPA') || norm.includes('PARLOUR') || norm.includes('BEAUTY')) {
    categoryGroups = SALON_SIDEBAR_GROUPS;
  }

  // Always promote Discovery & City Pulse at the top of the sidebar alongside primary modules
  return [DISCOVERY_SIDEBAR_GROUP, ...categoryGroups];
}

/**
 * Resolves the primary landing dashboard / panel route for a given business category.
 * Used upon successful registration or login so owners directly land on their industry panel.
 */
export function getCategoryLandingRoute(category = 'CAFE') {
  const norm = String(category || '').trim().toUpperCase();

  if (norm === 'CUSTOM' || norm.includes('CUSTOM') || norm === 'COSTUME' || norm.includes('COSTUME')) {
    return '/custom/dashboard';
  }

  if (norm === 'HOTEL' || norm.includes('HOTEL') || norm.includes('RESORT') || norm.includes('LODGE')) {
    return '/hotel/rooms-types?tab=types';
  }
  if (norm === 'RESTAURANT' || norm.includes('REST') || norm.includes('DINE') || norm.includes('FNB') || norm.includes('BAR')) {
    return '/restaurant/dashboard';
  }
  if (norm === 'CAFE' || norm.includes('CAFE') || norm.includes('COFFEE') || norm.includes('BAKERY')) {
    return '/restaurant/dashboard';
  }
  if (norm === 'PHARMACY' || norm.includes('PHARMACY') || norm.includes('CHEMIST') || norm.includes('DRUG')) {
    return '/pharmacy/dashboard';
  }
  if (norm === 'KIRANA' || norm === 'RETAIL' || norm.includes('KIRANA') || norm.includes('GROCERY') || norm.includes('SUPERMARKET') || norm.includes('RETAIL')) {
    return '/kirana/dashboard';
  }
  if (norm === 'SALON' || norm.includes('SALON') || norm.includes('SPA') || norm.includes('PARLOUR') || norm.includes('BEAUTY')) {
    return '/salon/dashboard';
  }

  // Default for CAFE & RESTAURANT
  return '/restaurant/dashboard';
}

/**
 * Resolves the primary landing route for a staff member based on their permitted sections.
 * Guarantees that staff NEVER land on the owner's executive dashboard unless explicitly permitted.
 */
export function getStaffPrimaryRoute(staff, defaultFallback = '/pos/counter') {
  if (!staff || !Array.isArray(staff.allowedSections) || staff.allowedSections.length === 0) {
    return defaultFallback;
  }
  const allowed = staff.allowedSections;

  const SECTION_ROUTES = {
    'pos-counter': '/pos/counter',
    'hotel-payments': '/hotel/payments',
    'invoices': '/billing/invoices',
    'hotel-shift-handover': '/hotel/operations/shift-handover',
    'hotel-today': '/hotel/front-desk/today',
    'hotel-frontdesk': '/hotel/front-desk',
    'hotel-bookings': '/hotel/bookings',
    'hotel-housekeeping': '/hotel/housekeeping',
    'hotel-rooms': '/hotel/rooms-types?tab=rooms',
    'hotel-types': '/hotel/rooms-types?tab=types',
    'hotel-maintenance': '/hotel/operations/maintenance',
    'hotel-bulk-rates': '/hotel/rates/bulk-update',
    'hotel-rates': '/hotel/rates-availability',
    'hotel-promotions': '/hotel/promotions',
    'hotel-restrictions': '/hotel/restrictions',
    'hotel-inbox': '/hotel/inbox',
    'hotel-kyc-police': '/hotel/kyc-compliance',
    'hotel-night-audit': '/hotel/operations/night-audit',
    'hotel-payouts': '/hotel/payouts',
    'hotel-disputes': '/hotel/disputes',
    'hotel-expenses': '/hotel/operations/expenses',
    'hotel-storefront': '/hotel/profile',
    'hotel-extra-pax': '/hotel/hourly-stays',
    'hotel-profile': '/hotel/profile',
    'customers-dir': '/customers',
    'customers-loyalty': '/customers/loyalty',
    'loyalty-settings': '/loyalty/settings',
    'hotel-reviews': '/hotel/reviews',
    'billing': '/pos/tables',
    'table-management': '/restaurant/kds',
    'inventory': '/inventory/categories',
    'loyalty': '/customers',
    'hotel-dashboard': '/hotel/dashboard'
  };

  // Find the first operational section granted to staff (avoiding hotel-dashboard unless it's the only one)
  for (const [key, route] of Object.entries(SECTION_ROUTES)) {
    if (key !== 'hotel-dashboard' && allowed.includes(key)) {
      return route;
    }
  }

  if (allowed.includes('hotel-dashboard')) {
    return '/hotel/dashboard';
  }

  return defaultFallback;
}

// Default export for backwards compatibility
export const SIDEBAR_GROUPS = CAFE_SIDEBAR_GROUPS;
export default CAFE_SIDEBAR_GROUPS;
