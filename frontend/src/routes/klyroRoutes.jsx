import React from 'react';
import { Route, Navigate } from 'react-router-dom';
import AppShell from '@/components/layout/AppShell';
import PosLayout from '@/components/layout/PosLayout';
import FullscreenLayout from '@/components/layout/FullscreenLayout';
import AuthLayout from '@/components/layout/AuthLayout';

// Lazy load page components using exact paths matching App.jsx
const BusinessDashboard = React.lazy(() => import('../pages/(business-admin)/dashboard/business/page.js'));
const BusinessCounterBilling = React.lazy(() => import('../pages/(business-admin)/dashboard/business/billing/page.jsx'));
const BusinessInventory = React.lazy(() => import('../pages/(business-admin)/dashboard/business/inventory/page.jsx'));
const BusinessRestaurantTables = React.lazy(() => import('../pages/(business-admin)/dashboard/business/restaurant/page.jsx'));
const BusinessKitchenDisplay = React.lazy(() => import('../pages/(business-admin)/dashboard/business/kitchen/page.jsx'));
const BusinessHotel = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/page.jsx'));
const BusinessHotelCalendar = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/calendar.jsx'));
const BusinessHotelBookings = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/bookings.jsx'));
const BusinessHotelOperations = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/operations.jsx'));
const BusinessHotelPricing = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/pricing.jsx'));
const BusinessHotelPayments = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/payments.jsx'));
const BusinessAnalytics = React.lazy(() => import('../pages/(business-admin)/dashboard/business/analytics/page.js'));
const BusinessBranches = React.lazy(() => import('../pages/(business-admin)/dashboard/business/branches/page.js'));
const BusinessCoupons = React.lazy(() => import('../pages/(business-admin)/dashboard/business/coupons/page.js'));
const BusinessRewards = React.lazy(() => import('../pages/(business-admin)/dashboard/business/rewards/page.js'));
const BusinessCheckins = React.lazy(() => import('../pages/(business-admin)/dashboard/business/checkins/page.js'));
const BusinessApprovals = React.lazy(() => import('../pages/(business-admin)/dashboard/business/approvals/page.js'));
const BusinessProfile = React.lazy(() => import('../pages/(business-admin)/dashboard/business/profile/page.jsx'));
const LoginPage = React.lazy(() => import('../pages/(auth)/login/page.jsx'));
const CreateBusinessWizard = React.lazy(() => import('../pages/(auth)/onboarding/create-business.jsx'));
const OverviewFlowPage = React.lazy(() => import('../pages/(auth)/onboarding/overview-flow.jsx'));
const GettingStartedChecklist = React.lazy(() => import('../pages/(auth)/onboarding/getting-started.jsx'));
const ExecutiveDashboard = React.lazy(() => import('../pages/(business-admin)/dashboard/business/ExecutiveDashboard.jsx'));
const TodayDashboard = React.lazy(() => import('../pages/(business-admin)/dashboard/business/TodayDashboard.jsx'));
const PermissionDeniedPage = React.lazy(() => import('../pages/states/permission-denied.jsx'));

const CounterBillingPage = React.lazy(() => import('../pages/(pos)/counter/page.jsx'));
const FastBillingPosTerminal = React.lazy(() => import('../pages/(pos)/terminal/page.jsx'));
const PharmacyBillingPage = React.lazy(() => import('../pages/(pos)/pharmacy/page.jsx'));
const ClinicBillingPage = React.lazy(() => import('../pages/(pos)/clinic/page.jsx'));
const OfflineBillingBannerPage = React.lazy(() => import('../pages/(pos)/offline/page.jsx'));
const TableOrderTakingPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/restaurant/TableOrderTaking.jsx'));
const LiveOrdersKanbanPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/restaurant/LiveOrdersKanban.jsx'));
const PrintersTerminalsPage = React.lazy(() => import('../pages/(business-admin)/settings/printers/page.jsx'));
const FeedbackReviewsPage = React.lazy(() => import('../pages/(business-admin)/marketing/reviews/page.jsx'));
const TaxInvoicesMasterPage = React.lazy(() => import('../pages/(business-admin)/billing/invoices/page.jsx'));
const HotelRoomsTypesPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/RoomsTypes.jsx'));
const HotelBulkRateModalPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/RatesAvailabilityMatrix.jsx'));
const HotelBookingDetailPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/BookingDetail.jsx'));
const HotelCheckOutFolioPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/CheckOutFolio.jsx'));
const HotelHousekeepingBoardPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/HousekeepingBoard.jsx'));
const HotelTapeChartPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/TapeChart.jsx'));
const HotelPerformanceReportPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/HotelPerformanceReport.jsx'));
const PropertySettingsPage = React.lazy(() => import('../pages/(business-admin)/dashboard/business/hotel/PropertySettings.jsx'));
const CustomersDirectoryPage = React.lazy(() => import('../pages/(business-admin)/customers/page.jsx'));
const CustomerProfilePage = React.lazy(() => import('../pages/(business-admin)/customers/CustomerProfile.jsx'));
const LoyaltyDirectoryPage = React.lazy(() => import('../pages/(business-admin)/customers/LoyaltyDirectory.jsx'));
const LoyaltySettingsPage = React.lazy(() => import('../pages/(business-admin)/loyalty/LoyaltySettings.jsx'));
const MarketingCampaignsPage = React.lazy(() => import('../pages/(business-admin)/marketing/Campaigns.jsx'));

