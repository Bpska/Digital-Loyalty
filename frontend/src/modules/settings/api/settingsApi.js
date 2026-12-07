/**
 * Settings & Admin Module — API Client
 * Self-contained API layer for business settings, tenancy, staff, and audit.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const settingsApi = {
  // ── Business Modules ──────────────────────────────────────────────
  getBusinessModules: () => apiClient.get('/tenancy/modules'),
  toggleBusinessModule: (moduleKey, enabled) => apiClient.post('/tenancy/modules', { moduleKey, enabled }),

  // ── Tenancy ───────────────────────────────────────────────────────
  getCurrentTenancy: () => safeApiCall(() => apiClient.get('/tenancy/current'), null),
  getMemberships: () => safeApiCall(() => apiClient.get('/tenancy/memberships'), []),

  // ── Personal Account (owner login identity) ─────────────────────
  getMyAccount: () => safeApiCall(() => apiClient.get('/auth/me'), null),
  updateMyAccount: (data) => apiClient.patch('/auth/me', data),
  uploadOwnerPhoto: (dataUrl) => apiClient.post('/auth/me/photo', { dataUrl }),
  changePassword: (currentPassword, newPassword) =>
    apiClient.post('/auth/change-password', { currentPassword, newPassword }),
  getSessions: () => safeApiCall(() => apiClient.get('/auth/sessions'), []),
  revokeSession: (sessionId) => apiClient.delete(`/auth/sessions/${sessionId}`),
  logoutEverywhere: () => apiClient.post('/auth/logout-everywhere'),

  // ── Staff Management ──────────────────────────────────────────────
  getStaff: () => apiClient.get('/tenancy/staff'),
  inviteStaff: (data) => apiClient.post('/tenancy/staff/invite', data),
  removeStaff: (membershipId) => apiClient.delete(`/tenancy/staff/${membershipId}`),

  // ── Audit Logs ────────────────────────────────────────────────────
  getAuditLogs: (params) => safeApiCall(() => apiClient.get('/tenancy/audit-logs', { params }), []),

  // ── Notifications ─────────────────────────────────────────────────
  getNotifications: () =>
    safeApiCall(async () => {
      const res = await apiClient.get('/customer/notifications');
      const data = res?.data ?? res;
      return Array.isArray(data) ? data : (data?.items ?? []);
    }, []),
  markAsRead: (id) => apiClient.post(`/customer/notifications/${encodeURIComponent(id)}/read`),
  markAllAsRead: () => apiClient.post('/customer/notifications/read-all'),

  // ── Branches ──────────────────────────────────────────────────────
  getBranches: () => safeApiCall(() => apiClient.get('/branches'), []),
  getBranchById: (id) => safeApiCall(() => apiClient.get(`/branches/${id}`), null),
  createBranch: (data) => apiClient.post('/branches', data),
  updateBranch: (branchId, data) => apiClient.patch(`/branches/${branchId}`, data),

  // ── Command Palette Quick Search ──────────────────────────────────
  searchCatalogueItems: (params) => safeApiCall(() => apiClient.get('/business/catalogue/items', { params }), []),
  searchHotelBookings: (params) => safeApiCall(() => apiClient.get('/business/hotel/bookings', { params }), []),
  searchInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
};

export const notificationsApi = settingsApi;
