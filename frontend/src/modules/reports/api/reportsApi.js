/**
 * Reports & Analytics Module — API Client
 * Self-contained API layer for sales reports, GST, and branch analytics.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const reportsApi = {
  // ── Sales Reports ─────────────────────────────────────────────────
  getSalesRegister: (params) => safeApiCall(() => apiClient.get('/business/reports/sales-register', { params }), []),
  getGstSummary: (params) => safeApiCall(() => apiClient.get('/business/reports/gst-summary', { params }), null),
  getDailySalesReport: (date) => safeApiCall(() => apiClient.get('/business/reports/sales-register', { params: { date } }), []),
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),

  // ── Item Sales Matrix ─────────────────────────────────────────────
  getItemSalesMatrix: (params) => safeApiCall(() => apiClient.get('/business/catalogue/items', { params }), []),

  // ── Branch Comparison & Management ────────────────────────────────
  getBranches: () => safeApiCall(() => apiClient.get('/branches'), []),
  createBranch: (data) => apiClient.post('/branches', data),
  getBranchComparison: async () => {
    const res = await safeApiCall(() => apiClient.get('/branches'), []);
    return Array.isArray(res) ? res : (res?.data || []);
  },

  // ── GST Exports ───────────────────────────────────────────────────
  generateGstExport: (dto) => apiClient.post('/business/phase7/gst/exports', dto),
  listGstExports: () => safeApiCall(() => apiClient.get('/business/phase7/gst/exports'), []),

  // ── Export ────────────────────────────────────────────────────────
  exportReport: (reportType, format = 'csv') =>
    apiClient.get('/business/reports/sales-register', { params: { reportType, format }, responseType: 'blob' }),
};

// Aliases for reports pages
export const branchesApi = reportsApi;
