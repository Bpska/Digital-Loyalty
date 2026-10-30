import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const CustomDashboardPage = React.lazy(() => import('./pages/CustomDashboardPage.jsx'));

export function getCustomRoutes() {
  return (
    <>
      <Route path="/custom" element={<Navigate to="/custom/dashboard" replace />} />
      <Route path="/custom/dashboard" element={<CustomDashboardPage />} />
    </>
  );
}

export default getCustomRoutes;

