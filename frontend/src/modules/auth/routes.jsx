import React from 'react';
import { Route } from 'react-router-dom';

const LoginPage = React.lazy(() => import('./pages/LoginPage.jsx'));
const CreateBusinessWizard = React.lazy(() => import('./pages/CreateBusinessWizard.jsx'));
const OverviewFlowPage = React.lazy(() => import('./pages/OverviewFlowPage.jsx'));
const GettingStartedPage = React.lazy(() => import('./pages/GettingStartedPage.jsx'));
const VerifyEmailPage = React.lazy(() => import('./pages/VerifyEmailPage.jsx'));
const ForgotPasswordPage = React.lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const RegisterBusinessPage = React.lazy(() => import('./pages/RegisterBusinessPage.jsx'));
const RegisterUserPage = React.lazy(() => import('./pages/RegisterUserPage.jsx'));

export function getAuthRoutes() {
  return (
    <>
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/onboarding/create-business" element={<CreateBusinessWizard />} />
      <Route path="/onboarding/overview-flow" element={<OverviewFlowPage />} />
      <Route path="/onboarding/getting-started" element={<GettingStartedPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/register-business" element={<RegisterBusinessPage />} />
      <Route path="/register" element={<RegisterUserPage />} />
      <Route path="/auth/register" element={<RegisterUserPage />} />
    </>
  );
}
