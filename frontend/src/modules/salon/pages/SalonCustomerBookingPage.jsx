import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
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
  Receipt
} from 'lucide-react';
import { salonServiceService } from '../services/salonServiceService';
import { salonStaffService } from '../services/salonStaffService';
import {
  salonBookingService,
  SALON_TIME_SLOTS,
  MAX_SLOT_CAPACITY
} from '../services/salonBookingService';

export default function SalonCustomerBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Catalog Data
  const [services, setServices] = useState([]);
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

  const handleConfirmBooking = (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedService) {
      setErrorMessage('Please select a salon service.');
      return;
    }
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
      const servicePrice = Number(selectedService.offerPrice || selectedService.price) || 0;

      const created = salonBookingService.createBooking({
        customerName,
        customerPhone,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        serviceCategory: selectedService.category,
        durationMinutes: selectedService.durationMinutes,
        amount: servicePrice,
        bookingDate: selectedDate,
        bookingTime: selectedTimeSlot,
        staffId: staffObj ? staffObj.id : null,
        staffName: staffObj ? staffObj.name : 'Any Available Stylist',
        staffRole: staffObj ? staffObj.role : 'Salon Specialist',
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
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* ── Top Header ── */}
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/salon/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Salon Dashboard</span>
          </Link>

          <Link
            to="/salon/bookings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-extrabold transition-all"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>View Salon Bookings Dashboard</span>
          </Link>
        </div>

        {/* ── Salon Storefront Hero Banner ── */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-rose-950 text-white rounded-3xl p-6 sm:p-7 shadow-lg border border-slate-700/60 relative overflow-hidden">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-bold">
                <Scissors className="w-3.5 h-3.5 text-rose-400" />
                <span>Customer Appointment Booking</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Luxe Salon & Spa Studio
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                Choose your desired salon grooming service, pick your preferred time slot, and confirm with instant online QR or cash at counter.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Live Slot Capacity</span>
              </div>
              <p className="text-[11px] text-slate-300">Max 5 Bookings per Time Slot</p>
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
                Your appointment at Luxe Salon & Spa has been received and confirmed in the salon management system.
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
                <span className="text-[10px] font-bold uppercase text-slate-500">Payment Status</span>
                <p className="text-xs font-extrabold text-slate-800 mt-0.5">
                  {confirmedBooking.paymentMethod === 'ONLINE_QR' ? '✓ Paid Online via UPI QR Code' : '⏳ Cash on Shop (Pay after Service)'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-500">Total Amount</span>
                <p className="text-xl font-black text-slate-900 font-mono">
                  ₹{Number(confirmedBooking.amount).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setSelectedTimeSlot('');
                  setNotes('');
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors text-center"
              >
                Book Another Appointment
              </button>
              <Link
                to="/salon/bookings"
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all text-center flex items-center justify-center gap-2"
              >
                <span>View in All Bookings</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* ── MAIN BOOKING STEPS FORM ── */
          <form onSubmit={handleConfirmBooking} className="space-y-6">
            {/* Error Message */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* ── STEP 1: SELECT SALON SERVICE ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">1</span>
                  <h2 className="text-sm font-extrabold text-slate-900">Select Desired Salon Service</h2>
                </div>
                <span className="text-xs font-bold text-slate-400">
                  {services.length} Services Available
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {services.map((srv) => {
                  const isSelected = selectedServiceId === srv.id;
                  const regPrice = Number(srv.price) || 0;
                  const offPrice = Number(srv.offerPrice) || 0;
                  const hasDiscount = offPrice > 0 && regPrice > offPrice;

                  return (
                    <div
                      key={srv.id}
                      onClick={() => {
                        setSelectedServiceId(srv.id);
                        setErrorMessage('');
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group relative ${
                        isSelected
                          ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}

                      <div className="space-y-1.5 pr-6">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {srv.category}
                        </span>
                        <h3 className="text-xs font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors">
                          {srv.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {srv.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-rose-500" />
                          <span>{srv.durationMinutes}m</span>
                        </span>

                        <div className="flex items-baseline gap-1 font-mono">
                          <span className="font-black text-sm text-slate-900">
                            ₹{hasDiscount ? offPrice.toLocaleString('en-IN') : regPrice.toLocaleString('en-IN')}
                          </span>
                          {hasDiscount && (
                            <span className="text-[10px] text-slate-400 line-through">
                              ₹{regPrice.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 2: SELECT DATE & TIME SLOT (MAX 5 PER INTERVAL CAPACITY) ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">2</span>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">Choose Appointment Time Slot</h2>
                    <p className="text-[11px] text-slate-500">Max 5 appointments allowed per time slot interval</p>
                  </div>
                </div>

                {/* Date Quick Pickers */}
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayDateString)}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                      selectedDate === todayDateString
                        ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(tomorrowDateString)}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                      selectedDate === tomorrowDateString
                        ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Tomorrow
                  </button>
                  <input
                    type="date"
                    min={todayDateString}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  />
                </div>
              </div>

              {/* Time Slots Grid with Capacity Indicator */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {slotCapacities.map((slotObj) => {
                  const isSelected = selectedTimeSlot === slotObj.slot;
                  const isFull = slotObj.isSlotFull;

                  return (
                    <div
                      key={slotObj.slot}
                      onClick={() => !isFull && handleSelectSlot(slotObj)}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        isFull
                          ? 'bg-rose-50/60 border-rose-200 text-rose-400 cursor-not-allowed opacity-75'
                          : isSelected
                          ? 'bg-rose-500 text-white border-rose-500 shadow-md ring-2 ring-rose-500/30 cursor-pointer'
                          : 'bg-white hover:border-rose-300 hover:bg-rose-50/30 border-slate-200 text-slate-800 cursor-pointer shadow-2xs'
                      }`}
                    >
                      <p className={`text-xs font-black font-mono ${isSelected ? 'text-white' : isFull ? 'text-rose-500' : 'text-slate-900'}`}>
                        {slotObj.slot}
                      </p>

                      <div className="mt-1.5">
                        {isFull ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>Slot Full (5/5)</span>
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : slotObj.bookedCount > 0
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {slotObj.remainingSlots}/{MAX_SLOT_CAPACITY} left
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 3: PREFERRED SPECIALIST / STYLIST ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">3</span>
                  <h2 className="text-sm font-extrabold text-slate-900">Select Preferred Stylist (Optional)</h2>
                </div>
                <span className="text-xs text-slate-400 font-semibold">Active Specialists</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div
                  onClick={() => setSelectedStaffId('')}
                  className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedStaffId === ''
                      ? 'border-rose-500 bg-rose-50/40 text-rose-900 font-bold shadow-xs'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Users className="w-5 h-5 mx-auto text-rose-500 mb-1" />
                  <p className="text-xs font-bold">Any Available Stylist</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Quickest service</p>
                </div>

                {staffList.map((st) => {
                  const isSelected = selectedStaffId === st.id;
                  return (
                    <div
                      key={st.id}
                      onClick={() => setSelectedStaffId(st.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/40 text-rose-900 font-bold shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <User className="w-5 h-5 mx-auto text-slate-500 mb-1" />
                      <p className="text-xs font-bold text-slate-900 truncate">{st.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{st.role}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 4: CUSTOMER DETAILS ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">4</span>
                <h2 className="text-sm font-extrabold text-slate-900">Your Contact Details</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      maxLength="10"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                      required
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Special Instructions / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Low fade cut, organic conditioner, wedding makeup preference..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  />
                </div>
              </div>
            </div>

            {/* ── STEP 5: PAYMENT OPTION ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center">5</span>
                  <h2 className="text-sm font-extrabold text-slate-900">Select Payment Method</h2>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Payable Amount</span>
                  <p className="text-base font-black text-slate-900 font-mono">
                    ₹{selectedService ? (Number(selectedService.offerPrice || selectedService.price) || 0).toLocaleString('en-IN') : '0'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Option 1: Online QR Code */}
                <div
                  onClick={() => setPaymentOption('ONLINE_QR')}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    paymentOption === 'ONLINE_QR'
                      ? 'border-emerald-500 bg-emerald-50/30 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <span>Online UPI QR Code</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Fast Confirm</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Scan with GPay, PhonePe, Paytm, or BHIM. Instant confirmation.
                      </p>
                    </div>
                  </div>

                  {paymentOption === 'ONLINE_QR' && (
                    <div className="mt-4 p-3 bg-white rounded-xl border border-emerald-200 text-center space-y-2">
                      <div className="w-28 h-28 mx-auto bg-slate-900 p-2 rounded-xl flex items-center justify-center text-white">
                        <QrCode className="w-20 h-20 text-white" />
                      </div>
                      <p className="text-[10px] font-mono text-slate-600 font-bold">
                        UPI: salonpay@upi • ₹{selectedService ? (Number(selectedService.offerPrice || selectedService.price) || 0).toLocaleString('en-IN') : '0'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setQrConfirmed(true)}
                        className={`w-full py-1.5 rounded-lg text-xs font-bold transition-all ${
                          qrConfirmed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300'
                        }`}
                      >
                        {qrConfirmed ? '✓ Payment Scanned & Verified' : 'Tap to Simulate QR Payment Verified'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Option 2: Cash on Shop */}
                <div
                  onClick={() => setPaymentOption('CASH_ON_SHOP')}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    paymentOption === 'CASH_ON_SHOP'
                      ? 'border-amber-500 bg-amber-50/30 ring-2 ring-amber-500/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <span>Cash on Shop Counter</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">Pay at Salon</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Book now without paying online. Pay cash or UPI at the salon counter after your service is completed.
                      </p>
                    </div>
                  </div>

                  {paymentOption === 'CASH_ON_SHOP' && (
                    <div className="mt-4 p-3 bg-white rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>Slot Reserved Instantly</span>
                      </p>
                      <p className="text-[11px] text-slate-600">
                        The salon owner will complete payment collection when your service concludes.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── SUBMIT CTA ── */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Booking Summary</span>
                <p className="text-xs font-extrabold text-slate-800">
                  {selectedService ? selectedService.name : 'Select a service'} • {selectedTimeSlot || 'Select time slot'} on {selectedDate}
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !selectedTimeSlot}
                className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-black text-sm shadow-lg shadow-rose-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Confirming Appointment...'
                    : paymentOption === 'ONLINE_QR'
                    ? 'Pay & Confirm Appointment'
                    : 'Confirm Booking (Cash on Shop)'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

