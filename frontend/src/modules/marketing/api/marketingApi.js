/**
 * Marketing Module — API Client
 * Self-contained API layer for campaigns, reviews, and promotions.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const marketingApi = {
  // ── Campaigns ─────────────────────────────────────────────────────
  getCampaigns: (params) => safeApiCall(() => apiClient.get('/business/marketing/campaigns', { params }), []),
  createCampaign: (data) => apiClient.post('/business/marketing/campaigns', data),
  updateCampaign: (id, data) => apiClient.patch(`/business/marketing/campaigns/${id}`, data),

  // ── Reviews & Feedback ────────────────────────────────────────────
  getReviews: (params) => safeApiCall(() => apiClient.get('/business/marketing/reviews', { params }), []),
  replyToReview: (id, reply) => apiClient.post(`/business/marketing/reviews/${id}/reply`, { reply }),

  // ── Posters & Creative ────────────────────────────────────────────
  getPosters: () => safeApiCall(() => apiClient.get('/business/marketing/posters'), []),
  createPoster: (data) => apiClient.post('/business/marketing/posters', data),
};
