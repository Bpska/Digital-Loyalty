import React, { useState, useEffect, useRef, Suspense } from 'react';
import {
  Home,
  LayoutGrid,
  Package,
  UtensilsCrossed,
  CreditCard,
  Users,
  ShieldCheck,
  Coffee,
  Scissors,
  ShoppingBag,
  Truck,
  CalendarDays,
  Award,
  ChevronDown,
  Monitor,
  Hotel,
  BedDouble,
  Receipt,
} from 'lucide-react';
import { DEFAULT_CAFE_THEME, getContrastText } from '@/shared/store/cafeThemeStore';
import { DEFAULT_CAFE_FONT, getFontById } from '@/shared/store/cafeFontStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';

// Lazy-load the real Café Business Panel section pages for instant, zero-iframe live preview
const RestaurantDashboardPage = React.lazy(() => import('@/modules/restaurant/pages/RestaurantDashboardPage.jsx'));
const TablesPage = React.lazy(() => import('@/modules/restaurant/pages/TablesPage.jsx'));
const KitchenTicketsView = React.lazy(() => import('@/modules/restaurant/pages/KitchenTicketsView.jsx'));
const TableBillingPage = React.lazy(() => import('@/modules/pos/pages/TableBillingPage.jsx'));
const ItemBillingPage = React.lazy(() => import('@/modules/pos/pages/ItemBillingPage.jsx'));
const BillCheckoutPage = React.lazy(() => import('@/modules/pos/pages/BillCheckoutPage.jsx'));
const PosBillHistoryPage = React.lazy(() => import('@/modules/pos/pages/PosBillHistoryPage.jsx'));
const AddItemPage = React.lazy(() => import('@/modules/inventory/pages/AddItemPage.jsx'));
const LoyaltySettingsPage = React.lazy(() => import('@/modules/loyalty/pages/LoyaltySettingsPage.jsx'));

// Lazy-load the real Salon Business Panel section pages
const SalonDashboardPage = React.lazy(() => import('@/modules/salon/pages/SalonDashboardPage.jsx'));
const SalonAllServicesPage = React.lazy(() => import('@/modules/salon/pages/SalonAllServicesPage.jsx'));
const SalonAllBookingsPage = React.lazy(() => import('@/modules/salon/pages/SalonAllBookingsPage.jsx'));
const SalonAllPaymentsPage = React.lazy(() => import('@/modules/salon/pages/SalonAllPaymentsPage.jsx'));
const SalonAllStaffPage = React.lazy(() => import('@/modules/salon/pages/SalonAllStaffPage.jsx'));
const SalonStaffAttendancePage = React.lazy(() => import('@/modules/salon/pages/SalonStaffAttendancePage.jsx'));
const SalonLoyaltyPage = React.lazy(() => import('@/modules/salon/pages/SalonLoyaltyPage.jsx'));
const LaneVibePage = React.lazy(() => import('@/modules/marketing/pages/LaneVibePage.jsx'));
const LaneMapPage = React.lazy(() => import('@/modules/discovery/pages/LaneMapPage.jsx'));

// Lazy-load the real Kirana Business Panel section pages
const KiranaDashboardPage = React.lazy(() => import('@/modules/kirana/pages/KiranaDashboardPage.jsx'));
const KiranaInstantBillPage = React.lazy(() => import('@/modules/kirana/pages/KiranaInstantBillPage.jsx'));
const KiranaMobileBillPage = React.lazy(() => import('@/modules/kirana/pages/KiranaMobileBillPage.jsx'));
const KiranaBillHistoryPage = React.lazy(() => import('@/modules/kirana/pages/KiranaBillHistoryPage.jsx'));
const KiranaAllProductsPage = React.lazy(() => import('@/modules/kirana/pages/KiranaAllProductsPage.jsx'));
const KiranaAvailableStockPage = React.lazy(() => import('@/modules/kirana/pages/KiranaAvailableStockPage.jsx'));
const KiranaAllSuppliersPage = React.lazy(() => import('@/modules/kirana/pages/KiranaAllSuppliersPage.jsx'));
const KiranaPurchaseRecordsPage = React.lazy(() => import('@/modules/kirana/pages/KiranaPurchaseRecordsPage.jsx'));

