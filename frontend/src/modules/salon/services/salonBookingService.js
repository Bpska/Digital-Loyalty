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

export const INITIAL_SALON_BOOKINGS = [
  {
    id: 'BK-1001',
    bookingNumber: 'SLN-BK-1001',
    customerName: 'Aarav Sharma',
    customerPhone: '9876543210',
    serviceId: 'srv-101',
    serviceName: 'Signature Haircut & Beard Grooming',
    serviceCategory: 'Beard & Shaving',
    durationMinutes: 45,
    amount: 399,
    bookingDate: todayStr,
    bookingTime: '11:00 AM',
    staffId: 'stf-101',
    staffName: 'Vikram Rajput',
    staffRole: 'Senior Hair Stylist',
    status: 'IN_PROGRESS', // PENDING | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED
    paymentMethod: 'CASH_ON_SHOP', // ONLINE_QR | CASH_ON_SHOP
    paymentStatus: 'PENDING', // PENDING | PAID
    notes: 'Requested low fade haircut with hot towel beard finish.',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 'BK-1002',
    bookingNumber: 'SLN-BK-1002',
    customerName: 'Priya Mukherjee',
    customerPhone: '9812345678',
    serviceId: 'srv-102',
    serviceName: 'Keratin Smooth Hair Spa & Conditioning',
    serviceCategory: 'Hair Care & Styling',
    durationMinutes: 60,
    amount: 999,
    bookingDate: todayStr,
    bookingTime: '11:00 AM',
    staffId: 'stf-102',
    staffName: 'Sameer Khan',
    staffRole: 'Master Barber & Stylist',
    status: 'CONFIRMED',
    paymentMethod: 'ONLINE_QR',
    paymentStatus: 'PAID',
    paymentTransactionRef: 'UPI-TXN-984210',
    notes: 'Prepaid online via PhonePe QR.',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 'BK-1003',
    bookingNumber: 'SLN-BK-1003',
    customerName: 'Ananya Verma',
    customerPhone: '9765432109',
    serviceId: 'srv-103',
    serviceName: 'Hydra Glow Anti-Tan Facial Treatment',
    serviceCategory: 'Facial & Skin Care',
    durationMinutes: 50,
    amount: 1199,
    bookingDate: todayStr,
    bookingTime: '11:00 AM',
    staffId: 'stf-103',
    staffName: 'Neha Kapoor',
    staffRole: 'Nail & Makeup Artist',
    status: 'CONFIRMED',
    paymentMethod: 'CASH_ON_SHOP',
    paymentStatus: 'PENDING',
    notes: 'Sensitive skin consultation required.',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
  },
  {
    id: 'BK-1004',
    bookingNumber: 'SLN-BK-1004',
    customerName: 'Rohan Deshmukh',
    customerPhone: '9923456781',
    serviceId: 'srv-104',
    serviceName: 'Aromatherapy Back & Shoulder Relief Spa',
    serviceCategory: 'Spa & Massage',
    durationMinutes: 30,
    amount: 499,
    bookingDate: todayStr,
    bookingTime: '11:00 AM',
    staffId: 'stf-101',
    staffName: 'Vikram Rajput',
    staffRole: 'Senior Hair Stylist',
    status: 'PENDING',
    paymentMethod: 'CASH_ON_SHOP',
    paymentStatus: 'PENDING',
    notes: 'Booked via mobile app. Waiting for owner confirmation.',
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString()
  },
  {
    id: 'BK-1005',
    bookingNumber: 'SLN-BK-1005',
    customerName: 'Sneha Patel',
    customerPhone: '9845123456',
    serviceId: 'srv-105',
    serviceName: 'Luxury Spa Pedicure with Paraffin Dip',
    serviceCategory: 'Nails, Mani & Pedi',
    durationMinutes: 45,
    amount: 599,
    bookingDate: todayStr,
    bookingTime: '02:00 PM',
    staffId: 'stf-103',
    staffName: 'Neha Kapoor',
    staffRole: 'Nail & Makeup Artist',
    status: 'CONFIRMED',
    paymentMethod: 'ONLINE_QR',
    paymentStatus: 'PAID',
    paymentTransactionRef: 'UPI-TXN-773412',
    notes: 'Prepaid via GooglePay QR.',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  },
  {
    id: 'BK-1006',
    bookingNumber: 'SLN-BK-1006',
    customerName: 'Kabir Malhotra',
    customerPhone: '9833445566',
    serviceId: 'srv-101',
    serviceName: 'Signature Haircut & Beard Grooming',
    serviceCategory: 'Beard & Shaving',
    durationMinutes: 45,
    amount: 399,
    bookingDate: todayStr,
    bookingTime: '09:00 AM',
    staffId: 'stf-102',
    staffName: 'Sameer Khan',
    staffRole: 'Master Barber & Stylist',
    status: 'COMPLETED',
    paymentMethod: 'CASH_ON_SHOP',
    paymentStatus: 'PAID',
    notes: 'Service successfully delivered and cash payment collected.',
    createdAt: new Date(Date.now() - 3600000 * 7).toISOString(),
    completedAt: new Date(Date.now() - 3600000 * 6).toISOString()
  }
];

