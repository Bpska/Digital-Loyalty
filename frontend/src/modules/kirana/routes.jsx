import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const KiranaDashboardPage = React.lazy(() => import('./pages/KiranaDashboardPage.jsx'));
const KiranaInstantBillPage = React.lazy(() => import('./pages/KiranaInstantBillPage.jsx'));
const KiranaMobileBillPage = React.lazy(() => import('./pages/KiranaMobileBillPage.jsx'));
const KiranaBillHistoryPage = React.lazy(() => import('./pages/KiranaBillHistoryPage.jsx'));
const AddCategoryPage = React.lazy(() => import('@/modules/inventory/pages/AddCategoryPage.jsx'));
const KiranaAddItemPage = React.lazy(() => import('./pages/KiranaAddItemPage.jsx'));
const KiranaAllProductsPage = React.lazy(() => import('./pages/KiranaAllProductsPage.jsx'));
const KiranaStockOutPage = React.lazy(() => import('./pages/KiranaStockOutPage.jsx'));
const KiranaAvailableStockPage = React.lazy(() => import('./pages/KiranaAvailableStockPage.jsx'));
const KiranaLowStockAlertsPage = React.lazy(() => import('./pages/KiranaLowStockAlertsPage.jsx'));
const KiranaAllSuppliersPage = React.lazy(() => import('./pages/KiranaAllSuppliersPage.jsx'));
const KiranaAddSupplierPage = React.lazy(() => import('./pages/KiranaAddSupplierPage.jsx'));
const KiranaSupplierDetailsPage = React.lazy(() => import('./pages/KiranaSupplierDetailsPage.jsx'));
const KiranaPurchaseRecordsPage = React.lazy(() => import('./pages/KiranaPurchaseRecordsPage.jsx'));
const KiranaSupplierPaymentsPage = React.lazy(() => import('./pages/KiranaSupplierPaymentsPage.jsx'));
const KiranaSupplierDuePage = React.lazy(() => import('./pages/KiranaSupplierDuePage.jsx'));

export function getKiranaRoutes() {
  return (
    <>
      <Route path="/kirana" element={<Navigate to="/kirana/dashboard" replace />} />
      <Route path="/kirana/dashboard" element={<KiranaDashboardPage />} />
      <Route path="/kirana/instant-bill" element={<KiranaInstantBillPage />} />
      <Route path="/kirana/billing/instant" element={<KiranaInstantBillPage />} />
      <Route path="/kirana/mobile-bill" element={<KiranaMobileBillPage />} />
      <Route path="/kirana/billing/mobile" element={<KiranaMobileBillPage />} />
      <Route path="/kirana/bill-history" element={<KiranaBillHistoryPage />} />
      <Route path="/kirana/billing/history" element={<KiranaBillHistoryPage />} />
      <Route path="/kirana/categories" element={<AddCategoryPage />} />
      <Route path="/kirana/products" element={<KiranaAllProductsPage />} />
      <Route path="/kirana/items" element={<KiranaAllProductsPage />} />
      <Route path="/kirana/items/new" element={<KiranaAddItemPage />} />
      {/* Products & Stocks Integrated Subsections */}
      <Route path="/kirana/stock-out" element={<KiranaStockOutPage />} />
      <Route path="/kirana/expired-damaged" element={<KiranaStockOutPage />} />
      <Route path="/kirana/available-stock" element={<KiranaAvailableStockPage />} />
      <Route path="/kirana/stock" element={<KiranaAvailableStockPage />} />
      <Route path="/kirana/low-stock" element={<KiranaLowStockAlertsPage />} />
      <Route path="/kirana/alerts" element={<KiranaLowStockAlertsPage />} />
      <Route path="/kirana/stock-in" element={<KiranaAllProductsPage />} />
      <Route path="/kirana/stock-movement" element={<KiranaAllProductsPage />} />
      {/* Supplier Management Subsections */}
      <Route path="/kirana/suppliers" element={<KiranaAllSuppliersPage />} />
      <Route path="/kirana/suppliers/new" element={<KiranaAddSupplierPage />} />
      <Route path="/kirana/suppliers/:supplierId" element={<KiranaSupplierDetailsPage />} />
      <Route path="/kirana/purchases" element={<KiranaPurchaseRecordsPage />} />
      <Route path="/kirana/suppliers/purchases" element={<KiranaPurchaseRecordsPage />} />
      <Route path="/kirana/payments" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/kirana/suppliers/payments" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/kirana/due" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/kirana/suppliers/due" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/suppliers" element={<KiranaAllSuppliersPage />} />
      <Route path="/suppliers/new" element={<KiranaAddSupplierPage />} />
      <Route path="/suppliers/:supplierId" element={<KiranaSupplierDetailsPage />} />
      <Route path="/suppliers/purchases" element={<KiranaPurchaseRecordsPage />} />
      <Route path="/suppliers/payments" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/suppliers/due" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/purchases" element={<KiranaPurchaseRecordsPage />} />
      <Route path="/payments" element={<Navigate to="/kirana/suppliers" replace />} />
      <Route path="/due" element={<Navigate to="/kirana/suppliers" replace />} />
    </>
  );
}

export default getKiranaRoutes;
