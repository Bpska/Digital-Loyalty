import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import { ServiceMediaGallery } from '../components/ServiceMedia';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Scissors,
  Calendar,
  Clock,
  Users,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Banknote,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Phone,
  User,
  ShieldCheck,
  Building2,
  Check,
  AlertTriangle,
  ReceiptIndianRupee as Receipt,
  MapPin,
  ChevronRight,
  SlidersHorizontal
} from 'lucide-react';
import { salonServiceService, servicePayablePrice } from '../services/salonServiceService';
import { salonStaffService } from '../services/salonStaffService';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
  validateNumberField,
  validateTextLength,
} from '@/shared/utils/validation';
import {
  salonBookingService,
  SALON_TIME_SLOTS,
  MAX_SLOT_CAPACITY
} from '../services/salonBookingService';

export default function SalonCustomerBookingPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const branches = useMockSessionStore((s) => s.branches);
  const activeBranchId = useMockSessionStore((s) => s.activeBranchId);
  const loadBranches = useMockSessionStore((s) => s.loadBranches);
  const isOwnerPanel = pathname.startsWith('/salon');
  const [searchParams] = useSearchParams();

  // Active Salon Details
  const initialSalonId = searchParams.get('salonId') || (isOwnerPanel ? user?.businessId || user?.business?.id : null) || '';
  const paramSalonName = searchParams.get('salonName');

  const [activeSalonId, setActiveSalonId] = useState(initialSalonId);

  useEffect(() => {
    const resolvedId = searchParams.get('salonId') || (isOwnerPanel ? user?.businessId || user?.business?.id : null) || '';
    if (resolvedId && resolvedId !== activeSalonId) {
      setActiveSalonId(resolvedId);
    }
  }, [searchParams, isOwnerPanel, user?.businessId, user?.business?.id, activeSalonId]);

  useEffect(() => {
    if (isOwnerPanel && (!branches || branches.length === 0)) {
      loadBranches?.();
    }
  }, [isOwnerPanel, branches, loadBranches]);

  const activeBranch = useMemo(() => {
    if (!Array.isArray(branches) || branches.length === 0) return null;
    return branches.find((b) => b.id === activeBranchId) || branches.find((b) => b.isPrimary) || branches[0];
  }, [branches, activeBranchId]);

  const activeSalon = useMemo(() => {
    const bizName =
      paramSalonName ||
      user?.business?.name ||
      user?.memberships?.[0]?.business?.name ||
      activeBranch?.name ||
      'Salon';
    const addressParts = [
      activeBranch?.addressLine1,
      activeBranch?.city,
      activeBranch?.state,
    ].filter((part) => typeof part === 'string' && part.trim().length > 0);
    const address = addressParts.join(', ');
    const meta = activeBranch?.metadata && typeof activeBranch.metadata === 'object' ? activeBranch.metadata : {};
    const timings =
      typeof meta.openingHoursLabel === 'string' && meta.openingHoursLabel.trim()
        ? meta.openingHoursLabel.trim()
        : typeof meta.timings === 'string' && meta.timings.trim()
        ? meta.timings.trim()
        : '';
    const tagline = typeof meta.tagline === 'string' ? meta.tagline.trim() : '';

    return {
      id: activeSalonId || 'salon',
      name: bizName,
      tagline,
      address,
      timings,
      phone: activeBranch?.phone || '',
    };
  }, [activeSalonId, paramSalonName, user, activeBranch]);

  // Catalog Data
  const [services, setServices] = useState([]);
  const [pricesReady, setPricesReady] = useState(false);
  const [staffList, setStaffList] = useState([]);

  // Flow State — Multi-service selection
  const [selectedServiceIds, setSelectedServiceIds] = useState(() => {
    const paramSrv = searchParams.get('serviceId');
    return paramSrv ? [paramSrv] : [];
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [slotCapacity, setSlotCapacity] = useState(MAX_SLOT_CAPACITY);
  const [slotCapacityDraft, setSlotCapacityDraft] = useState(String(MAX_SLOT_CAPACITY));
  const [savingSeatConfig, setSavingSeatConfig] = useState(false);
  const [liveSlots, setLiveSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentOption, setPaymentOption] = useState('ONLINE_QR'); // ONLINE_QR | CASH_ON_SHOP

  // Success Confirmation State
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [seatNotice, setSeatNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const allServices = salonServiceService.getServices().filter((s) => s.status === 'AVAILABLE');
    setServices(allServices);

    const allStaff = salonStaffService.getAllStaff().filter((s) => s.status === 'ACTIVE');
    setStaffList(allStaff);

    const paramSrv = searchParams.get('serviceId');
    if (paramSrv && allServices.find((s) => s.id === paramSrv)) {
      setSelectedServiceIds((prev) => (prev.includes(paramSrv) ? prev : [...prev, paramSrv]));
    } else if (allServices.length > 0 && selectedServiceIds.length === 0) {
      setSelectedServiceIds([allServices[0].id]);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!activeSalonId) return;
    let cancelled = false;
    setStaffList([]);
    salonStaffService.fetchCustomerStaff(activeSalonId).then(rows => {
      if (!cancelled) setStaffList(rows);
    }).catch(() => { if (!cancelled) setErrorMessage('Could not load available staff. Please refresh before booking.'); });
    setPricesReady(false);
    salonServiceService.fetchCustomerServices(activeSalonId).then((list) => {
      if (!cancelled && Array.isArray(list)) {
        setServices(list);
        setPricesReady(true);
        setSelectedServiceIds((prev) => {
          const valid = prev.filter((id) => list.some((s) => s.id === id));
          if (valid.length > 0) return valid;
          const paramSrv = searchParams.get('serviceId');
          if (paramSrv && list.some((s) => s.id === paramSrv)) return [paramSrv];
          return list.length > 0 ? [list[0].id] : [];
        });
      }
    }).catch(() => { if (!cancelled) setErrorMessage('Could not load current service prices. Please refresh before booking.'); });
    return () => { cancelled = true; };
  }, [activeSalonId, searchParams]);

  const refreshSlots = React.useCallback(async () => {
    if (!selectedDate) return;
    setLoadingSlots(true);
    try {
      const result = await salonBookingService.fetchSlotAvailability(activeSalonId, selectedDate);
      setSlotCapacity(result.slotCapacity);
      setSlotCapacityDraft(String(result.slotCapacity));
      setLiveSlots(result.slots);
      setSelectedTimeSlot((current) => {
        if (!current) return '';
        const match = result.slots.find((s) => s.slot === current);
        return match && !match.isSlotFull ? current : '';
      });
    } finally {
      setLoadingSlots(false);
    }
  }, [activeSalonId, selectedDate]);

  useEffect(() => {
    refreshSlots();
    const timer = setInterval(refreshSlots, 8000);
    const onBookingsChanged = () => { refreshSlots(); };
    window.addEventListener('salon_bookings_changed', onBookingsChanged);
    return () => {
      clearInterval(timer);
      window.removeEventListener('salon_bookings_changed', onBookingsChanged);
    };
  }, [refreshSlots, confirmedBooking]);

  const selectedServices = useMemo(() => {
    return services.filter((s) => selectedServiceIds.includes(s.id));
  }, [services, selectedServiceIds]);

  const totalPayablePrice = useMemo(() => {
    return Number(
      selectedServices.reduce((sum, srv) => sum + Number(servicePayablePrice(srv) || 0), 0).toFixed(2),
    );
  }, [selectedServices]);

  const totalDurationMinutes = useMemo(() => {
    return selectedServices.reduce((sum, srv) => sum + (Number(srv.durationMinutes) || 45), 0);
  }, [selectedServices]);

  const toggleServiceSelection = (serviceId) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId],
    );
  };

  const handleSaveSlotCapacity = async () => {
    const capErr = validateNumberField(slotCapacityDraft, 'Seats per slot', { min: 1, max: 100, integer: true });
    if (capErr) {
      setErrorMessage(capErr);
      return;
    }
    const parsed = Math.trunc(Number(slotCapacityDraft));
    setSavingSeatConfig(true);
    setErrorMessage('');
    setSeatNotice('');
    try {
      const updated = await salonBookingService.updateSlotCapacity(parsed);
      setSlotCapacity(updated.slotCapacity);
      setSlotCapacityDraft(String(updated.slotCapacity));
      await refreshSlots();
      setSeatNotice(`Seat limit updated to ${updated.slotCapacity} seats per time interval.`);
      setTimeout(() => setSeatNotice(''), 3000);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not update seat limit.');
    } finally {
      setSavingSeatConfig(false);
    }
  };

  // Slots with live capacity for the selected date
  const slotCapacities = useMemo(() => {
    if (liveSlots.length > 0) return liveSlots;
    return SALON_TIME_SLOTS.map((slot) => ({
      slot,
      ...salonBookingService.getSlotCapacity(selectedDate, slot, slotCapacity),
    }));
  }, [liveSlots, selectedDate, slotCapacity]);

  const handleSelectSlot = (slotObj) => {
    if (slotObj.isSlotFull || slotObj.remainingSeats <= 0) {
      setErrorMessage(`No seats available in "${slotObj.slot}" (${slotObj.bookedCount}/${slotObj.maxCapacity} booked). Please select another available time interval.`);
      return;
    }
    setErrorMessage('');
    setSelectedTimeSlot(slotObj.slot);
  };

  const todayDateString = new Date().toISOString().split('T')[0];
  const tomorrowDateString = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const nextErrors = {};

    if (selectedServices.length === 0) {
      setErrorMessage('Please select at least one salon service.');
      return;
    }
    if (!pricesReady) { setErrorMessage('Please wait for current service prices to load.'); return; }
    if (!selectedDate || selectedDate < todayDateString) {
      nextErrors.bookingDate = 'Please select today or a future appointment date.';
    }
    if (!selectedTimeSlot) {
      nextErrors.bookingTime = 'Please select an available appointment time slot.';
    }
    const nameErr = validatePersonName(customerName, 'Customer full name');
    if (nameErr) nextErrors.customerName = nameErr;

    const phoneErr = validateBasicPhone(customerPhone, 'Mobile phone number');
    if (phoneErr) nextErrors.customerPhone = phoneErr;

    const notesErr = validateTextLength(notes, 'Special requests / notes', { max: 300 });
    if (notesErr) nextErrors.notes = notesErr;

    if (!['ONLINE_QR', 'CASH_ON_SHOP'].includes(paymentOption)) {
      nextErrors.paymentOption = 'Please select a valid payment method.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMessage(
        nextErrors.bookingDate ||
        nextErrors.bookingTime ||
        nextErrors.customerName ||
        nextErrors.customerPhone ||
        nextErrors.notes ||
        nextErrors.paymentOption,
      );
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);

    try {
      const staffObj = staffList.find((st) => st.id === selectedStaffId);
      const serviceNames = selectedServices.map((srv) => srv.name).join(', ');
      const serviceCategories = Array.from(new Set(selectedServices.map((srv) => srv.category).filter(Boolean))).join(', ');

      const created = await salonBookingService.createBooking({
        businessId: activeSalonId,
        customerName: customerName.trim(),
        customerPhone: sanitizeBasicPhoneInput(customerPhone, 11),
        serviceIds: selectedServices.map((srv) => srv.id),
        serviceId: selectedServices[0].id,
        serviceName: serviceNames,
        serviceCategory: serviceCategories || 'Salon Service',
        durationMinutes: totalDurationMinutes,
        amount: totalPayablePrice,
        bookingDate: selectedDate,
        bookingTime: selectedTimeSlot,
        staffId: staffObj?.id || null,
        staffName: staffObj?.name || 'Any Available Specialist',
        paymentMethod: paymentOption,
        notes: notes.trim()
      });

      setConfirmedBooking(created);
      await refreshSlots();
    } catch (err) {
      setErrorMessage(err.message || 'Could not complete booking.');
      await refreshSlots();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-12 font-sans text-[#2B1409]">
      <div className="w-full space-y-5">
        {/* ── Sticky Fixed Top Salon Appointment Header Card ── */}
        <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-2 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm space-y-3">
          {!isOwnerPanel && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigate('/customer/dashboard')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] hover:bg-[#FAF4EC] text-[#2B1409] text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#C25216]" />
                <span>Back to Explore Salons</span>
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_6px_22px_rgba(74,35,15,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#F5D8BC] text-[#C25216] text-[11px] font-extrabold">
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Walk-in & Client Appointment Desk</span>
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#331507]">
                {activeSalon.name}
              </h1>

              {activeSalon.tagline && (
                <p className="text-xs sm:text-[13px] text-[#6F5444] max-w-2xl">
                  {activeSalon.tagline}
                </p>
              )}

              {(activeSalon.address || activeSalon.timings) && (
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#7D6252] pt-0.5">
                  {activeSalon.address && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C25216] shrink-0" />
                      <span>{activeSalon.address}</span>
                    </span>
                  )}
                  {activeSalon.timings && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#C25216] shrink-0" />
                      <span>{activeSalon.timings}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF4EC] border border-[#E8D7C6] text-xs space-y-1 shrink-0">
              <div className="flex items-center gap-1.5 font-extrabold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Live Chair Capacity</span>
              </div>
              <p className="text-[11px] text-[#6F5444] font-medium">
                Max {slotCapacity} seats per time interval
              </p>
              <p className="text-[10.5px] text-[#C25216] font-bold">Instant Slot Sync (Walk-in & App)</p>
            </div>
          </div>
        </div>

        {/* ── BOOKING CONFIRMATION SCREEN (Shown after successful booking) ── */}
        {confirmedBooking ? (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl p-6 sm:p-8 space-y-6 animate-scaleUp">
            <div className="text-center space-y-2 pb-4 border-b border-slate-100">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <h2 className="text-2xl font-black text-slate-900">Appointment Booked Successfully!</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your appointment at <strong>{activeSalon.name}</strong> has been received and confirmed in the salon management system.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Booking Reference</span>
                <p className="text-lg font-black text-rose-600 font-mono">{confirmedBooking.bookingNumber}</p>
                <div className="text-xs text-slate-600 space-y-1 pt-1">
                  <p><span className="font-bold">Customer:</span> {confirmedBooking.customerName}</p>
                  <p><span className="font-bold">Phone:</span> +91 {confirmedBooking.customerPhone}</p>
                  {confirmedBooking.notes && (
                    <p><span className="font-bold">Notes:</span> {confirmedBooking.notes}</p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Service & Schedule</span>
                <p className="text-base font-extrabold text-slate-900">{confirmedBooking.serviceName}</p>
                <div className="text-xs text-slate-600 space-y-1 pt-1">
                  <p className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Calendar className="w-3.5 h-3.5 text-rose-500" />
                    <span>{confirmedBooking.bookingDate} at {confirmedBooking.bookingTime}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Duration: {confirmedBooking.durationMinutes} mins</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>Assigned Stylist: {confirmedBooking.staffName}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-rose-600">Total Payable</span>
                <p className="text-xl font-black text-slate-900 font-mono">
                  ₹{confirmedBooking.amount}
                </p>
                <span className="text-[11px] text-slate-500 font-medium">
                  Payment Mode: {confirmedBooking.paymentMethod === 'ONLINE_QR' ? 'UPI / Online QR' : 'Cash on Counter'}
                </span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                CONFIRMED
              </span>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setSelectedTimeSlot('');
                  setNotes('');
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors text-center"
              >
                Book Another Service
              </button>
              <button
                type="button"
                onClick={() => navigate(isOwnerPanel ? '/salon/bookings' : '/customer/dashboard')}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#6E2E0B] text-white font-extrabold text-xs shadow-md transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isOwnerPanel ? 'Go to All Appointments' : 'Return to App Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* ── MAIN BOOKING STEPS FORM ── */
          <form onSubmit={handleConfirmBooking} noValidate className="space-y-6">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* ── STEP 1: SELECT SALON SERVICES (MULTI-SELECT) ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Select Salon Grooming Services (Select Multiple)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Tap one or more services from {activeSalon.name}’s live service menu
                    </p>
                  </div>
                </div>
                {selectedServices.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                      {selectedServices.length} selected · {totalDurationMinutes}m
                    </span>
                    <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                      ₹{totalPayablePrice}
                    </span>
                  </div>
                )}
              </div>

              {selectedServices.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 bg-rose-50/50 border border-rose-100 rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-extrabold text-rose-700">Selected:</span>
                  {selectedServices.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleServiceSelection(srv.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-rose-200 text-[11px] font-bold text-slate-800 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Click to remove service"
                    >
                      <span>{srv.name} (₹{servicePayablePrice(srv)})</span>
                      <span className="text-rose-500 font-black">×</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {services.map((srv) => {
                  const isSelected = selectedServiceIds.includes(srv.id);
                  const finalPrice = servicePayablePrice(srv);

                  return (
                    <div
                      key={srv.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      onClick={() => toggleServiceSelection(srv.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleServiceSelection(srv.id);
                        }
                      }}
                      className={`cursor-pointer rounded-2xl p-4 border transition-all text-left flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-500/20 shadow-sm'
                          : 'border-slate-200 hover:border-rose-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div onClick={e => e.stopPropagation()}><ServiceMediaGallery media={srv.media || []} compact /></div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                            {srv.category}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{srv.durationMinutes}m</span>
                          </span>
                        </div>
                        <h4 className="font-extrabold text-xs text-slate-900 pt-1 line-clamp-1">
                          {srv.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {srv.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono font-black text-sm text-slate-900">
                            ₹{finalPrice}
                          </span>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                            isSelected
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 2: SELECT DATE & TIME SLOT (OWNER-CONFIGURABLE LIVE SEATS) ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Choose Date & Appointment Time
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Live seats synced across Walk-in & Mobile App ({slotCapacity} seats per interval)
                    </p>
                  </div>
                </div>

                {isOwnerPanel && (
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                    <label htmlFor="salon-slot-seats" className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      Seats / Slot:
                    </label>
                    <input
                      id="salon-slot-seats"
                      type="number"
                      min={1}
                      max={100}
                      value={slotCapacityDraft}
                      onChange={(e) => setSlotCapacityDraft(e.target.value)}
                      className="w-14 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-extrabold text-slate-900 text-center"
                    />
                    <button
                      type="button"
                      disabled={savingSeatConfig}
                      onClick={handleSaveSlotCapacity}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {savingSeatConfig ? 'Saving...' : 'Set'}
                    </button>
                  </div>
                )}
              </div>

              {seatNotice && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  {seatNotice}
                </div>
              )}

              {/* Date Quick Pickers */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Appointment Date:
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayDateString)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedDate === todayDateString
                        ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Today ({todayDateString})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(tomorrowDateString)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedDate === tomorrowDateString
                        ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Tomorrow ({tomorrowDateString})
                  </button>
                  <div className="relative">
                    <input
                      type="date"
                      min={todayDateString}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Slots Grid */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Available Time Slots on {selectedDate}:
                  </label>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {loadingSlots ? 'Syncing seats…' : `(Max ${slotCapacity} Seats / Slot · Released when service completes)`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {slotCapacities.map((slotObj) => {
                    const isSelected = selectedTimeSlot === slotObj.slot;
                    const isFull = slotObj.isSlotFull || slotObj.remainingSeats <= 0;

                    return (
                      <button
                        key={slotObj.slot}
                        type="button"
                        disabled={isFull}
                        onClick={() => handleSelectSlot(slotObj)}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                          isFull
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                            : isSelected
                            ? 'bg-rose-500 text-white border-rose-500 shadow-md ring-2 ring-rose-500/20 scale-[1.02]'
                            : 'bg-white border-slate-200 hover:border-rose-400 text-slate-800 hover:bg-rose-50/20'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-extrabold text-xs">{slotObj.slot}</span>
                          <Clock
                            className={`w-3.5 h-3.5 ${
                              isSelected ? 'text-white' : 'text-slate-400'
                            }`}
                          />
                        </div>

                        <div className="mt-2 text-[10px] font-bold">
                          {isFull ? (
                            <span className="text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded-md">
                              No seat available ({slotObj.bookedCount}/{slotObj.maxCapacity})
                            </span>
                          ) : (
                            <span
                              className={`${
                                isSelected ? 'text-rose-100' : 'text-emerald-600'
                              }`}
                            >
                              {slotObj.remainingSeats} / {slotObj.maxCapacity} seats left
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── STEP 3: PREFERRED SPECIALIST (OPTIONAL) ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Select Stylist or Specialist
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Optionally request your favorite salon master
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedStaffId('')}
                  className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-all text-left min-w-[155px] max-w-[215px] ${
                    selectedStaffId === ''
                      ? 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-500/20 shadow-xs'
                      : 'border-slate-200 hover:border-rose-300 bg-white'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-slate-900 leading-tight truncate">Any Available Specialist</p>
                    <p className="text-[10px] text-slate-500 leading-tight truncate">Fastest chair assignment</p>
                  </div>
                </button>

                {staffList.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStaffId(st.id)}
                    className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-all text-left min-w-[155px] max-w-[215px] ${
                      selectedStaffId === st.id
                        ? 'border-rose-500 bg-rose-50/60 ring-2 ring-rose-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-rose-300 bg-white'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0 shadow-xs">
                      {st.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-slate-900 leading-tight truncate">{st.name}</p>
                      <p className="text-[10px] text-slate-500 leading-tight truncate">{st.role || 'Hair & Spa Specialist'}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* ── STEP 4: CUSTOMER DETAILS & PAYMENT OPTION ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Your Contact Details & Payment Option
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Appointment confirmation will be sent to your mobile
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Your Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="E.g., Aarav Sharma (letters only)"
                      value={customerName}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const cleaned = sanitizePersonNameInput(raw, 80);
                        setCustomerName(cleaned);
                        const err = /\d/.test(raw)
                          ? 'Full name cannot contain numbers.'
                          : cleaned.trim()
                          ? validatePersonName(cleaned, 'Customer full name')
                          : '';
                        setFieldErrors((prev) => ({ ...prev, customerName: err }));
                      }}
                      onBlur={() => {
                        setFieldErrors((prev) => ({
                          ...prev,
                          customerName: validatePersonName(customerName, 'Customer full name'),
                        }));
                      }}
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border font-bold text-slate-800 focus:outline-none focus:ring-2 ${
                        fieldErrors.customerName
                          ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600'
                          : 'border-slate-300 focus:ring-rose-500/20 focus:border-rose-500'
                      }`}
                      required
                    />
                  </div>
                  {fieldErrors.customerName ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-600">{fieldErrors.customerName}</p>
                  ) : (
                    <p className="mt-1 text-[10px] text-slate-400">Letters only — numbers are not allowed in names.</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">
                      Mobile Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <span className={`text-[10px] font-mono font-bold ${customerPhone.length >= 10 && customerPhone.length <= 11 ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {customerPhone.length}/11 digits
                    </span>
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      placeholder="10 or 11-digit phone number"
                      value={customerPhone}
                      onChange={(e) => {
                        const cleaned = sanitizeBasicPhoneInput(e.target.value, 11);
                        setCustomerPhone(cleaned);
                        setFieldErrors((prev) => ({
                          ...prev,
                          customerPhone: cleaned ? validateBasicPhone(cleaned, 'Mobile phone number') : '',
                        }));
                      }}
                      onBlur={() => {
                        setFieldErrors((prev) => ({
                          ...prev,
                          customerPhone: validateBasicPhone(customerPhone, 'Mobile phone number'),
                        }));
                      }}
                      className={`w-full pl-9 pr-3 py-2.5 rounded-xl border font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 ${
                        fieldErrors.customerPhone
                          ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600'
                          : 'border-slate-300 focus:ring-rose-500/20 focus:border-rose-500'
                      }`}
                      required
                    />
                  </div>
                  {fieldErrors.customerPhone ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-600">{fieldErrors.customerPhone}</p>
                  ) : (
                    <p className="mt-1 text-[10px] text-slate-400">Enter 10 or 11 numeric digits only.</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Special Requests / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">{notes.length}/300</span>
                </div>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="E.g., Low fade haircut with extra beard oil massage"
                  value={notes}
                  onChange={(e) => {
                    const nextNotes = e.target.value.slice(0, 300);
                    setNotes(nextNotes);
                    setFieldErrors((prev) => ({
                      ...prev,
                      notes: validateTextLength(nextNotes, 'Special requests / notes', { max: 300 }),
                    }));
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-slate-800 focus:outline-none focus:ring-2 ${
                    fieldErrors.notes
                      ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500/20 focus:border-rose-600'
                      : 'border-slate-300 focus:ring-rose-500/20 focus:border-rose-500'
                  }`}
                />
                {fieldErrors.notes && (
                  <p className="mt-1 text-[11px] font-bold text-rose-600">{fieldErrors.notes}</p>
                )}
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700">
                  Select Payment Preference:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setPaymentOption('ONLINE_QR')}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                      paymentOption === 'ONLINE_QR'
                        ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-emerald-300 bg-white'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Pay via UPI / Online QR
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Instant digital QR scan using GPay, PhonePe or Paytm
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={() => setPaymentOption('CASH_ON_SHOP')}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                      paymentOption === 'CASH_ON_SHOP'
                        ? 'border-amber-500 bg-amber-50/40 ring-2 ring-amber-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-amber-300 bg-white'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Cash on Salon Counter
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Pay with cash directly after your service is completed
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Code Presentation if ONLINE_QR selected */}
              {paymentOption === 'ONLINE_QR' && selectedServices.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
                  <div className="space-y-1 text-center sm:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Scan & Pay on Checkout
                    </span>
                    <p className="text-sm font-extrabold text-white">
                      Scan salon QR code using any UPI app
                    </p>
                    <p className="text-[11px] text-slate-300">
                      Amount ({selectedServices.length} {selectedServices.length === 1 ? 'service' : 'services'}): ₹{totalPayablePrice} (GST included where applicable)
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white text-slate-900 flex items-center justify-center shadow-md shrink-0">
                    <QrCode className="w-16 h-16 text-slate-900" />
                  </div>
                </div>
              )}
            </div>

            {/* ── SUBMIT BUTTON ── */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !pricesReady}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-600 hover:from-rose-700 hover:to-pink-700 text-white font-black text-sm shadow-xl shadow-rose-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Reserving Slot...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>
                      Confirm Appointment Booking ({selectedServices.length} {selectedServices.length === 1 ? 'service' : 'services'} · ₹{totalPayablePrice})
                    </span>
                  </>
                )}
              </button>
              <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
                🔒 Free cancellation up to 1 hour before appointment. Zero booking fees.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
