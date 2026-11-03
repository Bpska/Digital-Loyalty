import { apiClient } from '@/core/api/httpClient';

const unwrap = (res) => res?.data ?? res;

export const setupApi = {
  getStatus: async () => unwrap(await apiClient.get('/business/setup')),
  ensureDefaults: async () => unwrap(await apiClient.post('/business/setup/defaults')),
  complete: async (payload) => unwrap(await apiClient.post('/business/setup', payload)),
};
