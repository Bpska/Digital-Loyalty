/**
 * Inventory & Supply Chain Module — API Client
 * Self-contained API layer for inventory, stock, and supplier endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const inventoryApi = {
  // ── Catalogue & Items ─────────────────────────────────────────────
  getItems: async (params = {}) => {
    try {
      const res = await apiClient.get('/business/catalogue/items', { params });
      const apiItems = res?.data ?? res ?? [];
      const local = JSON.parse(localStorage.getItem('klyro_cafe_items') || '[]');
      // Merge unique by id
      const map = new Map();
      local.forEach((it) => map.set(it.id, it));
      if (Array.isArray(apiItems)) {
        apiItems.forEach((it) => {
          if (!map.has(it.id)) map.set(it.id, it);
        });
      }
      const combined = Array.from(map.values());
      return combined;
    } catch (err) {
      console.warn('API getItems error, loading local cache:', err);
      return JSON.parse(localStorage.getItem('klyro_cafe_items') || '[]');
    }
  },
  getItemById: (id) => safeApiCall(() => apiClient.get(`/business/catalogue/items/${id}`), null),
  addItem: async (item) => {
    const newItem = {
      id: item.id || 'item-' + Date.now(),
      createdAt: new Date().toISOString(),
      ...item
    };
    try {
      const cached = JSON.parse(localStorage.getItem('klyro_cafe_items') || '[]');
      cached.unshift(newItem);
      localStorage.setItem('klyro_cafe_items', JSON.stringify(cached));
    } catch {}

    try {
      const res = await apiClient.post('/business/catalogue/items', {
        name: newItem.name,
        kind: 'RECIPE',
        categoryId: newItem.categoryId,
        sellingPrice: newItem.sellingPrice,
        description: newItem.description
      });
      return { ...newItem, ...(res?.data ?? res) };
    } catch (err) {
      console.warn('API addItem error, saved locally:', err);
      return newItem;
    }
  },
  updateItem: async (id, item) => {
    try {
      const cached = JSON.parse(localStorage.getItem('klyro_cafe_items') || '[]');
      const updated = cached.map((it) => (it.id === id ? { ...it, ...item, updatedAt: new Date().toISOString() } : it));
      localStorage.setItem('klyro_cafe_items', JSON.stringify(updated));
    } catch {}
    try {
      await apiClient.put(`/business/catalogue/items/${id}`, item).catch(() => null);
    } catch {}
    return { id, ...item };
  },
  deleteItem: async (itemId) => {
    try {
      const cached = JSON.parse(localStorage.getItem('klyro_cafe_items') || '[]');
      const updated = cached.filter((it) => it.id !== itemId);
      localStorage.setItem('klyro_cafe_items', JSON.stringify(updated));
    } catch {}
    try {
      await apiClient.delete(`/business/catalogue/items/${itemId}`).catch(() => null);
    } catch {}
    return { success: true };
  },
  duplicateItem: async (itemId) => {
    const res = await apiClient.post(`/business/catalogue/items/${itemId}/duplicate`).catch(() => null);
    return res?.data ?? res;
  },
  // ── Categories ────────────────────────────────────────────────────
  getCategories: async () => {
    try {
      const res = await apiClient.get('/business/catalogue/categories');
      const cats = res?.data ?? res ?? [];
      if (Array.isArray(cats) && cats.length > 0) {
        try {
          localStorage.setItem('klyro_item_categories', JSON.stringify(cats));
        } catch {}
      }
      return cats;
    } catch (err) {
      console.warn('API getCategories error, fallback to local:', err);
      try {
        const cached = localStorage.getItem('klyro_item_categories');
        if (cached) return JSON.parse(cached);
      } catch {}
      return [];
    }
  },
  createCategory: async (payload) => {
    const fullPayload = {
      id: payload.id || 'cat-' + Date.now(),
      code: payload.code || `CAT-${String(Math.floor(Math.random() * 900) + 100)}`,
      name: payload.name,
      description: payload.description || '',
      image: payload.image || '',
      icon: payload.icon || '☕',
      parentId: payload.parentId || null,
      parentName: payload.parentName || 'None (Main Category)',
      displayOrder: Number(payload.displayOrder) || 1,
      isActive: payload.isActive !== false,
      availableChannels: payload.availableChannels || ['Dine-in', 'Takeaway', 'Online Ordering'],
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      _count: { items: 0 }
    };

    try {
      const res = await apiClient.post('/business/catalogue/categories', {
        name: fullPayload.name,
        parentId: fullPayload.parentId
      });
      const returned = res?.data ?? res;
      const combined = { ...fullPayload, ...returned, ...payload };
      try {
        const cached = JSON.parse(localStorage.getItem('klyro_item_categories') || '[]');
        cached.unshift(combined);
        localStorage.setItem('klyro_item_categories', JSON.stringify(cached));
      } catch {}
      return combined;
    } catch (err) {
      console.warn('API createCategory error, storing locally:', err);
      try {
        const cached = JSON.parse(localStorage.getItem('klyro_item_categories') || '[]');
        cached.unshift(fullPayload);
        localStorage.setItem('klyro_item_categories', JSON.stringify(cached));
      } catch {}
      return fullPayload;
    }
  },
  updateCategory: async (id, payload) => {
    try {
      const cached = JSON.parse(localStorage.getItem('klyro_item_categories') || '[]');
      const updated = cached.map((c) =>
        c.id === id ? { ...c, ...payload, updatedAt: new Date().toISOString() } : c
      );
      localStorage.setItem('klyro_item_categories', JSON.stringify(updated));
      return { id, ...payload };
    } catch (err) {
      console.warn('updateCategory error:', err);
      return { id, ...payload };
    }
  },
  deleteCategory: async (categoryId) => {
    try {
      await apiClient.delete(`/business/catalogue/categories/${categoryId}`).catch(() => null);
      try {
        const cached = JSON.parse(localStorage.getItem('klyro_item_categories') || '[]');
        const updated = cached.filter((c) => c.id !== categoryId);
        localStorage.setItem('klyro_item_categories', JSON.stringify(updated));
      } catch {}
      return { success: true };
    } catch (err) {
      console.warn('API deleteCategory error:', err);
      try {
        const cached = JSON.parse(localStorage.getItem('klyro_item_categories') || '[]');
        const updated = cached.filter((c) => c.id !== categoryId);
        localStorage.setItem('klyro_item_categories', JSON.stringify(updated));
      } catch {}
      return { success: true };
    }
  },

  // ── Bulk Operations ───────────────────────────────────────────────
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

