/**
 * Hotel PMS Module — API Client
 * Self-contained API layer for hotel property management.
 * Imports ONLY from the shared API client — never from other modules.
 */
import { apiClient, safeApiCall } from '@/shared/api/client';

export const hotelApi = {
  // ── Properties ────────────────────────────────────────────────────
  getProperties: () => safeApiCall(() => apiClient.get('/business/hotel/properties'), []),
  getProperty: (id) => safeApiCall(() => apiClient.get(`/business/hotel/properties/${id}`), null),
  createProperty: (data) => apiClient.post('/business/hotel/properties', data),
  updateProperty: (id, data) => apiClient.patch(`/business/hotel/properties/${id}`, data),

  // ── Public / Customer-Facing ──────────────────────────────────────
  getPublicProperties: () => safeApiCall(() => apiClient.get('/public/hotels/properties'), []),
  getPublicProperty: (id) => safeApiCall(() => apiClient.get(`/public/hotels/properties/${id}`), null),
  getPublicQuote: (propertyId, payload) => apiClient.post(`/public/hotels/${propertyId}/quotes`, payload),
  verifyQuote: (quoteId, signature) => apiClient.post(`/public/hotels/quotes/${quoteId}/verify`, { signature }),
  createHold: (payload) => apiClient.post('/customer/hotel/holds', payload),
  confirmBooking: (holdId, payload) => apiClient.post(`/customer/hotel/holds/${holdId}/confirm`, payload),

  // ── Bookings ──────────────────────────────────────────────────────
  getBookings: (params) => safeApiCall(() => apiClient.get('/business/hotel/bookings', { params }), []),
  getBookingDetail: (id) => safeApiCall(() => apiClient.get(`/business/hotel/bookings/${id}`), null),
  updateBookingStatus: (id, payload) => apiClient.patch(`/business/hotel/bookings/${id}/status`, payload),

  // ── Room Types & Rooms ────────────────────────────────────────────
  createRoomType: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/room-types`, data),
  updateRoomType: (id, data) => apiClient.patch(`/business/hotel/room-types/${id}`, data),
  createRoom: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rooms`, data),
  updateRoom: (id, data) => apiClient.patch(`/business/hotel/rooms/${id}`, data),

  // ── Rate Plans ────────────────────────────────────────────────────
  createRatePlan: (propertyId, data) => apiClient.post(`/business/hotel/properties/${propertyId}/rate-plans`, data),
  updateRatePlan: (id, data) => apiClient.patch(`/business/hotel/rate-plans/${id}`, data),

  // ── Operations Dashboard ──────────────────────────────────────────
  getOperationsDashboard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/dashboard', { params: { propertyId } }), null),
  assignRooms: (bookingId, assignments) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/assign-rooms`, { assignments }),
  checkInGuest: (bookingId, payload = { identityVerified: true }) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/check-in`, payload),

  // ── Folio & Payments ──────────────────────────────────────────────
  getFolio: (bookingId) =>
    safeApiCall(() => apiClient.get(`/business/hotel/operations/bookings/${bookingId}/folio`), null),
  addCharge: (bookingId, charge) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/folio/charges`, charge),
  addPayment: (bookingId, payment) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/folio/payments`, payment),
  checkOutFolio: (bookingId) =>
    apiClient.post(`/business/hotel/operations/bookings/${bookingId}/check-out`),

  // ── Housekeeping ──────────────────────────────────────────────────
  getHousekeepingBoard: (propertyId) =>
    safeApiCall(() => apiClient.get('/business/hotel/operations/housekeeping', { params: { propertyId } }), []),
  updateHousekeepingTask: (id, update) =>
    apiClient.put(`/business/hotel/operations/housekeeping/${id}`, update),

  // ── ARI (Availability, Rates, Inventory) Calendar ─────────────────
  getAriCalendar: (propertyId, params) =>
    safeApiCall(() => apiClient.get(`/business/hotel/properties/${propertyId}/ari`, { params }), null),
  bulkUpdateAri: (propertyId, payload) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/bulk`, payload),
  undoLastAri: (propertyId) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/undo-last`),
  generateAri: (propertyId, days = 400) =>
    apiClient.post(`/business/hotel/properties/${propertyId}/ari/generate`, { days }),

  // ── Payments ──────────────────────────────────────────────────────
  getPayments: (params) => safeApiCall(() => apiClient.get('/business/hotel/payments', { params }), []),
};