// Lazy-load the real Hotel PMS Business Panel section pages
const HotelDashboardPage = React.lazy(() => import('@/modules/hotel/pages/HotelDashboardPage.jsx'));
const FrontDeskSuitePage = React.lazy(() => import('@/modules/hotel/pages/FrontDeskSuitePage.jsx'));
const RoomManagementPage = React.lazy(() => import('@/modules/hotel/pages/RoomManagementPage.jsx'));
const FinanceAccountsSuitePage = React.lazy(() => import('@/modules/hotel/pages/FinanceAccountsSuitePage.jsx'));
const TapeChartPage = React.lazy(() => import('@/modules/hotel/pages/TapeChartPage.jsx'));
const PromotionsDealsPage = React.lazy(() => import('@/modules/hotel/pages/PromotionsDealsPage.jsx'));
const StaffRolesAuditPage = React.lazy(() => import('@/modules/hotel/pages/StaffRolesAuditPage.jsx'));

const CAFE_PREVIEW_SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', navGroup: 'cafe-overview', component: RestaurantDashboardPage },
  { id: 'tables', label: 'Tables & Floor', navGroup: 'tables', component: TablesPage },
  { id: 'kitchen', label: 'Live Orders', navGroup: 'tables', component: KitchenTicketsView },
  { id: 'pos-tables', label: 'Table Billing', navGroup: 'pos', component: TableBillingPage },
  { id: 'pos-items', label: 'Items Menu', navGroup: 'pos', component: ItemBillingPage },
  { id: 'pos-checkout', label: 'Bill Checkout', navGroup: 'pos', component: BillCheckoutPage },
  { id: 'pos-history', label: 'Bill History', navGroup: 'pos', component: PosBillHistoryPage },
  { id: 'inventory', label: 'Inventory', navGroup: 'inventory', component: AddItemPage },
  { id: 'loyalty', label: 'Loyalty', navGroup: 'loyalty', component: LoyaltySettingsPage },
];

const SALON_PREVIEW_SECTIONS = [
  { id: 'dashboard', label: 'Salon Dashboard', navGroup: 'salon-overview', component: SalonDashboardPage },
  { id: 'lane-map', label: 'Lane Map™', navGroup: 'discovery-explore', component: LaneMapPage },
  { id: 'lane-vibe', label: 'Lane Vibe™', navGroup: 'discovery-explore', component: LaneVibePage },
  { id: 'services', label: 'Services Catalog', navGroup: 'salon-services', component: SalonAllServicesPage },
  { id: 'bookings', label: 'Appointments', navGroup: 'salon-bookings', component: SalonAllBookingsPage },
  { id: 'payments', label: 'Payments Ledger', navGroup: 'salon-payments', component: SalonAllPaymentsPage },
  { id: 'staff', label: 'Staff Roster', navGroup: 'salon-staff', component: SalonAllStaffPage },
  { id: 'attendance', label: 'Attendance', navGroup: 'salon-staff', component: SalonStaffAttendancePage },
  { id: 'loyalty', label: 'VIP Loyalty', navGroup: 'salon-loyalty', component: SalonLoyaltyPage },
];

const CAFE_PREVIEW_NAV_ITEMS = [
  { id: 'discovery-explore', label: 'Discovery & Storefront', icon: Home, targetSection: 'dashboard' },
  { id: 'cafe-overview', label: 'Operations Dashboard', icon: LayoutGrid, targetSection: 'dashboard' },
  { id: 'inventory', label: 'Inventory System', icon: Package, targetSection: 'inventory' },
  { id: 'tables', label: 'Table Management', icon: UtensilsCrossed, targetSection: 'tables' },
  { id: 'pos', label: 'POS & Billing System', icon: CreditCard, targetSection: 'pos-tables' },
  { id: 'loyalty', label: 'Customer & Loyalty', icon: Users, targetSection: 'loyalty' },
  { id: 'staff-roles', label: 'Staff & Roles Management', icon: ShieldCheck, targetSection: 'dashboard' },
];

