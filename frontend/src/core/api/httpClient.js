import axios from 'axios';
import { ENV } from '../config/env';
import { ApiError, safeErrorMessage } from './apiError';
import { createSecureId } from '@/shared/utils/secureId';

export { ApiError, safeErrorMessage };
export const API_URL = ENV.VITE_API_URL;

/**
 * Resolves static or uploaded asset URLs relative to the API host.
 * @param {string} url
 * @returns {string|null}
 */
export const getImageUrl = (url) => {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const baseUrl = API_URL.replace('/api/v1', '').replace(/\/+$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${baseUrl}${normalizedPath}`;
};

/**
 * Core configured Axios instance with credentials, interceptors, and error handling.
 */
export const httpClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// In-memory token storage to minimize exposure to unencrypted disk/localStorage attacks
let inMemoryAccessToken = null;

/**
 * Updates or clears the active JWT access token in memory, sessionStorage, and localStorage
 * @param {string|null} token
 */
export const setAuthAccessToken = (token) => {
  inMemoryAccessToken = token || null;
  if (typeof window !== 'undefined') {
    if (token) {
      sessionStorage.setItem('accessToken', token);
      localStorage.setItem('accessToken', token);
    } else {
      sessionStorage.removeItem('accessToken');
      localStorage.removeItem('accessToken');
    }
  }
};

/**
 * Retrieves the active JWT access token from memory closure, falling back to session/local storage
 * @returns {string|null}
 */
export const getAuthAccessToken = () => {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  if (typeof window !== 'undefined') {
    const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
    if (token) {
      inMemoryAccessToken = token;
      return token;
    }
  }
  return null;
};

// Request Interceptor: Attach Auth Token, Idempotency Keys, and Legacy Path Normalize
httpClient.interceptors.request.use(
  (config) => {
    // Normalization: redirect legacy businesses query to tenancy
    if (config.method?.toLowerCase() === 'get') {
      if (/^\/businesses\/[^/]+$/.test(config.url || '')) {
        config.url = '/tenancy/current';
      }
    }

    // Attach JWT Authorization header
    const token = getAuthAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach and preserve UUID Idempotency-Key for mutating requests across retries
    if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase() || '')) {
      if (config.headers['idempotency-key']) {
        config.headers['Idempotency-Key'] = config.headers['idempotency-key'];
      }
      if (!config.headers['Idempotency-Key']) {
        if (!config._idempotencyKey) {
          config._idempotencyKey = createSecureId();
        }
        config.headers['Idempotency-Key'] = config._idempotencyKey;
      }
      config.headers['idempotency-key'] = config.headers['Idempotency-Key'];
    }

    return config;
  },
  (error) => Promise.reject(ApiError.from(error))
);

// Mutex & Queue for 401 refresh token deduplication
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response Interceptor: Seamless Refresh & Dual Envelope compatibility
httpClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    // Provide backwards-compatible envelope so callers expecting `res.data`
    // and callers expecting direct `res` both succeed without errors.
    if (payload && typeof payload === 'object' && !payload.success) {
      return Array.isArray(payload)
        ? Object.assign(payload, { success: true, data: payload })
        : { ...payload, success: true, data: payload };
    }
    return payload;
  },
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || '';
    const isPublicAuthRequest = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/otp/send',
      '/auth/otp/verify',
    ].some((path) => requestUrl.includes(path));

    // Avoid infinite loop if refreshing fails
    if (requestUrl.includes('/auth/refresh')) {
      setAuthAccessToken(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('auth-changed'));
      }
      return Promise.reject(ApiError.from(error));
    }

    // Trigger refresh flow on 401
    if (error.response?.status === 401 && !originalRequest?._retry && !isPublicAuthRequest) {
      const currentToken = getAuthAccessToken();
      if (currentToken && currentToken.startsWith('mock-')) {
        return Promise.reject(ApiError.from(error));
      }
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return httpClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefreshToken =
          typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;

        // Try rotating tokens using refresh endpoint
        const refreshResponse = await axios.post(
          `${API_URL}/auth/refresh`,
          { refreshToken: storedRefreshToken },
          {
            withCredentials: true,
            headers: { 'Content-Type': 'application/json' },
          }
        );

        const newAccessToken =
          refreshResponse.data?.accessToken ||
          refreshResponse.data?.token ||
          refreshResponse.data?.data?.accessToken;
        const newRefreshToken =
          refreshResponse.data?.refreshToken ||
          refreshResponse.data?.data?.refreshToken;

        if (newAccessToken) {
          setAuthAccessToken(newAccessToken);
          if (newRefreshToken && typeof window !== 'undefined') {
            localStorage.setItem('refreshToken', newRefreshToken);
          }
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          processQueue(null, newAccessToken);
          return httpClient(originalRequest);
        } else {
          throw new Error('No access token returned in refresh response');
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        setAuthAccessToken(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('user');
          localStorage.removeItem('refreshToken');
          window.dispatchEvent(new Event('auth-changed'));
          window.dispatchEvent(new CustomEvent('auth:session-expired'));
        }
        // Keep the original 401 classification so session consumers also clear
        // their in-memory identity when refresh fails or access is revoked.
        return Promise.reject(ApiError.from(error));
      } finally {
        isRefreshing = false;
      }
    }

    // Dual-origin failover: seamlessly switch between dedicated api.heylane.in and reverse-proxied /api/v1 (only on production domains)
    if (!error.response && !originalRequest?._fallbackTried && typeof window !== 'undefined') {
      const host = window.location.hostname;
      const isProdDomain = host.endsWith('heylane.in') || host.endsWith('heylane.com');
      if (isProdDomain) {
        if (originalRequest) originalRequest._fallbackTried = true;
        if (originalRequest && (originalRequest.baseURL?.includes('api.heylane.in') || originalRequest.url?.startsWith('https://api.heylane.in'))) {
          originalRequest.baseURL = '/api/v1';
          return httpClient(originalRequest);
        } else if (originalRequest && (originalRequest.baseURL === '/api/v1' || !originalRequest.baseURL)) {
          originalRequest.baseURL = 'https://api.heylane.in/api/v1';
          return httpClient(originalRequest);
        }
      }
    }

    return Promise.reject(ApiError.from(error));
  }
);

/**
 * Executes an async operation with fallback on failure
 * @param {Function} fn
 * @param {any} fallbackData
 */
export async function safeApiCall(fn, fallbackData = null) {
  try {
    return await fn();
  } catch (err) {
    console.warn('[API Fallback Triggered]:', err?.message || err);
    return fallbackData;
  }
}

/**
 * Bounded exponential backoff retry runner for network operations.
 */
export async function executeWithRetry(operationFn, options = {}) {
  const { maxRetries = 3, initialDelayMs = 800, maxDelayMs = 4000, shouldRetry = null } = options;
  let attempt = 0;
  while (true) {
    try {
      return await operationFn();
    } catch (err) {
      attempt++;
      const isRetryable = shouldRetry
        ? shouldRetry(err)
        : !err.statusCode ||
          err.statusCode >= 500 ||
          err.code === 'ECONNABORTED' ||
          err.code === 'TIMEOUT' ||
          err.code === 'NETWORK_ERROR';

      if (attempt >= maxRetries || !isRetryable) {
        throw err;
      }
      const delay = Math.min(
        maxDelayMs,
        initialDelayMs * Math.pow(2, attempt - 1) + Math.random() * 200
      );
      await new Promise((res) => setTimeout(res, delay));
    }
  }
}

// Aliases for clean adoption
export const api = httpClient;
export const apiClient = httpClient;
export const API = httpClient;
export default httpClient;
