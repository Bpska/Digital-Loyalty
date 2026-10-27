import React from 'react';
import { Route } from 'react-router-dom';

const CounterBillingPage = React.lazy(() => import('./pages/CounterBillingPage.jsx'));
const FastBillingTerminal = React.lazy(() => import('./pages/FastBillingTerminal.jsx'));
const PharmacyBillingPage = React.lazy(() => import('./pages/PharmacyBillingPage.jsx'));
const ClinicBillingPage = React.lazy(() => import('./pages/ClinicBillingPage.jsx'));
const OfflineBillingPage = React.lazy(() => import('./pages/OfflineBillingPage.jsx'));
const TaxInvoicesPage = React.lazy(() => import('./pages/TaxInvoicesPage.jsx'));

export function getPosStandaloneRoutes() {
  return (
    <>
      <Route path="/pos/standalone/counter" element={<CounterBillingPage />} />
      <Route path="/pos/standalone/terminal" element={<FastBillingTerminal />} />
    </>
  );
}

export function getPosRoutes() {
  return (
    <>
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
