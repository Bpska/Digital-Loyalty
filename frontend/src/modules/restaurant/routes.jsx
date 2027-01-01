import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const RestaurantDashboardPage = React.lazy(() => import('./pages/RestaurantDashboardPage.jsx'));
const WaiterPage = React.lazy(() => import('./pages/WaiterPage.jsx'));
const CafeStockPage = React.lazy(() => import('./pages/CafeStockPage.jsx'));
const CafeFinancePage = React.lazy(() => import('./pages/CafeFinancePage.jsx'));
const BusinessWeeklyReportPage = React.lazy(() => import('../../shared/pages/BusinessWeeklyReportPage.jsx'));
const TablesPage = React.lazy(() => import('./pages/TablesPage.jsx'));
const CreateTablePage = React.lazy(() => import('./pages/CreateTablePage.jsx'));
const TableOrderTaking = React.lazy(() => import('./pages/TableOrderTaking.jsx'));
const LiveOrdersKanban = React.lazy(() => import('./pages/LiveOrdersKanban.jsx'));
const KitchenDisplayPage = React.lazy(() => import('./pages/KitchenDisplayPage.jsx'));
const RestaurantPosPage = React.lazy(() => import('./pages/RestaurantPosPage.jsx'));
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

const SalonAllStaffPage = React.lazy(() => import('../salon/pages/SalonAllStaffPage.jsx'));
const SalonAddStaffPage = React.lazy(() => import('../salon/pages/SalonAddStaffPage.jsx'));
const SalonStaffAttendancePage = React.lazy(() => import('../salon/pages/SalonStaffAttendancePage.jsx'));
const SalonStaffSalaryPage = React.lazy(() => import('../salon/pages/SalonStaffSalaryPage.jsx'));
const SalonStaffSalaryDetailsPage = React.lazy(() => import('../salon/pages/SalonStaffSalaryDetailsPage.jsx'));

export function getRestaurantAppRoutes() {
  return (
    <>
      <Route path="/cafe/waiter" element={<WaiterPage />} />
      <Route path="/restaurant/waiter" element={<WaiterPage />} />
      <Route path="/cafe/stock" element={<CafeStockPage />} />
      <Route path="/cafe/stock/:tab" element={<CafeStockPage />} />
      <Route path="/restaurant/stock" element={<CafeStockPage />} />
      <Route path="/restaurant/stock/:tab" element={<CafeStockPage />} />
      <Route path="/restaurant/weekly-report" element={<BusinessWeeklyReportPage kind="CAFE" />} />
      <Route path="/cafe/weekly-report" element={<BusinessWeeklyReportPage kind="CAFE" />} />
      <Route path="/restaurant/finance/revenue" element={<CafeFinancePage />} />
      <Route path="/restaurant/finance/average-order-value" element={<CafeFinancePage metric="averageOrderValue" />} />
      <Route path="/restaurant/finance" element={<Navigate to="/restaurant/finance/revenue" replace />} />
      <Route path="/cafe/finance/revenue" element={<CafeFinancePage />} />
      <Route path="/cafe/finance/average-order-value" element={<CafeFinancePage metric="averageOrderValue" />} />
      <Route path="/cafe/finance" element={<Navigate to="/cafe/finance/revenue" replace />} />
      <Route path="/restaurant/staff" element={<SalonAllStaffPage />} />
      <Route path="/restaurant/staff/new" element={<SalonAddStaffPage />} />
      <Route path="/restaurant/staff/attendance" element={<SalonStaffAttendancePage />} />
      <Route path="/restaurant/staff/salary" element={<SalonStaffSalaryPage />} />
      <Route path="/restaurant/staff/salary/:staffId" element={<SalonStaffSalaryDetailsPage />} />
      <Route path="/cafe/staff" element={<SalonAllStaffPage />} />
      <Route path="/cafe/staff/new" element={<SalonAddStaffPage />} />
      <Route path="/cafe/staff/attendance" element={<SalonStaffAttendancePage />} />
      <Route path="/cafe/staff/salary" element={<SalonStaffSalaryPage />} />
      <Route path="/cafe/staff/salary/:staffId" element={<SalonStaffSalaryDetailsPage />} />
      <Route path="/restaurant" element={<Navigate to="/restaurant/dashboard" replace />} />
      <Route path="/restaurant/dashboard" element={<RestaurantDashboardPage />} />
      <Route path="/cafe" element={<Navigate to="/cafe/dashboard" replace />} />
      <Route path="/cafe/dashboard" element={<RestaurantDashboardPage />} />
      <Route path="/restaurant/tables" element={<TablesPage />} />
      <Route path="/cafe/tables" element={<TablesPage />} />
      <Route path="/restaurant/live-orders" element={<LiveOrdersKanban />} />
      <Route path="/cafe/live-orders" element={<LiveOrdersKanban />} />
      <Route path="/restaurant/kds" element={<KitchenDisplayPage />} />
      <Route path="/cafe/kds" element={<KitchenDisplayPage />} />
      <Route path="/restaurant/recipes" element={<RestaurantRecipesPage />} />
      <Route path="/cafe/recipes" element={<RestaurantRecipesPage />} />
      {/* The accounting sync page shows made-up figures, so it is closed until it is rebuilt. */}
      <Route path="/restaurant/erp-sync" element={<Navigate to="/restaurant/finance/revenue" replace />} />
      <Route path="/cafe/erp-sync" element={<Navigate to="/cafe/finance/revenue" replace />} />
    </>
  );
}
