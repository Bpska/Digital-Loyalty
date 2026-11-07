import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const SalonDashboardPage = React.lazy(() => import('./pages/SalonDashboardPage.jsx'));
const SalonAllStaffPage = React.lazy(() => import('./pages/SalonAllStaffPage.jsx'));
const SalonAddStaffPage = React.lazy(() => import('./pages/SalonAddStaffPage.jsx'));
const SalonStaffAttendancePage = React.lazy(() => import('./pages/SalonStaffAttendancePage.jsx'));
const SalonStaffSalaryPage = React.lazy(() => import('./pages/SalonStaffSalaryPage.jsx'));
const SalonStaffSalaryDetailsPage = React.lazy(() => import('./pages/SalonStaffSalaryDetailsPage.jsx'));

// Services Module
const SalonAllServicesPage = React.lazy(() => import('./pages/SalonAllServicesPage.jsx'));
const SalonAddServicePage = React.lazy(() => import('./pages/SalonAddServicePage.jsx'));

export function getSalonRoutes() {
  return (
    <>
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
    </>
  );
}

export default getSalonRoutes;
