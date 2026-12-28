import { api } from '../lib/api';

/**
 * HeyLane Super Admin Service Layer
 * Directly connected to real NestJS backend endpoints and live PostgreSQL database.
 * ZERO mock data or dummy fixtures.
 */

export const adminService = {
  getCategoryBanners(category) { return api.get(`/admin/category-banners/${category}`); },
  saveCategoryBanners(category, slides) { return api.put(`/admin/category-banners/${category}`, { slides }); },
  uploadCategoryBanner(image) { return api.post('/admin/category-banners/images', { image }); },
  getStaff(params = {}) { return api.get('/admin/staff', { params }); },
  getStaffOptions(params = {}) { return api.get('/admin/staff/options', { params }); },
  getStaffMember(id) { return api.get(`/admin/staff/${id}`); },
  createStaff(payload) { return api.post('/admin/staff', payload); },
  updateStaff(id, payload) { return api.patch(`/admin/staff/${id}`, payload); },
  deleteStaff(id, reason) { return api.delete(`/admin/staff/${id}`, { data: { reason } }); },
  getSoftwarePayments(params = {}) { return api.get('/admin/software-payments', { params }); },
  getSoftwarePayment(id) { return api.get(`/admin/software-payments/${id}`); },
  syncSoftwarePayment(id) { return api.post(`/admin/software-payments/${id}/sync`); },
  getSoftwarePaymentOptions(search = '') { return api.get('/admin/software-payments/options', { params: { search } }); },
  recordSoftwarePayment(payload) { return api.post('/admin/software-payments/manual', payload); },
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

  async getBusinessDetail(idOrCode) {
    return api.get(`/admin/businesses/${encodeURIComponent(idOrCode)}`);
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

  async updateSubscriptionPlan(id, payload) {
    return api.patch(`/admin/plans/${id}`, payload);
  },

  async deleteSubscriptionPlan(id, permanent = false) {
    return api.delete(permanent ? `/admin/plans/${id}?permanent=true` : `/admin/plans/${id}`);
  },

  // ─── 5b. Platform Billing, Invoices & Landing Pricing Studio ──────────
  async getPlatformBillingConfig() {
    return api.get('/admin/platform-billing/config');
  },

  async updatePlatformBillingConfig(payload) {
    return api.patch('/admin/platform-billing/config', payload);
  },

  async getPlatformInvoicePreviewHtml(mode = 'gst_registered') {
    return api.get('/admin/platform-billing/preview-html', {
      params: { mode },
      responseType: 'text',
    });
  },

  async getPlatformInvoices(params = {}) {
    return api.get('/admin/platform-billing/invoices', { params });
  },

  async issuePlatformInvoice(payload) {
    return api.post('/admin/platform-billing/invoices', payload);
  },

  async updatePlatformInvoice(id, payload) {
    return api.patch(`/admin/platform-billing/invoices/${id}`, payload);
  },

  async getPlatformInvoiceHtml(id, print = false) {
    return api.get(`/admin/platform-billing/invoices/${id}/html`, {
      params: print ? { print: '1' } : {},
      responseType: 'text',
    });
  },

  async emailPlatformInvoice(id, email) {
    return api.post(`/admin/platform-billing/invoices/${id}/email`, email ? { email } : {});
  },

  // ─── 6. Financial Transactions & Ledger (Real Database) ───────────────
  async getTransactions({ page = 1, limit = 10, search = '', status = '' } = {}) {
    return api.get('/admin/transactions', {
      params: { page, limit, search, status },
    });
  },

  // ─── 7. Loyalty & Rewards Catalog (Real Database) ─────────────────────
  async getLoyaltyCatalog() {
    return api.get('/admin/coupons');
  },

  async createReward(payload) { return api.post('/admin/coupons', payload); },
  async deleteReward(code) { return api.delete(`/admin/coupons/${encodeURIComponent(code)}`); },

  // ─── 8. Push Notifications & Delivery Logs ────────────────────────────
  async getNotificationHistory({ page = 1, limit = 20 } = {}) {
    return api.get('/admin/notifications', { params: { page, limit } });
  },

  async sendNotification({ targetType, targetValue, title, body, notificationType, image }) {
    return api.post('/admin/notifications', { targetType, targetValue, title, body, notificationType, ...(image ? { image } : {}) });
  },

  async getBusinessList() {
    return api.get('/admin/businesses', { params: { limit: 200 } });
  },

  // ─── 9. Immutable Audit Trail (Real Database) ─────────────────────────
  async getAuditLogs({ page = 1, limit = 15, action = '', businessId = '' } = {}) {
    return api.get('/admin/audit-logs', {
      params: {
        page,
        limit,
        ...(action ? { action } : {}),
        ...(businessId ? { businessId } : {}),
      },
    });
  },

  async getBusinessAuditLogs(businessCode, { page = 1, limit = 15, action = '' } = {}) {
    return api.get(`/admin/businesses/${encodeURIComponent(businessCode)}/audit-logs`, {
      params: {
        page,
        limit,
        ...(action ? { action } : {}),
      },
    });
  },

  // ─── 10. System Settings & Telemetry (Real Configuration) ────────────
  async getSystemSettings() {
    return api.get('/admin/settings');
  },

  async updateSystemSettings(settings) { return api.put('/admin/settings', settings); },
  async getControlOverview() { return api.get('/admin/control/overview'); },
  async getAccess(search = '') { return api.get('/admin/control/access', { params: { search } }); },
  async updateAccess(id, payload) { return api.patch(`/admin/control/access/${id}`, payload); },
  async getAgents() { return api.get('/admin/control/agents'); },
  async createAgent(payload) { return api.post('/admin/control/agents', payload); },
  async revokeAgent(id, reason) { return api.post(`/admin/control/agents/${id}/revoke`, { reason }); },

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

  // ─── 12. Mobile User Activity & Cart/Checkout Funnel ──────────────────
  async getMobileUsageActivity({ page = 1, limit = 20, customer = '', businessId = '', from = '', to = '' } = {}) {
    return api.get('/admin/activity/mobile-usage', {
      params: {
        page,
        limit,
        ...(customer ? { customer } : {}),
        ...(businessId ? { businessId } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      },
    });
  },

  async getCartCheckoutActivity({ page = 1, limit = 20, customer = '', businessId = '', itemType = '', status = '', from = '', to = '' } = {}) {
    return api.get('/admin/activity/cart-checkout', {
      params: {
        page,
        limit,
        ...(customer ? { customer } : {}),
        ...(businessId ? { businessId } : {}),
        ...(itemType ? { itemType } : {}),
        ...(status ? { status } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      },
    });
  },

  async getCartCheckoutDetail(id) {
    return api.get(`/admin/activity/cart-checkout/${encodeURIComponent(id)}`);
  },

  // ─── 13. System Health & Telemetry ────────────────────────────────────
  getSystemHealthOverview(params = {}) { return api.get('/admin/system-health/overview', { params }); },
  getSystemHealthInfra(params = {}) { return api.get('/admin/system-health/infrastructure', { params }); },
  getSystemHealthApis(params = {}) { return api.get('/admin/system-health/apis', { params }); },
  getSystemHealthDatabase(params = {}) { return api.get('/admin/system-health/database', { params }); },
  getSystemHealthBackups(params = {}) { return api.get('/admin/system-health/backups', { params }); },
  getSystemHealthSecurity(params = {}) { return api.get('/admin/system-health/security', { params }); },
  getSystemHealthIncidents(params = {}) { return api.get('/admin/system-health/incidents', { params }); },
  collectSystemHealth() { return api.post('/admin/system-health/collect'); },
  runSystemHealthProbes() { return api.post('/admin/system-health/probes/run'); },
  runSystemBackup(environment) { return api.post('/admin/system-health/backups/run', null, { params: { environment } }); },
  runSystemRestoreDrill(environment) { return api.post('/admin/system-health/restore-drill', null, { params: { environment } }); },
  updateSystemIncident(id, payload) { return api.patch(`/admin/system-health/incidents/${id}`, payload); },
};
