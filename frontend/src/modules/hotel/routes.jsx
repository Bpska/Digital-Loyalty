import React from 'react';
import { Route, Navigate } from 'react-router-dom';

// Existing Module Pages (Preserved 100%)
const HotelDashboardPage = React.lazy(() => import('./pages/HotelDashboardPage.jsx'));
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
const StorefrontPage = React.lazy(() => import('./pages/StorefrontPage.jsx'));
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
const StaffRolesAuditPage = React.lazy(() => import('./pages/StaffRolesAuditPage.jsx'));
const HotelAdminProfilePage = React.lazy(() => import('./pages/HotelAdminProfilePage.jsx'));

export function getHotelRoutes() {
  return (
    <>
      {/* ── Hotel PMS Home & Dashboard ── */}
      <Route path="/hotel" element={<Navigate to="/hotel/dashboard" replace />} />
      <Route path="/hotel/dashboard" element={<HotelDashboardPage />} />

      {/* ── 1. Rooms & Housekeeping (Existing preserved) ── */}
      <Route path="/hotel/rooms" element={<Navigate to="/hotel/rooms-types" replace />} />
      <Route path="/hotel/rooms-types" element={<RoomsTypesPage />} />
      <Route path="/hotel/tape-chart" element={<TapeChartPage />} />
      <Route path="/hotel/housekeeping" element={<HousekeepingBoardPage />} />

      {/* ── 2. Front Desk & Bookings (Existing preserved) ── */}
      <Route path="/hotel/bookings" element={<BookingsPage />} />
      <Route path="/hotel/bookings/:id" element={<BookingDetailPage />} />
      <Route path="/hotel/bookings/:id/grc" element={<DigitalGrcPage />} />
      <Route path="/hotel/front-desk" element={<FrontDeskPage />} />
      <Route path="/hotel/front-desk/today" element={<FrontDeskToday />} />
      <Route path="/hotel/operations" element={<Navigate to="/hotel/front-desk/today" replace />} />

      {/* ── 3. Loyalty & Customers (Existing preserved) ── */}
      <Route path="/hotel/loyalty" element={<Navigate to="/customers/loyalty" replace />} />

      {/* ── 4. Billing & Folio Settlement (Existing preserved) ── */}
      <Route path="/hotel/billing" element={<Navigate to="/hotel/payments" replace />} />
      <Route path="/hotel/payments" element={<PaymentsPage />} />
      <Route path="/hotel/bookings/:id/folio" element={<CheckOutFolioPage />} />

      {/* ── 5. Rates & Availability (Existing preserved) ── */}
      <Route path="/hotel/rates-availability" element={<RatesAvailabilityPage />} />
      <Route path="/hotel/calendar" element={<Navigate to="/hotel/rates-availability" replace />} />
      <Route path="/hotel/rates/bulk-update" element={<AdvanceBulkRatesPage />} />
      <Route path="/hotel/future-bookings" element={<Navigate to="/hotel/rates-availability" replace />} />

      {/* ── 6. Reports & Settings (Existing preserved) ── */}
      <Route path="/hotel/settings" element={<PropertySettingsPage />} />
      <Route path="/hotel/pricing" element={<Navigate to="/hotel/settings" replace />} />
      <Route path="/reports/hotel" element={<PerformanceReportPage />} />

      {/* ── M8 Storefront (Gallery, Location, Profile Score) ── */}
      <Route path="/hotel/storefront" element={<StorefrontPage initialTab="gallery" />} />
      <Route path="/hotel/storefront/gallery" element={<StorefrontPage initialTab="gallery" />} />
      <Route path="/hotel/storefront/location" element={<StorefrontPage initialTab="location" />} />
      <Route path="/hotel/storefront/score" element={<StorefrontPage initialTab="score" />} />

      {/* ── M9 Offers, Deals & Promotions ── */}
      <Route path="/hotel/promotions" element={<PromotionsDealsPage initialTab="deals" />} />
      <Route path="/hotel/promotions/deals" element={<PromotionsDealsPage initialTab="deals" />} />
      <Route path="/hotel/promotions/campaigns" element={<PromotionsDealsPage initialTab="campaigns" />} />
      <Route path="/hotel/promotions/coupons" element={<PromotionsDealsPage initialTab="coupons" />} />

      {/* ── M10 Extra Guests, Hourly Stays & Add-ons ── */}
      <Route path="/hotel/hourly-stays" element={<ExtraPaxAddonsPage initialTab="extra_pax" />} />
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
      <Route path="/hotel/staff" element={<StaffRolesAuditPage initialTab="staff" />} />
      <Route path="/hotel/staff/manage" element={<StaffRolesAuditPage initialTab="manage" />} />
      <Route path="/hotel/settings/staff-roles" element={<StaffRolesAuditPage initialTab="staff" />} />
      <Route path="/hotel/settings/create-staff-panel" element={<StaffRolesAuditPage initialTab="staff" />} />
      {/* ── Hotel & Business Profile ── */}
      <Route path="/hotel/profile" element={<HotelAdminProfilePage />} />
      <Route path="/hotel/settings/profile" element={<HotelAdminProfilePage />} />
    </>
  );
}
