import { apiClient, safeApiCall } from '@/shared/api/client';

export const EMPTY_CHAT_DATA = {
  threads: [],
  statuses: [],
  campaigns: [],
  contacts: [],
};

export const chatApi = {
  getOverview: (businessId) =>
    safeApiCall(
      () => apiClient.get('/customer/chat', { params: businessId ? { businessId } : {} }),
      EMPTY_CHAT_DATA,
    ),
  createThread: (payload) => apiClient.post('/customer/chat/threads', payload),
  sendMessage: (threadId, payload) =>
    apiClient.post(`/customer/chat/threads/${encodeURIComponent(threadId)}/messages`, payload),
  markSeen: (threadId, payload) =>
    apiClient.post(`/customer/chat/threads/${encodeURIComponent(threadId)}/seen`, payload),
  createStatus: (payload) => apiClient.post('/customer/chat/statuses', payload),
  deleteStatus: (id, businessId) =>
    apiClient.delete(`/customer/chat/statuses/${encodeURIComponent(id)}`, {
      params: businessId ? { businessId } : {},
    }),
  runCampaign: (payload) => apiClient.post('/customer/chat/campaigns', payload),
};
