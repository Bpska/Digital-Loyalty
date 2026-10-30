/**
 * Restaurant & F&B Module — API Client
 * Self-contained API layer for restaurant, kitchen, and table management.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const restaurantApi = {
  // ── Floor Plan & Tables ───────────────────────────────────────────
  getFloorPlan: () => safeApiCall(() => apiClient.get('/business/restaurant/setup'), null),

  // ── Kitchen Display System (KDS) ─────────────────────────────────
  getKitchenTickets: () => safeApiCall(() => apiClient.get('/business/restaurant/kitchen'), []),
  updateTicketStationStatus: (ticketId, status) =>
    apiClient.patch(`/business/restaurant/kitchen/${ticketId}/status`, { status }),

  // ── Orders ────────────────────────────────────────────────────────
  createTableOrder: (order) => apiClient.post('/business/restaurant/orders', order),

  // ── Modifiers & Recipes ───────────────────────────────────────────
  getModifierGroups: () => safeApiCall(() => apiClient.get('/business/restaurant/modifier-groups'), []),
  getRecipes: () => safeApiCall(() => apiClient.get('/business/restaurant/recipes'), []),
  createRecipe: (recipe) => apiClient.post('/business/restaurant/recipes', recipe),

  // ── Menu Items (restaurant calls backend API directly) ──
  getItems: (params = {}) => safeApiCall(() => apiClient.get('/business/catalogue/items', { params }), []),
  getMenuItems: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/items', { params: { ...params, type: 'menu' } });
    return res?.data ?? res ?? [];
  },

  // ── ERP Integration, Outbox & Z-Report ────────────────────────────
  getErpOutbox: (params = {}) => safeApiCall(() => apiClient.get('/business/restaurant/erp/outbox', { params }), []),
  retryErpOutbox: (id) => apiClient.post(`/business/restaurant/erp/outbox/${id}/retry`),
  getGlSummary: (params = {}) => safeApiCall(() => apiClient.get('/business/restaurant/erp/gl-summary', { params }), null),
  submitZReport: (data) => apiClient.post('/business/restaurant/erp/z-report', data),
  getUpiQr: (params) => safeApiCall(() => apiClient.get('/business/restaurant/upi-qr', { params }), null),
};