// Batch 6: Inventory, Stock Valuation & Supply Chain
const StockOverviewPage = React.lazy(() => import('../pages/(business-admin)/inventory/StockOverviewPage.jsx'));
const AddItemPage = React.lazy(() => import('../pages/(business-admin)/inventory/AddItemPage.jsx'));
const StockAdjustmentPage = React.lazy(() => import('../pages/(business-admin)/inventory/StockAdjustmentPage.jsx'));
const SuppliersMasterPage = React.lazy(() => import('../pages/(business-admin)/inventory/SuppliersMasterPage.jsx'));
const PharmacyExpiryPage = React.lazy(() => import('../pages/(business-admin)/inventory/PharmacyExpiryPage.jsx'));
const PurchaseOrdersPage = React.lazy(() => import('../pages/(business-admin)/inventory/PurchaseOrdersPage.jsx'));
const GoodsReceiptPage = React.lazy(() => import('../pages/(business-admin)/inventory/GoodsReceiptPage.jsx'));

// Batch 7: Reports, Sales Analytics & Branch Comparison
const ReportsHubPage = React.lazy(() => import('../pages/(business-admin)/reports/ReportsHubPage.jsx'));
const SalesReportPage = React.lazy(() => import('../pages/(business-admin)/reports/SalesReportPage.jsx'));
const BranchComparisonPage = React.lazy(() => import('../pages/(business-admin)/reports/BranchComparisonPage.jsx'));

// Batch 8: System Settings, Staff Roles, Enterprise Audit & Controls
const BusinessModulesPage = React.lazy(() => import('../pages/(business-admin)/settings/BusinessModulesPage.jsx'));
const StaffRolesPage = React.lazy(() => import('../pages/(business-admin)/settings/StaffRolesPage.jsx'));
const AuditLogPage = React.lazy(() => import('../pages/(business-admin)/settings/AuditLogPage.jsx'));
const NotificationsPanelPage = React.lazy(() => import('../pages/(business-admin)/settings/NotificationsPanelPage.jsx'));
const CommandPalettePage = React.lazy(() => import('../pages/(business-admin)/settings/CommandPalettePage.jsx'));

// Batch 9: Universal Fallback & Empty States
const ItemsEmptyStatePage = React.lazy(() => import('../pages/states/ItemsEmptyStatePage.jsx'));
const LoadingSkeletonErrorPage = React.lazy(() => import('../pages/states/LoadingSkeletonErrorPage.jsx'));

