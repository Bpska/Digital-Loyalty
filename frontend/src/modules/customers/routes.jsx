import React from 'react';
import { Route } from 'react-router-dom';

const CustomersDirectoryPage = React.lazy(() => import('./pages/CustomersDirectoryPage.jsx'));
const CustomerProfilePage = React.lazy(() => import('./pages/CustomerProfilePage.jsx'));
const LoyaltyDirectoryPage = React.lazy(() => import('./pages/LoyaltyDirectoryPage.jsx'));

export function getCustomersRoutes() {
  return (
    <>
      <Route path="/customers" element={<CustomersDirectoryPage />} />
      <Route path="/customers/loyalty" element={<LoyaltyDirectoryPage />} />
      <Route path="/customers/:id" element={<CustomerProfilePage />} />
    </>
  );
}
