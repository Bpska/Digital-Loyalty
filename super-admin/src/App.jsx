import { AccessControlPage } from './app/access-control/AccessControlPage';
import { AgentsPage } from './app/agents/AgentsPage';
import { SoftwarePaymentsPage } from './app/payments/SoftwarePaymentsPage';
import { StaffPage } from './app/staff/StaffPage';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './store/authStore';
import { AppShell } from './components/layout/AppShell';

// Pages
import { DashboardPage } from './app/dashboard/DashboardPage';
import { BusinessesPage } from './app/businesses/BusinessesPage';
import { UsersPage } from './app/users/UsersPage';
import { SubscriptionsPage } from './app/subscriptions/SubscriptionsPage';
import { TransactionsPage } from './app/transactions/TransactionsPage';
import { LoyaltyRewardsPage } from './app/loyalty/LoyaltyRewardsPage';
import { AnalyticsPage } from './app/analytics/AnalyticsPage';
import { NotificationsPage } from './app/notifications/NotificationsPage';
import { AuditLogsPage } from './app/audit-logs/AuditLogsPage';
import { SystemSettingsPage } from './app/settings/SystemSettingsPage';
import { SwitchModerationPage } from './app/switch/SwitchModerationPage';
import { CategoryBannersPage } from './app/category-banners/CategoryBannersPage';
import { BrandCampaignsPage } from './app/campaigns/BrandCampaignsPage';
import { LoginPage } from './app/auth/LoginPage';

// Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, connectionError, retry } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen session-state">
        Verifying your HeyLane session...
      </div>
    );
  }

  if (connectionError) return <div className="session-state"><h1>Reconnect to HeyLane</h1><p>{connectionError}</p><button className="master-primary-link" onClick={retry}>Retry connection</button></div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export const App = () => {
  return (
    <Routes>
      {/* Public Authentication Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Super Admin Console */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="businesses" element={<BusinessesPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="software-payments" element={<SoftwarePaymentsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="loyalty" element={<LoyaltyRewardsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="switch-moderation" element={<SwitchModerationPage />} />
        <Route path="brand-campaigns" element={<BrandCampaignsPage />} />
        <Route path="category-banners" element={<CategoryBannersPage />} />
        <Route path="access-control" element={<AccessControlPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="settings" element={<SystemSettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
