import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import { ServiceMediaGallery } from '../components/ServiceMedia';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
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
  Receipt,
  MapPin,
  Star,
  ChevronRight
} from 'lucide-react';
import { salonServiceService, servicePayablePrice } from '../services/salonServiceService';
import { salonStaffService } from '../services/salonStaffService';
import {
  salonBookingService,
  SALON_TIME_SLOTS,
  MAX_SLOT_CAPACITY
} from '../services/salonBookingService';

const REGISTERED_SALONS = [
  {
    id: 'b0000000-0000-4000-8000-000000000099',
    name: 'Luxe Salon & Spa',
    tagline: 'Premium Hair Care, Facial Spa & Men/Women Grooming Studio',
    rating: '4.9',
    reviewsCount: '312',
    address: 'Plot #42, KIIT Square, Near Infocity, Patia, Bhubaneswar',
    timings: '09:00 AM – 09:30 PM',
    phone: '+91 98765 43299'
  }
];

export default function SalonCustomerBookingPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const isOwnerPanel = pathname.startsWith('/salon');
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Salon Details
  const initialSalonId = searchParams.get('salonId') || (isOwnerPanel ? user?.businessId || user?.business?.id : null) || 'b0000000-0000-4000-8000-000000000099';
  const paramSalonName = searchParams.get('salonName');

  const [activeSalonId, setActiveSalonId] = useState(initialSalonId);

  const activeSalon = useMemo(() => {
    const found = REGISTERED_SALONS.find((s) => s.id === activeSalonId);
    if (found) {
      if (paramSalonName && found.id === initialSalonId) {
        return { ...found, name: paramSalonName };
      }
      return found;
    }
    return {
      id: 'salon-custom',
      name: paramSalonName || 'Luxe Salon & Spa Studio',
      tagline: 'Premium Hair Care & Wellness Spa Experience',
      rating: '4.9',
      reviewsCount: '150',
      address: 'Main Market Road, City Centre',
      timings: '09:00 AM – 09:00 PM',
      phone: '+91 98765 43210'
    };
  }, [activeSalonId, paramSalonName, initialSalonId]);

  // Catalog Data
  const [services, setServices] = useState([]);
  const [pricesReady, setPricesReady] = useState(false);
  const [staffList, setStaffList] = useState([]);

  // Flow State
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || '');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentOption, setPaymentOption] = useState('ONLINE_QR'); // ONLINE_QR | CASH_ON_SHOP

  // Online QR Payment Simulation
  const [qrConfirmed, setQrConfirmed] = useState(false);

  // Success Confirmation State
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Load active salon services & staff
    const allServices = salonServiceService.getServices().filter((s) => s.status === 'AVAILABLE');
    setServices(allServices);

    const allStaff = salonStaffService.getAllStaff().filter((s) => s.status === 'ACTIVE');
    setStaffList(allStaff);

    // If param provided, select service
    const paramSrv = searchParams.get('serviceId');
    if (paramSrv && allServices.find((s) => s.id === paramSrv)) {
      setSelectedServiceId(paramSrv);
    } else if (allServices.length > 0 && !selectedServiceId) {
      setSelectedServiceId(allServices[0].id);
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    setStaffList([]);
    salonStaffService.fetchCustomerStaff(activeSalonId).then(rows => {
      if (!cancelled) setStaffList(rows);
    }).catch(() => { if (!cancelled) setErrorMessage('Could not load available staff. Please refresh before booking.'); });
    setPricesReady(false);
    salonServiceService.fetchCustomerServices(activeSalonId).then((list) => {
      if (!cancelled && Array.isArray(list)) { setServices(list); setPricesReady(true); }
    }).catch(() => { if (!cancelled) setErrorMessage('Could not load current service prices. Please refresh before booking.'); });
    return () => { cancelled = true; };
  }, [activeSalonId]);

  // Selected Service Object
  const selectedService = useMemo(() => {
    return services.find((s) => s.id === selectedServiceId) || services[0] || null;
  }, [services, selectedServiceId]);

  // Slots with live capacity for the selected date
  const slotCapacities = useMemo(() => {
    return SALON_TIME_SLOTS.map((slot) => {
      const cap = salonBookingService.getSlotCapacity(selectedDate, slot);
      return {
        slot,
        ...cap
      };
    });
  }, [selectedDate, confirmedBooking]);

  const handleSelectSlot = (slotObj) => {
    if (slotObj.isSlotFull) {
      setErrorMessage(`Time slot "${slotObj.slot}" is already fully booked (${MAX_SLOT_CAPACITY}/${MAX_SLOT_CAPACITY} taken). Please select another available time.`);
      return;
    }
    setErrorMessage('');
    setSelectedTimeSlot(slotObj.slot);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedService) {
      setErrorMessage('Please select a salon service.');
      return;
    }
    if (!pricesReady) { setErrorMessage('Please wait for current service prices to load.'); return; }
    if (!selectedTimeSlot) {
      setErrorMessage('Please select an appointment time slot.');
      return;
    }
    if (!customerName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, '').length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);

    try {
      const staffObj = staffList.find((st) => st.id === selectedStaffId);
      const servicePrice = servicePayablePrice(selectedService);

      const created = await salonBookingService.createBooking({
        businessId: activeSalonId,
        customerName,
        customerPhone,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        serviceCategory: selectedService.category,
        durationMinutes: selectedService.durationMinutes,
        amount: servicePrice,
        bookingDate: selectedDate,
        bookingTime: selectedTimeSlot,
        staffId: staffObj?.id || null,
        staffName: staffObj?.name || 'Any Available Specialist',
        paymentMethod: paymentOption,
        notes: notes.trim()
      });

      setConfirmedBooking(created);
    } catch (err) {
      setErrorMessage(err.message || 'Could not complete booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const todayDateString = new Date().toISOString().split('T')[0];
  const tomorrowDateString = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  return (
    <div className="w-full pb-12 font-sans text-[#2B1409]">
      <div className="w-full space-y-5">
        {/* ── Top Navigation Bar ── */}
        {!isOwnerPanel && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(isOwnerPanel ? '/salon/bookings' : '/customer/dashboard')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E8D7C6] bg-[#FFFDFB] hover:bg-[#FAF4EC] text-[#2B1409] text-xs font-bold transition-all shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#C25216]" />
            <span>{isOwnerPanel ? 'Back to All Appointments' : '← Back to Explore Salons'}</span>
          </button>

          {!isOwnerPanel && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-semibold hidden sm:inline">Selected Salon:</span>
              <select
                value={activeSalonId}
                onChange={(e) => setActiveSalonId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none shadow-xs"
              >
                {REGISTERED_SALONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        )}

        {/* ── Clean Unified Salon Appointment Header Card (No Dark Green Banner) ── */}
        <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 sm:p-6 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#F5D8BC] text-[#C25216] text-[11px] font-extrabold">
                <Scissors className="w-3.5 h-3.5" />
                <span>Walk-in & Client Appointment Desk</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11px] font-extrabold">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                <span>{activeSalon.rating} ({activeSalon.reviewsCount} reviews)</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507]">
              {user?.business?.name || user?.memberships?.[0]?.business?.name || activeSalon.name}
            </h1>

            <p className="text-xs sm:text-[13px] text-[#6F5444] max-w-2xl">
              {activeSalon.tagline}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#7D6252] pt-1">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C25216] shrink-0" />
                <span>{activeSalon.address}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C25216] shrink-0" />
                <span>{activeSalon.timings}</span>
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF4EC] border border-[#E8D7C6] text-xs space-y-1 shrink-0">
            <div className="flex items-center gap-1.5 font-extrabold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Live Chair Capacity</span>
            </div>
            <p className="text-[11px] text-[#6F5444] font-medium">
              Max {MAX_SLOT_CAPACITY} appointments per time slot
            </p>
            <p className="text-[10.5px] text-[#C25216] font-bold">⚡ Instant Slot Confirmation</p>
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
          <form onSubmit={handleConfirmBooking} className="space-y-6">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* ── STEP 1: SELECT SALON SERVICE ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Select Salon Grooming Service
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Choose from {activeSalon.name}’s live service menu
                    </p>
                  </div>
                </div>
                {selectedService && (
                  <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                    ₹{servicePayablePrice(selectedService)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {services.map((srv) => {
                  const isSelected = selectedServiceId === srv.id;
                  const finalPrice = servicePayablePrice(srv);


                  return (
                    <div
                      key={srv.id}
                      onClick={() => setSelectedServiceId(srv.id)}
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
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 2: SELECT DATE & TIME SLOT (CAPACITY 5) ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Choose Date & Appointment Time
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Strict limit of 5 appointments per time interval for zero-wait salon luxury
                    </p>
                  </div>
                </div>
              </div>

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
                    (Max {MAX_SLOT_CAPACITY} Clients / Slot)
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {slotCapacities.map((slotObj) => {
                    const isSelected = selectedTimeSlot === slotObj.slot;
                    const isFull = slotObj.isSlotFull;

                    return (
                      <button
                        key={slotObj.slot}
                        type="button"
                        disabled={isFull}
                        onClick={() => handleSelectSlot(slotObj)}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                          isFull
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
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
                            <span className="text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded-md">
                              Slot Full (5/5)
                            </span>
                          ) : (
                            <span
                              className={`${
                                isSelected ? 'text-rose-100' : 'text-emerald-600'
                              }`}
                            >
                              {slotObj.remaining} / {MAX_SLOT_CAPACITY} seats left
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

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div
                  onClick={() => setSelectedStaffId('')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center gap-3 ${
                    selectedStaffId === ''
                      ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-500/20 shadow-xs'
                      : 'border-slate-200 hover:border-rose-300 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">Any Available Specialist</p>
                    <p className="text-[10px] text-slate-500">Fastest chair assignment</p>
                  </div>
                </div>

                {staffList.map((st) => (
                  <div
                    key={st.id}
                    onClick={() => setSelectedStaffId(st.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center gap-3 ${
                      selectedStaffId === st.id
                        ? 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-rose-300 bg-white'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                      {st.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{st.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{st.role || 'Hair & Spa Specialist'}</p>
                    </div>
                  </div>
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
                      placeholder="E.g., Aarav Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      placeholder="10-digit phone number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Special Requests / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="E.g., Low fade haircut with extra beard oil massage"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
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
              {paymentOption === 'ONLINE_QR' && selectedService && (
                <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
                  <div className="space-y-1 text-center sm:text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Scan & Pay on Checkout
                    </span>
                    <p className="text-sm font-extrabold text-white">
                      Scan salon QR code using any UPI app
                    </p>
                    <p className="text-[11px] text-slate-300">
                      Amount: ₹{servicePayablePrice(selectedService)} (GST included where applicable)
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
                disabled={isSubmitting || !pricesReady || !selectedService || !selectedTimeSlot}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-600 hover:from-rose-700 hover:to-pink-700 text-white font-black text-sm shadow-xl shadow-rose-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Reserving Slot...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>
                      Confirm Appointment Booking (₹{servicePayablePrice(selectedService)})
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
