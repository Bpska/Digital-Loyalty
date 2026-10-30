import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const KiranaDashboardPage = React.lazy(() => import('./pages/KiranaDashboardPage.jsx'));

export function getKiranaRoutes() {
  return (
    <>
      <Route path="/kirana" element={<Navigate to="/kirana/dashboard" replace />} />
      <Route path="/kirana/dashboard" element={<KiranaDashboardPage />} />
    </>
  );
}

export default getKiranaRoutes;

