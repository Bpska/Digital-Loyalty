import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const HotelDashboardPage = React.lazy(() => import('./pages/HotelDashboardPage.jsx'));
const FrontDeskPage = React.lazy(() => import('./pages/FrontDeskPage.jsx'));
const FrontDeskToday = React.lazy(() => import('./pages/FrontDeskToday.jsx'));
const RoomsTypesPage = React.lazy(() => import('./pages/RoomsTypesPage.jsx'));
const RatesAvailabilityPage = React.lazy(() => import('./pages/RatesAvailabilityPage.jsx'));
const BookingsPage = React.lazy(() => import('./pages/BookingsPage.jsx'));
const BookingDetailPage = React.lazy(() => import('./pages/BookingDetailPage.jsx'));
const CheckOutFolioPage = React.lazy(() => import('./pages/CheckOutFolioPage.jsx'));
const HousekeepingBoardPage = React.lazy(() => import('./pages/HousekeepingBoardPage.jsx'));
const TapeChartPage = React.lazy(() => import('./pages/TapeChartPage.jsx'));
const PaymentsPage = React.lazy(() => import('./pages/PaymentsPage.jsx'));
const PropertySettingsPage = React.lazy(() => import('./pages/PropertySettingsPage.jsx'));
const PerformanceReportPage = React.lazy(() => import('./pages/PerformanceReportPage.jsx'));

export function getHotelRoutes() {
    return (
    <>
      {/* ── Hotel PMS Home & Dashboard ── */}
      <Route path="/hotel" element={<Navigate to="/hotel/dashboard" replace />} />
      <Route path="/hotel/dashboard" element={<HotelDashboardPage />} />

      {/* ── 1. Add Room & Inventory ── */}
      <Route path="/hotel/rooms" element={<Navigate to="/hotel/rooms-types" replace />} />
      <Route path="/hotel/rooms-types" element={<RoomsTypesPage />} />
      <Route path="/hotel/tape-chart" element={<TapeChartPage />} />
      <Route path="/hotel/housekeeping" element={<HousekeepingBoardPage />} />

      {/* ── 2. Booking List & Front Desk ── */}
      <Route path="/hotel/bookings" element={<BookingsPage />} />
      <Route path="/hotel/bookings/:id" element={<BookingDetailPage />} />
      <Route path="/hotel/front-desk" element={<FrontDeskPage />} />
      <Route path="/hotel/front-desk/today" element={<FrontDeskToday />} />
      <Route path="/hotel/operations" element={<Navigate to="/hotel/front-desk/today" replace />} />

      {/* ── 3. Loyalty ── */}
      <Route path="/hotel/loyalty" element={<Navigate to="/customers/loyalty" replace />} />

      {/* ── 4. Bill & Folio Settlement ── */}
      <Route path="/hotel/billing" element={<Navigate to="/hotel/payments" replace />} />
      <Route path="/hotel/payments" element={<PaymentsPage />} />
      <Route path="/hotel/bookings/:id/folio" element={<CheckOutFolioPage />} />

      {/* ── 5. Feature Booking & Rates Calendar ── */}
      <Route path="/hotel/rates-availability" element={<RatesAvailabilityPage />} />
      <Route path="/hotel/calendar" element={<Navigate to="/hotel/rates-availability" replace />} />
      <Route path="/hotel/rates/bulk-update" element={<RatesAvailabilityPage isModalOpenInitially={true} />} />
      <Route path="/hotel/future-bookings" element={<Navigate to="/hotel/rates-availability" replace />} />

      {/* ── 6. Configuration ── */}
      <Route path="/hotel/settings" element={<PropertySettingsPage />} />
      <Route path="/hotel/pricing" element={<Navigate to="/hotel/settings" replace />} />
      <Route path="/reports/hotel" element={<PerformanceReportPage />} />
    </>
  );
}
