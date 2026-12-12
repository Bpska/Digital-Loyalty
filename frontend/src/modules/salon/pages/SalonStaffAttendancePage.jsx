import { useWorkforce } from '@/modules/workforce/useWorkforce';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Filter,
  Check,
  IndianRupee,
  User,
  Phone,
  Briefcase
} from 'lucide-react';
import {
  salonStaffService,
  formatMonthKey,
  parseMonthKey,
  getDaysInMonth
} from '../services/salonStaffService';

const STATUS_CONFIG = {
  PRESENT: {
    code: 'P',
    label: 'Present',
    bg: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800',
    badge: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500'
  },
  ABSENT: {
    code: 'A',
    label: 'Absent / Leave',
    bg: 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-800',
    badge: 'bg-rose-600 text-white',
    dot: 'bg-rose-500'
  },
  HALF_DAY: {
    code: 'HD',
    label: 'Half Day',
    bg: 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800',
    badge: 'bg-amber-600 text-white',
    dot: 'bg-amber-500'
  },
  OFF: {
    code: 'Off',
    label: 'Weekly Off',
    bg: 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700',
    badge: 'bg-slate-600 text-white',
    dot: 'bg-slate-400'
  },
  UNMARKED: {
    code: '-',
    label: 'Not Marked',
    bg: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-400',
    badge: 'bg-slate-200 text-slate-600',
    dot: 'bg-slate-300'
  }
};

