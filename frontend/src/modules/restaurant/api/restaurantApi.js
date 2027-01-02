/**
 * Restaurant & F&B Module — API Client
 * Self-contained API layer for restaurant, kitchen, and table management.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const restaurantApi = {
  // ── Dashboard Analytics (Live DB Aggregation) ─────────────────────
  getDashboardAnalytics: (params = {}) =>
    apiClient.get('/business/restaurant/dashboard', {
      params: typeof params === 'string' ? { branchId: params } : params,
    }),

  // ── Floor Plan & Tables ───────────────────────────────────────────
  getFloorPlan: (params = {}) => apiClient.get('/business/restaurant/setup', { params: typeof params === 'string' ? { branchId: params } : params }),
  getTables: (params = {}) => apiClient.get('/business/restaurant/tables', { params }),
  createTable: (data) => apiClient.post('/business/restaurant/tables', data),
  updateTableStatus: (tableId, status) => apiClient.patch(`/business/restaurant/tables/${tableId}/status`, { status }),
  updateTable: (tableId, data) => apiClient.patch(`/business/restaurant/tables/${tableId}`, data),
  deleteTable: (tableId) => apiClient.delete(`/business/restaurant/tables/${tableId}`),
  getTableQr: (tableId) => apiClient.get(`/business/restaurant/tables/${tableId}/qr`),

  getBusinessSetup: () => apiClient.get('/business/setup'),
  openTable: (tableId, guestCount) => apiClient.post(`/business/restaurant/tables/${tableId}/open`, { guestCount }),
  shareTable: (tableId, seated, joining) => apiClient.post(`/business/restaurant/tables/${tableId}/share`, { seated, joining }),
  closeSession: (sessionId) => apiClient.post(`/business/restaurant/sessions/${sessionId}/close`),
  transferSession: (sessionId, targetTableId) =>
    apiClient.post(`/business/restaurant/sessions/${sessionId}/transfer`, { targetTableId }),
  mergeSession: (sessionId, sourceSessionId) =>
    apiClient.post(`/business/restaurant/sessions/${sessionId}/merge`, { sourceSessionId }),
  moveTableOrder: (sourceTableId, targetTableId) =>
    apiClient.post(`/business/restaurant/tables/${sourceTableId}/move`, { targetTableId }),
  mergeTableOrders: (sourceTableId, targetTableId) =>
    apiClient.post(`/business/restaurant/tables/${sourceTableId}/merge`, { targetTableId }),
  sendKot: (documentId) => apiClient.post(`/business/restaurant/orders/${documentId}/kot`),

  // ── Kitchen Display System (KDS) ─────────────────────────────────
  getDiningAreas: (branchId) => apiClient.get('/business/restaurant/tables/areas', { params: branchId ? { branchId } : {} }),
  saveDiningAreas: (areas, branchId) => apiClient.put('/business/restaurant/tables/areas', { areas, ...(branchId ? { branchId } : {}) }),
  getKitchenTickets: (params = {}) => apiClient.get('/business/restaurant/kitchen', { params: typeof params === 'string' ? { branchId: params } : params }),
  updateTicketStationStatus: (ticketId, status) =>
    apiClient.post(`/business/restaurant/kitchen/${ticketId}/status`, { status }),

  // ── Orders & Billing ─────────────────────────────────────────────
  createTableOrder: (order) => apiClient.post('/business/restaurant/orders', order),
  loyaltyCustomer: (phone) => apiClient.get('/business/restaurant/loyalty/customer', { params: { phone } }),
  previewBill: (data, signal) => apiClient.post('/business/restaurant/bills/preview', data, { signal }),
  settleBill: (data, idempotencyKey) =>
    apiClient.post(
      '/business/restaurant/bills/settle',
      data,
      idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined,
    ),
  getMenuStock: () => apiClient.get('/business/restaurant/menu-stock'),
  setSoldOut: (itemId, soldOut) => apiClient.put(`/business/restaurant/menu-stock/${itemId}`, { soldOut }),
  refundBill: (documentId, reason) => apiClient.post(`/business/restaurant/bills/${documentId}/refund`, { reason }),
  getBills: (params = {}) => apiClient.get('/business/restaurant/bills', { params }),
  // Bills left at checkout without payment; the server drops them after a day.
  getBillDrafts: () => apiClient.get('/business/restaurant/bills/drafts'),
  saveBillDraft: (checkoutId, data) => apiClient.put(`/business/restaurant/bills/drafts/${checkoutId}`, data),
  removeBillDraft: (checkoutId) => apiClient.delete(`/business/restaurant/bills/drafts/${checkoutId}`),

  // ── Modifiers & Recipes ───────────────────────────────────────────
  getModifierGroups: () => safeApiCall(() => apiClient.get('/business/restaurant/modifier-groups'), []),
  getRecipes: () => apiClient.get('/business/restaurant/recipes'),
  createRecipe: (recipe) => apiClient.post('/business/restaurant/recipes', recipe),

  // ── Menu Items (restaurant calls backend API directly) ──
  getItems: (params = {}) => apiClient.get('/business/catalogue/items', { params }),
  getMenuItems: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/items', { params: { ...params, type: 'menu' } });
    return res?.data ?? res ?? [];
  },

  // ── ERP Integration, Outbox & Z-Report ────────────────────────────
  getErpOutbox: (params = {}) => safeApiCall(() => apiClient.get('/business/restaurant/erp/outbox', { params }), []),
  retryErpOutbox: (id) => apiClient.post(`/business/restaurant/erp/outbox/${id}/retry`),
  getGlSummary: (params = {}) => safeApiCall(() => apiClient.get('/business/restaurant/erp/gl-summary', { params }), null),
  submitZReport: (data) => apiClient.post('/business/restaurant/erp/z-report', data),
  getDeliveryApps: () => apiClient.get('/business/restaurant/delivery-apps'),
  getUpiQr: (params) => apiClient.get('/business/restaurant/upi-qr', { params }),
};
