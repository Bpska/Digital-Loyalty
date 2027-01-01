/**
 * Inventory & Supply Chain Module — API Client
 * Self-contained API layer for inventory, stock, and supplier endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

const categoryDetails = c => ({ code: c.code, icon: c.icon, image: c.image, description: c.description, displayOrder: c.displayOrder, availableChannels: c.availableChannels });

const menuDetails = item => ({
  ...(item.nutrition !== undefined ? { nutrition: item.nutrition } : {}),
  ...(item.foodPreference ? { foodPreference: item.foodPreference } : {}),
  description: item.description || '', image: item.image || '', gallery: item.gallery || [], ...(item.isHighlight !== undefined ? { isHighlight: item.isHighlight } : {}), itemType: item.itemType || '',
  servingSize: item.servingSize || '', ingredients: item.ingredients || [], customizations: item.customizations || [],
  availableChannels: item.availableChannels || ['Dine-in'], sellingPrice: String(item.sellingPrice),
  isAvailable: item.status !== 'Unavailable',
  available: item.status !== 'Unavailable',
  status: item.status || 'Available',
  ...(item.discountedPrice ? { discountedPrice: String(item.discountedPrice) } : {}),
});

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
      sellingPrice: String(item.discountedPrice || item.sellingPrice),
      kitchenStationId: item.kitchenStationId || undefined,
      isActive: item.status !== 'Unavailable',
      tracksStock: false,
      menuDetails: menuDetails(item),
      isVeg: item.foodPreference === 'Vegetarian' || item.foodPreference === 'Vegan',
    });
    return res?.data ?? res;
  },
  updateItem: async (id, item) => {
    const res = await apiClient.put(`/business/catalogue/items/${id}`, {
      name: item.name,
      categoryId: item.categoryId || undefined,
      sellingPrice: String(item.discountedPrice || item.sellingPrice),
      isVeg: item.foodPreference === 'Vegetarian' || item.foodPreference === 'Vegan',
      kitchenStationId: item.kitchenStationId || undefined,
      menuDetails: menuDetails(item),
      isActive: item.status !== 'Unavailable',
    });
    return res?.data ?? res;
  },
  setMenuHighlight: (itemId, highlight) => apiClient.put(`/business/catalogue/items/${itemId}/menu-highlight`, { highlight }),
  deleteItem: async (itemId) => {
    return apiClient.delete(`/business/catalogue/items/${itemId}`);
  },
  duplicateItem: async (itemId) => {
    const res = await apiClient.post(`/business/catalogue/items/${itemId}/duplicate`);
    return res?.data ?? res;
  },
  updateProductSwitch: async (productId, payload) => {
    const res = await apiClient.put(`/admin/products/${productId}/switch`, payload);
    return res?.data ?? res;
  },
  bulkSwitchTemplate: async (payload) => {
    const res = await apiClient.post('/admin/products/bulk-switch-template', payload);
    return res?.data ?? res;
  },
  // ── Categories ────────────────────────────────────────────────────
  getCategories: async (params = {}) => {
    const res = await apiClient.get('/business/catalogue/categories', { params });
    return (res?.data ?? res).map(c => ({ ...c, ...(c.details || {}) }));
  },
  createCategory: async (payload) => {
    const res = await apiClient.post('/business/catalogue/categories', {
      name: payload.name,
      parentId: payload.parentId || undefined,
      isActive: payload.isActive,
      details: categoryDetails(payload),
    });
    return res?.data ?? res;
  },
  updateCategory: async (id, payload) => {
    const res = await apiClient.put(`/business/catalogue/categories/${id}`, {
      name: payload.name,
      parentId: payload.parentId || null,
      isActive: payload.isActive,
      details: categoryDetails(payload),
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
  getSetup: async () => {
    const response = await apiClient.get('/business/catalogue/setup');
    return response.data ?? response;
  },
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

