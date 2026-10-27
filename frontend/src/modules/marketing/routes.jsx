import React from 'react';
import { Route } from 'react-router-dom';

const CampaignsPage = React.lazy(() => import('./pages/CampaignsPage.jsx'));
const ReviewsPage = React.lazy(() => import('./pages/ReviewsPage.jsx'));

export function getMarketingRoutes() {
  return (
    <>
      <Route path="/marketing/campaigns" element={<CampaignsPage />} />
      <Route path="/marketing/reviews" element={<ReviewsPage />} />
      <Route path="/restaurant/reviews" element={<ReviewsPage />} />
    </>
  );
}
