/**
 * Hotel PMS Module — API Client
 * Self-contained API layer for hotel property management & partner extranet (Modules 1–17).
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient } from '@/shared/api/client';
import { createSecureId } from '@/shared/utils/secureId';
import { readPropertySeasonalPrices } from '../utils/seasonalPricing';

const pendingOperationKeys = new Map();
const idempotentPost = async (path, body, key) => {
  const fingerprint = `${path}:${JSON.stringify(body ?? null)}`;
  const operationKey = key || pendingOperationKeys.get(fingerprint) || createSecureId();
  if (!key) pendingOperationKeys.set(fingerprint, operationKey);
  try {
    const response = await apiClient.post(path, body, { headers: { 'Idempotency-Key': operationKey } });
    if (!key) pendingOperationKeys.delete(fingerprint);
    return response;
  } catch (error) {
    throw error;
  }
};
const idempotentPatch = async (path, body, key) => {
  const fingerprint = `PATCH:${path}:${JSON.stringify(body ?? null)}`;
  const operationKey = key || pendingOperationKeys.get(fingerprint) || createSecureId();
  if (!key) pendingOperationKeys.set(fingerprint, operationKey);
  try {
    const response = await apiClient.patch(path, body, { headers: { 'Idempotency-Key': operationKey } });
    if (!key) pendingOperationKeys.delete(fingerprint);
    return response;
  } catch (error) {
    throw error;
  }
};
const idempotentPut = async (path, body, key) => {
  const fingerprint = `PUT:${path}:${JSON.stringify(body ?? null)}`;
  const operationKey = key || pendingOperationKeys.get(fingerprint) || createSecureId();
  if (!key) pendingOperationKeys.set(fingerprint, operationKey);
  try {
    const response = await apiClient.put(path, body, { headers: { 'Idempotency-Key': operationKey } });
    if (!key) pendingOperationKeys.delete(fingerprint);
    return response;
  } catch (error) {
    throw error;
  }
};

// Hotel reads gracefully fall back only on 404; auth failures must surface so UI can re-authenticate
const safeApiCall = async (request, fallback = null) => {
  try {
    const response = await request();
    return response?.success === true && 'data' in response ? response.data : response;
  } catch (err) {
    if (err?.statusCode === 404 || err?.status === 404) {
      return fallback;
    }
    throw err;
  }
};

export const hotelApi = {
  // ── 1. Properties ──────────────────────────────────────────────────
  getProperties: () => safeApiCall(() => apiClient.get('/business/hotel/properties'), []),
  getProperty: (id) => safeApiCall(() => apiClient.get(`/business/hotel/properties/${id}`), null),
  getAvailabilityStatus: (id, overview) => apiClient.get(`/business/hotel/properties/${id}/availability-status`, { params: { overview: overview || undefined } }),
  updateAvailabilityStatus: (id, manualRoomsFull) =>
    idempotentPatch(`/business/hotel/properties/${id}/availability-status`, { manualRoomsFull }),
  createProperty: (data) => apiClient.post('/business/hotel/properties', data),
  updateProperty: (id, data) => idempotentPatch(`/business/hotel/properties/${id}`, data),

  // ── 2. Public / Customer-Facing ────────────────────────────────────
  getPublicProperties: () => safeApiCall(() => apiClient.get('/public/hotels/properties'), []),
  getPublicProperty: (id) => safeApiCall(() => apiClient.get(`/public/hotels/properties/${id}`), null),
  getPublicQuote: (propertyId, payload) => apiClient.post(`/public/hotels/${propertyId}/quotes`, payload),
  verifyQuote: (quoteId, signature) => apiClient.post(`/public/hotels/quotes/${quoteId}/verify`, { signature }),
  createHold: (payload) => apiClient.post('/customer/hotel/holds', payload),
  confirmBooking: (holdId, payload) => apiClient.post(`/customer/hotel/holds/${holdId}/confirm`, payload),

  // ── 3. Bookings ────────────────────────────────────────────────────
  getBookings: (params) => safeApiCall(() => apiClient.get('/business/hotel/bookings', { params }), []),
  getHourlyAvailability: async (params, signal) => {
    const response = await apiClient.get('/business/hotel/bookings/hourly-availability', { params, signal });
    return response?.success === true && 'data' in response ? response.data : response;
  },
  getBookingDetail: (id) => safeApiCall(() => apiClient.get(`/business/hotel/bookings/${id}`), null),
  getExtensionQuote: (id, data) => safeApiCall(() => apiClient.post(`/business/hotel/bookings/${id}/extension-quote`, data)),
  extendStay: (id, data) => apiClient.post(`/business/hotel/bookings/${id}/extend`, data),
  createBusinessBooking: (data, key) => apiClient.post('/business/hotel/bookings', data, { headers: { 'Idempotency-Key': key } }),
  updateBookingStatus: (id, payload, key) => idempotentPatch(`/business/hotel/bookings/${id}/status`, payload, key),
  updateBookingGuest: (id, payload) => idempotentPatch(`/business/hotel/bookings/${id}/guest`, payload),

  // ── 4. Room Types & Rooms ──────────────────────────────────────────
  createRoomType: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/room-types`, data),
  updateRoomType: (id, data) => apiClient.patch(`/business/hotel/room-types/${id}`, data),
  deleteRoomType: (id) => apiClient.delete(`/business/hotel/room-types/${id}`),
  getRoomSetupOptions: () => safeApiCall(() => apiClient.get('/business/hotel/room-setup/options')),
  saveCategorySetup: (propertyId, data, key) => apiClient.post(`/business/hotel/properties/${propertyId}/category-setup`, data, { headers: { 'Idempotency-Key': key } }),
  copyRoom: (propertyId, data, key) => apiClient.post(`/business/hotel/properties/${propertyId}/copy-room`, data, { headers: { 'Idempotency-Key': key } }),
  saveRoomSetup: (propertyId, data, key) => apiClient.post(`/business/hotel/properties/${propertyId}/room-setup`, data, { headers: { 'Idempotency-Key': key } }),
  createRoom: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rooms`, data),
  updateRoom: (id, data) => apiClient.patch(`/business/hotel/rooms/${id}`, data),
  deleteRoom: (id) => apiClient.delete(`/business/hotel/rooms/${id}`),

  // ── 5. Rate Plans ──────────────────────────────────────────────────
  createRatePlan: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rate-plans`, data),
  updateRatePlan: (id, data) => apiClient.patch(`/business/hotel/rate-plans/${id}`, data),

  // ── 6. Operations Dashboard ────────────────────────────────────────
  getOperationsDashboard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/dashboard', { params: { propertyId } }), null),
  assignRooms: (bookingId, assignments, reason) =>
    idempotentPost(`/business/hotel/operations/bookings/${bookingId}/assign-rooms`, { assignments, reason }),
  checkInGuest: (bookingId, payload = { identityVerified: true }) =>
    idempotentPost(`/business/hotel/operations/bookings/${bookingId}/check-in`, payload),

  // ── 7. Folio & Payments ────────────────────────────────────────────
  getFolio: (bookingId) =>
    safeApiCall(() => apiClient.get(`/business/hotel/operations/bookings/${bookingId}/folio`)),
  addCharge: (bookingId, charge, key) =>
    idempotentPost(`/business/hotel/operations/bookings/${bookingId}/folio/charges`, charge, key),
  addPayment: (bookingId, payment, key) =>
    idempotentPost(`/business/hotel/operations/bookings/${bookingId}/folio/payments`, payment, key),
  checkOutFolio: (bookingId, key) =>
    idempotentPost(`/business/hotel/operations/bookings/${bookingId}/check-out`, undefined, key),

  // ── 8. Housekeeping ────────────────────────────────────────────────
  getHousekeepingBoard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/housekeeping', { params: { propertyId } })),
  createHousekeepingTask: (data) =>
    apiClient.post('/business/hotel/operations/housekeeping', data),
  updateHousekeepingTask: (id, update) =>
    idempotentPut(`/business/hotel/operations/housekeeping/${id}`, update),

  // ── 9. ARI (Availability, Rates, Inventory) Calendar ───────────────
  getAriCalendar: (propertyId, params) =>
    safeApiCall(() => apiClient.get(`/business/hotel/properties/${propertyId}/ari`, { params })),
  bulkUpdateAri: (propertyId, payload) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/bulk`, payload),
  undoLastAri: (propertyId) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/undo-last`),
  generateAri: (propertyId, days = 400) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/generate`, { days }),

  // ── 10. Payments ───────────────────────────────────────────────────
  getPayments: (params) => safeApiCall(() => apiClient.get('/business/hotel/payments', { params })),

  // ══════════════════════════════════════════════════════════════════
  // ── EXTENDED MODULES 8 TO 17 (PARTNER EXTRANET & HOSPITALITY PMS) ──
  // ══════════════════════════════════════════════════════════════════

  // ── M8 Storefront (Gallery, Location, Completeness Score) ─────────
  getStorefront: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/storefront', { params: { propertyId } })),
  updateStorefrontProfile: (data, propertyId) =>
    apiClient.post('/business/hotel/storefront/profile', data, { params: { propertyId } }),
  addMediaAsset: (data, propertyId) =>
    apiClient.post('/business/hotel/storefront/media', data, { params: { propertyId } }),
  uploadMediaFile: (dataUrl, filename) =>
    apiClient.post('/business/hotel/storefront/upload', { dataUrl, filename }),
  deleteMediaAsset: (id) =>
    apiClient.delete(`/business/hotel/storefront/media/${id}`),

  // ── M9 Offers & Promotions ────────────────────────────────────────
  getPromotions: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/promotions', { params: { propertyId } })),
  createPromotion: (data, propertyId) =>
    apiClient.post('/business/hotel/promotions', data, { params: { propertyId } }),
  deletePromotion: (id) =>
    apiClient.delete(`/business/hotel/promotions/${id}`),
  togglePromotion: (id, isActive) =>
    apiClient.patch(`/business/hotel/promotions/${id}/status`, { isActive }),
  previewEffectiveRate: (data) =>
    apiClient.post('/business/hotel/promotions/preview-rate', data),

  // ── Pricing & Revenue (Section 3) ──────────────────────────────────
  getSeasonalPricing: (propertyId) => readPropertySeasonalPrices(apiClient, propertyId),
  createSeasonalPricing: (data, propertyId) =>
    apiClient.post('/business/hotel/seasonal-pricing', data, { params: { propertyId } }),
  deleteSeasonalPricing: (id) =>
    apiClient.delete(`/business/hotel/seasonal-pricing/${id}`),
  toggleSeasonalPricing: (id, isActive) =>
    apiClient.patch(`/business/hotel/seasonal-pricing/${id}/status`, { isActive }),

  getDynamicPricing: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/dynamic-pricing', { params: { propertyId } })),
  createDynamicPricing: (data, propertyId) =>
    apiClient.post('/business/hotel/dynamic-pricing', data, { params: { propertyId } }),
  deleteDynamicPricing: (id) =>
    apiClient.delete(`/business/hotel/dynamic-pricing/${id}`),
  toggleDynamicPricing: (id, isActive) =>
    apiClient.patch(`/business/hotel/dynamic-pricing/${id}/status`, { isActive }),

  getPackages: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/packages', { params: { propertyId } })),
  createPackage: (data, propertyId) =>
    apiClient.post('/business/hotel/packages', data, { params: { propertyId } }),
  deletePackage: (id) =>
    apiClient.delete(`/business/hotel/packages/${id}`),
  togglePackage: (id, isActive) =>
    apiClient.patch(`/business/hotel/packages/${id}/status`, { isActive }),

  getWeeklyReport: (propertyId, date) => apiClient.get('/business/hotel/weekly-report', { params: { propertyId, date } }),
  getRevenueAnalytics: (propertyId, startDate, endDate, roomTypeId) =>
    safeApiCall(() => apiClient.get('/business/hotel/revenue-analytics', { params: { propertyId, startDate, endDate, roomTypeId } })),
  getFrontDeskRevenueAnalytics: (propertyId, startDate, endDate, roomTypeId) =>
    safeApiCall(() => apiClient.get('/business/hotel/front-desk/revenue-analytics', { params: { propertyId, startDate, endDate, roomTypeId } })),

  // ── Room Category Pricing & Add-on Charges (AC, TV, etc.) ─────────
  getRoomPricing: (propertyId, checkIn, checkOut) =>
    safeApiCall(() => apiClient.get('/business/hotel/room-pricing', { params: { propertyId, checkIn, checkOut } }), []),
  updateRoomPricing: (data, propertyId) =>
    apiClient.post('/business/hotel/room-pricing', data, { params: { propertyId } }),
  updateRoomRates: async (propertyId, items) => {
    const response = await apiClient.put('/business/hotel/room-pricing/bulk', { items }, { params: { propertyId } });
    return response?.success === true && 'data' in response ? response.data : response;
  },
  getRoomTypes: async (propertyId, checkIn, checkOut) => {
    const list = await hotelApi.getRoomPricing(propertyId, checkIn, checkOut);
    if (Array.isArray(list) && list.length > 0) return list;
    const prop = await hotelApi.getProperty(propertyId);
    return prop?.roomTypes || [];
  },
  getRatePlans: (propertyId) =>
    safeApiCall(() => apiClient.get(`/business/hotel/properties/${propertyId}/rate-plans`), []),

  // ── M10 Extra Guests & Hourly Stays ───────────────────────────────
  getExtraPax: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/extra-pax', { params: { propertyId } })),
  updateExtraPax: (data, propertyId) =>
    apiClient.post('/business/hotel/extra-pax', data, { params: { propertyId } }),
  updateHourlyStays: (data, propertyId) =>
    apiClient.post('/business/hotel/hourly-stays', data, { params: { propertyId } }),

  // ── M11 Restrictions & Stop-Sell ──────────────────────────────────
  getRestrictions: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/restrictions', { params: { propertyId } })),
  updateStopSell: (data, propertyId) =>
    apiClient.post('/business/hotel/restrictions/stop-sell', data, { params: { propertyId } }),

  // ── M12 Payouts & Commission Ledger ───────────────────────────────
  getPayoutLedger: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/payouts/ledger', { params: { propertyId } })),

  // ── M13 e-KYC, GRC, Police Register ──────────────────────────────
  getKycQueue: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/kyc', { params: { propertyId } })),
  updateKycStatus: (id, status, rejectionReason) =>
    apiClient.patch(`/business/hotel/kyc/${id}/status`, { status, rejectionReason }),
  getDigitalGrc: (bookingId) =>
    safeApiCall(() => apiClient.get(`/business/hotel/grc/${bookingId}`)),
  saveDigitalGrc: (data, propertyId) =>
    apiClient.post('/business/hotel/grc', data, { params: { propertyId } }),
  getPoliceRegister: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/police-register', { params: { propertyId } })),

  // ── M14 Inbox & Real-Time Chat ────────────────────────────────────
  getInboxThreads: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/inbox/threads', { params: { propertyId } })),
  sendInboxMessage: (data) =>
    apiClient.post('/business/hotel/inbox/messages', data),

  // ── M15 Reviews & Guest Feedback ──────────────────────────────────
  getReviews: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/reviews', { params: { propertyId } })),
  replyReview: (id, reply) =>
    apiClient.post(`/business/hotel/reviews/${id}/reply`, { reply }),
  reportReview: (id, reason) =>
    apiClient.post(`/business/hotel/reviews/${id}/report`, { reason }),

  // ── M16 Disputes, No-Shows & Damage Claims ────────────────────────
  getDisputes: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/disputes', { params: { propertyId } })),
  markNoShow: (bookingId, notes, propertyId) =>
    apiClient.post('/business/hotel/disputes/no-show', { bookingId, notes }, { params: { propertyId } }),
  createDamageClaim: (data, propertyId) =>
    apiClient.post('/business/hotel/disputes/damage-claim', data, { params: { propertyId } }),
  resolveDispute: (id, status, postToFolio) =>
    apiClient.patch(`/business/hotel/disputes/${id}/resolve`, { status, postToFolio }),

  // ── M17 Operations: Night Audit, Shifts, Expenses, Maintenance ───
  getFolios: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/folios', { params: { propertyId } })),

  getNightAudit: (propertyId) =>
    apiClient.get('/business/hotel/operations/night-audit', { params: { propertyId } }),
  executeNightAudit: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/night-audit/execute', data, { params: { propertyId } }),

  getShiftHandovers: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/shift-handover', { params: { propertyId } })),
  submitShiftHandover: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/shift-handover', data, { params: { propertyId } }),

  getExpenses: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/expenses', { params: { propertyId } })),
  createExpense: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/expenses', data, { params: { propertyId } }),
  deleteExpense: (id) =>
    apiClient.delete(`/business/hotel/operations/expenses/${id}`),

  getMaintenance: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/maintenance', { params: { propertyId } })),
  createMaintenance: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/maintenance', data, { params: { propertyId } }),
  updateMaintenance: (id, data) =>
    apiClient.patch(`/business/hotel/operations/maintenance/${id}`, data),

  getLostFound: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/lost-found', { params: { propertyId } })),
  createLostFound: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/lost-found', data, { params: { propertyId } }),

  // ── RBAC Staff Roles & Audit Logs ─────────────────────────────────
  getStaffRoles: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/settings/staff-roles', { params: { propertyId } })),
  updateStaffRoles: (data, propertyId) =>
    apiClient.post('/business/hotel/settings/staff-roles', data, { params: { propertyId } }),
  getAuditLogs: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/settings/audit-logs', { params: { propertyId } })),
};
