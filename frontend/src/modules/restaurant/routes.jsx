import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const RestaurantDashboardPage = React.lazy(() => import('./pages/RestaurantDashboardPage.jsx'));
const TablesPage = React.lazy(() => import('./pages/TablesPage.jsx'));
const CreateTablePage = React.lazy(() => import('./pages/CreateTablePage.jsx'));
const TableOrderTaking = React.lazy(() => import('./pages/TableOrderTaking.jsx'));
const LiveOrdersKanban = React.lazy(() => import('./pages/LiveOrdersKanban.jsx'));
const KitchenDisplayPage = React.lazy(() => import('./pages/KitchenDisplayPage.jsx'));
const RestaurantPosPage = React.lazy(() => import('./pages/RestaurantPosPage.jsx'));
const RestaurantErpSyncPage = React.lazy(() => import('./pages/RestaurantErpSyncPage.jsx'));
const RestaurantRecipesPage = React.lazy(() => import('./pages/RestaurantRecipesPage.jsx'));
const CustomerDisplayPage = React.lazy(() => import('./pages/CustomerDisplayPage.jsx'));

export function getRestaurantPosRoutes() {
  return (
    <>
      <Route path="/restaurant/pos" element={<RestaurantPosPage />} />
      <Route path="/restaurant/tables/:id/order" element={<TableOrderTaking />} />
    </>
  );
}

export function getRestaurantFullscreenRoutes() {
  return (
    <>
      <Route path="/restaurant/customer-display" element={<CustomerDisplayPage />} />
    </>
  );
}

export function getRestaurantAppRoutes() {
  return (
    <>
      <Route path="/restaurant" element={<Navigate to="/restaurant/dashboard" replace />} />
      <Route path="/restaurant/dashboard" element={<RestaurantDashboardPage />} />
      <Route path="/cafe" element={<Navigate to="/restaurant/dashboard" replace />} />
      <Route path="/cafe/dashboard" element={<RestaurantDashboardPage />} />
      <Route path="/restaurant/tables" element={<TablesPage />} />
      <Route path="/cafe/tables" element={<Navigate to="/restaurant/tables" replace />} />
      <Route path="/restaurant/live-orders" element={<LiveOrdersKanban />} />
      <Route path="/restaurant/kds" element={<KitchenDisplayPage />} />
      <Route path="/restaurant/recipes" element={<RestaurantRecipesPage />} />
      <Route path="/restaurant/erp-sync" element={<RestaurantErpSyncPage />} />
    </>
  );
}
