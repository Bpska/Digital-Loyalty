/**
 * POS & Billing Module — API Client
 * Self-contained API layer for point-of-sale and billing endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const posApi = {
  // ── Sales & Invoices ──────────────────────────────────────────────
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
  getInvoiceById: (id) => safeApiCall(() => apiClient.get(`/business/sales/${id}`), null),
  createInvoice: (invoiceData, idempotencyKey) =>
    apiClient.post('/business/sales', invoiceData, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  finalizeInvoice: (payload, idempotencyKey) =>
    apiClient.post('/business/sales/finalize', payload, idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined),
  reconcileInvoice: (idempotencyKey) =>
    apiClient.get(`/business/sales/reconcile/${idempotencyKey}`),
  getDailySalesSummary: async () => {
    const sales = await safeApiCall(() => apiClient.get('/business/sales'), []);
    const list = Array.isArray(sales) ? sales : (sales?.data || []);
    const grossSales = list.reduce((sum, item) => sum + Number(item.grandTotal || item.total || 0), 0);
    return { grossSales, count: list.length, items: list };
  },
  syncOfflineBills: (bills) => apiClient.post('/business/phase7/offline-sync', { bills }),

  // ── Catalogue items for POS search ────────────────────────────────
  getItems: (params) => safeApiCall(() => apiClient.get('/business/catalogue/items', { params }), []),
  getCatalogueItems: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/items', { params });
    return res?.data ?? res ?? [];
  },
  getCatalogueSetup: async () => {
    const res = await apiClient.get('/business/catalogue/setup');
    return res?.data ?? res ?? {};
  },

  // ── Tenancy & Tax Profile ─────────────────────────────────────────
  getCurrentTenancy: () => safeApiCall(() => apiClient.get('/tenancy/current'), null),
};
