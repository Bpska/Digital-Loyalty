/**
 * Auth & Onboarding Module — API Client
 * Self-contained API layer for authentication and business registration.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient } from '@/shared/api/client';
import { createSecureId } from '@/shared/utils/secureId';

const getClientDeviceId = () => {
  if (typeof window === 'undefined') return 'web-client';
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = createSecureId();
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

export const authApi = {
  // ── Authentication ────────────────────────────────────────────────
  login: (credentials) =>
    apiClient.post('/auth/login', {
      platform: 'WEB',
      deviceId: getClientDeviceId(),
      ...credentials,
    }),

  registerCustomer: (data) =>
    apiClient.post('/auth/register/customer', {
      platform: 'WEB',
      deviceId: getClientDeviceId(),
      ...data,
    }),

  registerBusiness: (data) =>
    apiClient.post('/auth/register/business', {
      platform: 'WEB',
      deviceId: getClientDeviceId(),
      ...data,
    }),

  refreshToken: (refreshToken) => apiClient.post('/auth/refresh', { refreshToken }),
  switchBusiness: (businessId) => apiClient.post('/auth/switch-business', { businessId }),
  getMe: () => apiClient.get('/auth/me'),

  logout: async () => {
    try {
      await apiClient.post('/auth/logout-everywhere');
    } catch (_) {
      // Local logout must still succeed when the API is unavailable.
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  },

  // ── OTP ───────────────────────────────────────────────────────────
  sendOtp: (data) => apiClient.post('/auth/otp/send', data),
  verifyOtp: (data) => apiClient.post('/auth/otp/verify', data),
};
