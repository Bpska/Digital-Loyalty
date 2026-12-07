import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const SalonDashboardPage = React.lazy(() => import('./pages/SalonDashboardPage.jsx'));
const BusinessWeeklyReportPage = React.lazy(() => import('../../shared/pages/BusinessWeeklyReportPage.jsx'));
const SalonAllStaffPage = React.lazy(() => import('./pages/SalonAllStaffPage.jsx'));
const SalonAddStaffPage = React.lazy(() => import('./pages/SalonAddStaffPage.jsx'));
const SalonStaffAttendancePage = React.lazy(() => import('./pages/SalonStaffAttendancePage.jsx'));
const SalonStaffSalaryPage = React.lazy(() => import('./pages/SalonStaffSalaryPage.jsx'));
const SalonStaffSalaryDetailsPage = React.lazy(() => import('./pages/SalonStaffSalaryDetailsPage.jsx'));

// 2. Services Module
const SalonAllServicesPage = React.lazy(() => import('./pages/SalonAllServicesPage.jsx'));
const SalonAddServicePage = React.lazy(() => import('./pages/SalonAddServicePage.jsx'));

// 3. Booking Management & Customer Storefront Booking
const SalonAllBookingsPage = React.lazy(() => import('./pages/SalonAllBookingsPage.jsx'));
const SalonCustomerBookingPage = React.lazy(() => import('./pages/SalonCustomerBookingPage.jsx'));

// 4. Payments Module
const SalonAllPaymentsPage = React.lazy(() => import('./pages/SalonAllPaymentsPage.jsx'));

// 5. Loyalty & VIP Rewards Module
const SalonLoyaltyPage = React.lazy(() => import('./pages/SalonLoyaltyPage.jsx'));

export function getSalonRoutes() {
  return (
    <>
      <Route path="/salon/weekly-report" element={<BusinessWeeklyReportPage kind="SALON" />} />
      <Route path="/salon" element={<Navigate to="/salon/dashboard" replace />} />
      <Route path="/salon/dashboard" element={<SalonDashboardPage />} />

      {/* 1. Staff Management Module */}
      <Route path="/salon/staff" element={<SalonAllStaffPage />} />
      <Route path="/salon/staff/new" element={<SalonAddStaffPage />} />
      <Route path="/salon/staff/attendance" element={<SalonStaffAttendancePage />} />
      <Route path="/salon/staff/salary" element={<SalonStaffSalaryPage />} />
      <Route path="/salon/staff/salary/:staffId" element={<SalonStaffSalaryDetailsPage />} />

      {/* 2. Services Management Module */}
      <Route path="/salon/services" element={<SalonAllServicesPage />} />
      <Route path="/salon/services/new" element={<SalonAddServicePage />} />

      {/* 3. Booking Management Module */}
      <Route path="/salon/bookings" element={<SalonAllBookingsPage />} />
      <Route path="/salon/book" element={<SalonCustomerBookingPage />} />

      {/* 4. Payments Module */}
      <Route path="/salon/payments" element={<SalonAllPaymentsPage />} />

      {/* 5. Loyalty & VIP Rewards Module */}
      <Route path="/salon/loyalty" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/rules" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/settings" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/rewards" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/checkins" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/members" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/coupons" element={<SalonLoyaltyPage />} />
      <Route path="/salon/loyalty/qr" element={<SalonLoyaltyPage />} />
    </>
  );
}

export default getSalonRoutes;
