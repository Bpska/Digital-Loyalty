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

  // ── Staff Management ──────────────────────────────────────────────
  getStaff: () => apiClient.get('/tenancy/staff'),
  inviteStaff: (data) => apiClient.post('/tenancy/staff/invite', data),
  removeStaff: (membershipId) => apiClient.delete(`/tenancy/staff/${membershipId}`),

  // ── Audit Logs ────────────────────────────────────────────────────
  getAuditLogs: (params) => safeApiCall(() => apiClient.get('/tenancy/audit-logs', { params }), []),

  // ── Notifications ─────────────────────────────────────────────────
  getNotifications: () => safeApiCall(() => apiClient.get('/customer/notifications'), []),
  markAsRead: (id) => apiClient.patch(`/customer/notifications/${id}/read`),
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
