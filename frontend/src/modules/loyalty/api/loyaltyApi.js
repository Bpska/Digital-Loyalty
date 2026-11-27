/**
 * Loyalty & Rewards Module — API Client
 * Self-contained API layer for loyalty programs, rewards, and checkins.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const loyaltyApi = {
  // ── Loyalty Program Configuration ─────────────────────────────────
  getLoyaltyProgram: () => apiClient.get('/business/phase7/loyalty/program'),
  configureLoyaltyProgram: (dto) => apiClient.post('/business/phase7/loyalty/program', dto),
  getCouponActivity: () => apiClient.get('/business/phase7/loyalty/coupons/activity'),

  // ── Wallets & Points ──────────────────────────────────────────────
  getLoyaltyWallets: () => apiClient.get('/business/phase7/loyalty/wallets'),
  getFrequencyAnalytics: (params) => apiClient.get('/business/phase7/loyalty/analytics', { params }),
  getBranches: () => apiClient.get('/branches'),
  getCheckinQr: (branchId) => apiClient.post(`/business/phase7/loyalty/qr/${branchId}`),
  adjustLoyalty: (dto, idempotencyKey) =>
    apiClient.post('/business/phase7/loyalty/adjust', dto, {
      headers: { 'Idempotency-Key': idempotencyKey || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `adjust-${Date.now()}`) },
    }),
  redeemLoyalty: (dto, idempotencyKey) =>
    apiClient.post('/business/phase7/loyalty/redeem', dto, {
      headers: { 'Idempotency-Key': idempotencyKey || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `redeem-${Date.now()}`) },
    }),

  // ── Customer-facing loyalty ───────────────────────────────────────
  getDashboard: () => safeApiCall(() => apiClient.get('/customer/dashboard'), null),
  getProfile: () => safeApiCall(() => apiClient.get('/customer/profile'), null),
  getNearbyBranches: () => safeApiCall(() => apiClient.get('/customer/nearby-branches'), []),
  getRewards: () => safeApiCall(() => apiClient.get('/customer/rewards'), []),
  getPointsHistory: () => safeApiCall(() => apiClient.get('/customer/points-history'), []),
  getCoupons: () => safeApiCall(() => apiClient.get('/customer/coupons'), []),
  getNotifications: () => safeApiCall(() => apiClient.get('/customer/notifications'), []),

  // ── Checkins ──────────────────────────────────────────────────────
  verifyCustomerQrCheckin: (payload) => apiClient.post('/checkins', payload),
};
