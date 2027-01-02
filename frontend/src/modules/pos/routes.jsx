import React from 'react';
import { Navigate, Route } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { isFoodDiningCategory } from '@/shared/utils/businessPanel';

import { TableBillingPage, ItemBillingPage, PosBillHistoryPage } from './billingPages';

const CounterBillingPage = React.lazy(() => import('./pages/CounterBillingPage.jsx'));
const FastBillingTerminal = React.lazy(() => import('./pages/FastBillingTerminal.jsx'));
const PharmacyBillingPage = React.lazy(() => import('./pages/PharmacyBillingPage.jsx'));
const ClinicBillingPage = React.lazy(() => import('./pages/ClinicBillingPage.jsx'));
const OfflineBillingPage = React.lazy(() => import('./pages/OfflineBillingPage.jsx'));
const TaxInvoicesPage = React.lazy(() => import('./pages/TaxInvoicesPage.jsx'));
const BillCheckoutPage = React.lazy(() => import('./pages/BillCheckoutPage.jsx'));

// Cafes and restaurants bill from Table billing and Takeaway only. The older counter
// screens stay for the other business types.
function OtherBusinessesOnly({ children }) {
  const stored = useMockSessionStore((state) => state.businessCategory);
  const own = useAuthStore((state) => state.user?.businessCategory || state.user?.business?.category);
  return isFoodDiningCategory(own || stored || '') ? <Navigate to="/pos/items" replace /> : children;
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
      <Route path="/pos/counter" element={<OtherBusinessesOnly><CounterBillingPage /></OtherBusinessesOnly>} />
      <Route path="/pos/terminal" element={<OtherBusinessesOnly><FastBillingTerminal /></OtherBusinessesOnly>} />
      <Route path="/pos/pharmacy" element={<PharmacyBillingPage />} />
      <Route path="/pos/clinic" element={<ClinicBillingPage />} />
      <Route path="/pos/offline-banner" element={<OfflineBillingPage />} />
      <Route path="/billing/invoices" element={<TaxInvoicesPage />} />
      <Route path="/settings/tax-invoices" element={<TaxInvoicesPage />} />
    </>
  );
}
