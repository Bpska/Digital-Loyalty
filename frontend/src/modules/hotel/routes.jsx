import React from 'react';
import { Route, Navigate } from 'react-router-dom';

// Existing Module Pages (Preserved 100%)
const HotelDashboardPage = React.lazy(() => import('./pages/HotelDashboardPage.jsx'));
const HotelWeeklyReportPage = React.lazy(() => import('./pages/HotelWeeklyReportPage.jsx'));
const RoomManagementPage = React.lazy(() => import('./pages/RoomManagementPage.jsx'));
const FrontDeskSuitePage = React.lazy(() => import('./pages/FrontDeskSuitePage.jsx'));
const PricingRevenueSuitePage = React.lazy(() => import('./pages/PricingRevenueSuitePage.jsx'));
const FinanceAccountsSuitePage = React.lazy(() => import('./pages/FinanceAccountsSuitePage.jsx'));
const FrontDeskPage = React.lazy(() => import('./pages/FrontDeskPage.jsx'));
const FrontDeskToday = React.lazy(() => import('./pages/FrontDeskToday.jsx'));
const RoomsTypesPage = React.lazy(() => import('./pages/RoomsTypesPage.jsx'));
const RatesAvailabilityPage = React.lazy(() => import('./pages/RatesAvailabilityPage.jsx'));
const AdvanceBulkRatesPage = React.lazy(() => import('./pages/AdvanceBulkRatesPage.jsx'));
const BookingsPage = React.lazy(() => import('./pages/BookingsPage.jsx'));
const BookingDetailPage = React.lazy(() => import('./pages/BookingDetailPage.jsx'));
const CheckOutFolioPage = React.lazy(() => import('./pages/CheckOutFolioPage.jsx'));
const HousekeepingBoardPage = React.lazy(() => import('./pages/HousekeepingBoardPage.jsx'));
const TapeChartPage = React.lazy(() => import('./pages/TapeChartPage.jsx'));
const PaymentsPage = React.lazy(() => import('./pages/PaymentsPage.jsx'));
const PropertySettingsPage = React.lazy(() => import('./pages/PropertySettingsPage.jsx'));
const PerformanceReportPage = React.lazy(() => import('./pages/PerformanceReportPage.jsx'));

// New Modules 8-17 Pages
const PromotionsDealsPage = React.lazy(() => import('./pages/PromotionsDealsPage.jsx'));
const ExtraPaxAddonsPage = React.lazy(() => import('./pages/ExtraPaxAddonsPage.jsx'));
const RestrictionsStopSellPage = React.lazy(() => import('./pages/RestrictionsStopSellPage.jsx'));
const PayoutsLedgerPage = React.lazy(() => import('./pages/PayoutsLedgerPage.jsx'));
const KycPoliceRegisterPage = React.lazy(() => import('./pages/KycPoliceRegisterPage.jsx'));
const DigitalGrcPage = React.lazy(() => import('./pages/DigitalGrcPage.jsx'));
const HotelInboxPage = React.lazy(() => import('./pages/HotelInboxPage.jsx'));
const HotelReviewsPage = React.lazy(() => import('./pages/HotelReviewsPage.jsx'));
const DisputesClaimsPage = React.lazy(() => import('./pages/DisputesClaimsPage.jsx'));
const NightAuditPage = React.lazy(() => import('./pages/NightAuditPage.jsx'));
const ShiftHandoverPage = React.lazy(() => import('./pages/ShiftHandoverPage.jsx'));
const HotelExpensesPage = React.lazy(() => import('./pages/HotelExpensesPage.jsx'));
const HotelMaintenancePage = React.lazy(() => import('./pages/HotelMaintenancePage.jsx'));

const SalonAllStaffPage = React.lazy(() => import('../salon/pages/SalonAllStaffPage.jsx'));
const SalonAddStaffPage = React.lazy(() => import('../salon/pages/SalonAddStaffPage.jsx'));
const SalonStaffAttendancePage = React.lazy(() => import('../salon/pages/SalonStaffAttendancePage.jsx'));
const SalonStaffSalaryPage = React.lazy(() => import('../salon/pages/SalonStaffSalaryPage.jsx'));
const SalonStaffSalaryDetailsPage = React.lazy(() => import('../salon/pages/SalonStaffSalaryDetailsPage.jsx'));

