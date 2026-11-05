import { httpClient, API_URL, getImageUrl, safeApiCall, executeWithRetry } from '@/core/api/httpClient';

export { API_URL, getImageUrl, safeApiCall, executeWithRetry };
export const api = httpClient;
export const apiClient = httpClient;
export default httpClient;


// ─────────────────────────────────────────────────────────────────────────────
// DOMAIN-SPECIFIC API CLIENTS (Connected with NestJS / Mobile API & Safe Fallback)
// ─────────────────────────────────────────────────────────────────────────────


const getClientDeviceId = () => {
  if (typeof window === 'undefined') return 'web-client';
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = window.crypto?.randomUUID?.() || `web-${Date.now()}`;
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

// 1. Auth & Identity API
export const authApi = {
  login: (credentials) =>
    api.post("/auth/login", {
      platform: "WEB",
      deviceId: getClientDeviceId(),
      ...credentials,
    }),
  registerCustomer: (data) =>
    api.post("/auth/register/customer", {
      platform: "WEB",
      deviceId: getClientDeviceId(),
      ...data,
    }),
  registerBusiness: (data) =>
    api.post("/auth/register/business", {
      platform: "WEB",
      deviceId: getClientDeviceId(),
      ...data,
    }),
  refreshToken: (refreshToken) => api.post("/auth/refresh", { refreshToken }),
  getMe: () => api.get("/auth/me"),
  logout: async () => {
    try {
      await api.post("/auth/logout-everywhere");
    } catch (_) {
      // Local logout must still succeed when the API is unavailable.
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
    }
  }
};

// 2. Branches API
export const branchesApi = {
  getBranches: () => safeApiCall(() => api.get("/branches"), []),
  getBranchById: (id) => safeApiCall(() => api.get(`/branches/${id}`), null),
  createBranch: (data) => api.post("/branches", data)
};

// 3. POS Billing & Invoices API
export const posApi = {
  getInvoices: (params) => safeApiCall(() => api.get("/business/sales", { params }), []),
  getInvoiceById: (id) => safeApiCall(() => api.get(`/business/sales/${id}`), null),
  createInvoice: (invoiceData, idempotencyKey) =>
    api.post("/business/sales", invoiceData, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined),
  finalizeInvoice: (payload, idempotencyKey) =>
    api.post("/business/sales/finalize", payload, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined),
  reconcileInvoice: (idempotencyKey) =>
    api.get(`/business/sales/reconcile/${idempotencyKey}`),
  getDailySalesSummary: async () => {
    const sales = await safeApiCall(() => api.get("/business/sales"), []);
    const list = Array.isArray(sales) ? sales : (sales?.data || []);
    const grossSales = list.reduce((sum, item) => sum + Number(item.grandTotal || item.total || 0), 0);
    return { grossSales, count: list.length, items: list };
  },
  syncOfflineBills: (bills) => api.post("/business/phase7/offline-sync", { bills })
};

// 4. Restaurant & Kitchen (KDS) API
export const restaurantApi = {
  getFloorPlan: () => safeApiCall(() => api.get("/business/restaurant/setup"), null),
  getKitchenTickets: () => safeApiCall(() => api.get("/business/restaurant/kitchen"), []),
  updateTicketStationStatus: (ticketId, status) =>
    api.patch(`/business/restaurant/kitchen/${ticketId}/status`, { status }),
  createTableOrder: (order) => api.post("/business/restaurant/orders", order),
  getModifierGroups: () => safeApiCall(() => api.get("/business/restaurant/modifier-groups"), []),
  getRecipes: () => safeApiCall(() => api.get("/business/restaurant/recipes"), [])
};

// 5. Hotel PMS & Front Desk API
export const hotelApi = {
  getProperties: () => safeApiCall(() => api.get("/business/hotel/properties"), []),
  getProperty: (id) => safeApiCall(() => api.get(`/business/hotel/properties/${id}`), null),
  createProperty: (data) => api.post("/business/hotel/properties", data),
  updateProperty: (id, data) => api.patch(`/business/hotel/properties/${id}`, data),
  getPublicProperties: () => safeApiCall(() => api.get("/public/hotels/properties"), []),
  getPublicProperty: (id) => safeApiCall(() => api.get(`/public/hotels/properties/${id}`), null),
  getPublicQuote: (propertyId, payload) => api.post(`/public/hotels/${propertyId}/quotes`, payload),
  verifyQuote: (quoteId, signature) => api.post(`/public/hotels/quotes/${quoteId}/verify`, { signature }),
  createHold: (payload) => api.post("/customer/hotel/holds", payload),
  confirmBooking: (holdId, payload) => api.post(`/customer/hotel/holds/${holdId}/confirm`, payload),
  getBookings: (params) => safeApiCall(() => api.get("/business/hotel/bookings", { params }), []),
  getBookingDetail: (id) => safeApiCall(() => api.get(`/business/hotel/bookings/${id}`), null),
  updateBookingStatus: (id, payload) => api.patch(`/business/hotel/bookings/${id}/status`, payload),
  createRoomType: (propertyId, data) => api.post(`/business/hotel/properties/${propertyId}/room-types`, data),
  updateRoomType: (id, data) => api.patch(`/business/hotel/room-types/${id}`, data),
  createRoom: (propertyId, data) => api.post(`/business/hotel/properties/${propertyId}/rooms`, data),
  updateRoom: (id, data) => api.patch(`/business/hotel/rooms/${id}`, data),
  createRatePlan: (propertyId, data) => api.post(`/business/hotel/properties/${propertyId}/rate-plans`, data),
  updateRatePlan: (id, data) => api.patch(`/business/hotel/rate-plans/${id}`, data),
  getOperationsDashboard: (propertyId) =>
    safeApiCall(() => api.get("/business/hotel/operations/dashboard", { params: { propertyId } }), null),
  assignRooms: (bookingId, assignments) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/assign-rooms`, { assignments }),
  checkInGuest: (bookingId, payload = { identityVerified: true }) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/check-in`, payload),
  getFolio: (bookingId) =>
    safeApiCall(() => api.get(`/business/hotel/operations/bookings/${bookingId}/folio`), null),
  addCharge: (bookingId, charge) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/folio/charges`, charge),
  addPayment: (bookingId, payment) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/folio/payments`, payment),
  checkOutFolio: (bookingId) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/check-out`),
  getHousekeepingBoard: (propertyId) =>
    safeApiCall(() => api.get("/business/hotel/operations/housekeeping", { params: { propertyId } }), []),
  updateHousekeepingTask: (id, update) =>
    api.put(`/business/hotel/operations/housekeeping/${id}`, update),
  getAriCalendar: (propertyId, params) =>
    safeApiCall(() => api.get(`/business/hotel/properties/${propertyId}/ari`, { params }), null),
  bulkUpdateAri: (propertyId, payload) =>
    api.post(`/business/hotel/properties/${propertyId}/ari/bulk`, payload),
  undoLastAri: (propertyId) =>
    api.post(`/business/hotel/properties/${propertyId}/ari/undo-last`),
  generateAri: (propertyId, days = 400) =>
    api.post(`/business/hotel/properties/${propertyId}/ari/generate`, { days }),
};

// 6. Inventory & Supply Chain API
export const inventoryApi = {
  getItems: (params) => safeApiCall(() => api.get("/business/catalogue/items", { params }), []),
  getItemById: (id) => safeApiCall(() => api.get(`/business/catalogue/items/${id}`), null),
  addItem: (item) => api.post("/business/catalogue/items", item),
  updateItem: (id, item) => api.put(`/business/catalogue/items/${id}`, item),
  recordAdjustment: (adjustment) => api.post("/business/catalogue/stock/adjust", adjustment),
  receiveStock: (stock) => api.post("/business/catalogue/stock/receive", stock),
  getBalances: (locationId) => safeApiCall(() => api.get("/business/catalogue/stock/balances", { params: { locationId } }), []),
  getSetup: () => safeApiCall(() => api.get("/business/catalogue/setup"), null)
};

// 7. Customers & Loyalty API
export const loyaltyApi = {
  getDashboard: () => safeApiCall(() => api.get("/customer/dashboard"), null),
  getProfile: () => safeApiCall(() => api.get("/customer/profile"), null),
  getNearbyBranches: () => safeApiCall(() => api.get("/customer/nearby-branches"), []),
  getRewards: () => safeApiCall(() => api.get("/customer/rewards"), []),
  getPointsHistory: () => safeApiCall(() => api.get("/customer/points-history"), []),
  getCoupons: () => safeApiCall(() => api.get("/customer/coupons"), []),
  getNotifications: () => safeApiCall(() => api.get("/customer/notifications"), []),
  verifyCustomerQrCheckin: (payload) => api.post("/checkins", payload),
  getLoyaltyProgram: () => safeApiCall(() => api.get("/business/phase7/loyalty/program"), null),
  configureLoyaltyProgram: (dto) => api.post("/business/phase7/loyalty/program", dto),
  getLoyaltyWallets: () => safeApiCall(() => api.get("/business/phase7/loyalty/wallets"), []),
  adjustLoyalty: (dto, idempotencyKey) =>
    api.post("/business/phase7/loyalty/adjust", dto, {
      headers: { "Idempotency-Key": idempotencyKey || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `adjust-${Date.now()}`) },
    }),
  redeemLoyalty: (dto, idempotencyKey) =>
    api.post("/business/phase7/loyalty/redeem", dto, {
      headers: { "Idempotency-Key": idempotencyKey || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `redeem-${Date.now()}`) },
    }),
};


// 8. Business Reports & Multi-Branch Analytics API
export const reportsApi = {
  getSalesRegister: (params) => safeApiCall(() => api.get("/business/reports/sales-register", { params }), []),
  getGstSummary: (params) => safeApiCall(() => api.get("/business/reports/gst-summary", { params }), null),
  getDailySalesReport: (date) => safeApiCall(() => api.get("/business/reports/sales-register", { params: { date } }), []),
  getItemSalesMatrix: (params) => safeApiCall(() => api.get("/business/catalogue/items", { params }), []),
  getBranchComparison: async () => {
    const res = await safeApiCall(() => api.get("/branches"), []);
    return Array.isArray(res) ? res : (res?.data || []);
  },
  exportReport: (reportType, format = "csv") => api.get(`/business/reports/sales-register`, { params: { reportType, format }, responseType: "blob" })
};

// 9. Settings & Tenancy API
export const settingsApi = {
  getBusinessModules: () => safeApiCall(() => api.get("/tenancy/modules"), {
    restaurant: true,
    hotel: true,
    retail: true,
    pharmacy: true,
    clinic: false
  }),
  toggleBusinessModule: (moduleKey, enabled) => api.post("/tenancy/modules", { moduleKey, enabled }),
  getCurrentTenancy: () => safeApiCall(() => api.get("/tenancy/current"), null),
  getMemberships: () => safeApiCall(() => api.get("/tenancy/memberships"), []),
  getStaff: () => safeApiCall(() => api.get("/tenancy/staff"), { members: [], invites: [] }),
  inviteStaff: (data) => api.post("/tenancy/staff/invite", data),
  removeStaff: (membershipId) => api.delete(`/tenancy/staff/${membershipId}`),
  getAuditLogs: (params) => safeApiCall(() => api.get("/tenancy/audit-logs", { params }), [])
};

// 10. Notifications API
export const notificationsApi = {
  getNotifications: () => safeApiCall(() => api.get("/customer/notifications"), []),
  markAsRead: (id) => api.patch(`/customer/notifications/${id}/read`),
  markAllAsRead: () => api.post("/customer/notifications/read-all")
};
