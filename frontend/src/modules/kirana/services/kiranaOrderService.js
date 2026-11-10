import { httpClient } from '@/core/api/httpClient';

export const kiranaOrderService = {
  /**
   * Fetch incoming orders for this Kirana business
   */
  getOrders: async (businessId) => {
    try {
      const res = await httpClient.get('/customer/kirana/orders', {
        params: businessId ? { businessId } : {}
      });
      return res.data?.orders || res.data || [];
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
  }
};

