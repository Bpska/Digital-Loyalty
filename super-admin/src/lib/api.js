import axios from 'axios';

export const API_BASE_URL = import.meta.env?.VITE_API_URL || '/api/v1';
const storage = () =>
  typeof window === 'undefined' ? null : window.localStorage;
export function clearAdminSession() {
  storage()?.removeItem('heylane_superadmin_token');
  storage()?.removeItem('heylane_superadmin_refresh');
  storage()?.removeItem('heylane_superadmin_user');
  if (typeof window !== 'undefined')
    window.dispatchEvent(new Event('heylane-superadmin-session-expired'));
}
export function saveAdminTokens(tokens) {
  if (tokens?.accessToken)
    storage()?.setItem('heylane_superadmin_token', tokens.accessToken);
  if (tokens?.refreshToken)
    storage()?.setItem('heylane_superadmin_refresh', tokens.refreshToken);
}
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});
const refreshApi = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});
let refreshing;
export const authRefreshClient = refreshApi;
api.interceptors.request.use((config) => {
  const token = storage()?.getItem('heylane_superadmin_token');
  if (token && !config.skipAuth)
    config.headers.Authorization = `Bearer ${token}`;
  return config;
});
const unwrap = (response) =>
  response.data?.data !== undefined ? response.data.data : response.data;
api.interceptors.response.use(unwrap, async (error) => {
  const request = error.config;
  if (
    error.response?.status !== 401 ||
    !request ||
    request.skipAuth ||
    request.retried ||
    /\/auth\/(login|refresh)/.test(request.url || '')
  )
    throw error;
  const token = storage()?.getItem('heylane_superadmin_refresh');
  if (!token) {
    clearAdminSession();
    throw error;
  }
  try {
    if (!refreshing)
      refreshing = refreshApi
        .post('/auth/refresh', { refreshToken: token })
        .then(unwrap)
        .then((tokens) => {
          saveAdminTokens(tokens);
          return tokens.accessToken;
        })
        .finally(() => {
          refreshing = null;
        });
    const access = await refreshing;
    return await api.request({
      ...request,
      retried: true,
      headers: { ...request.headers, Authorization: `Bearer ${access}` },
    });
  } catch (refreshError) {
    if ([401, 403].includes(refreshError.response?.status)) clearAdminSession();
    throw refreshError;
  }
});
export const apiError = (error) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  error?.message ||
  'The request could not be completed.';