export const INITIAL_SALON_PAYMENTS = [
  {
    id: 'PAY-1001',
    receiptNumber: 'SLN-REC-1001',
    bookingId: 'BK-1006',
    bookingNumber: 'SLN-BK-1006',
    customerName: 'Kabir Malhotra',
    customerPhone: '9833445566',
    serviceName: 'Signature Haircut & Beard Grooming',
    serviceCategory: 'Beard & Shaving',
    staffName: 'Sameer Khan',
    amount: 399,
    paymentMethod: 'CASH', // CASH | UPI_QR | CARD
    paymentDate: todayStr,
    paymentTime: '09:50 AM',
    status: 'SUCCESS',
    notes: 'Cash on counter collected after haircut & beard styling.',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
  },
  {
    id: 'PAY-1002',
    receiptNumber: 'SLN-REC-1002',
    bookingId: 'BK-1002',
    bookingNumber: 'SLN-BK-1002',
    customerName: 'Priya Mukherjee',
    customerPhone: '9812345678',
    serviceName: 'Keratin Smooth Hair Spa & Conditioning',
    serviceCategory: 'Hair Care & Styling',
    staffName: 'Sameer Khan',
    amount: 999,
    paymentMethod: 'UPI_QR',
    transactionRef: 'UPI-TXN-984210',
    paymentDate: todayStr,
    paymentTime: '08:15 AM',
    status: 'SUCCESS',
    notes: 'Online instant QR booking prepayment.',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
  },
  {
    id: 'PAY-1003',
    receiptNumber: 'SLN-REC-1003',
    bookingId: 'BK-1005',
    bookingNumber: 'SLN-BK-1005',
    customerName: 'Sneha Patel',
    customerPhone: '9845123456',
    serviceName: 'Luxury Spa Pedicure with Paraffin Dip',
    serviceCategory: 'Nails, Mani & Pedi',
    staffName: 'Neha Kapoor',
    amount: 599,
    paymentMethod: 'UPI_QR',
    transactionRef: 'UPI-TXN-773412',
    paymentDate: todayStr,
    paymentTime: '09:00 AM',
    status: 'SUCCESS',
    notes: 'Prepaid via GooglePay QR.',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
  }
];

export const salonBookingService = {
  // ── BOOKINGS ──
  getBookings: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_bookings');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify(INITIAL_SALON_BOOKINGS));
    return INITIAL_SALON_BOOKINGS;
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
  createBooking: (bookingData) => {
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

    const updated = [newBooking, ...bookings];
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify(updated));

    // If prepaid online through QR code at booking time, immediately register in payments ledger
    if (newBooking.paymentMethod === 'ONLINE_QR' && newBooking.paymentStatus === 'PAID') {
      salonBookingService.recordPaymentRecord({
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
      window.dispatchEvent(new Event('storage'));
    }

    return newBooking;
  },

  /**
   * Update Status (Approve / Confirm / In-Progress / Cancel)
   */
  updateBookingStatus: (bookingId, newStatus, meta = {}) => {
    const bookings = salonBookingService.getBookings();
    const index = bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) throw new Error('Booking not found.');

    const current = bookings[index];
    const updated = {
      ...current,
      status: newStatus,
      ...meta,
      updatedAt: new Date().toISOString()
    };

    bookings[index] = updated;
    safeStorage.setItem('klyro_salon_bookings', JSON.stringify(bookings));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_bookings_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return updated;
  },

  /**
   * Complete Service & Settle Payment:
   * Called when the salon owner marks "Service Completed".
   * Updates booking status to COMPLETED, records payment method & amount,
   * and dispatches a verified record into the All Payments ledger.
   */
  completeServiceAndSettle: (bookingId, settlementData) => {
    const bookings = salonBookingService.getBookings();
    const index = bookings.findIndex((b) => b.id === bookingId);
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

    // 2. Add to payments ledger (if not already recorded as prepaid online)
    const payments = salonBookingService.getPayments();
    const alreadyLogged = payments.find((p) => p.bookingId === booking.id);

    if (!alreadyLogged) {
      salonBookingService.recordPaymentRecord({
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        serviceName: booking.serviceName,
        serviceCategory: booking.serviceCategory,
        staffName: booking.staffName,
        amount: finalAmount,
        paymentMethod: finalMethod,
        transactionRef: settlementData.transactionRef || (finalMethod === 'UPI_QR' ? `UPI-${Date.now().toString().slice(-6)}` : 'COUNTER-CASH'),
        notes: settlementData.notes || `Service completed on counter`
      });
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_bookings_changed'));
      window.dispatchEvent(new Event('salon_payments_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return updatedBooking;
  },

  // ── PAYMENTS LEDGER ──
  getPayments: () => {
    try {
      const saved = safeStorage.getItem('klyro_salon_payments');
      if (saved) return JSON.parse(saved);
    } catch {}
    safeStorage.setItem('klyro_salon_payments', JSON.stringify(INITIAL_SALON_PAYMENTS));
    return INITIAL_SALON_PAYMENTS;
  },

  recordPaymentRecord: (paymentPayload) => {
    const payments = salonBookingService.getPayments();
    const nextRecNum = 1000 + payments.length + 1;
    const now = new Date();

    const newPayment = {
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

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salon_payments_changed'));
      window.dispatchEvent(new Event('storage'));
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

