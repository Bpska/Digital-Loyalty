import { apiClient } from '@/shared/api/client';

export const EMPTY_VIBE_DATA = {
  overallScore: 0.0,
  totalReviews: 0,
  recommendationRate: 0,
  breakdown: {
    ambience: 0.0,
    service: 0.0,
    cleanliness: 0.0,
    value: 0.0,
    musicNoise: 0.0,
  },
  popularVibeTags: [],
  reviews: [],
};

export const vibeApi = {
  getVibeOverview: async (businessId) => {
    const res = await apiClient.get('/customer/vibe', {
      params: businessId ? { businessId } : {},
    });
    return res.data || res || EMPTY_VIBE_DATA;
  },

  postReply: async (reviewId, replyText, senderName) => {
    const res = await apiClient.post(`/customer/vibe/reviews/${reviewId}/reply`, {
      reply: replyText,
      senderName,
    });
    return res.data || res;
  },

  reportReview: async (reviewId, reason) => {
    const res = await apiClient.post(`/customer/vibe/reviews/${reviewId}/report`, {
      reason,
    });
    return res.data || res;
  },

  submitNewReview: async (reviewData) => {
    const res = await apiClient.post('/customer/vibe/reviews', reviewData);
    return res.data || res;
  },
};
