/**
 * Hotel PMS Module — API Client
 * Self-contained API layer for hotel property management & partner extranet (Modules 1–17).
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient } from '@/shared/api/client';

// Hotel reads gracefully fall back to empty collections/null on 404 or auth expiry
const safeApiCall = async (request, fallback = null) => {
  try {
    const response = await request();
    return response?.success === true && 'data' in response ? response.data : response;
  } catch (err) {
    if (err?.statusCode === 401 || err?.status === 401 || err?.code === 'AUTH_TOKEN_INVALID' || err?.code === 'HL-AUTH-002') {
      console.warn('[hotelApi] Auth expired/unauthorized on endpoint');
      return fallback;
    }
    throw err;
  }
};

export const hotelApi = {
  // ── 1. Properties ──────────────────────────────────────────────────
  getProperties: () => safeApiCall(() => apiClient.get('/business/hotel/properties'), []),
  getProperty: (id) => safeApiCall(() => apiClient.get(`/business/hotel/properties/${id}`), null),
  createProperty: (data) => apiClient.post('/business/hotel/properties', data),
  updateProperty: (id, data) => apiClient.patch(`/business/hotel/properties/${id}`, data),

  // ── 2. Public / Customer-Facing ────────────────────────────────────
  getPublicProperties: () => safeApiCall(() => apiClient.get('/public/hotels/properties'), []),
  getPublicProperty: (id) => safeApiCall(() => apiClient.get(`/public/hotels/properties/${id}`), null),
  getPublicQuote: (propertyId, payload) => apiClient.post(`/public/hotels/${propertyId}/quotes`, payload),
  verifyQuote: (quoteId, signature) => apiClient.post(`/public/hotels/quotes/${quoteId}/verify`, { signature }),
  createHold: (payload) => apiClient.post('/customer/hotel/holds', payload),
  confirmBooking: (holdId, payload) => apiClient.post(`/customer/hotel/holds/${holdId}/confirm`, payload),

  // ── 3. Bookings ────────────────────────────────────────────────────
  getBookings: (params) => safeApiCall(() => apiClient.get('/business/hotel/bookings', { params }), []),
  getBookingDetail: (id) => safeApiCall(() => apiClient.get(`/business/hotel/bookings/${id}`), null),
  updateBookingStatus: (id, payload) => apiClient.patch(`/business/hotel/bookings/${id}/status`, payload),

  // ── 4. Room Types & Rooms ──────────────────────────────────────────
  createRoomType: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/room-types`, data),
  updateRoomType: (id, data) => apiClient.patch(`/business/hotel/room-types/${id}`, data),
  createRoom: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rooms`, data),
  updateRoom: (id, data) => apiClient.patch(`/business/hotel/rooms/${id}`, data),

  // ── 5. Rate Plans ──────────────────────────────────────────────────
  createRatePlan: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rate-plans`, data),
  updateRatePlan: (id, data) => apiClient.patch(`/business/hotel/rate-plans/${id}`, data),

  // ── 6. Operations Dashboard ────────────────────────────────────────
  getOperationsDashboard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/dashboard', { params: { propertyId } }), null),
  assignRooms: (bookingId, assignments) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/assign-rooms`, { assignments }),
  checkInGuest: (bookingId, payload = { identityVerified: true }) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/check-in`, payload),

  // ── 7. Folio & Payments ────────────────────────────────────────────
  getFolio: (bookingId) =>
    safeApiCall(() => apiClient.get(`/business/hotel/operations/bookings/${bookingId}/folio`)),
  addCharge: (bookingId, charge) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/folio/charges`, charge),
  addPayment: (bookingId, payment) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/folio/payments`, payment),
  checkOutFolio: (bookingId) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/check-out`),

  // ── 8. Housekeeping ────────────────────────────────────────────────
  getHousekeepingBoard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/housekeeping', { params: { propertyId } })),
  updateHousekeepingTask: (id, update) =>
    apiClient.put(`/business/hotel/operations/housekeeping/${id}`, update),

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
  deleteMediaAsset: (id) =>
    apiClient.delete(`/business/hotel/storefront/media/${id}`),

  // ── M9 Offers & Promotions ────────────────────────────────────────
  getPromotions: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/promotions', { params: { propertyId } })),
  createPromotion: (data, propertyId) =>
    apiClient.post('/business/hotel/promotions', data, { params: { propertyId } }),
  previewEffectiveRate: (data) =>
    apiClient.post('/business/hotel/promotions/preview-rate', data),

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

  // ── M17 Operations: Night Audit, Shifts, Expenses, Maintenance ───
  getNightAudit: (propertyId) =>
    apiClient.get('/business/hotel/operations/night-audit', { params: { propertyId } }),
  executeNightAudit: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/night-audit/execute', data, { params: { propertyId } }),

  submitShiftHandover: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/shift-handover', data, { params: { propertyId } }),

  getExpenses: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/expenses', { params: { propertyId } })),
  createExpense: (data, propertyId) =>
    apiClient.post('/business/hotel/operations/expenses', data, { params: { propertyId } }),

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
