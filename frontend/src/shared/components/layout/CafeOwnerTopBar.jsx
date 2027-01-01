import { filterStaffMenus } from '@/shared/auth/staffAccess';
import { orderCafeMenus } from '@/config/cafeMenuOrder';
import BranchImage from '@/shared/components/BranchImage';
import SwitchAccountSection from '@/shared/components/layout/SwitchAccountSection';
import BusinessSwitcher from '@/shared/components/layout/BusinessSwitcher';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { useCafeThemeStore } from '@/shared/store/cafeThemeStore';
import { setStoredNavbarPosition } from '@/shared/hooks/useNavbarPosition';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import {
  brandFoodPanelText,
  getFoodPanelBrand,
  isHotelStayCategory,
  isRestroCafeCategory,
  isRestroHotelCategory,
  resolveBusinessPanelLogoUrl,
} from '@/shared/utils/businessPanel';
import httpClient, { getImageUrl } from '@/core/api/httpClient';
import {
  LifeBuoy,
  Home,
  Clock,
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
  ReceiptIndianRupee as Receipt,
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
  LogOut,
  Building2,
  Check,
  Bell,
  MessageSquare,
  PanelLeft,
  Scissors,
  CalendarDays,
  IndianRupee,
  QrCode,
  Truck,
  AlertTriangle,
  PackageMinus,
  PackageCheck,
  FileSpreadsheet,
  Zap,
  Hotel,
  BedDouble,
  LogIn,
  DoorOpen,
  Wrench,
  ClipboardCheck,
  Scale,
  Moon,
  Gift,
  Tag,
  TrendingUp,
  Sliders,
} from 'lucide-react';
import { useLaneBadges } from '@/shared/notifications/useLaneBadges';
import LaneBadge from './LaneBadge';
import { staffCanNavigate } from '@/shared/auth/staffAccess';
import LaneVibeIcon from '@/shared/components/icons/LaneVibeIcon';
import CafeMobileNav from './CafeMobileNav';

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
  if (type === 'salon-services') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="12" y="12" width="48" height="34" rx="8" fill="#F4E5D6" />
        <circle cx="25" cy="34" r="6" stroke="#C25915" strokeWidth="2.4" fill="#FFF8F0" />
        <circle cx="25" cy="22" r="6" stroke="#C25915" strokeWidth="2.4" fill="#FFF8F0" />
        <path d="M30 25L54 36M30 31L54 20" stroke="#9A3B0B" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="38" cy="28" r="2.2" fill="#E9641B" />
      </svg>
    );
  }
  if (type === 'bookings') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="12" y="13" width="48" height="34" rx="6" fill="#FFF6EC" stroke="#D97736" strokeWidth="2" />
        <path d="M12 22H60" stroke="#D97736" strokeWidth="2" />
        <rect x="22" y="8" width="4" height="9" rx="2" fill="#A34914" />
        <rect x="46" y="8" width="4" height="9" rx="2" fill="#A34914" />
        <circle cx="27" cy="31" r="3" fill="#22C55E" />
        <rect x="34" y="29" width="16" height="4" rx="2" fill="#E59856" />
        <circle cx="27" cy="39" r="3" fill="#3B82F6" />
        <rect x="34" y="37" width="12" height="4" rx="2" fill="#F2B879" />
      </svg>
    );
  }
  if (type === 'suppliers') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="8" y="16" width="32" height="22" rx="3" fill="#E6A15C" />
        <path d="M40 22H52L60 30V38H40V22Z" fill="#D97736" />
        <rect x="44" y="25" width="10" height="6" rx="1.5" fill="#FFF8F0" />
        <circle cx="20" cy="40" r="5" fill="#451A03" />
        <circle cx="20" cy="40" r="2" fill="#FFF8F0" />
        <circle cx="50" cy="40" r="5" fill="#451A03" />
        <circle cx="50" cy="40" r="2" fill="#FFF8F0" />
      </svg>
    );
  }
  if (type === 'hotel-rooms') {
    return (
      <svg viewBox="0 0 72 56" className="w-16 h-12 shrink-0 drop-shadow-sm" fill="none">
        <rect x="14" y="8" width="44" height="40" rx="5" fill="#E6A15C" />
        <path d="M10 48H62" stroke="#8C4318" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="21" y="14" width="8" height="7" rx="1.5" fill="#FFF8F0" />
        <rect x="33" y="14" width="8" height="7" rx="1.5" fill="#FFF8F0" />
        <rect x="45" y="14" width="6" height="7" rx="1.5" fill="#FFF8F0" />
        <rect x="21" y="25" width="8" height="7" rx="1.5" fill="#FFF8F0" />
        <rect x="33" y="25" width="8" height="7" rx="1.5" fill="#22C55E" />
        <rect x="45" y="25" width="6" height="7" rx="1.5" fill="#FFF8F0" />
        <rect x="30" y="36" width="12" height="12" rx="2" fill="#7C360E" />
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

const CAFE_MENUS = [
  {
    id: 'discovery-explore',
    label: 'Lane Vibe™ & Reviews',
    shortLabel: 'Lane Vibe',
    subtitle: 'Customer ratings and feedback',
    icon: LaneVibeIcon,
    illustration: 'discovery',
    directPath: '/lane-vibe',
    plainLink: true,
    items: [
      {
        id: 'lane-vibe-global',
        label: 'Lane Vibe™ & Reviews',
        description: 'Customer ratings, ambience pulse & feedback',
        path: '/lane-vibe',
        icon: LaneVibeIcon,
      },
    ],
  },
  {
    id: 'cafe-overview',
    plainLink: true,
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
        id: 'stock-manage',
        label: 'Evening Stock Count',
        description: 'Enter what you found beside the system quantity',
        path: '/restaurant/stock/count',
        icon: ClipboardList,
      },
      { id: 'stock-items', staffId: 'stock-manage', label: 'Stock in Hand', description: 'Add purchases, wastage and low-stock levels', path: '/restaurant/stock/items', icon: Package },
      { id: 'stock-recipes', staffId: 'stock-manage', label: 'Recipes', description: 'Ingredients used by each menu item', path: '/restaurant/stock/recipes', icon: ChefHat },
      { id: 'stock-vendors', staffId: 'stock-manage', label: 'Vendors', description: 'Who you buy from, payments and dues', path: '/restaurant/stock/vendors', icon: Package },
      { id: 'stock-history', staffId: 'stock-manage', label: 'Count History', description: 'Past counts and differences', path: '/restaurant/stock/history', icon: History },
      {
        id: 'inventory-categories',
        label: 'Add Category',
        description: 'Create and manage item categories',
        path: '/inventory/categories',
        icon: Layers,
      },
      {
        id: 'inventory-add',
        label: 'Add & View Menu',
        description: 'Add menu items and see all of them',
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
      { id: 'waiter-floor', label: 'Waiter View', description: 'Phone screen for taking orders and serving', path: '/restaurant/waiter', icon: Users },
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
        id: 'billing-history',
        label: 'Bill History',
        description: 'Browse settled café bills & reprints',
        path: '/pos/history',
        icon: History,
      },
    ],
  },
  {
    id: 'cafe-finance', label: 'Finance', shortLabel: 'Finance',
    subtitle: 'Revenue, order value and period comparisons', icon: IndianRupee, illustration: 'overview',
    items: [
      { id: 'cafe-finance-revenue', label: 'Revenue', path: '/restaurant/finance/revenue', icon: IndianRupee, description: 'Track revenue, sales mix and compare dates' },
      { id: 'cafe-finance-aov', label: 'Average Order Value', path: '/restaurant/finance/average-order-value', icon: TrendingUp, description: 'Compare customer spending per order' },
    ],
  },
  {
    id: 'loyalty',
    label: 'VIP Loyalty & Offers',
    shortLabel: 'VIP Loyalty & Offers',
    subtitle: 'Reward repeat guests with VIP tiers, perks & promo codes',
    icon: Award,
    illustration: 'loyalty',
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        description: 'View registered guests & visit history',
        path: '/customers',
        icon: Users,
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Customers',
        description: 'All VIP pass holders & spend progress',
        path: '/customers/loyalty',
        icon: Award,
      },
      {
        id: 'loyalty-vip-pass',
        label: 'VIP Pass & Verification',
        description: 'Spend threshold, pass validity, discounts & OTP check',
        path: '/loyalty/vip-pass',
        icon: ShieldCheck,
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        description: 'Create deals & discount vouchers',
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
    ],
  },
  { id: 'cafe-staff-payroll', label: 'Staff & Payroll', shortLabel: 'Staff & Payroll', subtitle: 'Team directory, attendance, payroll & staff access', illustration: 'staff', icon: ShieldCheck, items: [{ id: 'cafe-staff-add', label: 'Add Staff', path: '/restaurant/staff/new', icon: UserPlus, description: 'Register employee details, role & monthly salary' },{ id: 'cafe-staff-all', label: 'All Staff Directory', path: '/restaurant/staff', icon: Users, description: 'Manage your team and employee records' },{ id: 'cafe-staff-attendance', label: 'Staff Attendance Calendar', path: '/restaurant/staff/attendance', icon: CalendarDays, description: 'Mark daily attendance, leave & weekly off' },{ id: 'cafe-staff-salary', label: 'Staff Salary & Payslips', path: '/restaurant/staff/salary', icon: IndianRupee, description: 'Monthly salary, deductions, payouts & payslips' },{ id: 'create-staff-panel', label: 'Staff Login Panels', path: '/settings/staff-panels', icon: ShieldCheck, description: 'Create staff logins with selected feature access' }] },
];

