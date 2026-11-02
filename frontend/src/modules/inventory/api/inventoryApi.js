/**
 * Inventory & Supply Chain Module — API Client
 * Self-contained API layer for inventory, stock, and supplier endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const inventoryApi = {
  // ── Catalogue & Items ─────────────────────────────────────────────
  getItems: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/items', { params });
    return res?.data ?? res;
  },
  getItemById: async (id) => {
    const items = await inventoryApi.getItems();
    return items.find((item) => item.id === id) || null;
  },
  addItem: async (item) => {
    const setup = await inventoryApi.getSetup();
    const baseUnitId = item.baseUnitId || setup?.units?.find((unit) => unit.code === 'PCS')?.id;
    if (!baseUnitId) throw new Error('Set up a base unit before creating an item.');
    const res = await apiClient.post('/business/catalogue/items', {
      name: item.name,
      kind: 'RECIPE',
      baseUnitId,
      categoryId: item.categoryId || undefined,
      sellingPrice: String(item.sellingPrice),
      isVeg: item.foodPreference === 'Vegetarian' || item.foodPreference === 'Vegan',
    });
    return res?.data ?? res;
  },
  updateItem: async (id, item) => {
    const res = await apiClient.put(`/business/catalogue/items/${id}`, {
      name: item.name,
      categoryId: item.categoryId || undefined,
      sellingPrice: String(item.sellingPrice),
      isActive: item.status !== 'Unavailable',
    });
    return res?.data ?? res;
  },
  deleteItem: async (itemId) => {
    return apiClient.delete(`/business/catalogue/items/${itemId}`);
  },
  duplicateItem: async (itemId) => {
    const res = await apiClient.post(`/business/catalogue/items/${itemId}/duplicate`);
    return res?.data ?? res;
  },
  // ── Categories ────────────────────────────────────────────────────
  getCategories: async () => {
    const res = await apiClient.get('/business/catalogue/categories');
    return res?.data ?? res;
  },
  createCategory: async (payload) => {
    const res = await apiClient.post('/business/catalogue/categories', {
      name: payload.name,
      parentId: payload.parentId || undefined,
    });
    return res?.data ?? res;
  },
  updateCategory: async (id, payload) => {
    const res = await apiClient.put(`/business/catalogue/categories/${id}`, {
      name: payload.name,
      parentId: payload.parentId || null,
    });
    return res?.data ?? res;
  },
  deleteCategory: (categoryId) => apiClient.delete(`/business/catalogue/categories/${categoryId}`),

  // Bulk Operations
  bulkImportItems: async (csvContent, defaultLocationId) => {
    const res = await apiClient.post('/business/catalogue/items/bulk-import', { csvContent, defaultLocationId });
    return res?.data ?? res;
  },
  exportItemsCsv: async () => {
    const res = await apiClient.get('/business/catalogue/items/export-csv');
    return res?.data?.csv ?? res?.csv ?? res;
  },

  // ── Stock Management ──────────────────────────────────────────────
  recordAdjustment: (adjustment) => apiClient.post('/business/catalogue/stock/adjust', adjustment),
  receiveStock: (stock) => apiClient.post('/business/catalogue/stock/receive', stock),
  getBalances: (locationId) => safeApiCall(() => apiClient.get('/business/catalogue/stock/balances', { params: { locationId } }), []),

  // ── Setup & Configuration ────────────────────────────────────────
  getSetup: () => safeApiCall(() => apiClient.get('/business/catalogue/setup'), null),
  provisionRetailSetup: async (payload) => {
    const res = await apiClient.post('/business/catalogue/setup/retail', payload);
    return res?.data ?? res;
  },

  // ── Suppliers ─────────────────────────────────────────────────────
  getSuppliers: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/suppliers', { params });
    return res?.data ?? res ?? [];
  },
  createSupplier: async (payload) => {
    const res = await apiClient.post('/business/catalogue/suppliers', payload);
    return res?.data ?? res;
  },
  updateSupplier: async (id, payload) => {
    const res = await apiClient.put(`/business/catalogue/suppliers/${id}`, payload);
    return res?.data ?? res;
  },

  // ── Purchase Orders ───────────────────────────────────────────────
  getPurchaseOrders: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/purchase-orders', { params });
    return res?.data ?? res ?? [];
  },
  createPurchaseOrder: async (payload) => {
    const res = await apiClient.post('/business/catalogue/purchase-orders', payload);
    return res?.data ?? res;
  },

  // ── Goods Receipt ─────────────────────────────────────────────────
  getGoodsReceipts: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/goods-receipts', { params });
    return res?.data ?? res ?? [];
  },
  createGoodsReceipt: async (payload) => {
    const res = await apiClient.post('/business/catalogue/goods-receipts', payload);
    return res?.data ?? res;
  },
};

// Backwards-compatible alias for existing components
export const billingApi = inventoryApi;

