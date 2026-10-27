import React from 'react';
import { Route } from 'react-router-dom';

const TablesPage = React.lazy(() => import('./pages/TablesPage.jsx'));
const TableOrderTaking = React.lazy(() => import('./pages/TableOrderTaking.jsx'));
const LiveOrdersKanban = React.lazy(() => import('./pages/LiveOrdersKanban.jsx'));
const KitchenDisplayPage = React.lazy(() => import('./pages/KitchenDisplayPage.jsx'));

export function getRestaurantPosRoutes() {
  return (
    <>
      <Route path="/restaurant/tables/:id/order" element={<TableOrderTaking />} />
    </>
  );
}

export function getRestaurantFullscreenRoutes() {
  return (
    <>
      <Route path="/restaurant/kds" element={<KitchenDisplayPage />} />
    </>
  );
}

export function getRestaurantAppRoutes() {
  return (
    <>
      <Route path="/restaurant/tables" element={<TablesPage />} />
      <Route path="/restaurant/live-orders" element={<LiveOrdersKanban />} />
    </>
  );
}
