/**
 * Shared API Client Bridge
 * Re-exports the hardened Core HTTP Client for shared & module consumers.
 */
export {
  API_URL,
  getImageUrl,
  httpClient,
  apiClient,
  api,
  API,
  safeApiCall,
  executeWithRetry,
  cachedGet,
  clearGetCache,
  runParallelRequests,
  default,
} from '@/core/api/httpClient';
export { ApiError, safeErrorMessage } from '@/core/api/apiError';
