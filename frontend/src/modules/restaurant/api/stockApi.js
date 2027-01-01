import { httpClient } from '@/core/api/httpClient';

const base = '/business/cafe-stock';
const data = (promise) => promise.then((response) => response.data?.data ?? response.data);

export const stockApi = {
  overview: (branchId) => data(httpClient.get(base, { params: { branchId } })),
  createMaterial: (body) => data(httpClient.post(`${base}/materials`, body)),
  updateMaterial: (id, body) => data(httpClient.patch(`${base}/materials/${id}`, body)),
  addEntry: (id, body) => data(httpClient.post(`${base}/materials/${id}/entries`, body)),
  recipes: () => data(httpClient.get(`${base}/recipes`)),
  saveRecipe: (itemId, lines) => data(httpClient.put(`${base}/recipes/${itemId}`, { lines })),
  counts: (branchId) => data(httpClient.get(`${base}/counts`, { params: { branchId } })),
  vendors: () => data(httpClient.get(`${base}/vendors`)),
  vendorHistory: (id) => data(httpClient.get(`${base}/vendors/${id}`)),
  createVendor: (body) => data(httpClient.post(`${base}/vendors`, body)),
  updateVendor: (id, body) => data(httpClient.patch(`${base}/vendors/${id}`, body)),
  payVendor: (id, body) => data(httpClient.post(`${base}/vendors/${id}/payments`, body)),
  submitCount: (body) => data(httpClient.post(`${base}/counts`, body)),
};
