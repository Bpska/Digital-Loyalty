import React from 'react';
import { Route } from 'react-router-dom';

const ExecutiveDashboard = React.lazy(() => import('./pages/ExecutiveDashboard.jsx'));
const TodayDashboard = React.lazy(() => import('./pages/TodayDashboard.jsx'));
const BusinessDashboard = React.lazy(() => import('./pages/BusinessDashboard.js'));

export function getDashboardRoutes() {
  return (
    <>
      <Route path="/dashboard" element={<ExecutiveDashboard />} />
      <Route path="/dashboard/business" element={<ExecutiveDashboard />} />
      <Route path="/dashboard/today" element={<TodayDashboard />} />
      <Route path="/dashboard/overview" element={<BusinessDashboard />} />
    </>
  );
}
