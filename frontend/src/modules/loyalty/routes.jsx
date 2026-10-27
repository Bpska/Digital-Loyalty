import React from 'react';
import { Route, Navigate } from 'react-router-dom';

const LoyaltySettingsPage = React.lazy(() => import('./pages/LoyaltySettingsPage.jsx'));

export function getLoyaltyRoutes() {
  return (
    <>
      <Route path="/loyalty/settings" element={<LoyaltySettingsPage />} />
      <Route path="/loyalty/coupons" element={<LoyaltySettingsPage />} />
      <Route path="/loyalty/rewards" element={<LoyaltySettingsPage />} />
      <Route path="/loyalty/posters" element={<Navigate to="/loyalty/settings" replace />} />
      <Route path="/loyalty/checkins" element={<LoyaltySettingsPage />} />
      <Route path="/loyalty/approvals" element={<LoyaltySettingsPage />} />
    </>
  );
}
