import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShieldCheck,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Scissors,
  Users,
  UserPlus,
  CalendarDays,
  IndianRupee,
  ArrowRight,
  TrendingUp,
  PlusCircle,
  Eye,
  Tag,
  Receipt,
  QrCode,
  Award,
  Crown,
  Gift,
  Ticket,
  Sliders,
  Trash2
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { salonStaffService } from '../services/salonStaffService';
import { salonServiceService } from '../services/salonServiceService';
import { salonBookingService } from '../services/salonBookingService';
import { salonLoyaltyService } from '../services/salonLoyaltyService';

export default function SalonDashboardPage() {
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [staffSummary, setStaffSummary] = useState({
    totalStaff: 0,
    activeStaff: 0,
    totalMonthlyPayroll: 0,
    monthName: ''
  });

  const [servicesSummary, setServicesSummary] = useState({
    totalServices: 0,
    availableServices: 0,
    unavailableServices: 0,
    averagePrice: 0
  });

  const [bookingsSummary, setBookingsSummary] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    inProgress: 0,
    completed: 0,
    todayRevenue: 0
  });

  const [paymentsSummary, setPaymentsSummary] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    upiRevenue: 0,
    cashRevenue: 0
  });

  const [loyaltySummary, setLoyaltySummary] = useState({
    totalMembers: 0,
    totalPointsEarned: 0,
    totalPointsRedeemed: 0,
    totalActiveCoupons: 0
  });

  const [recentBookings, setRecentBookings] = useState([]);

  const refreshAllData = async () => {
    try {
      const summary = salonStaffService.getSalarySummary();
      const staffList = salonStaffService.getStaffList();
      setStaffSummary({
        totalStaff: staffList.length,
        activeStaff: staffList.filter((s) => s.status === 'ACTIVE').length,
        totalMonthlyPayroll: summary.totalNetPayable,
        monthName: summary.monthName
      });

      const sSummary = salonServiceService.getSummary();
      setServicesSummary(sSummary);

      const bSummary = salonBookingService.getBookingsSummary();
      setBookingsSummary(bSummary);

      const pSummary = salonBookingService.getPaymentsSummary();
      setPaymentsSummary(pSummary);

      const lSummary = salonLoyaltyService.getLoyaltySummaryStats();
      setLoyaltySummary(lSummary);

      setRecentBookings(salonBookingService.getBookings().slice(0, 5));

      // Fetch live updates from backend API (Postgres)
      const [liveBookings, liveServices, liveStaff, livePayments, liveMembers, liveCoupons] = await Promise.all([
        salonBookingService.fetchLiveBookings(),
        salonServiceService.fetchLiveServices(),
        salonStaffService.fetchLiveStaff(),
        salonBookingService.fetchLivePayments(),
        salonLoyaltyService.fetchLiveMembers(),
        salonLoyaltyService.fetchLiveCoupons(),
      ]);

      if (liveBookings && Array.isArray(liveBookings)) {
        setRecentBookings(liveBookings.slice(0, 5));
        setBookingsSummary(salonBookingService.getBookingsSummary());
      }
      if (livePayments && Array.isArray(livePayments)) {
        setPaymentsSummary(salonBookingService.getPaymentsSummary());
      }
      if (liveServices && Array.isArray(liveServices)) {
        setServicesSummary(salonServiceService.getSummary());
      }
      if (liveStaff && Array.isArray(liveStaff)) {
        const sSummary = salonStaffService.getSalarySummary();
        setStaffSummary({
          totalStaff: liveStaff.length,
          activeStaff: liveStaff.filter((s) => s.status === 'ACTIVE').length,
          totalMonthlyPayroll: sSummary.totalNetPayable,
          monthName: sSummary.monthName
        });
      }
      if (liveMembers && Array.isArray(liveMembers)) {
        setLoyaltySummary(salonLoyaltyService.getLoyaltySummaryStats());
      }
    } catch (_) { }
  };

  useEffect(() => {
    refreshAllData();

    // Gentle polling every 10 seconds for fresh database stats
    const interval = setInterval(() => {
      refreshAllData();
    }, 10000);

    const handleDataChange = () => refreshAllData();
    window.addEventListener('salon_bookings_changed', handleDataChange);
    window.addEventListener('salon_services_changed', handleDataChange);
    window.addEventListener('salon_staff_changed', handleDataChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('salon_bookings_changed', handleDataChange);
      window.removeEventListener('salon_services_changed', handleDataChange);
      window.removeEventListener('salon_staff_changed', handleDataChange);
    };
  }, []);

  const handleQuickApprove = async (bookingId) => {
    await salonBookingService.updateBookingStatus(bookingId, 'CONFIRMED');
    await refreshAllData();
  };

  const handleResetAllData = async () => {
    if (window.confirm('Are you sure you want to remove ALL salon data (staff, services, bookings, payments)? Everything will start completely fresh from 0 in your database.')) {
      try {
        await fetch('/api/v1/business/salon/all-data', { method: 'DELETE' }).catch(() => null);
        await fetch('http://127.0.0.1:4000/api/v1/business/salon/all-data', { method: 'DELETE' }).catch(() => null);
      } catch (_) {}

      if (typeof window !== 'undefined') {
        localStorage.removeItem('salon_staff_members');
        localStorage.removeItem('salon_staff_attendance');
        localStorage.removeItem('salon_staff_salary_payments');
        localStorage.removeItem('klyro_salon_services');
        localStorage.removeItem('klyro_salon_bookings');
        localStorage.removeItem('klyro_salon_payments');
        localStorage.removeItem('klyro_salon_loyalty_members');
        localStorage.removeItem('klyro_salon_loyalty_coupons');
        window.dispatchEvent(new Event('salon_staff_changed'));
        window.dispatchEvent(new Event('salon_services_changed'));
        window.dispatchEvent(new Event('salon_bookings_changed'));
        window.dispatchEvent(new Event('salon_payments_changed'));
        window.dispatchEvent(new Event('storage'));
      }
      refreshAllData();
      alert('All salon data has been wiped clean! All tables are at 0.');
    }
  };

  // Retrieve stored or active business info
  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const businessName =
    user?.business?.name ||
    storedUser?.business?.name ||
    user?.businessName ||
    storedUser?.businessName ||
    'Luxe Salon & Spa';

  const ownerName =
    user?.name ||
    storedUser?.name ||
    'Salon Business Owner';

  const ownerEmail =
    user?.email ||
    storedUser?.email ||
    'salon@heylane.com';

  const ownerPhone =
    user?.phone ||
    storedUser?.phone ||
    '+91 98765 43210';

  const storeLocation =
    activeBranch?.city ||
    user?.business?.address ||
    storedUser?.business?.address ||
    'Main Market Road, City Centre';

  const currentDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 font-sans">
      {/* ── Top Header Banner ── */}
      <div className="bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-900/40 relative overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
            <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
            <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
            <circle cx="400" cy="400" r="120" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-300/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>Salon Business Owner Panel</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
              {businessName}
            </h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Welcome to your dedicated Salon Business Owner Dashboard. Manage staff directory, service catalog, online appointments, and real-time payments ledger.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2.5 text-xs text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <div>
                <p className="text-[10px] text-emerald-100/80 uppercase font-semibold">Active Role</p>
                <p className="font-bold text-white">Business Owner</p>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2.5 text-xs text-white">
              <Calendar className="w-4 h-4 text-emerald-200" />
              <div>
                <p className="text-[10px] text-emerald-100/80 uppercase font-semibold">Today</p>
                <p className="font-bold text-white">{currentDate}</p>
              </div>
            </div>

            <button
              onClick={handleResetAllData}
              className="px-3.5 py-2.5 rounded-2xl bg-danger/80 hover:bg-danger border border-red-400/40 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
              title="Remove all dummy data from PostgreSQL and local cache"
            >
              <Trash2 className="w-4 h-4 text-white" />
              <span>Clean Slate (Reset to 0)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 1. STAFF MANAGEMENT MODULE HIGHLIGHT CARDS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">1. Staff Management</h2>
              <p className="text-xs text-slate-500">Staff directory, monthly attendance calendar, and salary ledger</p>
            </div>
          </div>
          <Link
            to="/salon/staff"
            className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 hover:underline"
          >
            <span>View All Staff</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/salon/staff/new"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <UserPlus className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-rose-600 transition-colors">
                Add Staff
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Fill staff details (name, gender, age, phone no, role, base salary).
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-rose-600">
              <span>Add New Staff</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/staff"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-lg font-black text-indigo-700 font-mono">
                  {staffSummary.totalStaff}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-indigo-600 transition-colors">
                All Staff Directory
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                View complete roster of all staff members created by owner.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-600">
              <span>Open Staff List</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/staff/attendance"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <CalendarDays className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-emerald-600 transition-colors">
                Staff Attendance
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Interactive monthly calendar. Mark present/absent with month filters.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <span>Mark Attendance</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/staff/salary"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-rose-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <span className="text-sm font-black text-amber-700 font-mono">
                  ₹{staffSummary.totalMonthlyPayroll.toLocaleString('en-IN')}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-amber-600 transition-colors">
                Staff Salary
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Base salary, absent deductions, net salary & detailed pay slip cards.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-amber-600">
              <span>View Salary Ledger</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* ── 2. SERVICES MANAGEMENT MODULE HIGHLIGHT CARDS ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center font-bold">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">2. Services Section</h2>
              <p className="text-xs text-slate-500">Manage salon service menu, set pricing & duration, and toggle live availability</p>
            </div>
          </div>
          <Link
            to="/salon/services"
            className="text-xs font-bold text-pink-600 hover:text-pink-700 flex items-center gap-1 hover:underline"
          >
            <span>View All Services</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/salon/services/new"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-pink-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <PlusCircle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-pink-600 transition-colors">
                Add Service
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Add service with name, duration, price, procedure steps, and availability.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-pink-600">
              <span>Create New Service</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/services"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-pink-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                  <Scissors className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black text-emerald-600 font-mono">
                    {servicesSummary.availableServices}
                  </span>
                  <span className="text-xs font-bold text-slate-400">/ {servicesSummary.totalServices} Live</span>
                </div>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-purple-600 transition-colors">
                All Services & Availability
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Toggle service availability on/off, edit prices, and manage active catalog.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-purple-600">
              <span>Manage Service Catalog</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* ── 3. BOOKING MANAGEMENT & 4. PAYMENTS MODULE HIGHLIGHTS ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Module 3: Booking Management */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">3. Booking Management</h2>
                <p className="text-xs text-slate-500">Live app appointments & slot fulfillment</p>
              </div>
            </div>
            <span className="text-xs font-mono font-black text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
              {bookingsSummary.pending} Pending
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Confirmed</span>
              <p className="text-lg font-black text-blue-600 mt-0.5">{bookingsSummary.confirmed}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-bold text-slate-400 uppercase">In-Service</span>
              <p className="text-lg font-black text-purple-600 mt-0.5">{bookingsSummary.inProgress}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Completed</span>
              <p className="text-lg font-black text-emerald-600 mt-0.5">{bookingsSummary.completed}</p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/salon/bookings"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition-all text-center flex items-center justify-center gap-1.5"
            >
              <span>Manage All Bookings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Module 4: Payments Ledger */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">4. Payments Ledger</h2>
                <p className="text-xs text-slate-500">Completed services, online QR & counter collections</p>
              </div>
            </div>
            <span className="text-xs font-mono font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              ₹{paymentsSummary.totalRevenue.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-center gap-1">
                <QrCode className="w-3 h-3 text-emerald-600" />
                <span>UPI / QR</span>
              </span>
              <p className="text-base font-black text-emerald-600 mt-0.5 font-mono">
                ₹{paymentsSummary.upiRevenue.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-center gap-1">
                <IndianRupee className="w-3 h-3 text-amber-600" />
                <span>Cash on Counter</span>
              </span>
              <p className="text-base font-black text-amber-600 mt-0.5 font-mono">
                ₹{paymentsSummary.cashRevenue.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/salon/payments"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all text-center flex items-center justify-center gap-1.5"
            >
              <span>View All Payments & Receipts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ── LIVE MOBILE ORDERS & APPOINTMENTS STREAM ── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Live Customer Bookings & Orders</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  Real-Time Synced
                </span>
              </h2>
              <p className="text-xs text-slate-500">Appointments booked through mobile app appear here instantly</p>
            </div>
          </div>
          <Link
            to="/salon/bookings"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline"
          >
            <span>View Full Bookings Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-xs font-medium">
            No live bookings yet. Customer orders will appear here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentBookings.map((b) => (
              <div key={b.id || b.bookingNumber} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                    💇
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{b.customerName || 'Customer'}</span>
                      <span className="text-[11px] font-mono text-slate-500">({b.customerPhone || 'N/A'})</span>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                        {b.bookingNumber}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-pink-700">{b.serviceName}</span>
                      <span>•</span>
                      <span>{b.bookingDate} at {b.bookingTime}</span>
                      <span>•</span>
                      <span>₹{b.amount} ({b.paymentMethod === 'ONLINE_QR' ? 'UPI Paid' : 'Pay at Salon'})</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${b.status === 'PENDING'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : b.status === 'CONFIRMED'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : b.status === 'IN_PROGRESS'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : b.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}>
                    {b.status}
                  </span>

                  {b.status === 'PENDING' && (
                    <button
                      onClick={() => handleQuickApprove(b.id)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
                    >
                      Approve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 5. SALON LOYALTY & REWARDS MANAGEMENT SECTION ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">5. Loyalty Management Section</h2>
              <p className="text-xs text-slate-500">Reward repeat salon clients, manage VIP tiers, discount vouchers & scannable QR posters</p>
            </div>
          </div>
          <Link
            to="/salon/loyalty"
            className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 hover:underline"
          >
            <span>Open Loyalty Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/salon/loyalty/rules"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-amber-700 transition-colors">
                Loyalty Rules & Tiers
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Configure points accrual (10 pts / ₹100), redemption rates, and Silver/Gold/Platinum tier perks.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-amber-700">
              <span>Edit Point Rules</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/loyalty/members"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-lg font-black text-rose-600 font-mono">
                  {loyaltySummary.totalMembers} Members
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-rose-600 transition-colors">
                Customer Members Directory
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                View client points ledger, issue bonus points, and redeem on counter checkout.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-rose-600">
              <span>Manage Members</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/loyalty/coupons"
            className="group p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                  <Ticket className="w-5 h-5" />
                </div>
                <span className="text-lg font-black text-pink-600 font-mono">
                  {loyaltySummary.totalActiveCoupons} Active
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-pink-600 transition-colors">
                Offers & Promo Vouchers
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Create promotional discount codes (e.g. GLAMOUR20, HAIRCUT99) with min spend rules.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-pink-600">
              <span>View Offers & Coupons</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            to="/salon/loyalty/qr"
            className="group p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-rose-950 text-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between border border-rose-900/40"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-white/10 text-amber-300 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-white mt-3 group-hover:text-amber-300 transition-colors">
                Salon QR Check-in Poster
              </h3>
              <p className="text-xs text-rose-200/80 mt-1">
                Ready-to-print luxury counter poster for client walk-in self-check-in & VIP point rewards.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <span>Print Counter Poster</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* ── Business & Owner Credentials Card ── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-rose-500" />
              <span>Salon Store Profile & Master Details</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Account parameters registered for this Salon Business Owner.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold w-fit">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Owner Account Active</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>Owner Name</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800">{ownerName}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>Owner ID / Email</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800 font-mono">{ownerEmail}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              <span>Contact Phone</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800 font-mono">{ownerPhone}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Business / Brand Name</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800">{businessName}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>Location / City</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800">{storeLocation}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-500" />
              <span>Industry Category</span>
            </span>
            <p className="text-sm font-extrabold text-slate-800">Salon & Spa</p>
          </div>
        </div>
      </div>
    </div>
  );
}