const SALON_PREVIEW_NAV_ITEMS = [
  { id: 'discovery-explore', label: 'Discovery & Storefront', icon: Home, targetSection: 'lane-vibe' },
  { id: 'salon-overview', label: 'Salon Dashboard', icon: LayoutGrid, targetSection: 'dashboard' },
  { id: 'salon-services', label: 'Services Catalog', icon: Scissors, targetSection: 'services' },
  { id: 'salon-bookings', label: 'Appointments', icon: CalendarDays, targetSection: 'bookings' },
  { id: 'salon-payments', label: 'Payments & Billing', icon: CreditCard, targetSection: 'payments' },
  { id: 'salon-loyalty', label: 'VIP Loyalty & Offers', icon: Award, targetSection: 'loyalty' },
  { id: 'salon-staff', label: 'Staff & Payroll', icon: ShieldCheck, targetSection: 'staff' },
];

const KIRANA_PREVIEW_SECTIONS = [
  { id: 'dashboard', label: 'Store Dashboard', navGroup: 'kirana-overview', component: KiranaDashboardPage },
  { id: 'instant-bill', label: 'Instant Bill', navGroup: 'kirana-billing', component: KiranaInstantBillPage },
  { id: 'mobile-bill', label: 'Mobile Orders', navGroup: 'kirana-billing', component: KiranaMobileBillPage },
  { id: 'bill-history', label: 'Bill History', navGroup: 'kirana-billing', component: KiranaBillHistoryPage },
  { id: 'products', label: 'All Products', navGroup: 'kirana-inventory', component: KiranaAllProductsPage },
  { id: 'stock', label: 'Available Stock', navGroup: 'kirana-inventory', component: KiranaAvailableStockPage },
  { id: 'suppliers', label: 'Suppliers', navGroup: 'kirana-suppliers', component: KiranaAllSuppliersPage },
  { id: 'purchases', label: 'Purchases', navGroup: 'kirana-suppliers', component: KiranaPurchaseRecordsPage },
];

const KIRANA_PREVIEW_NAV_ITEMS = [
  { id: 'discovery-explore', label: 'Discovery & Storefront', icon: Home, targetSection: 'dashboard' },
  { id: 'kirana-overview', label: 'Store Dashboard', icon: LayoutGrid, targetSection: 'dashboard' },
  { id: 'kirana-billing', label: 'POS & Billing', icon: CreditCard, targetSection: 'instant-bill' },
  { id: 'kirana-inventory', label: 'Products & Stock', icon: Package, targetSection: 'products' },
  { id: 'kirana-suppliers', label: 'Suppliers & Purchases', icon: Truck, targetSection: 'suppliers' },
  { id: 'kirana-loyalty', label: 'Customers & Loyalty', icon: Users, targetSection: 'dashboard' },
  { id: 'kirana-staff', label: 'Staff & Roles', icon: ShieldCheck, targetSection: 'dashboard' },
];

const HOTEL_PREVIEW_SECTIONS = [
  { id: 'dashboard', label: 'Hotel Dashboard', navGroup: 'hotel-overview', component: HotelDashboardPage },
  { id: 'front-desk', label: 'Front Desk', navGroup: 'front-office', component: FrontDeskSuitePage },
  { id: 'rooms', label: 'Room Management', navGroup: 'rooms-inventory', component: RoomManagementPage },
  { id: 'tape-chart', label: 'Tape Chart', navGroup: 'rooms-inventory', component: TapeChartPage },
  { id: 'finance', label: 'Finance & Folios', navGroup: 'billing-backoffice', component: FinanceAccountsSuitePage },
  { id: 'promotions', label: 'Offers & Deals', navGroup: 'hotel-loyalty', component: PromotionsDealsPage },
  { id: 'staff', label: 'Staff & Roles', navGroup: 'hotel-config', component: StaffRolesAuditPage },
];

const HOTEL_PREVIEW_NAV_ITEMS = [
  { id: 'discovery-explore', label: 'Discovery & Storefront', icon: Home, targetSection: 'dashboard' },
  { id: 'hotel-overview', label: 'Hotel Dashboard', icon: LayoutGrid, targetSection: 'dashboard' },
  { id: 'front-office', label: 'Front Desk', icon: Hotel, targetSection: 'front-desk' },
  { id: 'rooms-inventory', label: 'Room Management', icon: BedDouble, targetSection: 'rooms' },
  { id: 'billing-backoffice', label: 'Finance & Accounts', icon: Receipt, targetSection: 'finance' },
  { id: 'hotel-loyalty', label: 'VIP Loyalty & Offers', icon: Award, targetSection: 'promotions' },
  { id: 'hotel-config', label: 'Staff & Roles', icon: ShieldCheck, targetSection: 'staff' },
];

