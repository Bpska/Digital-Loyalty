import React from 'react';
import { Route } from 'react-router-dom';

const CounterBillingPage = React.lazy(() => import('./pages/CounterBillingPage.jsx'));
const FastBillingTerminal = React.lazy(() => import('./pages/FastBillingTerminal.jsx'));
const PharmacyBillingPage = React.lazy(() => import('./pages/PharmacyBillingPage.jsx'));
const ClinicBillingPage = React.lazy(() => import('./pages/ClinicBillingPage.jsx'));
const OfflineBillingPage = React.lazy(() => import('./pages/OfflineBillingPage.jsx'));
const TaxInvoicesPage = React.lazy(() => import('./pages/TaxInvoicesPage.jsx'));
const TableBillingPage = React.lazy(() => import('./pages/TableBillingPage.jsx'));
const ItemBillingPage = React.lazy(() => import('./pages/ItemBillingPage.jsx'));
const BillCheckoutPage = React.lazy(() => import('./pages/BillCheckoutPage.jsx'));
const PosBillHistoryPage = React.lazy(() => import('./pages/PosBillHistoryPage.jsx'));

export function getPosStandaloneRoutes() {
  return (
    <>
      <Route path="/pos/standalone/counter" element={<CounterBillingPage />} />
      <Route path="/pos/standalone/terminal" element={<FastBillingTerminal />} />
      <Route path="/pos/standalone/tables" element={<TableBillingPage />} />
      <Route path="/pos/standalone/items" element={<ItemBillingPage />} />
      <Route path="/pos/standalone/bill" element={<BillCheckoutPage />} />
      <Route path="/pos/standalone/history" element={<PosBillHistoryPage />} />
    </>
  );
}

export function getPosRoutes() {
  return (
    <>
      <Route path="/pos/tables" element={<TableBillingPage />} />
      <Route path="/pos/items" element={<ItemBillingPage />} />
      <Route path="/pos/bill" element={<BillCheckoutPage />} />
      <Route path="/pos/history" element={<PosBillHistoryPage />} />
      <Route path="/pos/bill-history" element={<PosBillHistoryPage />} />
      <Route path="/billing/tables" element={<TableBillingPage />} />
      <Route path="/billing/items" element={<ItemBillingPage />} />
      <Route path="/billing/bill" element={<BillCheckoutPage />} />
      <Route path="/billing/history" element={<PosBillHistoryPage />} />
      <Route path="/pos/counter" element={<CounterBillingPage />} />
      <Route path="/pos/terminal" element={<FastBillingTerminal />} />
      <Route path="/pos/pharmacy" element={<PharmacyBillingPage />} />
      <Route path="/pos/clinic" element={<ClinicBillingPage />} />
      <Route path="/pos/offline-banner" element={<OfflineBillingPage />} />
      <Route path="/billing/invoices" element={<TaxInvoicesPage />} />
      <Route path="/settings/tax-invoices" element={<TaxInvoicesPage />} />
    </>
  );
}
