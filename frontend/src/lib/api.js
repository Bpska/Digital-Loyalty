import axios from "axios";

// Standard Backend API URL configured for NestJS backend (apps/api) & mobile Flutter backend
// Same-origin by default. Vite proxies /api to the Nest API during development.
// VITE_API_URL remains available for intentionally separate production origins.
export const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

export const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const baseUrl = API_URL.replace("/api/v1", "");
  return `${baseUrl}${url}`;
};

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial for sending httpOnly cookies (Access and Refresh Tokens)
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add access token from localStorage
api.interceptors.request.use(
  (config) => {
    if (config.method?.toLowerCase() === "get") {
      if (/^\/businesses\/[^/]+$/.test(config.url || "")) {
        config.url = "/tenancy/current";
      }
    }
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh automatically on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    const payload = response.data;
    // The legacy frontend reads API results from `res.data`, while the NestJS
    // API returns resources directly. Preserve direct fields for auth and add
    // a data envelope for existing dashboard queries.
    if (payload && typeof payload === "object" && !payload.success) {
      return Array.isArray(payload)
        ? { success: true, data: payload }
        : { ...payload, success: true, data: payload };
    }
    return payload;
  },
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || "";
    const isPublicAuthRequest = [
      "/auth/login",
      "/auth/register/customer",
      "/auth/register/business",
      "/auth/register",
      "/auth/refresh",
      "/auth/otp/send",
      "/auth/otp/verify",
    ].some((path) => requestUrl.includes(path));

    // Avoid infinite loop if refreshing fails
    if (originalRequest?.url?.includes?.("/auth/refresh")) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth-changed"));
      }
      return Promise.reject(error);
    }

    if (error?.response?.status === 401 && !originalRequest._retry && !isPublicAuthRequest) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = typeof window !== "undefined"
          ? localStorage.getItem("refreshToken")
          : null;
        if (!refreshToken) throw new Error("No refresh token is available");

        const refreshResponse = await axios.post(
          `${API_URL}/auth/refresh`,
          { refreshToken },
          { withCredentials: true }
        );

        const refreshPayload = refreshResponse.data?.data || refreshResponse.data;
        const newAccessToken = refreshPayload.accessToken;
        const newRefreshToken = refreshPayload.refreshToken;
        if (!newAccessToken) throw new Error("Refresh response did not include an access token");
        
        if (typeof window !== "undefined") {
          localStorage.setItem("accessToken", newAccessToken);
          if (newRefreshToken) localStorage.setItem("refreshToken", newRefreshToken);
        }

        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;

        // Clear local storage and redirect if auth fails
        if (typeof window !== "undefined") {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("user");
          localStorage.removeItem("refreshToken");
          window.dispatchEvent(new Event("auth-changed"));
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error?.response?.data || error);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// DOMAIN-SPECIFIC API CLIENTS (Connected with NestJS / Mobile API & Safe Fallback)
// ─────────────────────────────────────────────────────────────────────────────

// Helper to safely execute an API call with fallback
async function safeApiCall(fn, fallbackData = null) {
  try {
    return await fn();
  } catch (err) {
    console.warn("[KLYRO API fallback activated]:", err?.message || err);
    return fallbackData;
  }
}

// 1. Auth & Identity API
export const authApi = {
  login: (credentials) => api.post("/auth/login", credentials),
  registerCustomer: (data) => api.post("/auth/register/customer", data),
  registerBusiness: (data) => api.post("/auth/register/business", data),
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
  getPublicProperties: () => safeApiCall(() => api.get("/public/hotels/properties"), []),
  getPublicProperty: (id) => safeApiCall(() => api.get(`/public/hotels/properties/${id}`), null),
  getPublicQuote: (propertyId, payload) => api.post(`/public/hotels/${propertyId}/quotes`, payload),
  getBookings: (params) => safeApiCall(() => api.get("/business/hotel/bookings", { params }), []),
  getBookingDetail: (id) => safeApiCall(() => api.get(`/business/hotel/bookings/${id}`), null),
  createBooking: (booking) => api.post("/customer/hotel/holds", booking),
  getOperationsDashboard: (propertyId) =>
    safeApiCall(() => api.get("/business/hotel/operations/dashboard", { params: { propertyId } }), null),
  getHousekeepingBoard: (propertyId) =>
    safeApiCall(() => api.get("/business/hotel/operations/housekeeping", { params: { propertyId } }), []),
  getFolio: (bookingId) =>
    safeApiCall(() => api.get(`/business/hotel/operations/bookings/${bookingId}/folio`), null),
  checkInGuest: (bookingId, payload = {}) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/check-in`, payload),
  checkOutFolio: (bookingId) =>
    api.post(`/business/hotel/operations/bookings/${bookingId}/check-out`)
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
  configureLoyaltyProgram: (dto) => api.post("/business/phase7/loyalty/program", dto),
  adjustLoyalty: (dto, idempotencyKey) =>
    api.post("/business/phase7/loyalty/adjust", dto, {
      headers: { "Idempotency-Key": idempotencyKey || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `adjust-${Date.now()}`) },
    }),
  redeemLoyalty: (dto, idempotencyKey) =>
    api.post("/business/phase7/loyalty/redeem", dto, {
      headers: { "Idempotency-Key": idempotencyKey || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `redeem-${Date.now()}`) },
    }),
};

/**
 * Bounded exponential backoff retry runner for network operations.
 */
export async function executeWithRetry(operationFn, options = {}) {
  const { maxRetries = 3, initialDelayMs = 800, maxDelayMs = 4000, shouldRetry = null } = options;
  let attempt = 0;
  while (true) {
    try {
      return await operationFn();
    } catch (err) {
      attempt++;
      const isRetryable = shouldRetry
        ? shouldRetry(err)
        : (!err.response || err.response.status >= 500 || err.code === 'ECONNABORTED' || err.message?.includes('timeout'));
      if (attempt >= maxRetries || !isRetryable) {
        throw err;
      }
      const delay = Math.min(maxDelayMs, initialDelayMs * Math.pow(2, attempt - 1) + Math.random() * 200);
      await new Promise((res) => setTimeout(res, delay));
    }
  }
}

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
