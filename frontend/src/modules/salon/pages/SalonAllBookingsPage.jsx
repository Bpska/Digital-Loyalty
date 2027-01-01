import { countSuffix } from '@/shared/utils/countDisplay';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Scissors,
  CheckCircle2,
  XCircle,
  AlertCircle,
  IndianRupee,
  Search,
  Filter,
  Check,
  X,
  Plus,
  QrCode,
  Banknote,
  CreditCard,
  Sparkles,
  ArrowRight,
  TrendingUp,
  ReceiptIndianRupee as Receipt,
  FileCheck
} from 'lucide-react';
import {
  salonBookingService,
  MAX_SLOT_CAPACITY
} from '../services/salonBookingService';
import { salonLoyaltyService } from '../services/salonLoyaltyService';

const STATUS_CONFIG = {
  PENDING: {
    label: 'Pending Approval',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500'
  },
  CONFIRMED: {
    label: 'Confirmed',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500'
  },
  IN_PROGRESS: {
    label: 'In-Service',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    dot: 'bg-purple-500'
  },
  COMPLETED: {
    label: 'Service Completed',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500'
  },
  CANCELLED: {
    label: 'Cancelled',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500'
  }
};

export default function SalonAllBookingsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStatusParam = String(searchParams.get('status') || '').toUpperCase();
  const validStatuses = ['ALL', 'PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

  const [bookings, setBookings] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(
    validStatuses.includes(initialStatusParam) ? initialStatusParam : 'PENDING',
  );
  const [dateFilter, setDateFilter] = useState('ALL'); // ALL | TODAY | TOMORROW

  useEffect(() => {
    const nextStatus = String(searchParams.get('status') || '').toUpperCase();
    if (['ALL', 'PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(nextStatus)) {
      setSelectedStatus(nextStatus);
    }
  }, [searchParams]);

  // Service Completion & Payment Settlement Modal State
  const [settlingBooking, setSettlingBooking] = useState(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleMethod, setSettleMethod] = useState('CASH'); // CASH | UPI_QR | CARD
  const [settleNotes, setSettleNotes] = useState('');
  const [settleError, setSettleError] = useState('');

  // Toast Notification
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadBookings = async () => {
    setBookings(salonBookingService.getBookings());
    const live = await salonBookingService.fetchLiveBookings();
    if (live && Array.isArray(live)) {
      setBookings(live);
    }
  };

  useEffect(() => {
    loadBookings();
    const interval = setInterval(() => {
      salonBookingService.fetchLiveBookings().then((res) => {
        if (res && Array.isArray(res)) {
          setBookings((prev) => {
            if (prev.length !== res.length || prev.some((b, i) => b.id !== res[i]?.id || b.status !== res[i]?.status)) {
              return res;
            }
            return prev;
          });
        }
      });
    }, 10000);

    const handleDataChange = () => setBookings(salonBookingService.getBookings());
    window.addEventListener('salon_bookings_changed', handleDataChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener('salon_bookings_changed', handleDataChange);
    };
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  // ── FILTERED BOOKINGS ──
  const filteredBookings = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return bookings.filter((b) => {
      const matchSearch =
        !q ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerPhone || '').includes(q) ||
        (b.serviceName || '').toLowerCase().includes(q) ||
        (b.bookingNumber || '').toLowerCase().includes(q);

      const matchStatus = selectedStatus === 'ALL' || b.status === selectedStatus;

      let matchDate = true;
      if (dateFilter === 'TODAY') matchDate = b.bookingDate === todayStr;
      if (dateFilter === 'TOMORROW') matchDate = b.bookingDate === tomorrowStr;

      return matchSearch && matchStatus && matchDate;
    });
  }, [bookings, searchQuery, selectedStatus, dateFilter, todayStr, tomorrowStr]);

  // ── STATUS ACTIONS ──
  const handleApprove = async (bookingId, bookingNumber) => {
    try {
      await salonBookingService.updateBookingStatus(bookingId, 'CONFIRMED');
      await loadBookings();
      showToast(`Booking ${bookingNumber} approved & confirmed!`);
    } catch (err) {
      showToast(`Error approving booking: ${err.message}`);
    }
  };

  const handleStartService = async (bookingId, bookingNumber) => {
    try {
      await salonBookingService.updateBookingStatus(bookingId, 'IN_PROGRESS');
      await loadBookings();
      showToast(`Service started for booking ${bookingNumber} (In-Service)!`);
    } catch (err) {
      showToast(`Error starting service: ${err.message}`);
    }
  };

  const handleCancelBooking = async (bookingId, bookingNumber) => {
    if (window.confirm(`Are you sure you want to cancel booking "${bookingNumber}"?`)) {
      try {
        await salonBookingService.updateBookingStatus(bookingId, 'CANCELLED');
        await loadBookings();
        showToast(`Booking ${bookingNumber} marked as Cancelled.`);
      } catch (err) {
        showToast(`Error cancelling booking: ${err.message}`);
      }
    }
  };

  // ── OPEN COMPLETION MODAL ──
  const handleOpenCompletionModal = (booking) => {
    setSettlingBooking(booking);
    setSettleAmount(String(booking.amount));
    setSettleMethod(booking.paymentMethod === 'ONLINE_QR' ? 'UPI_QR' : 'CASH');
    setSettleNotes(`Service rendered successfully on ${booking.bookingDate}`);
    setSettleError('');
  };

  // ── SUBMIT SETTLEMENT ──
  const handleConfirmCompletionAndPayment = async (e) => {
    e.preventDefault();
    if (!settlingBooking) return;

    const amt = parseFloat(settleAmount);
    if (!amt || amt <= 0) {
      setSettleError('Valid service charge amount is required.');
      return;
    }

    try {
      await salonBookingService.completeServiceAndSettle(settlingBooking.id, {
        amount: amt,
        paymentMethod: settleMethod,
        notes: settleNotes
      });

      // Auto-credit salon VIP loyalty points to the customer
      let earnedPoints = 0;
      let loyaltyMessage = '';
      try {
        earnedPoints = await salonLoyaltyService.issuePoints({
          phone: settlingBooking.customerPhone,
          orderAmount: amt,
          bookingNumber: settlingBooking.id,
          reason: `Service payment for ${settlingBooking.serviceName}`
        });
      } catch (e) {
        loyaltyMessage = ' Loyalty points could not be credited: ' + (e?.message || 'Please retry from the loyalty directory.');
      }

      await loadBookings();
      showToast(
        `Service completed & payment of ${amt.toLocaleString('en-IN')} recorded for ${settlingBooking.bookingNumber}.` +
        (earnedPoints > 0 ? ` ${earnedPoints} loyalty points credited.` : '') + loyaltyMessage
      );
      setSettlingBooking(null);
    } catch (err) {
      setSettleError(err.message || 'Failed to complete service.');
    }
  };

  // ── SUMMARY METRICS ──
  const summary = useMemo(() => {
    return salonBookingService.getBookingsSummary();
  }, [bookings]);

  return (
    <div className="w-full space-y-5 pb-12 font-sans">
      {/* ── Top Header Navigation ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-4 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            All Salon Bookings & Appointments
          </h1>
          <p className="text-xs text-slate-500">
            View all app bookings made by customers. Approve, process service in real-time, and mark service completed with counter payment settlement.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/salon/payments"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-xs"
          >
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>View All Payments Ledger</span>
          </Link>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Summary Metrics ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Bookings</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{summary.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Pending Approval</span>
            <p className="text-2xl font-black text-amber-600 mt-0.5">{summary.pending}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">In-Service (Active)</span>
            <p className="text-2xl font-black text-purple-600 mt-0.5">{summary.inProgress}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Scissors className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Completed</span>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">{summary.completed}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between col-span-2 sm:col-span-1">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Today's Revenue</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5 font-mono">
              ₹{summary.todayRevenue.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Filters & Search ── */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, mobile, service, or booking ID..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDateFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                dateFilter === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Dates
            </button>
            <button
              onClick={() => setDateFilter('TODAY')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                dateFilter === 'TODAY'
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Today's Schedule
            </button>
            <button
              onClick={() => setDateFilter('TOMORROW')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                dateFilter === 'TOMORROW'
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Tomorrow
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'ALL'].map((stKey) => {
            const isSelected = selectedStatus === stKey;
            const count =
              stKey === 'ALL'
                ? bookings.length
                : bookings.filter((b) => b.status === stKey).length;

            return (
              <button
                key={stKey}
                aria-pressed={isSelected}
                onClick={() => setSelectedStatus(stKey)}
                className={`px-3.5 py-1.5 rounded-full font-bold shrink-0 transition-all ${
                  isSelected
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {stKey === 'ALL' ? 'All Bookings' : STATUS_CONFIG[stKey].label} {countSuffix(count)}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── BOOKINGS LIST TABLE / CARDS ── */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900">No appointments found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || selectedStatus !== 'ALL' || dateFilter !== 'ALL'
              ? 'Try resetting your status or search filters.'
              : 'Appointments booked by customers through the customer salon app will appear here in real-time.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredBookings.map((b) => {
            const stCfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.PENDING;
            const isPending = b.status === 'PENDING';
            const isConfirmed = b.status === 'CONFIRMED';
            const isInProgress = b.status === 'IN_PROGRESS';
            const isCompleted = b.status === 'COMPLETED';
            const isCancelled = b.status === 'CANCELLED';

            return (
              <div
                key={b.id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:border-slate-300 hover:shadow-md transition-all p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Meta: Customer & Booking Ref */}
                <div className="space-y-1.5 min-w-[240px]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                      {b.bookingNumber}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${stCfg.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${stCfg.dot}`} />
                      <span>{stCfg.label}</span>
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900">
                    {b.customerName}
                  </h3>

                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>+91 {b.customerPhone}</span>
                    </span>
                    {b.notes && (
                      <span className="text-[11px] text-slate-400 italic truncate max-w-[200px]" title={b.notes}>
                        "{b.notes}"
                      </span>
                    )}
                  </div>
                </div>

                {/* Center Meta: Service, Slot, Stylist */}
                <div className="space-y-1.5 min-w-[260px]">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span className="text-xs font-extrabold text-slate-800">
                      {b.serviceName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-mono font-bold bg-slate-100 px-2 py-0.5 rounded-md text-slate-800">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{b.bookingDate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                      <Clock className="w-3 h-3 text-rose-500" />
                      <span>{b.bookingTime}</span>
                    </span>
                    <span className="text-[11px] text-slate-500">
                      ({b.durationMinutes}m)
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-400" />
                    <span>Stylist: <strong className="text-slate-700">{b.staffName}</strong></span>
                  </p>
                </div>

                {/* Amount & Payment Info */}
                <div className="space-y-1 min-w-[150px]">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Service Charge</span>
                  <p className="text-lg font-black text-slate-900 font-mono">
                    ₹{Number(b.amount).toLocaleString('en-IN')}
                  </p>
                  <div>
                    {b.paymentMethod === 'ONLINE_QR' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <QrCode className="w-3 h-3 text-emerald-600" />
                        <span>Prepaid via QR</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Banknote className="w-3 h-3 text-amber-600" />
                        <span>Cash on Shop</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  {/* PENDING: Approve or Cancel */}
                  {isPending && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApprove(b.id, b.bookingNumber)}
                        className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1"
                        title="Approve & Confirm this Booking"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b.id, b.bookingNumber)}
                        className="px-2.5 py-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all"
                        title="Cancel Appointment"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {/* CONFIRMED: Start Service or Complete Directly */}
                  {isConfirmed && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStartService(b.id, b.bookingNumber)}
                        className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>Start Service</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenCompletionModal(b)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-all flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Service Complete</span>
                      </button>
                    </>
                  )}

                  {/* IN_PROGRESS: Prominent Service Complete Button */}
                  {isInProgress && (
                    <button
                      type="button"
                      onClick={() => handleOpenCompletionModal(b)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Service Completed & Settle Payment</span>
                    </button>
                  )}

                  {/* COMPLETED */}
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-extrabold text-xs border border-emerald-200">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Fulfilled & Paid</span>
                    </span>
                  )}

                  {/* CANCELLED */}
                  {isCancelled && (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancelled</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── SERVICE COMPLETION & PAYMENT SETTLEMENT MODAL ── */}
      {settlingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Step 2 of Service Lifecycle</span>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Service Completion & Payment Settlement</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSettlingBooking(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {settleError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {settleError}
              </div>
            )}

            {/* Booking Summary Box */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-500">{settlingBooking.bookingNumber}</span>
                <span className="font-bold text-slate-800">{settlingBooking.bookingDate} • {settlingBooking.bookingTime}</span>
              </div>
              <p className="font-extrabold text-sm text-slate-900">{settlingBooking.serviceName}</p>
              <div className="flex items-center justify-between text-slate-600 pt-1">
                <span>Customer: <strong>{settlingBooking.customerName}</strong></span>
                <span>Stylist: <strong>{settlingBooking.staffName}</strong></span>
              </div>
            </div>

            <form onSubmit={handleConfirmCompletionAndPayment} className="space-y-4 text-xs">
              {/* Service Amount */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Final Service Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 font-bold text-slate-500">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    required
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Received Payment Method <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSettleMethod('CASH')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 ${
                      settleMethod === 'CASH'
                        ? 'bg-amber-50 text-amber-800 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Banknote className="w-4 h-4 text-amber-600" />
                    <span>Cash on Hand</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettleMethod('UPI_QR')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 ${
                      settleMethod === 'UPI_QR'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <QrCode className="w-4 h-4 text-emerald-600" />
                    <span>UPI / QR Scan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettleMethod('CARD')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 ${
                      settleMethod === 'CARD'
                        ? 'bg-blue-50 text-blue-800 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <span>POS Card</span>
                  </button>
                </div>
              </div>

              {/* Remarks / Reference */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Settlement Notes / Reference <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  placeholder="e.g. Counter payment received, haircut & beard finish completed..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-[11px] leading-relaxed">
                Clicking confirm marks this booking as <strong>COMPLETED</strong> and permanently dispatches an official receipt to the <strong>All Payments</strong> ledger.
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSettlingBooking(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Payment & Mark Complete</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