export default function SalonStaffAttendancePage({ industryLabel = 'salon' }) {
  const workforce = useWorkforce();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStaffId = searchParams.get('staffId');

  // Month navigation state "YYYY-MM"
  const [currentMonthKey, setCurrentMonthKey] = useState(() => formatMonthKey(new Date()));
  const [staffList, setStaffList] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [attendanceMap, setAttendanceMap] = useState({});

  // Active day selection for quick marking modal/drawer
  const [editingDay, setEditingDay] = useState(null);

  // Load staff
  useEffect(() => {
    const load = async () => {
      const list = salonStaffService.getAllStaff();
      setStaffList(list);
      const live = await salonStaffService.fetchLiveStaff();
      const effective = Array.isArray(live) ? live : list;
      setStaffList(effective);
      if (effective.length > 0) {
        if (requestedStaffId && effective.some((s) => String(s.id) === String(requestedStaffId))) {
          setSelectedStaffId(requestedStaffId);
        } else {
          setSelectedStaffId((prev) => prev || effective[0].id);
        }
      }
    };
    workforce.run(load);
  }, [requestedStaffId]);

  // Load attendance when staff or month changes
  const refreshAttendance = () => {
    if (!selectedStaffId) return;
    const att = salonStaffService.getStaffAttendance(selectedStaffId, currentMonthKey);
    setAttendanceMap({ ...att });
  };

  useEffect(() => {
    workforce.run(async () => { await salonStaffService.fetchLiveAttendance(currentMonthKey); refreshAttendance(); });
  }, [selectedStaffId, currentMonthKey]);

  // Parse month
  const monthInfo = useMemo(() => parseMonthKey(currentMonthKey), [currentMonthKey]);
  const daysInMonth = useMemo(() => {
    return getDaysInMonth(monthInfo.year, monthInfo.monthIndex);
  }, [monthInfo]);

  // First day of week for this month (0: Sunday, 1: Monday, ...)
  const startDayOfWeek = useMemo(() => {
    return new Date(monthInfo.year, monthInfo.monthIndex, 1).getDay();
  }, [monthInfo]);

  // Navigate months
  const handlePrevMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex - 1, 1);
    setCurrentMonthKey(formatMonthKey(d));
  };

  const handleNextMonth = () => {
    const d = new Date(monthInfo.year, monthInfo.monthIndex + 1, 1);
    setCurrentMonthKey(formatMonthKey(d));
  };

  const handleCurrentMonth = () => {
    setCurrentMonthKey(formatMonthKey(new Date()));
  };

  // Active staff details & stats
  const activeStaff = useMemo(() => {
    return staffList.find((s) => String(s.id) === String(selectedStaffId)) || null;
  }, [staffList, selectedStaffId]);

  const stats = useMemo(() => {
    if (!selectedStaffId) {
      return {
        totalDaysInMonth: daysInMonth,
        presentDays: 0,
        absentDays: 0,
        halfDays: 0,
        offDays: 0,
        unmarkedDays: daysInMonth,
        effectivePresentDays: 0,
        attendancePercentage: 0
      };
    }
    return salonStaffService.calculateAttendanceStats(selectedStaffId, currentMonthKey);
  }, [selectedStaffId, currentMonthKey, attendanceMap, daysInMonth]);

  // Change day attendance
  const handleMarkDay = (dayNum, newStatus) => workforce.run(async () => {
    if (!selectedStaffId) return;
    await salonStaffService.setDayAttendance(selectedStaffId, currentMonthKey, dayNum, newStatus);
    refreshAttendance();
    setEditingDay(null);
  });

  // Toggle day attendance on quick click
  const handleToggleDay = (dayNum) => {
    const current = attendanceMap[dayNum] || 'UNMARKED';
    const cycle = {
      UNMARKED: 'PRESENT',
      PRESENT: 'ABSENT',
      ABSENT: 'HALF_DAY',
      HALF_DAY: 'OFF',
      OFF: 'PRESENT'
    };
    handleMarkDay(dayNum, cycle[current] || 'PRESENT');
  };

  // Quick actions
  const [weeklyOffDay, setWeeklyOffDay] = useState('');
  const handleMarkAllWeekdaysPresent = () => workforce.run(async () => {
    if (!selectedStaffId) return;
    const days = {};
    for (let day = 1; day <= daysInMonth; day++) {
      const weekday = new Date(monthInfo.year, monthInfo.monthIndex, day).getDay();
      days[day] = weeklyOffDay !== '' && weekday === Number(weeklyOffDay) ? 'OFF' : 'PRESENT';
    }
    await salonStaffService.saveAttendance(selectedStaffId, currentMonthKey, days);
    refreshAttendance();
  });

  const handleMarkTodayPresent = () => {
    if (!selectedStaffId) return;
    const now = new Date();
    const todayKey = formatMonthKey(now);
    if (todayKey === currentMonthKey) {
      handleMarkDay(now.getDate(), 'PRESENT');
    } else {
      alert(`Today is in ${parseMonthKey(todayKey).label}. Please switch to ${parseMonthKey(todayKey).label} to mark today.`);
    }
  };

  return (
    <div className="w-full space-y-5 pb-12 font-sans">
      {/* ── Top Header ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-4 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] text-xs font-extrabold mb-1">
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Staff Attendance Subsection</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Staff Monthly Attendance
          </h1>
          <p className="text-xs text-slate-500">
            Track and mark daily attendance for all staff with monthly calendar grids and leave tracking.
          </p>
        </div>

        {/* Month Selector & Controls */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-2xl p-1 shadow-xs">
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-extrabold text-slate-800 min-w-[130px] text-center font-mono">
              {monthInfo.label}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleCurrentMonth}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            Current Month
          </button>
        </div>
      </div>

      {/* ── Staff Selector Pills ── */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-2">
        <span className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider block">
          Select Staff Member to View / Mark Attendance:
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {staffList.map((s) => {
            const isSelected = String(s.id) === String(selectedStaffId);
            return (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedStaffId(s.id);
                  setSearchParams({ staffId: s.id });
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all shrink-0 flex items-center gap-2 ${
                  isSelected
                    ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-500/25 ring-2 ring-rose-500/20'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isSelected ? 'bg-white text-rose-600' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {s.name.slice(0, 1).toUpperCase()}
                </div>
                <span>{s.name}</span>
                <span className={`text-[10px] font-medium ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                  ({s.role})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Active Staff Card & Month Summary Counters ── */}
      {activeStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Staff Info (4 cols) */}
          <div className="lg:col-span-4 p-5 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-md flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-rose-300">
                  Staff Profile
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  {activeStaff.gender} • {activeStaff.age} yrs
                </span>
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-white">{activeStaff.name}</h2>
                <p className="text-xs text-rose-300 font-semibold">{activeStaff.role}</p>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">+91 {activeStaff.phone}</p>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-700/80 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Monthly Base Salary</span>
                <p className="font-extrabold text-emerald-400 font-mono text-sm">
                  Rs. {(activeStaff.baseSalary || 0).toLocaleString('en-IN')}/mo
                </p>
              </div>
              <Link
                to={`${workforce.basePath}/salary/${activeStaff.id}?month=${currentMonthKey}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition-all"
              >
                <span>View Salary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Month Attendance Metrics (8 cols) */}
          <div className="lg:col-span-8 p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {monthInfo.label} Attendance Summary
                </h3>
                <p className="text-[11px] text-slate-500">
                  Calculated dynamically from the days marked in the calendar below.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">Weekly off
              <select aria-label="Weekly off day" value={weeklyOffDay} onChange={event => setWeeklyOffDay(event.target.value)} className="rounded-lg border border-slate-200 bg-white p-2"><option value="">No fixed day</option>{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((day,index) => <option key={day} value={index}>{day}</option>)}</select>
            </label>
            <button
                  onClick={handleMarkAllWeekdaysPresent}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold transition-colors"
                >
                  Mark Weekdays Present
                </button>
                <button
                  onClick={handleMarkTodayPresent}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                >
                  Mark Today
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <span className="text-[10px] font-bold uppercase text-emerald-700">Days Worked</span>
                <p className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                  {stats.presentDays} <span className="text-xs font-semibold text-emerald-600">days</span>
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200">
                <span className="text-[10px] font-bold uppercase text-rose-700">Absent / Leave</span>
                <p className="text-2xl font-extrabold text-rose-800 mt-0.5">
                  {stats.absentDays} <span className="text-xs font-semibold text-rose-600">days</span>
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500">Weekly Offs</span>
                <p className="text-2xl font-extrabold text-slate-800 mt-0.5">
                  {stats.offDays} <span className="text-xs font-semibold text-slate-600">days</span>
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-200">
                <span className="text-[10px] font-bold uppercase text-purple-700">Attendance Rate</span>
                <p className="text-2xl font-extrabold text-purple-800 mt-0.5">
                  {stats.attendancePercentage}%
                </p>
              </div>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] border-t border-slate-100">
              <span className="font-bold text-slate-400">Click a day to toggle:</span>
              {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${config.dot}`} />
                  <span className="font-medium text-slate-700">{config.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Monthly Calendar Grid ── */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-rose-500" />
            <h3 className="text-base font-extrabold text-slate-900">
              {activeStaff?.name || 'Staff'}'s Calendar — {monthInfo.label}
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Total {daysInMonth} Days in Month
          </span>
        </div>

        {/* Day-of-Week Headers */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-extrabold text-slate-400 uppercase tracking-wider py-1">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Blank cells for alignment */}
          {Array.from({ length: startDayOfWeek }).map((_, idx) => (
            <div key={`blank-${idx}`} className="h-20 sm:h-24 rounded-2xl bg-slate-50/50 border border-transparent" />
          ))}

          {/* Actual Month Days */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const statusKey = attendanceMap[dayNum] || 'UNMARKED';
            const statusCfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.UNMARKED;

            // Check if day is today
            const now = new Date();
            const isToday =
              now.getFullYear() === monthInfo.year &&
              now.getMonth() === monthInfo.monthIndex &&
              now.getDate() === dayNum;

            return (
              <div
                key={dayNum}
                onClick={() => handleToggleDay(dayNum)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setEditingDay(dayNum);
                }}
                className={`h-20 sm:h-24 p-2 sm:p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group hover:shadow-md ${
                  statusCfg.bg
                } ${isToday ? 'ring-2 ring-rose-500 shadow-xs' : ''}`}
                title={`Day ${dayNum}: ${statusCfg.label} (Click to toggle)`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-extrabold">{dayNum}</span>
                  {isToday && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-extrabold uppercase">
                      Today
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold shadow-xs ${statusCfg.badge}`}
                  >
                    {statusCfg.code}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 hidden sm:inline">
                    {statusCfg.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Day Marking Quick Popover / Modal ── */}
      {editingDay && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  Mark Attendance for Day {editingDay}
                </h4>
                <p className="text-xs text-slate-500">
                  {monthInfo.monthName} {editingDay}, {monthInfo.year} • {activeStaff?.name}
                </p>
              </div>
              <button
                onClick={() => setEditingDay(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleMarkDay(editingDay, 'PRESENT')}
                className="p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-extrabold text-xs flex flex-col items-center gap-1 transition-all"
              >
                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-xs">P</span>
                <span>Present</span>
              </button>

              <button
                onClick={() => handleMarkDay(editingDay, 'ABSENT')}
                className="p-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-extrabold text-xs flex flex-col items-center gap-1 transition-all"
              >
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs">A</span>
                <span>Absent / Leave</span>
              </button>

              <button
                onClick={() => handleMarkDay(editingDay, 'HALF_DAY')}
                className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-extrabold text-xs flex flex-col items-center gap-1 transition-all"
              >
                <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white text-xs">HD</span>
                <span>Half Day</span>
              </button>

              <button
                onClick={() => handleMarkDay(editingDay, 'OFF')}
                className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-extrabold text-xs flex flex-col items-center gap-1 transition-all"
              >
                <span className="px-2 py-0.5 rounded-md bg-slate-600 text-white text-xs">Off</span>
                <span>Weekly Off</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── All Staff Overview Table for this Month ── */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs space-y-4 p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              All Staff Attendance Overview — {monthInfo.label}
            </h3>
            <p className="text-xs text-slate-500">
              Comparative summary of days attended, leaves, and attendance percentages across your {industryLabel} team.
            </p>
          </div>
          <Link
            to={workforce.basePath + "/salary"}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
          >
            <IndianRupee className="w-3.5 h-3.5 text-blue-600" />
            <span>Go to Staff Salary</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-center">Days Present</th>
                <th className="py-3 px-4 text-center">Leaves (Absent)</th>
                <th className="py-3 px-4 text-center">Weekly Offs</th>
                <th className="py-3 px-4 text-center">Attendance %</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffList.map((st) => {
                const stStats = salonStaffService.calculateAttendanceStats(st.id, currentMonthKey);
                const isSelected = String(st.id) === String(selectedStaffId);
                return (
                  <tr
                    key={st.id}
                    className={`transition-colors ${isSelected ? 'bg-rose-50/40 font-bold' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center">
                          {st.name.slice(0, 1).toUpperCase()}
                        </div>
                        <span className="font-extrabold text-slate-900">{st.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{st.role}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-700">
                      {stStats.presentDays} / {stStats.totalDaysInMonth}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-rose-600">
                      {stStats.absentDays} days
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 font-medium">
                      {stStats.offDays} days
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-extrabold text-[11px]">
                        {stStats.attendancePercentage}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedStaffId(st.id);
                          setSearchParams({ staffId: st.id });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-all"
                      >
                        Open Calendar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