export function getHotelRoutes() {
  return (
    <>
      <Route path="/hotel/staff" element={<SalonAllStaffPage />} />
      <Route path="/hotel/weekly-report" element={<HotelWeeklyReportPage />} />
      <Route path="/hotel/staff/new" element={<SalonAddStaffPage />} />
      <Route path="/hotel/staff/attendance" element={<SalonStaffAttendancePage industryLabel="hotel" />} />
      <Route path="/hotel/staff/salary" element={<SalonStaffSalaryPage />} />
      <Route path="/hotel/staff/salary/:staffId" element={<SalonStaffSalaryDetailsPage industryLabel="hotel" />} />
      {/* ── Hotel PMS Home & Dashboard ── */}
      <Route path="/hotel" element={<Navigate to="/hotel/dashboard" replace />} />
      <Route path="/hotel/dashboard" element={<HotelDashboardPage />} />
      <Route path="/hotel/dashboard/revenue" element={<PricingRevenueSuitePage unifiedRevenue defaultTab="dashboard" activeTabOverride="dashboard" />} />

      {/* ── 1. Front Desk (Subsections 1.1 to 1.10) ── */}
      <Route path="/hotel/front-desk/dashboard" element={<FrontDeskSuitePage defaultTab="dashboard" />} />
      <Route path="/hotel/front-desk/today" element={<FrontDeskSuitePage defaultTab="dashboard" />} />
      <Route path="/hotel/front-desk/bookings" element={<FrontDeskSuitePage defaultTab="bookings" />} />
      <Route path="/hotel/bookings" element={<FrontDeskSuitePage defaultTab="bookings" />} />
      <Route path="/hotel/bookings/:id" element={<BookingDetailPage />} />
      <Route path="/hotel/bookings/:id/grc" element={<DigitalGrcPage />} />
      <Route path="/hotel/bookings/:id/folio" element={<CheckOutFolioPage />} />
      <Route path="/hotel/front-desk/check-in" element={<Navigate to="/hotel/front-desk/bookings#hotel-guest-check-in" replace />} />
      <Route path="/hotel/front-desk/check-out" element={<FrontDeskSuitePage defaultTab="check-out" />} />
      <Route path="/hotel/front-desk/room-allocation" element={<FrontDeskSuitePage defaultTab="allocation" />} />
      <Route path="/hotel/front-desk/allocation" element={<FrontDeskSuitePage defaultTab="allocation" />} />
      <Route path="/hotel/front-desk" element={<FrontDeskSuitePage defaultTab="allocation" />} />
      <Route path="/hotel/front-desk/calendar" element={<FrontDeskSuitePage defaultTab="calendar" />} />
      <Route path="/hotel/front-desk/guests" element={<Navigate to="/hotel/front-desk/bookings" replace />} />
      <Route path="/hotel/front-desk/police-register" element={<FrontDeskSuitePage defaultTab="police-register" />} />
      <Route path="/hotel/front-desk/revenue-dashboard" element={<FrontDeskSuitePage defaultTab="revenue-dashboard" />} />
      <Route path="/hotel/front-desk/revenue-reports" element={<Navigate to="/hotel/front-desk/revenue-dashboard#hotel-revenue-reports" replace />} />
      <Route path="/hotel/kyc-compliance" element={<FrontDeskSuitePage defaultTab="police-register" />} />
      <Route path="/hotel/operations" element={<Navigate to="/hotel/front-desk/dashboard" replace />} />

      {/* ── 2. Room Management (Subsections 2.1 to 2.9) ── */}
      <Route path="/hotel/rooms" element={<RoomManagementPage defaultTab="manage-rooms" />} />
      <Route path="/hotel/rooms-types" element={<RoomManagementPage defaultTab="manage-rooms" />} />
      <Route path="/hotel/room-types" element={<RoomManagementPage defaultTab="room-types" />} />
      <Route path="/hotel/room-availability" element={<RoomManagementPage defaultTab="availability" />} />
      <Route path="/hotel/housekeeping" element={<RoomManagementPage defaultTab="housekeeping" />} />
      <Route path="/hotel/room-maintenance" element={<RoomManagementPage defaultTab="maintenance" />} />
      <Route path="/hotel/room-inspection" element={<RoomManagementPage defaultTab="inspection" />} />
      <Route path="/hotel/room-pricing" element={<RoomManagementPage defaultTab="room-pricing" />} />
      <Route path="/hotel/seasonal-pricing" element={<RoomManagementPage defaultTab="seasonal" />} />
      <Route path="/hotel/discounts-packages" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/inspection" element={<Navigate to="/hotel/room-inspection" replace />} />
      <Route path="/hotel/tape-chart" element={<FrontDeskSuitePage defaultTab="calendar" />} />

      {/* ── Backward Compatibility Redirects for Moved Pricing & Revenue ── */}
      <Route path="/hotel/pricing" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/pricing/room-pricing" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/pricing/seasonal" element={<Navigate to="/hotel/seasonal-pricing" replace />} />
      <Route path="/hotel/pricing/dynamic" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/pricing/discounts" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/pricing/packages" element={<Navigate to="/hotel/room-pricing" replace />} />
      <Route path="/hotel/pricing/revenue-dashboard" element={<Navigate to="/hotel/dashboard/revenue" replace />} />
      <Route path="/hotel/pricing/booking-sources" element={<Navigate to="/hotel/dashboard/revenue#hotel-revenue-reports" replace />} />
      <Route path="/hotel/pricing/reports" element={<Navigate to="/hotel/dashboard/revenue#hotel-revenue-reports" replace />} />
      <Route path="/hotel/revenue" element={<Navigate to="/hotel/dashboard/revenue" replace />} />

      {/* ── 3. Finance & Accounts (Subsections 3.1 to 3.3) ── */}
      <Route path="/hotel/finance" element={<FinanceAccountsSuitePage defaultTab="guest-bills" />} />
      <Route path="/hotel/finance/guest-bills" element={<FinanceAccountsSuitePage defaultTab="guest-bills" />} />
      <Route path="/hotel/finance/pos-billing" element={<Navigate to="/hotel/finance/guest-bills" replace />} />
      <Route path="/hotel/finance/taxes-invoices" element={<Navigate to="/hotel/finance/guest-bills" replace />} />
      <Route path="/hotel/finance/refunds-damage" element={<FinanceAccountsSuitePage defaultTab="refunds-damage" />} />
      <Route path="/hotel/finance/daily-closing" element={<Navigate to="/hotel/finance/guest-bills" replace />} />

      {/* ── 4. Loyalty & Customers (Existing preserved) ── */}
      <Route path="/hotel/loyalty" element={<Navigate to="/customers/loyalty" replace />} />

      {/* Redirects for removed subsections */}
      <Route path="/hotel/finance/payouts-commissions" element={<Navigate to="/hotel/payouts" replace />} />
      <Route path="/hotel/finance/shift-handover" element={<Navigate to="/hotel/finance/guest-bills" replace />} />
      <Route path="/hotel/finance/hotel-expenses" element={<Navigate to="/hotel/finance/guest-bills" replace />} />
      <Route path="/hotel/finance/performance-reports" element={<Navigate to="/hotel/finance/guest-bills" replace />} />

      {/* Backward Compatibility Routes for Section 5 */}
      <Route path="/hotel/billing" element={<Navigate to="/hotel/finance/guest-bills" replace />} />
      <Route path="/hotel/payments" element={<FinanceAccountsSuitePage defaultTab="guest-bills" />} />
      <Route path="/hotel/bookings/:id/folio" element={<CheckOutFolioPage />} />

      {/* ── 6. Rates & Availability (Existing preserved) ── */}
      <Route path="/hotel/rates-availability" element={<RatesAvailabilityPage />} />
      <Route path="/hotel/calendar" element={<Navigate to="/hotel/rates-availability" replace />} />
      <Route path="/hotel/rates/bulk-update" element={<AdvanceBulkRatesPage />} />
      <Route path="/hotel/future-bookings" element={<Navigate to="/hotel/rates-availability" replace />} />

      {/* ── 7. Reports & Settings (Existing preserved) ── */}
      <Route path="/hotel/settings" element={<PropertySettingsPage />} />
      <Route path="/reports/hotel" element={<PerformanceReportPage />} />

      {/* ── M8 Storefront (Gallery, Location, Profile Score) ── */}
      <Route path="/hotel/storefront" element={<Navigate to="/settings/business" replace />} />
      <Route path="/hotel/storefront/gallery" element={<Navigate to="/settings/business?section=photos" replace />} />
      <Route path="/hotel/storefront/location" element={<Navigate to="/settings/business" replace />} />
      <Route path="/hotel/storefront/score" element={<Navigate to="/settings/business" replace />} />

      {/* ── M9 Offers, Deals & Promotions (Redirected to Loyalty Offers) ── */}
      <Route path="/hotel/promotions" element={<Navigate to="/loyalty/coupons" replace />} />
      <Route path="/hotel/promotions/deals" element={<Navigate to="/loyalty/coupons" replace />} />
      <Route path="/hotel/promotions/campaigns" element={<Navigate to="/loyalty/coupons" replace />} />
      <Route path="/hotel/promotions/coupons" element={<Navigate to="/loyalty/coupons" replace />} />

      {/* ── M10 Extra Guests, Hourly Stays & Add-ons ── */}
      <Route path="/hotel/hourly-stays" element={<ExtraPaxAddonsPage initialTab="hourly" />} />
      <Route path="/hotel/hourly-stays/extra-pax" element={<ExtraPaxAddonsPage initialTab="extra_pax" />} />
      <Route path="/hotel/hourly-stays/addons" element={<ExtraPaxAddonsPage initialTab="addons" />} />
      <Route path="/hotel/extra-pax" element={<Navigate to="/hotel/hourly-stays/extra-pax" replace />} />

      {/* ── M11 Restrictions & Stop-Sell ── */}
      <Route path="/hotel/restrictions" element={<RestrictionsStopSellPage initialTab="stop_sell" />} />
      <Route path="/hotel/restrictions/stop-sell" element={<RestrictionsStopSellPage initialTab="stop_sell" />} />
      <Route path="/hotel/restrictions/rules" element={<RestrictionsStopSellPage initialTab="rules" />} />

      {/* ── M12 Payouts & Commission Ledger ── */}
      <Route path="/hotel/payouts" element={<PayoutsLedgerPage initialTab="ledger" />} />
      <Route path="/hotel/payouts/ledger" element={<PayoutsLedgerPage initialTab="ledger" />} />
      <Route path="/hotel/payouts/commissions" element={<PayoutsLedgerPage initialTab="commissions" />} />
      <Route path="/hotel/payouts/settlements" element={<PayoutsLedgerPage initialTab="settlements" />} />

      {/* ── M13 e-KYC, GRC & Police Register ── */}
      <Route path="/hotel/kyc-compliance" element={<KycPoliceRegisterPage initialTab="verifications" />} />
      <Route path="/hotel/kyc-compliance/verifications" element={<KycPoliceRegisterPage initialTab="verifications" />} />
      <Route path="/hotel/kyc-compliance/rules" element={<KycPoliceRegisterPage initialTab="rules" />} />
      <Route path="/hotel/kyc-compliance/police-register" element={<KycPoliceRegisterPage initialTab="police_register" />} />
      <Route path="/hotel/police-register" element={<Navigate to="/hotel/kyc-compliance/police-register" replace />} />

      {/* ── M14 Inbox & Two-Way Real-Time Chat ── */}
      <Route path="/hotel/inbox" element={<HotelInboxPage initialTab="messages" />} />
      <Route path="/hotel/inbox/messages" element={<HotelInboxPage initialTab="messages" />} />
      <Route path="/hotel/inbox/auto-replies" element={<HotelInboxPage initialTab="auto_replies" />} />

      {/* ── M15 Reviews & Guest Feedback ── */}
      <Route path="/hotel/reviews" element={<HotelReviewsPage initialTab="reviews" />} />
      <Route path="/hotel/reviews/replies" element={<HotelReviewsPage initialTab="replies" />} />

      {/* ── M16 Disputes, No-Shows & Damage Claims ── */}
      <Route path="/hotel/disputes" element={<DisputesClaimsPage initialTab="no_shows" />} />
      <Route path="/hotel/disputes/no-shows" element={<DisputesClaimsPage initialTab="no_shows" />} />
      <Route path="/hotel/disputes/cancellations" element={<DisputesClaimsPage initialTab="cancellations" />} />
      <Route path="/hotel/disputes/claims" element={<DisputesClaimsPage initialTab="claims" />} />

      {/* ── M17 Operations & RBAC ── */}
      <Route path="/hotel/operations/night-audit" element={<NightAuditPage />} />
      <Route path="/hotel/operations/shift-handover" element={<ShiftHandoverPage />} />
      <Route path="/hotel/operations/expenses" element={<HotelExpensesPage />} />
      <Route path="/hotel/operations/maintenance" element={<HotelMaintenancePage />} />
      {/* ── 6. Staff & Role Management: Staff & Manage Staff ── */}
            <Route path="/hotel/staff/manage" element={<Navigate to="/hotel/staff" replace />} />
      <Route path="/hotel/settings/staff-roles" element={<Navigate to="/hotel/staff" replace />} />
      <Route path="/hotel/settings/create-staff-panel" element={<Navigate to="/settings/staff-panels" replace />} />
      {/* ── Hotel & Business Profile ── */}
      <Route path="/hotel/profile" element={<Navigate to="/account/profile" replace />} />
      <Route path="/hotel/settings/profile" element={<Navigate to="/account/profile" replace />} />
    </>
  );
}
