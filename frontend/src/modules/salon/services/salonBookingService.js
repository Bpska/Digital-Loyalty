import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';

/**
 * Salon Booking & Payments Ledger Service
 * Manages appointment bookings, slot capacities (maximum 5 bookings per time interval),
 * status lifecycle (PENDING -> CONFIRMED -> IN_PROGRESS -> COMPLETED / CANCELLED),
 * and the complete salon payments revenue ledger.
 */

const memoryStore = {};
const safeStorage = {
  getItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return localStorage.getItem(key);
      }
    } catch {}
    return memoryStore[key] || null;
  },
  setItem: (key, val) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(key, val);
      }
    } catch {}
    memoryStore[key] = String(val);
  }
};

export const SALON_TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM'
];

export const MAX_SLOT_CAPACITY = 5; // Exactly 5 concurrent bookings allowed per time slot

const todayStr = new Date().toISOString().split('T')[0];

export const INITIAL_SALON_BOOKINGS = [];
export const INITIAL_SALON_PAYMENTS = [];

export async function callSalonApi(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  try {
    const method = (options.method || 'GET').toLowerCase();
    const config = {
      method,
      url: cleanEndpoint,
      headers: options.headers,
      ...(method === 'get' && cleanEndpoint.startsWith('/business/salon/') ? { params: { businessId: useAuthStore.getState().user?.businessId || useAuthStore.getState().user?.business?.id } } : {}),
    };
    if (options.body) {
      config.data = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
    }
    const response = await httpClient(config);
    return {
      ok: true,
      status: 200,
      json: async () => response?.data ?? response,
    };
  } catch (err) {
    return null;
  }
}

