import React from 'react';
import { Route } from 'react-router-dom';

const InventoryItemsPage = React.lazy(() => import('./pages/InventoryItemsPage.jsx'));
const AddItemPage = React.lazy(() => import('./pages/AddItemPage.jsx'));
const AddCategoryPage = React.lazy(() => import('./pages/AddCategoryPage.jsx'));
const StockOverviewPage = React.lazy(() => import('./pages/StockOverviewPage.jsx'));
const StockAdjustmentPage = React.lazy(() => import('./pages/StockAdjustmentPage.jsx'));
const PharmacyExpiryPage = React.lazy(() => import('./pages/PharmacyExpiryPage.jsx'));
const SuppliersMasterPage = React.lazy(() => import('@/modules/kirana/pages/KiranaAllSuppliersPage.jsx'));
const PurchaseOrdersPage = React.lazy(() => import('./pages/PurchaseOrdersPage.jsx'));
const GoodsReceiptPage = React.lazy(() => import('./pages/GoodsReceiptPage.jsx'));

export function getInventoryRoutes() {
  return (
    <>
      <Route path="/inventory/categories" element={<AddCategoryPage />} />
      <Route path="/inventory/items" element={<AddItemPage />} />
      <Route path="/inventory/items/new" element={<AddItemPage />} />
      <Route path="/inventory/stock" element={<StockOverviewPage />} />
      <Route path="/inventory/stock/adjust" element={<StockAdjustmentPage />} />
      <Route path="/inventory/expiry" element={<PharmacyExpiryPage />} />
      <Route path="/inventory/suppliers" element={<SuppliersMasterPage />} />
      <Route path="/inventory/purchases" element={<PurchaseOrdersPage />} />
      <Route path="/inventory/grn" element={<GoodsReceiptPage />} />
    </>
  );
}