export function getKlyroRoutes() {
  return (
    <>
      {/* ──────────────── 1. AUTH LAYOUT ──────────────── */}
      <Route element={<AuthLayout />}>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/onboarding/create-business" element={<CreateBusinessWizard />} />
        <Route path="/onboarding/overview-flow" element={<OverviewFlowPage />} />
        <Route path="/onboarding/getting-started" element={<GettingStartedChecklist />} />
      </Route>

      {/* ──────────────── 2. POS FOCUSED LAYOUT (Dedicated / Standalone) ──────────────── */}
      <Route element={<PosLayout />}>
        <Route path="/pos/standalone/counter" element={<CounterBillingPage />} />
        <Route path="/pos/standalone/terminal" element={<FastBillingPosTerminal />} />
        <Route path="/restaurant/tables/:id/order" element={<TableOrderTakingPage />} />
      </Route>

      {/* ──────────────── 3. FULLSCREEN LAYOUT ──────────────── */}
      <Route element={<FullscreenLayout />}>
        <Route path="/restaurant/kds" element={<BusinessKitchenDisplay />} />
      </Route>

      {/* ──────────────── 4. MAIN APP SHELL LAYOUT ──────────────── */}
      <Route element={<AppShell />}>
        {/* Core Dashboard & Reports */}
        <Route path="/dashboard" element={<ExecutiveDashboard />} />
        <Route path="/dashboard/business" element={<ExecutiveDashboard />} />
        <Route path="/dashboard/today" element={<TodayDashboard />} />
        <Route path="/dashboard/branches-comparison" element={<BranchComparisonPage />} />
        <Route path="/reports" element={<ReportsHubPage />} />
        <Route path="/reports/sales" element={<SalesReportPage />} />
        <Route path="/reports/hotel" element={<HotelPerformanceReportPage />} />

        {/* POS & Billing (Integrated into main AppShell with full navigation bar) */}
        <Route path="/pos/counter" element={<CounterBillingPage />} />
        <Route path="/pos/terminal" element={<FastBillingPosTerminal />} />
        <Route path="/pos/pharmacy" element={<PharmacyBillingPage />} />
        <Route path="/pos/clinic" element={<ClinicBillingPage />} />
        <Route path="/pos/offline-banner" element={<OfflineBillingBannerPage />} />
        <Route path="/billing/invoices" element={<TaxInvoicesMasterPage />} />
        <Route path="/settings/tax-invoices" element={<TaxInvoicesMasterPage />} />

        {/* Restaurant & F&B */}
        <Route path="/restaurant/tables" element={<BusinessRestaurantTables />} />
        <Route path="/restaurant/live-orders" element={<LiveOrdersKanbanPage />} />
        <Route path="/settings/printers" element={<PrintersTerminalsPage />} />
        <Route path="/marketing/reviews" element={<FeedbackReviewsPage />} />
        <Route path="/restaurant/reviews" element={<FeedbackReviewsPage />} />

        {/* Hotel PMS */}
        <Route path="/hotel/front-desk" element={<BusinessHotel />} />
        <Route path="/hotel/front-desk/today" element={<BusinessHotelOperations />} />
        <Route path="/hotel/operations" element={<Navigate to="/hotel/front-desk/today" replace />} />
        <Route path="/hotel/rooms-types" element={<HotelRoomsTypesPage />} />
        <Route path="/hotel/rates-availability" element={<BusinessHotelCalendar />} />
        <Route path="/hotel/calendar" element={<Navigate to="/hotel/rates-availability" replace />} />
        <Route path="/hotel/rates/bulk-update" element={<HotelBulkRateModalPage isModalOpenInitially={true} />} />
        <Route path="/hotel/bookings" element={<BusinessHotelBookings />} />
        <Route path="/hotel/bookings/:id" element={<HotelBookingDetailPage />} />
        <Route path="/hotel/bookings/:id/folio" element={<HotelCheckOutFolioPage />} />
        <Route path="/hotel/housekeeping" element={<HotelHousekeepingBoardPage />} />
        <Route path="/hotel/tape-chart" element={<HotelTapeChartPage />} />
        <Route path="/hotel/payments" element={<BusinessHotelPayments />} />
        <Route path="/hotel/settings" element={<PropertySettingsPage />} />
        <Route path="/hotel/pricing" element={<Navigate to="/hotel/settings" replace />} />
        <Route path="/reports/hotel" element={<HotelPerformanceReportPage />} />

        {/* Inventory */}
        <Route path="/inventory/items" element={<BusinessInventory />} />
        <Route path="/inventory/items/new" element={<AddItemPage />} />
        <Route path="/inventory/stock" element={<StockOverviewPage />} />
        <Route path="/inventory/stock/adjust" element={<StockAdjustmentPage />} />
        <Route path="/inventory/expiry" element={<PharmacyExpiryPage />} />
        <Route path="/inventory/suppliers" element={<SuppliersMasterPage />} />
        <Route path="/inventory/purchases" element={<PurchaseOrdersPage />} />
        <Route path="/inventory/grn" element={<GoodsReceiptPage />} />

        {/* Customers & Loyalty */}
        <Route path="/customers" element={<CustomersDirectoryPage />} />
        <Route path="/customers/loyalty" element={<LoyaltyDirectoryPage />} />
        <Route path="/customers/:id" element={<CustomerProfilePage />} />
        <Route path="/loyalty/settings" element={<LoyaltySettingsPage />} />
        <Route path="/loyalty/coupons" element={<BusinessCoupons />} />
        <Route path="/loyalty/rewards" element={<BusinessRewards />} />
        <Route path="/loyalty/posters" element={<Navigate to="/loyalty/coupons" replace />} />
        <Route path="/loyalty/checkins" element={<BusinessCheckins />} />
        <Route path="/loyalty/approvals" element={<BusinessApprovals />} />

        {/* Marketing */}
        <Route path="/marketing/campaigns" element={<MarketingCampaignsPage />} />
        <Route path="/marketing/reviews" element={<FeedbackReviewsPage />} />

        {/* Settings & Account */}
        <Route path="/settings/modules" element={<BusinessModulesPage />} />
        <Route path="/settings/staff" element={<StaffRolesPage />} />
        <Route path="/settings/printers" element={<PrintersTerminalsPage />} />
        <Route path="/settings/audit" element={<AuditLogPage />} />
        <Route path="/account/profile" element={<BusinessProfile />} />
        <Route path="/account/notifications" element={<NotificationsPanelPage />} />
        <Route path="/shared/command-palette" element={<CommandPalettePage />} />

        {/* States & Errors */}
        <Route path="/states/empty-state" element={<ItemsEmptyStatePage />} />
        <Route path="/states/permission-denied" element={<PermissionDeniedPage />} />
        <Route path="/states/loading-error" element={<LoadingSkeletonErrorPage />} />
      </Route>
    </>
  );
}