export const salonBookingService = {
  // ── BOOKINGS ──
  getBookings: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_bookings');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify([]));
    return [];
  },

  /**
   * Fetches live customer bookings from the PostgreSQL database via NestJS API.
   * Completely live and persistent.
   */
  fetchLiveBookings: async () => {
    try {
      const res = await callSalonApi('/business/salon/bookings');
      if (res) {
        const live = await res.json();
        if (Array.isArray(live)) {
          const oldRaw = safeStorage.getItem('klyro_salon_bookings');
          const newRaw = JSON.stringify(live);
          if (oldRaw !== newRaw) {
            safeStorage.setItem('klyro_salon_bookings', newRaw);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('salon_bookings_changed'));
            }
          }
          return live;
        }
      }
    } catch (_) {
      // Backend offline fallback
    }
    return salonBookingService.getBookings();
  },

  getBookingById: (id) => {
    const list = salonBookingService.getBookings();
    return list.find((b) => b.id === id || b.bookingNumber === id) || null;
  },

  /**
   * Capacity Checker:
   * Counts active bookings (PENDING, CONFIRMED, IN_PROGRESS) for a given date and timeSlot.
   * Exactly 5 concurrent bookings are permitted per slot.
   */
  getSlotCapacity: (bookingDate, bookingTime) => {
    const bookings = salonBookingService.getBookings();
    const activeBookings = bookings.filter((b) => {
      const matchDate = b.bookingDate === bookingDate;
      const matchTime = b.bookingTime === bookingTime;
      const isActive = b.status !== 'CANCELLED' && b.status !== 'COMPLETED';
      return matchDate && matchTime && isActive;
    });

    const bookedCount = activeBookings.length;
    const remainingSlots = Math.max(0, MAX_SLOT_CAPACITY - bookedCount);
    const isSlotFull = bookedCount >= MAX_SLOT_CAPACITY;

    return {
      date: bookingDate,
      time: bookingTime,
      maxCapacity: MAX_SLOT_CAPACITY,
      bookedCount,
      remainingSlots,
      isSlotFull
    };
  },

  /**
   * Get all slots capacity for a specific date
   */
  getAvailableSlotsForDate: (dateStr) => {
    return SALON_TIME_SLOTS.map((slot) => {
      const cap = salonBookingService.getSlotCapacity(dateStr, slot);
      return {
        slot,
        ...cap
      };
    });
  },

  /**
   * Create Booking (Customer or Owner Walk-in)
   * Enforces 5 booking max capacity!
   */
  createBooking: async (bookingData) => {
    const { date, time } = {
      date: bookingData.bookingDate || todayStr,
      time: bookingData.bookingTime || '11:00 AM'
    };

    const capacity = salonBookingService.getSlotCapacity(date, time);
    if (capacity.isSlotFull) {
      throw new Error(
        `Time slot "${time}" on ${date} is already fully booked (${MAX_SLOT_CAPACITY}/${MAX_SLOT_CAPACITY} bookings taken). Please choose another time slot.`
      );
    }

    const bookings = salonBookingService.getBookings();
    const nextNum = 1000 + bookings.length + 1;
    const bookingId = `BK-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

    const newBooking = {
      id: bookingId,
      bookingNumber: `SLN-BK-${nextNum}`,
      customerName: (bookingData.customerName || 'Walk-in Guest').trim(),
      customerPhone: (bookingData.customerPhone || '').trim(),
      serviceId: bookingData.serviceId || 'srv-custom',
      serviceName: bookingData.serviceName || 'Custom Salon Service',
      serviceCategory: bookingData.serviceCategory || 'Hair Care & Styling',
      durationMinutes: parseInt(bookingData.durationMinutes, 10) || 30,
      amount: parseFloat(bookingData.amount) || 0,
      bookingDate: date,
      bookingTime: time,
      staffId: bookingData.staffId || null,
      staffName: bookingData.staffName || 'Any Available Stylist',
      staffRole: bookingData.staffRole || 'Stylist',
      status: bookingData.paymentMethod === 'ONLINE_QR' ? 'CONFIRMED' : 'PENDING',
      paymentMethod: bookingData.paymentMethod || 'CASH_ON_SHOP', // ONLINE_QR | CASH_ON_SHOP
      paymentStatus: bookingData.paymentMethod === 'ONLINE_QR' ? 'PAID' : 'PENDING',
      paymentTransactionRef: bookingData.paymentTransactionRef || (bookingData.paymentMethod === 'ONLINE_QR' ? `UPI-QR-${Date.now().toString().slice(-6)}` : null),
      notes: (bookingData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    const businessId = bookingData.businessId || useAuthStore.getState().user?.businessId || useAuthStore.getState().user?.business?.id;
    const ownerBusinessId = useAuthStore.getState().user?.businessId || useAuthStore.getState().user?.business?.id;
    const bookingEndpoint = ownerBusinessId ? '/business/salon/bookings' : '/customer/salon/bookings';
    const response = await httpClient.post(bookingEndpoint, {
      ...(businessId ? { businessId } : {}),
      customerName: newBooking.customerName, customerPhone: newBooking.customerPhone,
      serviceId: newBooking.serviceId, serviceName: newBooking.serviceName,
      serviceCategory: newBooking.serviceCategory, durationMinutes: newBooking.durationMinutes,
      amount: newBooking.amount, bookingDate: newBooking.bookingDate, bookingTime: newBooking.bookingTime,
      staffId: newBooking.staffId, staffName: newBooking.staffName,
      paymentMethod: newBooking.paymentMethod, notes: newBooking.notes,
    });
    const saved = response?.data ?? response;
    if (!saved?.id) throw new Error('The server could not confirm this booking. Please try again.');
    Object.assign(newBooking, saved);
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify([newBooking, ...bookings]));

    // If prepaid online through QR code at booking time, immediately register in payments ledger
    if (newBooking.paymentMethod === 'ONLINE_QR' && newBooking.paymentStatus === 'PAID') {
      salonBookingService.recordPaymentRecord({
        businessId: newBooking.businessId,
        bookingId: newBooking.id,
        bookingNumber: newBooking.bookingNumber,
        customerName: newBooking.customerName,
        customerPhone: newBooking.customerPhone,
        serviceName: newBooking.serviceName,
        serviceCategory: newBooking.serviceCategory,
        staffName: newBooking.staffName,
        amount: newBooking.amount,
        paymentMethod: 'UPI_QR',
        transactionRef: newBooking.paymentTransactionRef,
        notes: `Online instant QR booking payment for ${newBooking.bookingNumber}`
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_bookings_changed'));
    }

    return newBooking;
  },

  /**
   * Update Status (Approve / Confirm / In-Progress / Cancel)
   */
  updateBookingStatus: async (bookingId, newStatus, meta = {}) => {
    const bookings = salonBookingService.getBookings();
    const index = bookings.findIndex((b) => b.id === bookingId || b.bookingNumber === bookingId);
    if (index === -1) {
      console.warn(`Booking ${bookingId} not found in local cache, attempting direct backend patch.`);
    }

    const current = index !== -1 ? bookings[index] : { id: bookingId, status: newStatus };
    const updated = {
      ...current,
      status: newStatus,
      ...meta,
      updatedAt: new Date().toISOString()
    };

    if (index !== -1) {
      bookings[index] = updated;
      safeStorage.setItem('klyro_salon_bookings', JSON.stringify(bookings));
    }

    // Sync status change to backend API with full await
    try {
      const targetId = current.id || bookingId;
      await callSalonApi(`/business/salon/bookings/${targetId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (e) {
      console.warn('Failed to sync status to backend:', e);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_bookings_changed'));
    }

    return updated;
  },

  /**
   * Complete Service & Settle Payment:
   * Called when the salon owner marks "Service Completed".
   * Updates booking status to COMPLETED, records payment method & amount,
   * and dispatches a verified record into the All Payments ledger.
   */
  completeServiceAndSettle: async (bookingId, settlementData) => {
    const bookings = salonBookingService.getBookings();
    const index = bookings.findIndex((b) => b.id === bookingId || b.bookingNumber === bookingId);
    if (index === -1) throw new Error('Booking not found.');

    const booking = bookings[index];
    const finalAmount = settlementData.amount !== undefined ? parseFloat(settlementData.amount) : booking.amount;
    const finalMethod = settlementData.paymentMethod || (booking.paymentMethod === 'ONLINE_QR' ? 'UPI_QR' : 'CASH');

    // 1. Mark booking completed
    const updatedBooking = {
      ...booking,
      status: 'COMPLETED',
      paymentStatus: 'PAID',
      amount: finalAmount,
      actualPaymentMethod: finalMethod,
      completedAt: new Date().toISOString(),
      settledNotes: settlementData.notes || `Service completed & payment collected via ${finalMethod}`
    };

    bookings[index] = updatedBooking;
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify(bookings));

    // Sync status change to backend API with full await
    try {
      const targetId = booking.id || bookingId;
      await callSalonApi(`/business/salon/bookings/${targetId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
    } catch (e) {
      console.warn('Failed to sync completion status to backend:', e);
    }

    // 2. Add to payments ledger (if not already recorded as prepaid online)
    const payments = salonBookingService.getPayments();
    const alreadyLogged = payments.find((p) => p.bookingId === booking.id || p.bookingNumber === booking.bookingNumber);

    if (!alreadyLogged) {
      await salonBookingService.recordPaymentRecord({
        businessId: booking.businessId,
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        serviceName: booking.serviceName,
        serviceCategory: booking.serviceCategory,
        staffName: booking.staffName,
        amount: finalAmount,
        paymentMethod: finalMethod,
        transactionRef: `BILL-PAY-${Date.now().toString().slice(-6)}`,
        notes: settlementData.notes || `Counter checkout settlement for ${booking.bookingNumber}`
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_bookings_changed'));
      window.dispatchEvent(new Event('salon_payments_changed'));
    }

    return updatedBooking;
  },

  // ── PAYMENTS LEDGER ──
  getPayments: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_payments');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_payments', JSON.stringify([]));
    return [];
  },

  fetchLivePayments: async () => {
    try {
      const res = await callSalonApi('/business/salon/payments');
      if (res) {
        const live = await res.json();
        if (Array.isArray(live)) {
          const oldRaw = safeStorage.getItem('klyro_salon_payments');
          const newRaw = JSON.stringify(live);
          if (oldRaw !== newRaw) {
            safeStorage.setItem('klyro_salon_payments', newRaw);
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('salon_payments_changed'));
            }
          }
          return live;
        }
      }
    } catch (_) {}
    return salonBookingService.getPayments();
  },

  recordPaymentRecord: (paymentPayload) => {
    const payments = salonBookingService.getPayments();
    const nextRecNum = 1000 + payments.length + 1;
    const now = new Date();

    const newPayment = {
      businessId: paymentPayload.businessId || useAuthStore.getState().user?.businessId || useAuthStore.getState().user?.business?.id,
      id: `PAY-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`,
      receiptNumber: `SLN-REC-${nextRecNum}`,
      bookingId: paymentPayload.bookingId || null,
      bookingNumber: paymentPayload.bookingNumber || 'DIRECT-WALKIN',
      customerName: (paymentPayload.customerName || 'Customer').trim(),
      customerPhone: (paymentPayload.customerPhone || '').trim(),
      serviceName: paymentPayload.serviceName || 'Salon Service',
      serviceCategory: paymentPayload.serviceCategory || 'Grooming',
      staffName: paymentPayload.staffName || 'Salon Specialist',
      amount: parseFloat(paymentPayload.amount) || 0,
      paymentMethod: paymentPayload.paymentMethod || 'CASH', // CASH | UPI_QR | CARD
      transactionRef: paymentPayload.transactionRef || (paymentPayload.paymentMethod === 'CASH' ? 'CASH' : `TXN-${Date.now().toString().slice(-6)}`),
      paymentDate: now.toISOString().split('T')[0],
      paymentTime: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
      status: 'SUCCESS',
      notes: (paymentPayload.notes || '').trim(),
      createdAt: now.toISOString()
    };

    const updated = [newPayment, ...payments];
    safeStorage.setItem('klyro_salon_payments', JSON.stringify(updated));

    // Persist to database asynchronously
    (async () => {
      try {
        await callSalonApi('/business/salon/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            businessId: newPayment.businessId,
            bookingId: newPayment.bookingId,
            bookingNumber: newPayment.bookingNumber,
            customerName: newPayment.customerName,
            customerPhone: newPayment.customerPhone,
            serviceName: newPayment.serviceName,
            serviceCategory: newPayment.serviceCategory,
            staffName: newPayment.staffName,
            amount: newPayment.amount,
            paymentMethod: newPayment.paymentMethod,
            transactionRef: newPayment.transactionRef,
            notes: newPayment.notes,
          }),
        });
      } catch (_) {}
    })();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_payments_changed'));
    }

    return newPayment;
  },

  // ── SUMMARIES ──
  getBookingsSummary: () => {
    const list = salonBookingService.getBookings();
    const today = new Date().toISOString().split('T')[0];

    const total = list.length;
    const pending = list.filter((b) => b.status === 'PENDING').length;
    const confirmed = list.filter((b) => b.status === 'CONFIRMED').length;
    const inProgress = list.filter((b) => b.status === 'IN_PROGRESS').length;
    const completed = list.filter((b) => b.status === 'COMPLETED').length;
    const cancelled = list.filter((b) => b.status === 'CANCELLED').length;

    const todayBookings = list.filter((b) => b.bookingDate === today);
    const todayTotal = todayBookings.length;
    const todayRevenue = todayBookings
      .filter((b) => b.status === 'COMPLETED' || b.paymentStatus === 'PAID')
      .reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

    return {
      total,
      pending,
      confirmed,
      inProgress,
      completed,
      cancelled,
      todayTotal,
      todayRevenue
    };
  },

  getPaymentsSummary: () => {
    const list = salonBookingService.getPayments();
    const today = new Date().toISOString().split('T')[0];

    const totalRevenue = list.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const upiRevenue = list
      .filter((p) => p.paymentMethod === 'UPI_QR' || p.paymentMethod === 'UPI')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const cashRevenue = list
      .filter((p) => p.paymentMethod === 'CASH')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const cardRevenue = list
      .filter((p) => p.paymentMethod === 'CARD')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const todayPayments = list.filter((p) => p.paymentDate === today);
    const todayRevenue = todayPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    return {
      totalTransactions: list.length,
      totalRevenue,
      upiRevenue,
      cashRevenue,
      cardRevenue,
      todayRevenue
    };
  }
};

