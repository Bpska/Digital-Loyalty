import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const PharmacyDashboardPage = React.lazy(() => import('./pages/PharmacyDashboardPage.jsx'));

export function getPharmacyRoutes() {
  return (
    <>
      <Route path="/pharmacy" element={<Navigate to="/pharmacy/dashboard" replace />} />
      <Route path="/pharmacy/dashboard" element={<PharmacyDashboardPage />} />
    </>
  );
}

export default getPharmacyRoutes;

