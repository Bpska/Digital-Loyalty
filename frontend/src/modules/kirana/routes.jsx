import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const KiranaDashboardPage = React.lazy(() => import('./pages/KiranaDashboardPage.jsx'));
const AddCategoryPage = React.lazy(() => import('@/modules/inventory/pages/AddCategoryPage.jsx'));
const KiranaAddItemPage = React.lazy(() => import('./pages/KiranaAddItemPage.jsx'));

export function getKiranaRoutes() {
  return (
    <>
      <Route path="/kirana" element={<Navigate to="/kirana/dashboard" replace />} />
      <Route path="/kirana/dashboard" element={<KiranaDashboardPage />} />
      <Route path="/kirana/categories" element={<AddCategoryPage />} />
      <Route path="/kirana/items" element={<KiranaAddItemPage />} />
      <Route path="/kirana/items/new" element={<KiranaAddItemPage />} />
    </>
  );
}

export default getKiranaRoutes;