export default function LivePanelPreview({
  theme = DEFAULT_CAFE_THEME,
  fontConfig = DEFAULT_CAFE_FONT,
  statusLabel = 'Interactive Preview',
}) {
  const { businessCategory } = useMockSessionStore();
  const { user } = useAuthStore();
  const resolvedCat = String(
    businessCategory ||
      user?.businessCategory ||
      user?.business?.category ||
      (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
      'CAFE',
  ).toUpperCase();
  const isSalonPanel =
    resolvedCat === 'SALON' ||
    resolvedCat.includes('SALON') ||
    resolvedCat.includes('SPA') ||
    resolvedCat.includes('PARLOUR') ||
    resolvedCat.includes('BEAUTY');
  const isKiranaPanel =
    !isSalonPanel &&
    (resolvedCat === 'KIRANA' ||
      resolvedCat === 'RETAIL' ||
      resolvedCat.includes('KIRANA') ||
      resolvedCat.includes('GROCERY') ||
      resolvedCat.includes('SUPERMARKET') ||
      resolvedCat.includes('RETAIL'));
  const isHotelPanel =
    !isSalonPanel &&
    !isKiranaPanel &&
    (resolvedCat === 'HOTEL' ||
      resolvedCat === 'STAY' ||
      resolvedCat.includes('HOTEL') ||
      resolvedCat.includes('STAY') ||
      resolvedCat.includes('RESORT') ||
      resolvedCat.includes('LODGE'));

  const PREVIEW_SECTIONS = isSalonPanel
    ? SALON_PREVIEW_SECTIONS
    : isKiranaPanel
    ? KIRANA_PREVIEW_SECTIONS
    : isHotelPanel
    ? HOTEL_PREVIEW_SECTIONS
    : CAFE_PREVIEW_SECTIONS;
  const PREVIEW_NAV_ITEMS = isSalonPanel
    ? SALON_PREVIEW_NAV_ITEMS
    : isKiranaPanel
    ? KIRANA_PREVIEW_NAV_ITEMS
    : isHotelPanel
    ? HOTEL_PREVIEW_NAV_ITEMS
    : CAFE_PREVIEW_NAV_ITEMS;
  const BrandPreviewIcon = isSalonPanel ? Scissors : isKiranaPanel ? ShoppingBag : isHotelPanel ? Hotel : Coffee;
  const brandTitle = isSalonPanel
    ? 'Salon Business Panel'
    : isKiranaPanel
    ? 'Kirana Business Panel'
    : isHotelPanel
    ? 'Hotel Business Panel'
    : 'Café Business Panel';
  const brandSub = isSalonPanel
    ? 'Salon Owner Panel'
    : isKiranaPanel
    ? 'Kirana Owner Panel'
    : isHotelPanel
    ? 'Hotel Owner Panel'
    : 'Café Owner Panel';

  const [activeSectionId, setActiveSectionId] = useState('dashboard');
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0.55);

  const VIRTUAL_WIDTH = 1480;
  const VIRTUAL_HEIGHT = 860;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const nextScale = Math.min(1, w / VIRTUAL_WIDTH);
        setScale((prev) => (Math.abs(prev - nextScale) > 0.01 ? nextScale : prev));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const currentSection = PREVIEW_SECTIONS.find((s) => s.id === activeSectionId) || PREVIEW_SECTIONS[0];
  const ActiveComponent = currentSection.component;

  const headingFont = getFontById(fontConfig?.headingFont);
  const bodyFont = getFontById(fontConfig?.bodyFont);
  const uiFont = getFontById(fontConfig?.uiFont);

  // Scoped CSS custom properties override ONLY inside this preview box
  const scopedCssVars = {
    '--cafe-nav-bg': theme.navBg || DEFAULT_CAFE_THEME.navBg,
    '--cafe-nav-text': theme.navText || getContrastText(theme.navBg),
    '--cafe-nav-active-bg': theme.navActiveBg || theme.accentColor || '#FFFFFF',
    '--cafe-nav-active-text': theme.navActiveText || getContrastText(theme.navActiveBg || theme.accentColor),
    '--cafe-page-bg': theme.pageBg || DEFAULT_CAFE_THEME.pageBg,
    '--cafe-section-bg': theme.sectionBg || DEFAULT_CAFE_THEME.sectionBg,
    '--cafe-text': theme.textColor || DEFAULT_CAFE_THEME.textColor,
    '--cafe-muted-text': theme.mutedTextColor || DEFAULT_CAFE_THEME.mutedTextColor,
    '--cafe-accent': theme.accentColor || DEFAULT_CAFE_THEME.accentColor,
    '--cafe-accent-text': theme.accentTextColor || getContrastText(theme.accentColor),
    '--cafe-border': theme.borderColor || DEFAULT_CAFE_THEME.borderColor,
    '--cafe-font-heading': headingFont.family,
    '--cafe-font-body': bodyFont.family,
    '--cafe-font-ui': uiFont.family,
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 opacity-75" />
          <h2 className="text-sm font-extrabold">Live Whole Business Panel Preview</h2>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
          {statusLabel}
        </span>
      </div>

      {/* Section Quick-Jump Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {PREVIEW_SECTIONS.map((sec) => {
          const isActive = activeSectionId === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSectionId(sec.id)}
              style={
                isActive
                  ? {
                      backgroundColor: theme.accentColor,
                      color: theme.accentTextColor,
                    }
                  : undefined
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                isActive
                  ? 'border-transparent shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </div>

      {/* Scaled Direct React Preview (Zero Iframe, Zero Loop, Zero Flicker) */}
      <div
        ref={containerRef}
        className="relative w-full rounded-2xl border border-slate-200 overflow-hidden shadow-inner"
        style={{
          height: `${Math.round(VIRTUAL_HEIGHT * scale)}px`,
        }}
      >
        <div
          className="cafe-themed-shell flex flex-col overflow-hidden"
          style={{
            ...scopedCssVars,
            width: `${VIRTUAL_WIDTH}px`,
            height: `${VIRTUAL_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            backgroundColor: 'var(--cafe-page-bg)',
            color: 'var(--cafe-text)',
            fontFamily: 'var(--cafe-font-body)',
          }}
        >
          {/* Preview Top Navigation Bar */}
          <header
            style={{
              backgroundColor: scopedCssVars['--cafe-nav-bg'],
              color: scopedCssVars['--cafe-nav-text'],
              fontFamily: scopedCssVars['--cafe-font-ui'],
            }}
            className="w-full border-b border-white/15 px-4 py-2 flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                <BrandPreviewIcon className="w-4 h-4" style={{ color: scopedCssVars['--cafe-nav-text'] }} />
              </div>
              <div className="leading-tight">
                <div className="text-xs font-extrabold">{brandTitle}</div>
                <div className="text-[10px] opacity-75 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  {brandSub}
                </div>
              </div>
            </div>

            <div className="h-6 w-px bg-white/15 shrink-0" />

            <nav className="flex items-center justify-between flex-1 min-w-0 gap-1">
              {PREVIEW_NAV_ITEMS.map((nav) => {
                const NavIcon = nav.icon;
                const isNavActive = currentSection.navGroup === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveSectionId(nav.targetSection)}
                    style={
                      isNavActive
                        ? {
                            backgroundColor: scopedCssVars['--cafe-nav-active-bg'],
                            color: scopedCssVars['--cafe-nav-active-text'],
                          }
                        : {
                            color: scopedCssVars['--cafe-nav-text'],
                          }
                    }
                    className={`flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      isNavActive ? 'shadow-sm' : 'opacity-85 hover:opacity-100 hover:bg-white/10'
                    }`}
                  >
                    <NavIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{nav.label}</span>
                    <ChevronDown className="w-3 h-3 opacity-80" />
                  </button>
                );
              })}
            </nav>

            <div className="pl-1 pr-2 py-1 rounded-full bg-white/15 flex items-center gap-1.5 shrink-0">
              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-extrabold">
                BO
              </div>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </div>
          </header>

          {/* Real Interactive Section Content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5">
            <div className="max-w-[1600px] mx-auto">
              <Suspense
                fallback={
                  <div className="py-20 text-center text-sm font-bold opacity-60">
                    Loading section preview...
                  </div>
                }
              >
                <ActiveComponent />
              </Suspense>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] opacity-65">
        Tip: Click any tab above or in the preview navbar to inspect how colors & fonts look across every section before saving.
      </p>
    </div>
  );
}
