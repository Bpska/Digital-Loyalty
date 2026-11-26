import { api } from '../lib/api';

/**
 * HeyLane Super Admin Service Layer
 * Directly connected to real NestJS backend endpoints and live PostgreSQL database.
 * ZERO mock data or dummy fixtures.
 */

export const adminService = {
  // ─── 1. Dashboard Metrics (Real Database) ──────────────────────────────
  async getDashboardStats() {
    return api.get('/admin/stats');
  },

  // ─── 2. Analytics & Reporting (Real Database) ──────────────────────────
  async getAnalytics(timeframe = '30d') {
    return api.get('/admin/analytics', { params: { timeframe } });
  },

  // ─── 3. Business Management (Real Database) ───────────────────────────
  async getBusinesses({ page = 1, limit = 10, search = '', status = '' } = {}) {
    return api.get('/admin/businesses', {
      params: { page, limit, search, status },
    });
  },

  async updateBusinessStatus(id, status, reason = '') {
    return api.patch(`/admin/businesses/${id}/status`, { status, reason });
  },

  async createBusiness(payload) {
    return api.post('/admin/businesses', payload);
  },

  // ─── 4. User Directory & RBAC (Real Database) ─────────────────────────
  async getUsers({ page = 1, limit = 10, search = '', role = '' } = {}) {
    return api.get('/admin/users', {
      params: { page, limit, search, role },
    });
  },

  async updateUserStatus(id, newStatus, reason = '') {
    const isActive = newStatus === 'ACTIVE';
    return api.patch(`/admin/users/${id}/status`, { isActive, reason });
  },

  // ─── 5. Subscriptions & Billing Plans (Real Database) ─────────────────
  async getSubscriptionPlans() {
    return api.get('/admin/subscriptions/plans');
  },

  async getBusinessSubscriptions() {
    return api.get('/admin/subscriptions');
  },

  async createSubscriptionPlan(payload) {
    return api.post('/admin/subscriptions/plans', payload);
  },

  // ─── 6. Financial Transactions & Ledger (Real Database) ───────────────
  async getTransactions({ page = 1, limit = 10, search = '', status = '' } = {}) {
    return api.get('/admin/transactions', {
      params: { page, limit, search, status },
    });
  },

  async refundTransaction(id, reason = '') {
    return api.patch(`/admin/transactions/${id}/refund`, { reason });
  },

  // ─── 7. Loyalty & Rewards Catalog (Real Database) ─────────────────────
  async getLoyaltyCatalog() {
    throw new Error('Loyalty rewards administration is not available in the API.');
  },

  async createReward() {
    throw new Error('Loyalty rewards administration is not available in the API.');
  },

  // ─── 8. Push Notifications & Delivery Logs ────────────────────────────
  async getNotificationLogs() {
    throw new Error('Broadcast delivery logs are not available in the API.');
  },

  async sendBroadcastNotification() {
    throw new Error('Broadcast notifications are not available in the API.');
  },

  // ─── 9. Immutable Audit Trail (Real Database) ─────────────────────────
  async getAuditLogs({ page = 1, limit = 15, action = '' } = {}) {
    return api.get('/admin/audit-logs', {
      params: { page, limit, action },
    });
  },

  // ─── 10. System Settings & Telemetry (Real Configuration) ────────────
  async getSystemSettings() {
    throw new Error('System settings management is not available in the API.');
  },

  async updateSystemSettings() {
    throw new Error('System settings management is not available in the API.');
  },

  // ─── 11. Switch Comparison Moderation ────────────────────────────────
  async getPendingSwitchItems() {
    return api.get('/super-admin/switch/pending');
  },

  async approveSwitchItem(id) {
    return api.post(`/super-admin/switch/${id}/approve`);
  },

  async rejectSwitchItem(id, reason) {
    return api.post(`/super-admin/switch/${id}/reject`, { reason });
  },

  async toggleBusinessSwitchAutoApprove(businessId, enabled) {
    return api.put(`/super-admin/businesses/${businessId}/switch-auto-approve`, { enabled });
  },
};
