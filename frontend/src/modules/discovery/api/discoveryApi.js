import { apiClient } from '@/shared/api/client';

export const discoveryApi = {
  // Fetch registered businesses for Lane Map (all approved live branches & businesses)
  getRegisteredBusinesses: async (params = {}) => {
    const res = await apiClient.get('/customer/nearby-branches', { params });
    return res.data?.items || res.items || [];
  },

  // Update own business pin & GPS coordinates
  updateBusinessMapPin: async (branchId, pinData) => {
    return apiClient.patch(`/branches/${branchId}`, pinData);
  },
};
