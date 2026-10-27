import { httpClient } from '@/core/api/httpClient';

/**
 * Creators / Partner Program API Client
 */
export const creatorsApi = {
  /**
   * Registers a new creator
   */
  register: (payload) =>
    httpClient.post('/creators/register', payload),

  /**
   * Verifies registration OTP
   */
  verifyOtp: (payload) =>
    httpClient.post('/creators/verify-otp', payload),

  /**
   * Authenticates a creator
   */
  login: (credentials) =>
    httpClient.post('/creators/login', credentials),

  /**
   * Fetches creator dashboard statistics, referrals, and earnings
   */
  getDashboard: (token) => {
    const creatorToken = token || (typeof window !== 'undefined' ? localStorage.getItem('creatorToken') : null);
    return httpClient.get('/creators/dashboard', {
      headers: creatorToken ? { Authorization: `Bearer ${creatorToken}` } : {},
    });
  },

  /**
   * Requests a payout/withdrawal
   */
  requestWithdrawal: (payload, token) => {
    const creatorToken = token || (typeof window !== 'undefined' ? localStorage.getItem('creatorToken') : null);
    return httpClient.post('/creators/withdrawals', payload, {
      headers: creatorToken ? { Authorization: `Bearer ${creatorToken}` } : {},
    });
  },
};

export default creatorsApi;
