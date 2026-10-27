/**
 * Dashboard Module — API Client
 * Self-contained API layer for dashboard-specific endpoints.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const dashboardApi = {
  // Executive dashboard data
  getDashboardSummary: () => safeApiCall(() => apiClient.get('/business/reports/sales-register'), null),

  // Branch comparison for multi-location overview
  getBranches: () => safeApiCall(() => apiClient.get('/branches'), []),

  // Daily sales summary snapshot
  getDailySalesSummary: async () => {
    return safeApiCall(async () => {
      const res = await apiClient.get('/business/sales');
      const list = Array.isArray(res) ? res : (res?.data || []);
      const grossSales = list.reduce((sum, item) => sum + Number(item.grandTotal || item.total || 0), 0);
      return { grossSales, count: list.length, items: list };
    }, { grossSales: 0, count: 0, items: [] });
  },

  // Restaurant floor plan snapshot for dashboard
  getRestaurantFloorPlan: () => safeApiCall(() => apiClient.get('/restaurant/tables'), []),

  // Hotel overview snapshot for dashboard
  getHotelProperties: () => safeApiCall(() => apiClient.get('/hotel/properties'), []),
  getHotelOperationsDashboard: (propertyId) => safeApiCall(() => apiClient.get(`/hotel/properties/${propertyId}/operations/dashboard`), null),

  // Loyalty snapshot for dashboard
  getLoyaltyRewards: () => safeApiCall(() => apiClient.get('/loyalty/rewards'), []),
  getLoyaltyCoupons: () => safeApiCall(() => apiClient.get('/loyalty/coupons'), []),

  // Current tenancy/business info
  getCurrentBusiness: () => safeApiCall(() => apiClient.get('/tenancy/current'), null),

  // Business modules configuration
  getModules: () => safeApiCall(() => apiClient.get('/tenancy/modules'), null),
};
