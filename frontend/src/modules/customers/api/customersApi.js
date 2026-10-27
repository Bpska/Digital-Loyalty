/**
 * Customers Module — API Client
 * Self-contained API layer for customer directory, profiles, and wallet endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const customersApi = {
  // ── Customer Directory & Invoices ─────────────────────────────────
  getCustomers: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),
  getInvoices: (params) => safeApiCall(() => apiClient.get('/business/sales', { params }), []),

  // ── Customer Profiles ─────────────────────────────────────────────
  getCustomerProfile: (id) => safeApiCall(() => apiClient.get(`/customer/profile/${id}`), null),

  // ── Loyalty Wallets (customer view of loyalty data) ───────────────
  getLoyaltyWallets: () => safeApiCall(() => apiClient.get('/business/phase7/loyalty/wallets'), []),
  adjustLoyalty: (payload) => safeApiCall(() => apiClient.post('/business/loyalty/adjust', payload), null),

  // ── Points & History ──────────────────────────────────────────────
  getPointsHistory: () => safeApiCall(() => apiClient.get('/customer/points-history'), []),
};
