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
  TrendingUp
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { salonStaffService } from '../services/salonStaffService';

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

  useEffect(() => {
    try {
      const summary = salonStaffService.getSalarySummary();
      const staffList = salonStaffService.getStaffList();
      setStaffSummary({
        totalStaff: staffList.length,
        activeStaff: staffList.filter((s) => s.status === 'ACTIVE').length,
        totalMonthlyPayroll: summary.totalNetPayable,
        monthName: summary.monthName
      });
    } catch {
      // Fallback
    }
  }, []);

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
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-rose-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-700/60 relative overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
            <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
            <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
            <circle cx="400" cy="400" r="120" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-rose-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              <span>Salon Business Owner Panel</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
              {businessName}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Welcome to your dedicated Salon Business Owner Dashboard. Manage staff directory, monthly attendance calendar, base salaries, and net payroll calculations.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2.5 text-xs text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-[10px] text-slate-300 uppercase font-semibold">Active Role</p>
                <p className="font-bold text-white">Business Owner</p>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2.5 text-xs text-white">
              <Calendar className="w-4 h-4 text-rose-300" />
              <div>
                <p className="text-[10px] text-slate-300 uppercase font-semibold">Today</p>
                <p className="font-bold text-white">{currentDate}</p>
              </div>
            </div>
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
              <p className="text-xs text-slate-500">Quick access to staff directory, attendance calendar, and salary ledger</p>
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
          {/* Sub 1: Add Staff */}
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

          {/* Sub 2: All Staff */}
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

          {/* Sub 3: Staff Attendance */}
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

          {/* Sub 4: Staff Salary */}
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

      {/* ── Status Card ── */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border border-rose-200/80 flex items-start gap-4">
        <div className="p-3 rounded-2xl bg-rose-500 text-white shrink-0 shadow-md shadow-rose-500/20">
          <Scissors className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900">Salon Business Owner Workspace Active</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Staff Management section is configured with Add Staff, All Staff, Staff Attendance calendar, and Staff Salary ledger with leave deductions and salary slip generation.
          </p>
        </div>
      </div>
    </div>
  );
}
