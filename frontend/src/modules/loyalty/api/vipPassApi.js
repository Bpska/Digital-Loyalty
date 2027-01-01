import { apiClient } from '@/shared/api/client';
import { createSecureId } from '@/shared/utils/secureId';

export const vipPassApi = {
  getSummary: () => apiClient.get('/business/vip-pass/summary'),
  getConfig: () => apiClient.get('/business/vip-pass/config'),
  saveConfig: (payload) => apiClient.put('/business/vip-pass/config', payload),
  listPasses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    const query = qs.toString();
    return apiClient.get(`/business/vip-pass/passes${query ? `?${query}` : ''}`);
  },
  updatePassStatus: (passId, payload) =>
    apiClient.patch(`/business/vip-pass/passes/${passId}/status`, payload),
  lookupPass: (passNumber, billAmount) =>
    apiClient.post('/business/vip-pass/lookup', {
      passNumber,
      ...(billAmount !== undefined && billAmount !== '' ? { billAmount: Number(billAmount) } : {}),
    }),
  sendVerificationOtp: (passNumber) =>
    apiClient.post('/business/vip-pass/verify/send-otp', { passNumber }),
  redeemPass: (payload, idempotencyKey) =>
    apiClient.post('/business/vip-pass/redeem', payload, {
      headers: { 'Idempotency-Key': idempotencyKey || createSecureId() },
    }),
};
