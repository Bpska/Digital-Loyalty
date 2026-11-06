import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const SalonDashboardPage = React.lazy(() => import('./pages/SalonDashboardPage.jsx'));

export function getSalonRoutes() {
  return (
    <>
      <Route path="/salon" element={<Navigate to="/salon/dashboard" replace />} />
      <Route path="/salon/dashboard" element={<SalonDashboardPage />} />
    </>
  );
}

export default getSalonRoutes;