export const CAFE_NAV_MENUS = orderCafeMenus(CAFE_MENUS);

export const SALON_NAV_MENUS = [
  {
    id: 'discovery-explore',
    label: 'Discovery & Storefront',
    subtitle: 'Manage your public salon page & map visibility',
    icon: Home,
    illustration: 'discovery',
    items: [
      {
        id: 'lane-map-global',
        label: 'Lane Map™ Explorer',
        description: 'View live neighbourhood map & discovery pin',
        path: '/salon/lane-map',
        icon: MapPin,
      },
      {
        id: 'lane-vibe-global',
        label: 'Lane Vibe™ & Reviews',
        description: 'Client ratings, salon ambience & feedback',
        path: '/salon/lane-vibe',
        icon: Sparkles,
      },
      {
        id: 'salon-lane-chat',
        label: 'Lane Chat™',
        description: 'Client appointment messages & broadcasts',
        path: '/salon/lane-chat',
        icon: MessageSquare,
      },
    ],
  },
  {
    id: 'salon-overview',
    label: 'Salon Dashboard',
    subtitle: 'Live revenue, KPIs, appointments & stylist analytics',
    icon: LayoutGrid,
    illustration: 'dashboard',
    directPath: '/salon/dashboard',
    items: [
      {
        id: 'salon-dashboard',
        label: 'Salon Control Dashboard',
        description: 'Real-time revenue, bookings, top services & payroll',
        path: '/salon/dashboard',
        icon: LayoutGrid,
      },
    ],
  },
  {
    id: 'salon-services',
    label: 'Services Catalog',
    subtitle: 'Manage salon & spa services, durations & pricing',
    icon: Scissors,
    illustration: 'salon-services',
    items: [
      {
        id: 'salon-services-add',
        label: 'Add Service',
        description: 'Add haircut, facial, spa or grooming package',
        path: '/salon/services/new',
        icon: PlusCircle,
      },
      {
        id: 'salon-services-all',
        label: 'All Services & Availability',
        description: 'Edit pricing, duration & toggle live status',
        path: '/salon/services',
        icon: Scissors,
      },
    ],
  },
  {
    id: 'salon-bookings-section',
    label: 'Appointments',
    subtitle: 'Chair slot capacity, approvals & in-service queue',
    icon: CalendarDays,
    illustration: 'bookings',
    items: [
      {
        id: 'salon-bookings-new',
        label: 'Walk-in / Client Booking',
        description: 'Book an appointment slot for walk-in clients',
        path: '/salon/book',
        icon: PlusCircle,
      },
      {
        id: 'salon-bookings-all',
        label: 'All Bookings & Slots',
        description: 'Approve, start & settle salon appointments',
        path: '/salon/bookings',
        icon: CalendarDays,
      },
    ],
  },
  {
    id: 'salon-payments-section',
    label: 'Payments & Billing',
    subtitle: 'Service settlements, online QR & cash receipts',
    icon: CreditCard,
    illustration: 'pos',
    items: [
      {
        id: 'salon-payments-all',
        label: 'Payments & Receipts',
        description: 'Browse settled salon bills, UPI QR & cash ledger',
        path: '/salon/payments',
        icon: Receipt,
      },
      {
        id: 'salon-counter-pos',
        label: 'Counter POS Checkout',
        description: 'Fast salon retail & counter checkout',
        path: '/pos/counter',
        icon: ShoppingBag,
      },
    ],
  },
  {
    id: 'salon-loyalty-section',
    label: 'VIP Loyalty & Offers',
    subtitle: 'Reward repeat guests with VIP tiers, perks & promo codes',
    icon: Award,
    illustration: 'loyalty',
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        description: 'View registered guests & visit history',
        path: '/customers',
        icon: Users,
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Customers',
        description: 'All VIP pass holders & spend progress',
        path: '/customers/loyalty',
        icon: Award,
      },
      {
        id: 'loyalty-vip-pass',
        label: 'VIP Pass & Verification',
        description: 'Spend threshold, pass validity, discounts & OTP check',
        path: '/loyalty/vip-pass',
        icon: ShieldCheck,
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        description: 'Create deals & discount vouchers',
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
    ],
  },
  {
    id: 'salon-staff',
    label: 'Staff & Payroll',
    subtitle: 'Stylist roster, monthly attendance & salary ledger',
    icon: ShieldCheck,
    illustration: 'staff',
    items: [
      {
        id: 'salon-staff-add',
        label: 'Add Stylist / Staff',
        description: 'Register stylists, therapists & base salary',
        path: '/salon/staff/new',
        icon: UserPlus,
      },
      {
        id: 'salon-staff-all',
        label: 'All Staff Directory',
        description: 'Manage team members, roles & specialties',
        path: '/salon/staff',
        icon: Users,
      },
      {
        id: 'salon-staff-attendance',
        label: 'Staff Attendance Calendar',
        description: 'Mark daily present, half-day & off records',
        path: '/salon/staff/attendance',
        icon: CalendarDays,
      },
      {
        id: 'salon-staff-salary',
        label: 'Staff Salary & Payslips',
        description: 'Net payable salary, deductions & payouts',
        path: '/salon/staff/salary',
        icon: IndianRupee,
      },
      {
        id: 'create-staff-panel',
        label: 'Staff Login Panels',
        description: 'Create restricted access panels for reception/staff',
        path: '/settings/staff-panels',
        icon: ShieldCheck,
      },
    ],
  },
];

