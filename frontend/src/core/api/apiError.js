/**
 * Standardized API Error abstraction across all frontend network operations.
 */
export class ApiError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (or 0 for network failure)
   * @param {string} code - Machine-readable error code (e.g., 'AUTH_EXPIRED', 'NETWORK_ERROR')
   * @param {any} details - Optional backend error payload, validation errors, etc.
   */
  constructor(message, statusCode = 500, code = 'UNKNOWN_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }

  /**
   * Transforms an Axios error or raw exception into a predictable ApiError instance.
   * @param {any} error
   * @returns {ApiError}
   */
  static from(error) {
    if (error instanceof ApiError) {
      return error;
    }

    if (!error) {
      return new ApiError('An unknown error occurred', 500, 'UNKNOWN_ERROR');
    }

    // Axios response errors
    if (error.response) {
      const { status, data } = error.response;
      let message = null;

      if (typeof data?.message === 'string') {
        message = data.message;
      } else if (typeof data?.error === 'string') {
        message = data.error;
      } else if (typeof data?.error?.message === 'string') {
        message = data.error.message;
      } else if (typeof data === 'string') {
        message = data;
      } else if (error.message) {
        message = error.message;
      } else {
        message = 'Server returned an error';
      }

      const code = data?.code || data?.error?.code || data?.statusCode || `HTTP_${status}`;
      const details = data?.errors || data?.details || data?.error || data || null;
      return new ApiError(message, status, code, details);
    }

    // Network disconnection or request aborted
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return new ApiError('Request timed out. Please check your internet connection.', 408, 'TIMEOUT');
    }

    if (error.request) {
      return new ApiError(
        'Unable to reach server. Please check your network connection.',
        0,
        'NETWORK_ERROR'
      );
    }

    return new ApiError(error.message || 'Client-side processing error', 500, 'CLIENT_ERROR');
  }

  get isAuthError() {
    return this.statusCode === 401 || this.code === 'UNAUTHORIZED';
  }

  get isForbidden() {
    return this.statusCode === 403 || this.code === 'FORBIDDEN';
  }

  get isNotFound() {
    return this.statusCode === 404 || this.code === 'NOT_FOUND';
  }

  get isValidationError() {
    return this.statusCode === 422 || this.statusCode === 400;
  }
}

export function extractValidationDetails(err) {
  const candidates = [
    err?.details?.details,
    err?.details,
    err?.response?.data?.error?.details,
    err?.response?.data?.details,
    err?.error?.details,
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate) && candidate.length > 0) {
      return candidate.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim());
    }
  }
  return [];
}

export function extractFieldErrors(err, fieldKeys = []) {
  const details = extractValidationDetails(err);
  const map = {};
  for (const msg of details) {
    const firstToken = msg.split(/\s+/)[0];
    if (!fieldKeys.length || fieldKeys.includes(firstToken)) {
      map[firstToken] = map[firstToken] ? `${map[firstToken]}; ${msg}` : msg;
    }
  }
  return map;
}

export function safeErrorMessage(err, defaultMsg = 'An unexpected error occurred') {
  if (!err) return defaultMsg;
  if (typeof err === 'string') return err;
  const detailList = extractValidationDetails(err);
  if (detailList.length > 0) {
    const baseMsg =
      (typeof err.message === 'string' && err.message) ||
      (typeof err.error?.message === 'string' && err.error.message) ||
      (typeof err.response?.data?.error?.message === 'string' && err.response.data.error.message) ||
      '';
    if (!baseMsg || /validation failed/i.test(baseMsg)) {
      return detailList.join('. ');
    }
  }
  if (err.message && typeof err.message === 'string' && err.message !== '[object Object]') {
    return err.message;
  }
  if (err.error) {
    if (typeof err.error === 'string') return err.error;
    if (typeof err.error.message === 'string') return err.error.message;
  }
  if (err.response?.data) {
    const d = err.response.data;
    if (typeof d === 'string') return d;
    if (typeof d.message === 'string') return d.message;
    if (typeof d.error === 'string') return d.error;
    if (typeof d.error?.message === 'string') return d.error.message;
  }
  try {
    const str = JSON.stringify(err);
    if (str && str !== '{}') return str;
  } catch (_) {}
  return defaultMsg;
}

export default ApiError;
