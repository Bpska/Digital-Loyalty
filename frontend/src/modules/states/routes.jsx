import React from 'react';
import { Route } from 'react-router-dom';

const ItemsEmptyStatePage = React.lazy(() => import('./pages/ItemsEmptyStatePage.jsx'));
const LoadingSkeletonErrorPage = React.lazy(() => import('./pages/LoadingSkeletonErrorPage.jsx'));
const PermissionDeniedPage = React.lazy(() => import('./pages/PermissionDeniedPage.jsx'));

export function getStatesRoutes() {
  return (
    <>
      <Route path="/states/empty-state" element={<ItemsEmptyStatePage />} />
      <Route path="/states/permission-denied" element={<PermissionDeniedPage />} />
      <Route path="/states/loading-error" element={<LoadingSkeletonErrorPage />} />
    </>
  );
}
