import {
  LayoutDashboard,
  BarChart3,
  CreditCard,
  UtensilsCrossed,
  ChefHat,
  Hotel,
  BedDouble,
  Boxes,
  Users,
  Award,
  Ticket,
  QrCode,
  FileText,
  Settings,
  Pill,
  Stethoscope,
  CalendarDays,
  Shield,
  Layers,
  Send,
  MessageSquare,
  Coffee,
  Scale,
  Monitor
} from 'lucide-react';

export const SIDEBAR_GROUPS = [
  {
    id: 'core',
    title: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Executive Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        permission: 'dashboard:view'
      },
      {
        id: 'today',
        label: "Today's Performance",
        path: '/dashboard/today',
        icon: BarChart3,
        permission: 'dashboard:view'
      },
      {
        id: 'reports',
        label: 'Reports Hub',
        path: '/reports',
        icon: FileText,
        permission: 'reports:view'
      }
    ]
  },
  {
    id: 'billing',
    title: 'POS & Billing',
    items: [
      {
        id: 'pos-terminal',
        label: 'Fast POS Terminal',
        path: '/pos/terminal',
        icon: CreditCard,
        shortcut: 'F2',
        permission: 'pos:access'
      },
      {
        id: 'pos-counter',
        label: 'Counter Billing',
        path: '/pos/counter',
        icon: CreditCard,
        permission: 'pos:access'
      },
      {
        id: 'pos-pharmacy',
        label: 'Pharmacy Billing',
        path: '/pos/pharmacy',
        icon: Pill,
        module: 'pharmacy',
        permission: 'pos:access'
      },
      {
        id: 'pos-clinic',
        label: 'Clinic Billing',
        path: '/pos/clinic',
        icon: Stethoscope,
        module: 'clinic',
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
    id: 'restaurant',
    title: 'Restaurant & F&B',
    module: 'restaurant',
    items: [
      {
        id: 'tables',
        label: 'Tables & Floor Plan',
        path: '/restaurant/tables',
        icon: UtensilsCrossed,
        permission: 'restaurant:tables'
      },
      {
        id: 'restaurant-pos',
        label: 'Cafe & Restro POS',
        path: '/restaurant/pos',
        icon: Coffee,
        shortcut: 'F4',
        permission: 'restaurant:orders'
      },
      {
        id: 'live-orders',
        label: 'Live Orders Kanban',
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
      },
      {
        id: 'recipes',
        label: 'Recipe & BOM Costing',
        path: '/restaurant/recipes',
        icon: Scale,
        permission: 'restaurant:tables'
      },
      {
        id: 'erp-sync',
        label: 'ERP Bridge & Z-Report',
        path: '/restaurant/erp-sync',
        icon: Layers,
        badgeKey: 'erpStatus',
        badgeVariant: 'amber',
        permission: 'settings:manage'
      },
      {
        id: 'customer-display',
        label: 'Customer Display',
        path: '/restaurant/customer-display',
        icon: Monitor,
        permission: 'restaurant:orders'
      }
    ]
  },
  {
    id: 'hotel',
    title: 'Hotel PMS',
    module: 'hotel',
    items: [
      {
        id: 'hotel-frontdesk',
        label: 'Front Desk & Rooms',
        path: '/hotel/front-desk',
        icon: Hotel,
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-today',
        label: 'Front Desk Today',
        path: '/hotel/front-desk/today',
        icon: CalendarDays,
        badgeKey: 'hotelPending',
        badgeVariant: 'amber',
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-rooms',
        label: 'Rooms & Types',
        path: '/hotel/rooms-types',
        icon: BedDouble,
        permission: 'hotel:manage'
      },
      {
        id: 'hotel-rates',
        label: 'Rates & Availability',
        path: '/hotel/rates-availability',
        icon: Hotel,
        permission: 'hotel:rates'
      },
      {
        id: 'hotel-bookings',
        label: 'Bookings List',
        path: '/hotel/bookings',
        icon: BedDouble,
        permission: 'hotel:bookings'
      },
      {
        id: 'hotel-housekeeping',
        label: 'Housekeeping Board',
        path: '/hotel/housekeeping',
        icon: Hotel,
        permission: 'hotel:housekeeping'
      },
      {
        id: 'hotel-tapechart',
        label: 'Room Tape Chart',
        path: '/hotel/tape-chart',
        icon: Hotel,
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-payments',
        label: 'Payments & Settlement',
        path: '/hotel/payments',
        icon: CreditCard,
        permission: 'hotel:front-desk'
      },
      {
        id: 'hotel-settings',
        label: 'Property Settings',
        path: '/hotel/settings',
        icon: Settings,
        permission: 'hotel:manage'
      },
      {
        id: 'hotel-reports',
        label: 'Hotel Performance',
        path: '/reports/hotel',
        icon: BarChart3,
        permission: 'hotel:manage'
      }
    ]
  },
  {
    id: 'inventory',
    title: 'Inventory & Stock',
    items: [
      {
        id: 'inventory-items',
        label: 'Items Directory',
        path: '/inventory/items',
        icon: Boxes,
        permission: 'inventory:view'
      },
      {
        id: 'inventory-stock',
        label: 'Stock Overview',
        path: '/inventory/stock',
        icon: Boxes,
        permission: 'inventory:view'
      },
      {
        id: 'inventory-expiry',
        label: 'Pharmacy Expiry',
        path: '/inventory/expiry',
        icon: Boxes,
        module: 'pharmacy',
        badgeKey: 'expiryAlerts',
        badgeVariant: 'rose',
        permission: 'inventory:view'
      },
      {
        id: 'inventory-suppliers',
        label: 'Suppliers & Ledger',
        path: '/inventory/suppliers',
        icon: Boxes,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-purchases',
        label: 'Purchase Orders',
        path: '/inventory/purchases',
        icon: Boxes,
        permission: 'inventory:manage'
      },
      {
        id: 'inventory-grn',
        label: 'Goods Receipt (GRN)',
        path: '/inventory/grn',
        icon: Boxes,
        permission: 'inventory:manage'
      }
    ]
  },
  {
    id: 'loyalty',
    title: 'Customers & Loyalty',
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
        id: 'loyalty-checkins',
        label: 'Check-ins Queue',
        path: '/loyalty/checkins',
        icon: Users,
        badgeKey: 'checkins',
        badgeVariant: 'teal',
        permission: 'loyalty:checkin'
      },
      {
        id: 'loyalty-approvals',
        label: 'Approvals Queue',
        path: '/loyalty/approvals',
        icon: Award,
        badgeKey: 'approvals',
        badgeVariant: 'amber',
        permission: 'loyalty:approvals'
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
    id: 'settings',
    title: 'Configuration',
    items: [
      {
        id: 'settings-modules',
        label: 'Business Modules',
        path: '/settings/modules',
        icon: Layers,
        permission: 'settings:manage'
      },
      {
        id: 'settings-staff',
        label: 'Staff & Roles Matrix',
        path: '/settings/staff',
        icon: Shield,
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
