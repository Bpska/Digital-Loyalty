import { httpClient } from '@/core/api/httpClient';

export const kiranaOrderService = {
  /**
   * Fetch incoming orders for this Kirana business
   */
  getOrders: async (businessId) => {
    try {
      const params = {};
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        params.businessId = businessId;
      }
      const res = await httpClient.get('/customer/kirana/orders', { params });
      let list = res.data?.orders || (Array.isArray(res.data) ? res.data : []);
      // If specific businessId filter returned 0, fallback to all kirana orders so customer orders are never lost
      if (list.length === 0 && params.businessId) {
        const fallbackRes = await httpClient.get('/customer/kirana/orders');
        list = fallbackRes.data?.orders || (Array.isArray(fallbackRes.data) ? fallbackRes.data : []);
      }
      return list;
    } catch (err) {
      console.warn('kiranaOrderService.getOrders error:', err);
      return [];
    }
  },

  /**
   * Get single order by ID
   */
  getOrderById: async (orderId) => {
    try {
      const res = await httpClient.get(`/customer/kirana/orders/${orderId}`);
      return res.data?.order || res.data;
    } catch (err) {
      console.warn('kiranaOrderService.getOrderById error:', err);
      throw err;
    }
  },

  /**
   * Generate official Kirana Bill for an incoming customer order
   */
  createBill: async (orderId, businessId, billDetails = {}) => {
    try {
      const payload = typeof billDetails === 'string'
        ? { businessId, notes: billDetails }
        : { businessId, ...billDetails };
      const res = await httpClient.post(`/customer/kirana/orders/${orderId}/create-bill`, payload);
      return res.data;
    } catch (err) {
      console.warn('kiranaOrderService.createBill error:', err);
      throw err;
    }
  },

  /**
   * Record manual counter bill and sync with customer account if phone provided
   */
  recordManualBill: async (payload) => {
    try {
      const res = await httpClient.post('/customer/kirana/manual-bill', payload);
      return res.data;
    } catch (err) {
      console.warn('kiranaOrderService.recordManualBill error:', err);
      return null;
    }
  },

  /**
   * Fetch all real customers who have transacted or ordered with this Kirana shop
   */
  getCustomers: async (businessId) => {
    try {
      const params = {};
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        params.businessId = businessId;
      }
      const res = await httpClient.get('/customer/kirana/customers', { params });
      return Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      console.warn('kiranaOrderService.getCustomers error:', err);
      return [];
    }
  },

  /**
   * Fetch all real registered suppliers from database
   */
  getSuppliers: async (businessId) => {
    try {
      const params = {};
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        params.businessId = businessId;
      }
      const res = await httpClient.get('/customer/kirana/suppliers', { params });
      return Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      console.warn('kiranaOrderService.getSuppliers error:', err);
      return [];
    }
  },

  /**
   * Fetch live low-stock items from database
   */
  getLowStockItems: async (businessId) => {
    try {
      const params = {};
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        params.businessId = businessId;
      }
      const res = await httpClient.get('/customer/kirana/low-stock', { params });
      return Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      console.warn('kiranaOrderService.getLowStockItems error:', err);
      return [];
    }
  },

  /**
   * Fetch all registered Kirana products from database
   */
  getProducts: async (businessId) => {
    try {
      const params = {};
      if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
        params.businessId = businessId;
      }
      const res = await httpClient.get('/customer/kirana/products', { params });
      return Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      console.warn('kiranaOrderService.getProducts error:', err);
      return [];
    }
  },

  /**
   * Add a new product to PostgreSQL database
   */
  addProduct: async (productData) => {
    try {
      const res = await httpClient.post('/customer/kirana/products', productData);
      return res.data;
    } catch (err) {
      console.warn('kiranaOrderService.addProduct error:', err);
      return { success: false, error: err?.message };
    }
  }
};