export const KIRANA_NAV_MENUS = [
  {
    id: 'discovery-explore',
    label: 'Discovery & Storefront',
    subtitle: 'Manage your public kirana store page & map visibility',
    icon: Home,
    illustration: 'discovery',
    items: [
      {
        id: 'own-heylane-page',
        label: 'My Store Profile',
        description: 'Edit kirana cover photos, hours & public page',
        path: '/settings/heylane-page',
        icon: Smartphone,
      },
      {
        id: 'lane-map-global',
        label: 'Lane Map™ Explorer',
        description: 'View live neighbourhood map & discovery pin',
        path: '/kirana/lane-map',
        icon: MapPin,
      },
      {
        id: 'lane-vibe-global',
        label: 'Lane Vibe™ & Reviews',
        description: 'Customer ratings, store pulse & feedback',
        path: '/lane-vibe',
        icon: Sparkles,
      },
      {
        id: 'kirana-lane-chat',
        label: 'Lane Chat™',
        description: 'Customer grocery chat orders & broadcasts',
        path: '/kirana/lane-chat',
        icon: MessageSquare,
      },
    ],
  },
  {
    id: 'kirana-overview',
    label: 'Store Dashboard',
    subtitle: 'Live sales, shelf stock, suppliers & customer khata',
    icon: LayoutGrid,
    illustration: 'dashboard',
    directPath: '/kirana/dashboard',
    items: [
      {
        id: 'kirana-dashboard',
        label: 'Kirana Control Dashboard',
        description: 'Real-time sales, top products, low stock & khata',
        path: '/kirana/dashboard',
        icon: LayoutGrid,
      },
    ],
  },
  {
    id: 'kirana-billing',
    label: 'POS & Billing',
    subtitle: 'Instant barcode counter billing, app orders & GST slips',
    icon: CreditCard,
    illustration: 'pos',
    items: [
      {
        id: 'kirana-instant-bill',
        label: 'Instant Counter Bill',
        description: 'Fast barcode scan & counter POS billing',
        path: '/kirana/instant-bill',
        icon: Zap,
      },
      {
        id: 'kirana-mobile-bill',
        label: 'Mobile App Orders',
        description: 'Fulfill incoming mobile customer grocery orders',
        path: '/kirana/mobile-bill',
        icon: Smartphone,
      },
      {
        id: 'kirana-bill-history',
        label: 'Bill History & Receipts',
        description: 'Browse settled invoices, reprints & thermal slips',
        path: '/kirana/bill-history',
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
    id: 'kirana-inventory',
    label: 'Products & Stock',
    subtitle: 'FMCG categories, barcode SKUs, shelf stock & alerts',
    icon: Package,
    illustration: 'inventory',
    items: [
      {
        id: 'kirana-categories',
        label: 'Grocery Categories',
        description: 'Manage staples, dairy, snacks & FMCG groups',
        path: '/kirana/categories',
        icon: Layers,
      },
      {
        id: 'kirana-add-item',
        label: 'Add New Product',
        description: 'Add item with barcode, MRP, purchase & sale price',
        path: '/kirana/items/new',
        icon: PlusCircle,
      },
      {
        id: 'kirana-all-products',
        label: 'All Products Catalogue',
        description: 'View & edit complete kirana product master',
        path: '/kirana/products',
        icon: Boxes,
      },
      {
        id: 'kirana-available-stock',
        label: 'Available Shelf Stock',
        description: 'Real-time shelf quantities & stock valuation',
        path: '/kirana/available-stock',
        icon: PackageCheck,
      },
      {
        id: 'kirana-low-stock',
        label: 'Low Stock Alerts',
        description: 'Critical reorder warnings & restock checklist',
        path: '/kirana/low-stock',
        icon: AlertTriangle,
      },
      {
        id: 'kirana-stock-out',
        label: 'Stock Out / Damaged',
        description: 'Record expired, damaged or missing stock-outs',
        path: '/kirana/stock-out',
        icon: PackageMinus,
      },
    ],
  },
  {
    id: 'kirana-suppliers',
    label: 'Suppliers & Purchases',
    subtitle: 'Wholesalers, grain mandis, stock-in & vendor dues',
    icon: Truck,
    illustration: 'suppliers',
    items: [
      {
        id: 'kirana-suppliers-all',
        label: 'All Suppliers Directory',
        description: 'FMCG distributors, contact book & balance due',
        path: '/kirana/suppliers',
        icon: Truck,
      },
      {
        id: 'kirana-suppliers-add',
        label: 'Add New Supplier',
        description: 'Register wholesaler GSTIN & opening balance',
        path: '/kirana/suppliers/new',
        icon: PlusCircle,
      },
      {
        id: 'kirana-purchases',
        label: 'Purchase Records (Stock In)',
        description: 'Record vendor purchase bills & update shelf stock',
        path: '/kirana/purchases',
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: 'kirana-loyalty',
    label: 'VIP Loyalty & Offers',
    subtitle: 'Reward repeat guests with VIP tiers, perks & promo codes',
    icon: Award,
    illustration: 'loyalty',
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        description: 'View registered guests & visit history',
        path: '/customers',
        icon: Users,
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Customers',
        description: 'All VIP pass holders & spend progress',
        path: '/customers/loyalty',
        icon: Award,
      },
      {
        id: 'loyalty-vip-pass',
        label: 'VIP Pass & Verification',
        description: 'Spend threshold, pass validity, discounts & OTP check',
        path: '/loyalty/vip-pass',
        icon: ShieldCheck,
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        description: 'Create deals & discount vouchers',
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
    ],
  },
  {
    id: 'kirana-staff',
    label: 'Staff & Roles',
    subtitle: 'Cashier logins, role permissions & receipt printers',
    icon: ShieldCheck,
    illustration: 'staff',
    items: [
      {
        id: 'create-staff-panel',
        label: 'Create Staff Panel',
        description: 'Generate dedicated login panels for cashiers',
        path: '/settings/staff-panels',
        icon: UserPlus,
      },
      {
        id: 'settings-staff',
        label: 'Staff & Roles Matrix',
        description: 'Manage store team & access permissions',
        path: '/settings/staff',
        icon: Users,
      },
      {
        id: 'settings-printers',
        label: 'Printers & Barcode Setup',
        description: 'Configure thermal receipt & barcode printers',
        path: '/settings/printers',
        icon: Settings,
      },
      {
        id: 'settings-audit',
        label: 'Security Audit Log',
        description: 'Track billing & stock adjustment activity',
        path: '/settings/audit',
        icon: FileText,
      },
    ],
  },
];

export const HOTEL_NAV_MENUS = [
  {
    id: 'discovery-explore',
    label: 'Discovery & Storefront',
    subtitle: 'Manage your public hotel storefront, gallery & city pulse',
    icon: Home,
    illustration: 'discovery',
    items: [
      {
        id: 'lane-map-global',
        label: 'Lane Map™ Explorer',
        description: 'View live neighbourhood map & hotel discovery pin',
        path: '/hotel/lane-map',
        icon: MapPin,
      },
      {
        id: 'lane-vibe',
        label: 'Lane Vibe™ & Reviews',
        description: 'Guest ratings, stay ambience & reputation pulse',
        path: '/hotel/lane-vibe',
        icon: Sparkles,
      },
      {
        id: 'lane-chat',
        label: 'Lane Chat™ & Guest Inbox',
        description: 'Direct guest messages, pre-arrival queries & broadcasts',
        path: '/hotel/inbox',
        icon: MessageSquare,
      },
    ],
  },
  {
    id: 'hotel-overview',
    label: 'Hotel Dashboard',
    subtitle: 'Live occupancy, RevPAR, ADR, arrivals & folio analytics',
    icon: LayoutGrid,
    illustration: 'dashboard',
    items: [
      {
        id: 'hotel-dashboard',
        label: 'Hotel Control Dashboard',
        description: 'Real-time occupancy, arrivals, departures & revenue',
        path: '/hotel/dashboard',
        icon: LayoutGrid,
      },
      {
        id: 'hotel-revenue-dashboard',
        label: 'Revenue Dashboard',
        description: 'Full revenue history, date ranges and detailed reports',
        path: '/hotel/dashboard/revenue',
        icon: TrendingUp,
      },
    ],
  },
  {
    id: 'front-office',
    label: 'Front Desk',
    subtitle: 'Reservations, check-in/out, housekeeping, maintenance & guest records',
    icon: Hotel,
    illustration: 'bookings',
    items: [
      {
        id: 'hotel-frontdesk-dashboard',
        label: 'Front Desk Dashboard',
        description: 'Multi-floor room status matrix & live reception desk',
        path: '/hotel/front-desk/dashboard',
        icon: Hotel,
      },
      {
        id: 'hotel-frontdesk-bookings',
        label: 'Bookings & Guests',
        description: 'Reservations, guest profiles, arrivals & check-in',
        path: '/hotel/front-desk/bookings',
        icon: BedDouble,
      },

      {
        id: 'hotel-frontdesk-checkout',
        label: 'Guest Check-out',
        description: 'Departures inspection, folio settlement & express out',
        path: '/hotel/front-desk/check-out',
        icon: LogOut,
      },
      {
        id: 'hotel-frontdesk-allocation',
        label: 'Room Allocation',
        description: 'Assign or swap rooms for upcoming reservations',
        path: '/hotel/front-desk/room-allocation',
        icon: DoorOpen,
      },
      {
        id: 'hotel-housekeeping',
        label: 'Housekeeping & Cleaning',
        description: 'Clean/dirty status board & attendant room tasks',
        path: '/hotel/housekeeping',
        icon: Sparkles,
      },
      {
        id: 'hotel-maintenance',
        label: 'Room Maintenance',
        description: 'Out-of-order rooms, AC/plumbing tickets & repairs',
        path: '/hotel/room-maintenance',
        icon: Wrench,
      },
      {
        id: 'hotel-frontdesk-revenue-dash',
        label: 'Revenue Dashboard',
        description: 'Today, this week and custom dates within the latest seven days',
        path: '/hotel/front-desk/revenue-dashboard',
        icon: TrendingUp,
      },

    ],
  },
  {
    id: 'rooms-inventory',
    label: 'Room Management',
    subtitle: 'Rooms, categories, availability, rates & inspection',
    icon: BedDouble,
    illustration: 'hotel-rooms',
    items: [
      {
        id: 'hotel-rooms',
        label: 'Manage Rooms',
        description: 'Room numbers, floors, bed layouts & live unit status',
        path: '/hotel/rooms',
        icon: BedDouble,
      },
      {
        id: 'hotel-types',
        label: 'Room Types & Facilities',
        description: 'Deluxe, Suite, AC/Non-AC categories & amenities',
        path: '/hotel/room-types',
        icon: Layers,
      },
      {
        id: 'hotel-availability',
        label: 'Room Availability (ARI)',
        description: 'Date-wise room inventory, stop-sell & rate grid',
        path: '/hotel/room-availability',
        icon: CalendarDays,
      },
      {
        id: 'hotel-hourly-stays',
        label: 'Hourly Stays & Extra Bed',
        description: 'Hourly room packs, turnover buffer, extra bed & add-ons',
        path: '/hotel/hourly-stays',
        icon: Clock,
      },
      {
        id: 'hotel-tape-chart',
        label: 'Full Booking Calendar',
        description: 'Monthly, yearly & future room bookings across all dates',
        path: '/hotel/tape-chart',
        icon: CalendarDays,
      },
      {
        id: 'hotel-inspection',
        label: 'Room Inspection',
        description: 'Pre-arrival quality checklist & minibar verification',
        path: '/hotel/room-inspection',
        icon: ClipboardCheck,
      },
      {
        id: 'hotel-room-pricing',
        label: 'Room & Seasonal Pricing',
        description: 'Base room tariffs & seasonal / dynamic rate rules',
        path: '/hotel/room-pricing',
        icon: IndianRupee,
      },
    ],
  },
  {
    id: 'billing-backoffice',
    label: 'Finance & Accounts',
    subtitle: 'Guest folios, checkout bills, payouts & expenses',
    icon: CreditCard,
    illustration: 'pos',
    items: [
      {
        id: 'finance-guest-bills',
        label: 'Guest Bills & Folios',
        description: 'Settle room folios, add food/laundry charges & receipts',
        path: '/hotel/finance/guest-bills',
        icon: Receipt,
      },
      {
        id: 'finance-refunds-damage',
        label: 'Refunds, No-Shows & Damage',
        description: 'Security deposit refunds, cancellations & damage claims',
        path: '/hotel/finance/refunds-damage',
        icon: Scale,
      },
      {
        id: 'hotel-payouts',
        label: 'Payouts & Settlement Ledger',
        description: 'Online booking settlements, gateway & commission ledger',
        path: '/hotel/payouts',
        icon: CreditCard,
      },
      {
        id: 'hotel-expenses',
        label: 'Property Expenses',
        description: 'Track housekeeping supplies, utility & vendor expenses',
        path: '/hotel/operations/expenses',
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: 'hotel-loyalty',
    label: 'VIP Loyalty & Offers',
    subtitle: 'Reward repeat guests with VIP tiers, perks & promo codes',
    icon: Award,
    illustration: 'loyalty',
    items: [
      {
        id: 'customers-dir',
        label: 'Customers Directory',
        description: 'View registered guests & visit history',
        path: '/customers',
        icon: Users,
      },
      {
        id: 'customers-loyalty',
        label: 'VIP Customers',
        description: 'All VIP pass holders & spend progress',
        path: '/customers/loyalty',
        icon: Award,
      },
      {
        id: 'loyalty-vip-pass',
        label: 'VIP Pass & Verification',
        description: 'Spend threshold, pass validity, discounts & OTP check',
        path: '/loyalty/vip-pass',
        icon: ShieldCheck,
      },
      {
        id: 'loyalty-coupons',
        label: 'Offers & Coupons',
        description: 'Create deals & discount vouchers',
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
    ],
  },
  { id: 'hotel-staff-payroll', label: 'Staff & Payroll', shortLabel: 'Staff & Payroll', subtitle: 'Team directory, attendance, payroll & staff access', illustration: 'staff', icon: ShieldCheck, items: [{ id: 'hotel-staff-add', label: 'Add Staff', path: '/hotel/staff/new', icon: UserPlus, description: 'Register employee details, role & monthly salary' },{ id: 'hotel-staff-all', label: 'All Staff Directory', path: '/hotel/staff', icon: Users, description: 'Manage your team and employee records' },{ id: 'hotel-staff-attendance', label: 'Staff Attendance Calendar', path: '/hotel/staff/attendance', icon: CalendarDays, description: 'Mark daily attendance, leave & weekly off' },{ id: 'hotel-staff-salary', label: 'Staff Salary & Payslips', path: '/hotel/staff/salary', icon: IndianRupee, description: 'Monthly salary, deductions, payouts & payslips' },{ id: 'create-staff-panel', label: 'Staff Login Panels', path: '/settings/staff-panels', icon: ShieldCheck, description: 'Create staff logins with selected feature access' }] },
];

/** Sections with a single page open it directly instead of showing a menu. */
const isPlainLink = (group) => group.plainLink === true;

export default function CafeOwnerTopBar({ activeCategory: propCategory, onOpenNotifications }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { getActiveBranch, branches, activeBranchId, setActiveBranch, badges } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [openMenuId, setOpenMenuId] = useState(null);
  const laneBadges = useLaneBadges();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const navRef = useRef(null);

  // Respect staff panel section restrictions if active
  const activeStaffPanel = user?.staffPanel || null;

  const resolvedEarlyCat = String(
    propCategory ||
    user?.businessCategory ||
    user?.business?.category ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
    (pathname.startsWith('/salon')
      ? 'SALON'
      : pathname.startsWith('/kirana') || pathname.startsWith('/suppliers') || pathname.startsWith('/purchases')
        ? 'KIRANA'
        : pathname.startsWith('/hotel') || pathname.startsWith('/reports/hotel')
          ? 'HOTEL'
          : 'CAFE'),
  ).toUpperCase();

  const isSalonEarly =
    pathname.startsWith('/salon') ||
    resolvedEarlyCat === 'SALON' ||
    resolvedEarlyCat.includes('SALON') ||
    resolvedEarlyCat.includes('SPA') ||
    resolvedEarlyCat.includes('PARLOUR') ||
    resolvedEarlyCat.includes('BEAUTY');

  const isKiranaEarly =
    !isSalonEarly &&
    (pathname.startsWith('/kirana') ||
      pathname.startsWith('/suppliers') ||
      pathname.startsWith('/purchases') ||
      resolvedEarlyCat === 'KIRANA' ||
      resolvedEarlyCat === 'RETAIL' ||
      resolvedEarlyCat.includes('KIRANA') ||
      resolvedEarlyCat.includes('GROCERY') ||
      resolvedEarlyCat.includes('SUPERMARKET') ||
      resolvedEarlyCat.includes('RETAIL'));

  const isHotelEarly =
    !isSalonEarly &&
    !isKiranaEarly &&
    (pathname.startsWith('/hotel') ||
      pathname.startsWith('/reports/hotel') ||
      isHotelStayCategory(resolvedEarlyCat));

  const baseNavMenus = isSalonEarly
    ? SALON_NAV_MENUS
    : isKiranaEarly
      ? KIRANA_NAV_MENUS
      : isHotelEarly
        ? HOTEL_NAV_MENUS
        : CAFE_NAV_MENUS;

  const visibleMenus = React.useMemo(() => {
    const filtered = filterStaffMenus(baseNavMenus, activeStaffPanel);
    if (isSalonEarly || isKiranaEarly || isHotelEarly) return filtered;
    // Finance is one page; a login with only one of its two permissions still opens the one it has.
    const merged = filtered.map((group) => (group.id === 'cafe-finance'
      ? { ...group, plainLink: true, directPath: group.items[0].path, items: [{ ...group.items[0], label: 'Finance', description: 'Revenue, orders and average order value' }] }
      : group));
    return merged.map((group) => ({
      ...group,
      label: brandFoodPanelText(group.label, resolvedEarlyCat),
      shortLabel: group.shortLabel ? brandFoodPanelText(group.shortLabel, resolvedEarlyCat) : group.shortLabel,
      subtitle: group.subtitle ? brandFoodPanelText(group.subtitle, resolvedEarlyCat) : group.subtitle,
      items: (group.items || []).map((item) => ({
        ...item,
        label: brandFoodPanelText(item.label, resolvedEarlyCat),
        description: item.description ? brandFoodPanelText(item.description, resolvedEarlyCat) : item.description,
      })),
    }));
  }, [activeStaffPanel, baseNavMenus, isSalonEarly, isKiranaEarly, isHotelEarly, resolvedEarlyCat]);
  const isCafeMenus = baseNavMenus === CAFE_NAV_MENUS;
  const profileWorkforceMenu = !activeStaffPanel && !isKiranaEarly
    ? visibleMenus.find(group => ['cafe-staff-payroll', 'hotel-staff-payroll', 'salon-staff'].includes(group.id))
    : null;
  const topNavMenus = profileWorkforceMenu
    ? visibleMenus.filter(group => group.id !== profileWorkforceMenu.id)
    : visibleMenus;

  // Close dropdown on outside click or route change
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [payrollMenuOpen, setPayrollMenuOpen] = useState(false);
  const cafeTheme = useCafeThemeStore((s) => s.theme);

  useEffect(() => {
    setOpenMenuId(null);
    setSettingsMenuOpen(false);
    setPayrollMenuOpen(false);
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
  const [hotelStorefront, setHotelStorefront] = useState(null);

  const loadLiveCafeIdentity = useCallback(async (forceFresh = false) => {
    const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview) return;
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token || token.startsWith('mock-')) return;
    const requestBusinessId = useAuthStore.getState().user?.businessId || null;
    try {
      const cachedBranches = useMockSessionStore.getState().branches;
      const cacheHasValidMeta =
        !forceFresh &&
        Array.isArray(cachedBranches) &&
        cachedBranches.length > 0 &&
        cachedBranches.every(
          (b) =>
            b?.metadata &&
            (!requestBusinessId || !b?.business?.id || b.business.id === requestBusinessId),
        );

      const [tenantRes, branchesRes] = await Promise.allSettled([
        httpClient.get('/tenancy/current'),
        cacheHasValidMeta ? Promise.resolve(cachedBranches) : httpClient.get('/branches'),
      ]);

      let resolvedTenant = null;
      if (tenantRes.status === 'fulfilled') {
        const t = tenantRes.value?.data || tenantRes.value;
        if (t?.name) {
          resolvedTenant = t;
          setLiveTenant(t);
        }
      }

      let resolvedPrim = null;
      if (branchesRes.status === 'fulfilled') {
        const list = Array.isArray(branchesRes.value)
          ? branchesRes.value
          : Array.isArray(branchesRes.value?.data)
            ? branchesRes.value.data
            : [];
        const prim = list.find((b) => b.isPrimary) || list[0] || null;
        if (prim) {
          resolvedPrim = prim;
          setPrimaryBranch(prim);
        }
      }

      const targetBusinessId =
        resolvedTenant?.id || resolvedPrim?.business?.id || requestBusinessId || null;
      const targetCat = String(
        resolvedTenant?.category ||
          resolvedPrim?.business?.category ||
          useAuthStore.getState().user?.businessCategory ||
          '',
      ).toUpperCase();

      if (isHotelStayCategory(targetCat)) {
        const branchLogo = resolveBusinessPanelLogoUrl({
          primaryBranch: resolvedPrim,
          category: targetCat,
        });
        if (!branchLogo) {
          try {
            const sfRes = await httpClient.get('/business/hotel/storefront');
            const sf = sfRes?.data ?? sfRes;
            if (sf) {
              setHotelStorefront({ businessId: targetBusinessId, data: sf });
            }
          } catch {
            // Optional fallback when hotel storefront is not provisioned yet
          }
        } else {
          setHotelStorefront(null);
        }
      } else {
        setHotelStorefront(null);
      }
    } catch {
      // Fall back cleanly to authenticated user store state
    }
  }, []);

  useEffect(() => {
    setLiveTenant((prev) => (prev && user?.businessId && prev.id !== user.businessId ? null : prev));
    setPrimaryBranch((prev) => {
      const prevBizId = prev?.businessId || prev?.business?.id;
      return prev && user?.businessId && prevBizId && prevBizId !== user.businessId ? null : prev;
    });
    setHotelStorefront((prev) =>
      prev && user?.businessId && prev.businessId && prev.businessId !== user.businessId ? null : prev,
    );
    loadLiveCafeIdentity(true);
  }, [loadLiveCafeIdentity, user?.id, user?.businessId]);

  useEffect(() => {
    const handleBusinessUpdated = (e) => {
      const detailBizId = e?.detail?.businessId;
      const currentBizId = useAuthStore.getState().user?.businessId;
      const nextName = e?.detail?.name;
      const nextLogoUrl = e?.detail?.logoUrl;
      if (!detailBizId || !currentBizId || detailBizId === currentBizId) {
        if (nextName) {
          setLiveTenant((prev) => ({ ...(prev || {}), name: nextName }));
        }
        if (typeof nextLogoUrl === 'string') {
          setPrimaryBranch((prev) =>
            prev
              ? {
                  ...prev,
                  metadata: {
                    ...(prev.metadata || {}),
                    logoUrl: nextLogoUrl,
                  },
                }
              : prev,
          );
        }
      }
      loadLiveCafeIdentity(true);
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

  const liveCategory = String(
    propCategory ||
    liveTenant?.category ||
    matchedMembershipBusiness?.category ||
    user?.businessCategory ||
    (pathname.startsWith('/salon')
      ? 'SALON'
      : pathname.startsWith('/kirana') || pathname.startsWith('/suppliers') || pathname.startsWith('/purchases')
        ? 'KIRANA'
        : pathname.startsWith('/hotel') || pathname.startsWith('/reports/hotel')
          ? 'HOTEL'
          : 'CAFE'),
  )
    .trim()
    .toUpperCase();

  const isSalonPanel =
    isSalonEarly ||
    liveCategory === 'SALON' ||
    liveCategory.includes('SALON') ||
    liveCategory.includes('SPA') ||
    liveCategory.includes('PARLOUR') ||
    liveCategory.includes('BEAUTY');

  const isKiranaPanel =
    !isSalonPanel &&
    (isKiranaEarly ||
      liveCategory === 'KIRANA' ||
      liveCategory === 'RETAIL' ||
      liveCategory.includes('KIRANA') ||
      liveCategory.includes('GROCERY') ||
      liveCategory.includes('SUPERMARKET') ||
      liveCategory.includes('RETAIL'));

  const isHotelPanel =
    !isSalonPanel &&
    !isKiranaPanel &&
    (isHotelEarly || isHotelStayCategory(liveCategory));

  const foodBrand = getFoodPanelBrand(liveCategory);

  const businessName =
    primaryBranch?.metadata?.storefrontName?.trim() ||
    liveTenant?.name?.trim() ||
    matchedMembershipBusiness?.name?.trim() ||
    user?.business?.name?.trim() ||
    nonGenericBranchName ||
    (isSalonPanel
      ? 'My Salon & Spa'
      : isKiranaPanel
        ? 'My Kirana Store'
        : isHotelPanel
          ? 'My Hotel & Suites'
          : foodBrand.defaultBusinessName);

  const scopedPrimaryBranch = React.useMemo(() => {
    if (!primaryBranch) return null;
    const branchBizId = primaryBranch.businessId || primaryBranch.business?.id;
    if (user?.businessId && branchBizId && branchBizId !== user.businessId) return null;
    return primaryBranch;
  }, [primaryBranch, user?.businessId]);

  const scopedActiveBranch = React.useMemo(() => {
    if (!activeBranch) return null;
    const branchBizId = activeBranch.businessId || activeBranch.business?.id;
    if (user?.businessId && branchBizId && branchBizId !== user.businessId) return null;
    return activeBranch;
  }, [activeBranch, user?.businessId]);

  const scopedHotelStorefront = React.useMemo(() => {
    if (!hotelStorefront?.data) return null;
    if (user?.businessId && hotelStorefront.businessId && hotelStorefront.businessId !== user.businessId) {
      return null;
    }
    return hotelStorefront.data;
  }, [hotelStorefront, user?.businessId]);

  const cafeLogoUrl = resolveBusinessPanelLogoUrl({
    primaryBranch: scopedPrimaryBranch,
    activeBranch: scopedActiveBranch,
    hotelStorefront: scopedHotelStorefront,
    category: liveCategory,
  });
  const dashboardHomePath = isSalonPanel
    ? '/salon/dashboard'
    : isKiranaPanel
      ? '/kirana/dashboard'
      : isHotelPanel
        ? '/hotel/dashboard'
        : '/restaurant/dashboard';
  const BrandLogoIcon = isSalonPanel
    ? Scissors
    : isKiranaPanel
      ? ShoppingBag
      : isHotelPanel
        ? Hotel
        : Coffee;

  const panelSubtitle = activeStaffPanel
    ? activeStaffPanel.panelName
    : isSalonPanel
      ? 'Salon Owner Panel'
      : isKiranaPanel
        ? 'Kirana Owner Panel'
        : isHotelPanel
          ? 'Hotel Owner Panel'
          : isRestroCafeCategory(liveCategory) || isRestroHotelCategory(liveCategory)
            ? foodBrand.ownerPanelLabel
            : liveCategory === 'RESTAURANT'
              ? 'Restaurant Owner Panel'
              : 'Café Owner Panel';

  const isGroupActive = (group) =>
    group.items.some(
      (it) =>
        pathname === it.path ||
        (it.path !== '/restaurant/dashboard' &&
          it.path !== '/salon/dashboard' &&
          it.path !== '/kirana/dashboard' &&
          it.path !== '/hotel/dashboard' &&
          pathname.startsWith(it.path + '/')) ||
        (group.id === 'cafe-overview' && (pathname === '/cafe/dashboard' || pathname === '/dashboard')) ||
        (group.id === 'salon-overview' && pathname === '/salon/dashboard') ||
        (group.id === 'kirana-overview' && pathname === '/kirana/dashboard') ||
        (group.id === 'hotel-overview' && pathname === '/hotel/dashboard') ||
        (group.id === 'discovery-explore' &&
          (pathname === '/lane-vibe' ||
            pathname === '/salon/lane-vibe' ||
            pathname === '/lane-map' ||
            pathname === '/salon/lane-map')) ||
        (group.id === 'front-office' && pathname.startsWith('/hotel/bookings/')),
    );

  return (
    <header
      ref={navRef}
      style={{
        backgroundColor: cafeTheme?.navBg || '#0A3327',
        color: cafeTheme?.navText || '#FFFFFF',
      }}
      className="sticky top-0 z-40 w-full border-b border-white/15 shadow-[0_4px_20px_rgba(0,0,0,0.18)] select-none transition-colors duration-200"
    >
      <div className="max-w-[1640px] mx-auto min-h-[58px] py-1.5 px-2.5 sm:px-3.5 2xl:px-5 flex items-center justify-between gap-2 2xl:gap-3">
        {/* Left: Business Brand Identity (Full Name from Database) */}
        <div className="flex min-w-0 shrink-0 items-center gap-1">
        <div
          onClick={() => {
            if (activeStaffPanel) {
              navigate(getStaffPrimaryRoute(activeStaffPanel, '/pos/counter'));
            } else {
              navigate(dashboardHomePath);
            }
          }}
          title={businessName}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 group pr-1"
        >
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner overflow-hidden group-hover:scale-105 transition-transform shrink-0">
              <BranchImage
                src={cafeLogoUrl}
                alt={businessName}
                className="w-full h-full object-cover"
                fallback={<BrandLogoIcon className="w-5 h-5" style={{ color: cafeTheme?.navText || '#FFFFFF' }} strokeWidth={2.1} />}
              />
          </div>
          <div className={`min-w-0 ${isCafeMenus ? 'max-w-[140px] xl:max-w-[180px]' : 'max-w-[180px]'} 2xl:max-w-[260px] leading-tight`}>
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
        <BusinessSwitcher color={cafeTheme?.navText || '#FFFFFF'} />
        </div>

        <div className={`hidden ${isCafeMenus ? 'lg:block' : 'xl:block'} h-7 w-px bg-white/15 shrink-0`} />

        {/* Desktop Horizontal Navigation Menus */}
        <nav className={`hidden ${isCafeMenus ? 'lg:flex gap-0.5 xl:gap-1' : 'xl:flex gap-1'} items-center justify-center flex-1 min-w-0 2xl:gap-1.5 px-1`}>
          {topNavMenus.map((group) => {
            const Icon = group.icon;
            const active = isGroupActive(group);
            const isOpen = openMenuId === group.id;
            const isLink = isPlainLink(group);

            return (
              <div
                key={group.id}
                className="relative shrink-0"
                onMouseEnter={() => {
                  if (openMenuId && openMenuId !== group.id) {
                    setOpenMenuId(isLink ? null : group.id);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSettingsMenuOpen(false);
                    if (isLink) {
                      navigate(group.directPath);
                      setOpenMenuId(null);
                      return;
                    }
                    if (group.directPath && pathname !== group.directPath) {
                      navigate(group.directPath);
                      setOpenMenuId(null);
                      return;
                    }
                    setOpenMenuId((prev) => (prev === group.id ? null : group.id));
                  }}
                  style={
                    active || isOpen
                      ? {
                        backgroundColor: cafeTheme?.navActiveBg || '#FFFFFF',
                        color: cafeTheme?.navActiveText || '#0D0D0D',
                      }
                      : {
                        color: cafeTheme?.navText || '#FFFFFF',
                      }
                  }
                  className={`relative flex items-center gap-1 2xl:gap-1.5 px-1.5 2xl:px-2.5 py-1.5 2xl:py-2 rounded-xl text-[11px] 2xl:text-[12px] font-semibold whitespace-nowrap transition-all duration-150 ${active || isOpen
                    ? 'shadow-md'
                    : 'opacity-85 hover:opacity-100 hover:bg-white/10'
                    }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 opacity-95 ${isCafeMenus ? 'hidden xl:block' : ''}`} />
                  <span>{group.shortLabel || group.label}</span>
                  {group.id === 'discovery-explore' && <LaneBadge count={laneBadges.vibe} label="reviews to answer" />}
                  {!isLink && <ChevronDown
                    className={`w-3 h-3 2xl:w-3.5 2xl:h-3.5 opacity-85 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                      }`}
                  />}
                </button>

                {/* Mega Popover Dropdown */}
                {isOpen && (
                  <div
                    style={{
                      backgroundColor: cafeTheme?.sectionBg || '#FFFFFF',
                      color: cafeTheme?.textColor || '#0D0D0D',
                      borderColor: cafeTheme?.borderColor || '#E4E4E7',
                    }}
                    className={`absolute top-[calc(100%+11px)] z-50 w-[365px] rounded-2xl shadow-[0_22px_55px_rgba(0,0,0,0.22)] border p-3 animate-in fade-in zoom-in-95 duration-150 ${group.id === 'staff-roles' ||
                      group.id === 'loyalty' ||
                      group.id === 'salon-staff' ||
                      group.id === 'salon-loyalty-section' ||
                      group.id === 'kirana-staff' ||
                      group.id === 'kirana-loyalty' ||
                      group.id === 'hotel-config' ||
                      group.id === 'hotel-loyalty'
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
                      className={`absolute -top-2 w-4 h-4 border-l border-t rotate-45 ${group.id === 'staff-roles' ||
                        group.id === 'loyalty' ||
                        group.id === 'salon-staff' ||
                        group.id === 'salon-loyalty-section' ||
                        group.id === 'kirana-staff' ||
                        group.id === 'kirana-loyalty' ||
                        group.id === 'hotel-config' ||
                        group.id === 'hotel-loyalty'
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
                      className="mt-2 divide-y max-h-[64vh] overflow-y-auto pr-0.5"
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
                                      backgroundColor: cafeTheme?.accentColor || '#007A61',
                                      color: cafeTheme?.accentTextColor || '#FFFFFF',
                                      borderColor: cafeTheme?.accentColor || '#007A61',
                                    }
                                    : {
                                      backgroundColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#007A61'} 12%, ${cafeTheme?.sectionBg || '#FFFFFF'})`,
                                      color: cafeTheme?.accentColor || '#007A61',
                                      borderColor: `color-mix(in srgb, ${cafeTheme?.accentColor || '#007A61'} 28%, ${cafeTheme?.borderColor || '#D1FAE5'})`,
                                    }
                                }
                                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors"
                              >
                                <ItemIcon className="w-4 h-4" />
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
                              style={{ color: cafeTheme?.accentColor || '#007A61' }}
                              className="w-4 h-4 shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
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
          <div className="relative z-20 flex items-center gap-2 shrink-0 pl-1">
            {isCafeMenus && staffCanNavigate(activeStaffPanel, '/lane-chat') && (
            <Link
              to="/lane-chat"
              style={{ color: cafeTheme?.navText || '#FFFFFF' }}
              className={`relative hidden lg:flex p-2 rounded-xl hover:bg-white/20 transition-all items-center justify-center ${pathname.endsWith('/lane-chat') ? 'bg-white/25' : 'bg-white/10'}`}
              title="Lane Chat"
              aria-label="Lane Chat"
            >
              <MessageSquare className="w-4 h-4" />
              <LaneBadge count={laneBadges.chat} label="unread messages" />
            </Link>
            )}

            {!activeStaffPanel && (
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
              {(badges?.unreadNotifications ?? 0) > 0 && (
                <span className="business-notification-badge" aria-label={`${badges.unreadNotifications} unread notifications`}>{badges.unreadNotifications > 99 ? '99+' : badges.unreadNotifications}</span>
              )}
            </button>
            )}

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
                const ownerAvatar = getImageUrl(user?.avatarUrl || user?.avatarKey || user?.profileImage || '');
                const isProfileActive =
                  settingsMenuOpen ||
                  (profileWorkforceMenu && isGroupActive(profileWorkforceMenu)) ||
                  pathname === '/settings/custom-theme' ||
                  pathname === '/settings/custom-font';

                return (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        setMobileDrawerOpen(false);
                        setPayrollMenuOpen(Boolean(profileWorkforceMenu && isGroupActive(profileWorkforceMenu)));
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
                      className={`pl-1 pr-2 py-1 rounded-full transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${isProfileActive
                        ? 'shadow-md'
                        : 'bg-white/10 hover:bg-white/20 opacity-95 hover:opacity-100'
                        }`}
                      title={activeStaffPanel ? `${ownerName} — Profile` : `${ownerName} — Profile & Appearance`}
                      aria-label="Profile Menu"
                      aria-expanded={settingsMenuOpen}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold overflow-hidden shrink-0 border border-white/25"
                        style={{
                          backgroundColor: isProfileActive
                            ? cafeTheme?.navBg || '#0A3327'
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
                        className={`w-3.5 h-3.5 opacity-85 transition-transform duration-200 ${settingsMenuOpen ? 'rotate-180' : ''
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
                        className="absolute right-0 top-[calc(100%+11px)] z-50 w-[min(20rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl shadow-2xl border p-2 animate-in fade-in zoom-in-95 duration-150"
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
                            {(user?.business?.businessCode || user?.memberships?.[0]?.business?.businessCode) && (
                              <div className="mt-1 inline-block font-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Business ID: {user?.business?.businessCode || user?.memberships?.[0]?.business?.businessCode}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Optional Branch Switcher */}
                        {!activeStaffPanel && branches?.length > 1 && (
                          <div
                            style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}
                            className="py-1 mb-1 border-b"
                          >
                            <div
                              style={{ color: cafeTheme?.mutedTextColor || '#52525B' }}
                              className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider opacity-80"
                            >
                              {isSalonPanel
                                ? 'Switch Salon Branch'
                                : isKiranaPanel
                                  ? 'Switch Kirana Branch'
                                  : isHotelPanel
                                    ? 'Switch Hotel Property'
                                    : 'Switch Café Branch'}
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
                          {!activeStaffPanel && (
                          <button
                            type="button"
                            onClick={() => {
                              setSettingsMenuOpen(false);
                              navigate('/settings/business');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                          >
                            <Smartphone
                              className="w-4 h-4 shrink-0"
                              style={{ color: cafeTheme?.accentColor || '#111111' }}
                            />
                            <span>
                              {isSalonPanel
                                ? 'My Salon Profile'
                                : isKiranaPanel
                                  ? 'My Kirana Storefront'
                                  : isHotelPanel
                                    ? 'My Hotel Profile'
                                    : foodBrand.profileLabel}
                            </span>
                          </button>
                          )}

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
                            <span>{activeStaffPanel ? 'Profile' : 'Owner Profile'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => { setSettingsMenuOpen(false); navigate('/help'); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer"
                          >
                            <LifeBuoy className="w-4 h-4 shrink-0" style={{ color: cafeTheme?.accentColor || '#111111' }} />
                            <span>Help & Support</span>
                          </button>

                        </div>

                        {(isHotelPanel || isSalonPanel || (!isKiranaPanel && /CAFE|COFFEE|RESTAURANT|BAKERY/.test(liveCategory))) && !activeStaffPanel && (
                          <button type="button" onClick={() => { setSettingsMenuOpen(false); navigate(isHotelPanel ? '/hotel/weekly-report' : isSalonPanel ? '/salon/weekly-report' : '/restaurant/weekly-report'); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-xs font-semibold text-left cursor-pointer">
                            <FileText className="w-4 h-4 shrink-0" style={{ color: cafeTheme?.accentColor || '#111111' }} />
                            <span>Weekly Report</span>
                          </button>
                        )}

                        {profileWorkforceMenu && (
                          <div className="mt-1.5 border-t pt-1.5" style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}>
                            <button
                              type="button"
                              aria-expanded={payrollMenuOpen}
                              aria-controls="profile-staff-payroll"
                              onClick={() => setPayrollMenuOpen(value => !value)}
                              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold hover:bg-black/[0.04]"
                              style={isGroupActive(profileWorkforceMenu) ? { backgroundColor: cafeTheme?.accentColor || '#111111', color: cafeTheme?.accentTextColor || '#FFFFFF' } : undefined}
                            >
                              <ShieldCheck className="h-4 w-4 shrink-0" />
                              <span className="flex-1">Staff &amp; Payroll</span>
                              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${payrollMenuOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {payrollMenuOpen && (
                              <div id="profile-staff-payroll" className="ml-4 mt-1 space-y-0.5 border-l pl-2" style={{ borderColor: cafeTheme?.borderColor || '#E4E4E7' }}>
                                {profileWorkforceMenu.items.map(item => {
                                  const ItemIcon = item.icon;
                                  return <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => { setSettingsMenuOpen(false); setPayrollMenuOpen(false); navigate(item.path); }}
                                    aria-current={pathname === item.path ? 'page' : undefined}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-black/[0.04] aria-[current=page]:font-bold"
                                  >
                                    <ItemIcon className="h-4 w-4 shrink-0" style={{ color: cafeTheme?.accentColor || '#111111' }} />
                                    <span>{item.label}</span>
                                  </button>;
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {!activeStaffPanel && (<>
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
                        </>)}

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
                          <span>{activeStaffPanel ? 'Logout' : 'Sign Out'}</span>
                        </button>

                        <SwitchAccountSection
                          variant="topbar"
                          borderColor={cafeTheme?.borderColor}
                          onBeforeSwitch={() => setSettingsMenuOpen(false)}
                        />
                      </div>
                    )}
                  </>
                );
              })()}
            </div >
          </div>

        {/* Mobile / Tablet Hamburger Trigger (cafes use the bottom bar instead) */}
        {!isCafeMenus && <button
          type="button"
          onClick={() => { setSettingsMenuOpen(false); setMobileDrawerOpen((v) => !v); }}
          className="relative xl:hidden p-2 rounded-xl bg-white/10 hover:bg-white/15 text-[#FFF8F2] transition-colors"
          aria-label="Toggle café navigation menu"
        >
          {!mobileDrawerOpen && <LaneBadge count={isCafeMenus ? laneBadges.vibe : 0} label="reviews to answer" />}
          {mobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>}
      </div>

      {isCafeMenus && <CafeMobileNav groups={profileWorkforceMenu ? [...topNavMenus, profileWorkforceMenu] : topNavMenus} staffPanel={activeStaffPanel} vibeCount={laneBadges.vibe} />}

      {/* Responsive Tablet/Mobile Accordion Menu */}
      {mobileDrawerOpen && (
        <div
          style={{ backgroundColor: cafeTheme?.navBg || '#0A3327' }}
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
          {topNavMenus.map((group) => {
            const Icon = group.icon;
            const isOpen = openMenuId === group.id;
            return (
              <div key={group.id} className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    if (isPlainLink(group)) {
                      setMobileDrawerOpen(false);
                      setOpenMenuId(null);
                      navigate(group.directPath);
                      return;
                    }
                    setOpenMenuId(isOpen ? null : group.id);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-bold text-[#FFF8F2]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#F59E0B]" />
                    {group.label}
                    {group.id === 'discovery-explore' && laneBadges.vibe > 0 && <span className="rounded-full bg-[#FF3B30] px-1.5 text-[11px] font-bold text-white">{laneBadges.vibe}</span>}
                  </span>
                  {!isPlainLink(group) && <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />}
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
