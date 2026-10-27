import React from 'react';
import { Route } from 'react-router-dom';

const ReportsHubPage = React.lazy(() => import('./pages/ReportsHubPage.jsx'));
const SalesReportPage = React.lazy(() => import('./pages/SalesReportPage.jsx'));
const BranchComparisonPage = React.lazy(() => import('./pages/BranchComparisonPage.jsx'));

export function getReportsRoutes() {
  return (
    <>
      <Route path="/reports" element={<ReportsHubPage />} />
      <Route path="/reports/sales" element={<SalesReportPage />} />
      <Route path="/dashboard/branches-comparison" element={<BranchComparisonPage />} />
    </>
  );
}
