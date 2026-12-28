import { AccessControlPage } from './app/access-control/AccessControlPage';
import { LeadsPage, NewLeadPage, LeadDetailPage } from './app/leads/LeadsPages';
import { AgentsPage } from './app/agents/AgentsPage';
import { SoftwarePaymentsPage } from './app/payments/SoftwarePaymentsPage';
import { PlatformBillingPage } from './app/billing/PlatformBillingPage';
import { StaffPage } from './app/staff/StaffPage';
import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAuth } from './store/authStore';
import { api, apiError } from './lib/api';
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
import { UserActivityPage } from './app/user-activity/UserActivityPage';
import { SystemHealthPage } from './app/system-health/SystemHealthPage';
import { PrivacyCompliancePage } from './app/privacy-compliance/PrivacyCompliancePage';
import { CtoPanelPage, CommonSupportPanelPage, TechSupportPanelPage, PaymentSupportPanelPage } from './app/panels/InternalPanels';
import { LoginPage } from './app/auth/LoginPage';

const FirstLoginPasswordGate = ({ onSkip }) => {
  const { user, refreshMe, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 10 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must be at least 10 characters and include a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      refreshMe();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: '#f6f8f4', fontFamily: 'Geist, system-ui, sans-serif', color: '#203b30' }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#ffffff',
          border: '1px solid #d5e1d7',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: '0 10px 30px rgba(16, 63, 49, 0.08)',
        }}
      >
        <span className="eyebrow">FIRST-TIME STAFF LOGIN</span>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#103f31', margin: '6px 0 8px' }}>
          Change your temporary password
        </h2>
        <p style={{ fontSize: '13px', color: '#5a7263', marginBottom: '18px' }}>
          Welcome, <strong>{user?.name || user?.email}</strong>. Set your personal password now, or skip for now and continue to the Master Panel.
        </p>

        <div className="space-y-3">
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#5a7263', marginBottom: '4px' }}>
              Temporary / Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '9px', border: '1px solid #d5e1d7', fontSize: '13px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#5a7263', marginBottom: '4px' }}>
              New Password
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 10 chars (letter + number)"
              style={{ width: '100%', padding: '9px 12px', borderRadius: '9px', border: '1px solid #d5e1d7', fontSize: '13px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#5a7263', marginBottom: '4px' }}>
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '9px', border: '1px solid #d5e1d7', fontSize: '13px' }}
            />
          </div>
        </div>

        {error && (
          <div style={{ color: '#be123c', fontSize: '12px', fontWeight: 600, marginTop: '12px' }}>{error}</div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
          <button
            type="button"
            onClick={logout}
            style={{ background: 'transparent', border: 0, color: '#5a7263', fontSize: '12px', fontWeight: 600 }}
          >
            Sign out
          </button>
          <button
            type="button"
            onClick={onSkip}
            disabled={saving}
            style={{ background: 'transparent', border: 0, color: '#103f31', fontSize: '12px', fontWeight: 600 }}
          >
            Skip for now
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '10px 18px',
              borderRadius: '9px',
              border: 0,
              backgroundColor: '#103f31',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {saving ? 'Updating...' : 'Update Password & Continue'}
          </button>
        </div>
      </form>
    </div>
  );
};

// Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, isAuthenticated, mustChangePassword, loading, connectionError, retry } = useAuth();
  const [skippedForUser, setSkippedForUser] = useState(null);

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

  if (mustChangePassword && skippedForUser !== user?.id) {
    return <FirstLoginPasswordGate onSkip={() => setSkippedForUser(user.id)} />;
  }

  return children;
};

const WorkspaceHome = () => {
  const { hasPermission } = useAuth();
  if (hasPermission('overview:read')) return <DashboardPage />;
  if (hasPermission('leads:read') && hasPermission('leads:overview')) return <Navigate to="/ceo/leads" replace />;
  if (hasPermission('leads:read')) return <Navigate to="/marketing/leads" replace />;
  return <div className="panel p-6">Choose an available page from the navigation. Ask your administrator if you need additional access.</div>;
};

export const App = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname}>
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
        <Route path="dashboard" element={<WorkspaceHome />} />
        <Route path="marketing/leads" element={<LeadsPage />} />
        <Route path="marketing/leads/new" element={<NewLeadPage />} />
        <Route path="marketing/leads/:id" element={<LeadDetailPage />} />
        <Route path="marketing/cold-calls" element={<LeadsPage mode="calls" />} />
        <Route path="ceo/leads" element={<LeadsPage mode="ceo" />} />
        <Route path="businesses" element={<BusinessesPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="user-activity" element={<UserActivityPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="software-payments" element={<SoftwarePaymentsPage />} />
        <Route path="platform-billing" element={<PlatformBillingPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="loyalty" element={<LoyaltyRewardsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="system-health" element={<SystemHealthPage />} />
        <Route path="privacy-compliance" element={<PrivacyCompliancePage />} />
        <Route path="panels/cto" element={<CtoPanelPage />} />
        <Route path="panels/support" element={<CommonSupportPanelPage />} />
        <Route path="panels/tech-support" element={<TechSupportPanelPage />} />
        <Route path="panels/payment-support" element={<PaymentSupportPanelPage />} />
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
    </ErrorBoundary>
  );
};

export default App;
