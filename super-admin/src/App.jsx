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
import { LoginPage } from './app/auth/LoginPage';

// Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400 text-xs font-mono">
        Authenticating Root Session...
      </div>
    );
  }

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
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="loyalty" element={<LoyaltyRewardsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="switch-moderation" element={<SwitchModerationPage />} />
        <Route path="settings" element={<SystemSettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
