import CountBadge from '@/shared/components/ui/CountBadge';
import DashboardDatePicker from '@/shared/components/ui/DashboardDatePicker';
import DashboardPeriodFilter from '@/shared/components/ui/DashboardPeriodFilter';
import {
  dashboardDayKey,
  dashboardCalendarDate,
  dashboardPeriodContains,
  formatDashboardDate,
  formatDashboardPeriodLabel,
} from '@/shared/utils/dashboardDate';
import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import {
  Search,
  Calendar,
  CalendarDays,
  ChevronDown,
  Users,
  TrendingUp,
  Scissors,
  CheckCircle2,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  Tag,
  Layers,
  Trophy,
  ArrowRight,
  Zap,
  UserPlus,
  ReceiptIndianRupee as Receipt,
  Clock,
  AlertCircle,
  Check,
  RefreshCw,
  QrCode,
  IndianRupee,
  Sparkles,
  Trash2,
  Plus,
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { getImageUrl } from '@/core/api/httpClient';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { formatMonthKey, salonStaffService } from '../services/salonStaffService';
import { salonServiceService } from '../services/salonServiceService';
import { salonBookingService, SALON_TIME_SLOTS, MAX_SLOT_CAPACITY } from '../services/salonBookingService';
import { salonLoyaltyService } from '../services/salonLoyaltyService';
import { httpClient } from '@/core/api/httpClient';

const CATEGORY_COLORS = ['#F97316', '#FACC15', '#38BDF8', '#22C55E', '#8B5CF6', '#EC4899'];

const formatINR = (val) => {
  const n = Math.round(Number(val) || 0);
  return `₹ ${n.toLocaleString('en-IN')}`;
};

const formatCompactAxis = (val) => {
  const n = Number(val) || 0;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return `₹${n}`;
};

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/** Stacked Coins Icon matching Revenue KPI card */
function CoinsIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <ellipse cx="15" cy="12" rx="9" ry="4" fill="#FDE6C4" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 12V17C6 19.2 10 21 15 21C20 21 24 19.2 24 17V12" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 17V22C6 24.2 10 26 15 26C20 26 24 24.2 24 22V17" stroke="#9A4A17" strokeWidth="1.8" />
      <ellipse cx="23" cy="20" rx="7.5" ry="3.5" fill="#FCD39B" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M15.5 20V25C15.5 26.9 18.8 28.5 23 28.5C27.2 28.5 30.5 26.9 30.5 25V20" fill="#FDE6C4" stroke="#9A4A17" strokeWidth="1.8" />
    </svg>
  );
}

/** Salon Styling Chair SVG Icon for Chair/Slot Occupancy & Appointment Status */
function SalonChairIcon({ className = 'w-7 h-7', stroke = '#1D4ED8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="9" y="5" width="14" height="9" rx="3.5" fill={stroke} fillOpacity="0.16" stroke={stroke} strokeWidth="2" />
      <path d="M7 16H25C25.6 16 26 16.4 26 17V19C26 19.6 25.6 20 25 20H7C6.4 20 6 19.6 6 19V17C6 16.4 6.4 16 7 16Z" stroke={stroke} strokeWidth="2" />
      <path d="M7 13V16M25 13V16M16 20V26M11 26H21" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Mini Sparkline inside Today's Revenue KPI card */
function MiniSparkline({ points = [] }) {
  const safe = points.length >= 2 ? points : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const coords = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * 52 + 2;
    const y = 20 - ((v - min) / span) * 16;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 56 24" className="w-14 h-6 shrink-0" fill="none">
      <polyline
        points={coords.join(' ')}
        stroke="#16A34A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Smart salon service thumbnail */
function ServiceThumbnail({ name = '', category = '', media = [] }) {
  const [failedUrl, setFailedUrl] = useState('');
  const photo = Array.isArray(media) ? media.find(asset => asset.kind === 'IMAGE' && asset.url) : null;
  const photoUrl = photo?.url ? getImageUrl(photo.url) : '';
  if (photoUrl && photoUrl !== failedUrl) {
    return <img src={photoUrl} alt={`${name || 'Salon service'} photo`} loading="lazy" onError={() => setFailedUrl(photoUrl)} className="h-9 w-9 shrink-0 rounded-lg border border-[#E8D2BD] object-cover shadow-2xs" />;
  }
  const lower = `${name} ${category}`.toLowerCase();
  let emoji = '💇';
  let bg = 'from-[#FDE8D0] to-[#F6C89F]';
  if (lower.includes('spa') || lower.includes('massage') || lower.includes('relax')) {
    emoji = '💆';
    bg = 'from-[#E9F7E4] to-[#C6E8BA]';
  } else if (lower.includes('beard') || lower.includes('shav') || lower.includes('men')) {
    emoji = '🧔';
    bg = 'from-[#FFF1D6] to-[#FBD38D]';
  } else if (lower.includes('facial') || lower.includes('skin') || lower.includes('glow') || lower.includes('clean')) {
    emoji = '✨';
    bg = 'from-[#F8E4D8] to-[#E5BEA7]';
  } else if (lower.includes('nail') || lower.includes('mani') || lower.includes('pedi')) {
    emoji = '💅';
    bg = 'from-[#FCE7F3] to-[#F9A8D4]';
  } else if (lower.includes('bridal') || lower.includes('makeup') || lower.includes('party')) {
    emoji = '👰';
    bg = 'from-[#F3E8FF] to-[#D8B4FE]';
  }
  return (
    <div
      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${bg} border border-[#E8D2BD] flex items-center justify-center text-lg shrink-0 shadow-2xs`}
    >
      {emoji}
    </div>
  );
}

/** Parse bookingTime like "09:00 AM", "02:30 PM", or ISO date into 24-hour integer (0..23) */
function parseSlotHour(timeStr, fallbackIso) {
  if (timeStr) {
    const m = String(timeStr)
      .trim()
      .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (m) {
      let hr = parseInt(m[1], 10);
      const mer = (m[3] || '').toUpperCase();
      if (mer === 'PM' && hr < 12) hr += 12;
      if (mer === 'AM' && hr === 12) hr = 0;
      return hr;
    }
  }
  if (fallbackIso) {
    const d = new Date(fallbackIso);
    if (!Number.isNaN(d.getTime())) return d.getHours();
  }
  return 11;
}

function toIsoDateStr(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

export default function SalonDashboardPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loyaltySummary, setLoyaltySummary] = useState({
    totalMembers: 0,
    totalPointsEarned: 0,
    totalPointsRedeemed: 0,
    totalActiveCoupons: 0,
  });
  const [monthlyPayroll, setMonthlyPayroll] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Interactive Period Selectors per Widget (Graph, Pie Chart & Ledger)
  const [dashboardDate, setDashboardDate] = useState(dashboardDayKey);
  const dayLabel = dashboardDate === dashboardDayKey() ? 'Today' : formatDashboardDate(dashboardDate);
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'yesterday' | 'thisWeek' | 'thisMonth' | 'allTime'
  const [dailyRevPeriod, setDailyRevPeriod] = useState('today');
  const [dailyRevCustomDate, setDailyRevCustomDate] = useState(dashboardDayKey);
  const [categoryPeriod, setCategoryPeriod] = useState('today');
  const [categoryCustomDate, setCategoryCustomDate] = useState(dashboardDayKey);
  const [statusPeriod, setStatusPeriod] = useState('today');
  const [statusCustomDate, setStatusCustomDate] = useState(dashboardDayKey);
  const [bookingModePeriod, setBookingModePeriod] = useState('today');
  const [bookingModeCustomDate, setBookingModeCustomDate] = useState(dashboardDayKey);
  const [peakHoursPeriod, setPeakHoursPeriod] = useState('today');
  const [peakHoursCustomDate, setPeakHoursCustomDate] = useState(dashboardDayKey);
  const [weeklyTrendPeriod, setWeeklyTrendPeriod] = useState('thisWeek');
  const [weeklyTrendCustomDate, setWeeklyTrendCustomDate] = useState(dashboardDayKey);
  const [glancePeriod, setGlancePeriod] = useState('today');
  const [glanceCustomDate, setGlanceCustomDate] = useState(dashboardDayKey);

  function changeDashboardDate(date, scope) {
    setDashboardDate(date);
    setKpiScope(scope);
    setDailyRevPeriod(scope);
    setCategoryPeriod(scope);
    setStatusPeriod(scope);
    setBookingModePeriod(scope);
    setPeakHoursPeriod(scope);
    setGlancePeriod(scope);
    if (scope === 'thisMonth') setWeeklyTrendPeriod('thisMonth');
    else setWeeklyTrendPeriod('thisWeek');
  }

  // Header UI states
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const quickActionsRef = useRef(null);

  const refreshInFlight = useRef(false);
  const refreshAllData = useCallback(
    async (silent = false) => {
      if (refreshInFlight.current) return;
      refreshInFlight.current = true;
      if (!silent) setLoading(true);

      try {
        // Hydrate immediately from local cache first
        const localBookings = salonBookingService.getBookings();
        const localPayments = salonBookingService.getPayments();
        const localServices = salonServiceService.getServices();
        const localStaff = salonStaffService.getStaffList();
        const localSal = salonStaffService.getSalarySummary();
        const localLoy = salonLoyaltyService.getLoyaltySummaryStats();

        if (!silent) {
          setBookings(localBookings);
          setPayments(localPayments);
          setServices(localServices);
          setStaffList(localStaff);
          setAttendanceMap(salonStaffService.getAllAttendance());
          setMonthlyPayroll(localSal?.totalNetPayable || 0);
          setLoyaltySummary(localLoy);
        }

        // Fetch live updates from PostgreSQL API
        const currentMonthKey = formatMonthKey();
        const [liveBookings, liveServices, liveStaff, livePayments, liveMembers, , liveAttendance] = await Promise.all([
          salonBookingService.fetchLiveBookings(),
          salonServiceService.fetchLiveServices(),
          salonStaffService.fetchLiveStaff(),
          salonBookingService.fetchLivePayments(),
          salonLoyaltyService.fetchLiveMembers(),
          salonLoyaltyService.fetchLiveCoupons(),
          salonStaffService.fetchLiveAttendance(currentMonthKey).catch(() => null),
        ]);

        const resolvedBookings = Array.isArray(liveBookings) ? liveBookings : localBookings;
        const resolvedPayments = Array.isArray(livePayments) ? livePayments : localPayments;
        const resolvedServices = Array.isArray(liveServices) ? liveServices : localServices;
        const resolvedStaff = Array.isArray(liveStaff) ? liveStaff : localStaff;

        setBookings(resolvedBookings);
        setPayments(resolvedPayments);
        setServices(resolvedServices);
        setStaffList(resolvedStaff);
        if (liveAttendance && typeof liveAttendance === 'object') {
          setAttendanceMap({ ...liveAttendance });
        }

        const updatedSal = salonStaffService.getSalarySummary();
        setMonthlyPayroll(updatedSal?.totalNetPayable || 0);
        if (Array.isArray(liveMembers)) {
          setLoyaltySummary(salonLoyaltyService.getLoyaltySummaryStats());
        }


      } catch (_) {
        // Fallback already populated from local cache
      } finally {
        refreshInFlight.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    refreshAllData(false);
    const interval = setInterval(() => refreshAllData(true), 12000);
    const handleDataChange = () => refreshAllData(true);

    window.addEventListener('salon_bookings_changed', handleDataChange);
    window.addEventListener('salon_services_changed', handleDataChange);
    window.addEventListener('salon_staff_changed', handleDataChange);
    window.addEventListener('salon_payments_changed', handleDataChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('salon_bookings_changed', handleDataChange);
      window.removeEventListener('salon_services_changed', handleDataChange);
      window.removeEventListener('salon_staff_changed', handleDataChange);
      window.removeEventListener('salon_payments_changed', handleDataChange);
    };
  }, [refreshAllData]);

  // Close popovers on outside click
  useEffect(() => {
    const handleDocClick = (e) => {
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) setQuickActionsOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const handleQuickApprove = async (e, bookingId) => {
    e.stopPropagation();
    await salonBookingService.updateBookingStatus(bookingId, 'CONFIRMED');
    await refreshAllData(true);
  };

  const handleResetAllData = async () => {
    setQuickActionsOpen(false);
    if (
      window.confirm(
        'Are you sure you want to remove ALL salon data (staff, services, bookings, payments)? Everything will start completely fresh from 0.',
      )
    ) {
      try {
        await httpClient.delete('/business/salon/all-data').catch(() => null);
      } catch (_) {}

      if (typeof window !== 'undefined') {
        localStorage.removeItem('salon_staff_members');
        localStorage.removeItem('salon_staff_attendance');
        localStorage.removeItem('salon_staff_salary_payments');
        localStorage.removeItem('klyro_salon_services');
        localStorage.removeItem('klyro_salon_bookings');
        localStorage.removeItem('klyro_salon_payments');
        localStorage.removeItem('dlv_salon_loyalty_members');
        localStorage.removeItem('dlv_salon_loyalty_coupons');
        window.dispatchEvent(new Event('salon_staff_changed'));
        window.dispatchEvent(new Event('salon_services_changed'));
        window.dispatchEvent(new Event('salon_bookings_changed'));
        window.dispatchEvent(new Event('salon_payments_changed'));
        window.dispatchEvent(new Event('storage'));
      }
      refreshAllData(false);
    }
  };

  // Owner identity
  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  }, []);

  const fullUserName = user?.name || storedUser?.name || user?.business?.name || 'Salon Owner';
  const firstName = fullUserName.trim().split(/\s+/)[0] || 'Owner';


  // Unified Revenue Entries: combine settled payments + any PAID/COMPLETED bookings not duplicated in payments
  const unifiedRevenueRecords = useMemo(() => {
    const seenBookingRefs = new Set();
    const records = [];

    payments.forEach((p) => {
      if (p.bookingId) seenBookingRefs.add(String(p.bookingId));
      if (p.bookingNumber) seenBookingRefs.add(String(p.bookingNumber));
      records.push({
        id: p.id,
        dateStr: p.paymentDate || (p.createdAt ? p.createdAt.slice(0, 10) : toIsoDateStr(new Date())),
        hour: parseSlotHour(p.paymentTime, p.createdAt),
        amount: Number(p.amount) || 0,
        method: p.paymentMethod || 'CASH',
        serviceName: p.serviceName || 'Salon Service',
        serviceCategory: p.serviceCategory || 'Hair Care & Styling',
      });
    });

    bookings.forEach((b) => {
      const isPaidOrDone = b.status === 'COMPLETED' || b.paymentStatus === 'PAID';
      if (!isPaidOrDone) return;
      if ((b.id && seenBookingRefs.has(String(b.id))) || (b.bookingNumber && seenBookingRefs.has(String(b.bookingNumber)))) {
        return;
      }
      records.push({
        id: b.id || b.bookingNumber,
        dateStr: b.bookingDate || (b.createdAt ? b.createdAt.slice(0, 10) : toIsoDateStr(new Date())),
        hour: parseSlotHour(b.bookingTime, b.createdAt),
        amount: Number(b.amount) || 0,
        method: b.paymentMethod === 'ONLINE_QR' ? 'UPI_QR' : 'CASH',
        serviceName: b.serviceName || 'Salon Service',
        serviceCategory: b.serviceCategory || 'Hair Care & Styling',
      });
    });

    return records;
  }, [payments, bookings]);

  // Compute Core Salon KPIs & Date Windows
  const analytics = useMemo(() => {
    const now = dashboardCalendarDate(dashboardDate);
    const todayStr = toIsoDateStr(now);
    const yestDate = new Date(now);
    yestDate.setDate(now.getDate() - 1);
    const yesterdayStr = toIsoDateStr(yestDate);

    // Start of current week (Monday)
    const dayOfWeek = now.getDay(); // 0 Sun .. 6 Sat
    const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - diffToMon);
    const weekStartStr = toIsoDateStr(weekStart);

    const lastWeekStart = new Date(weekStart);
    lastWeekStart.setDate(weekStart.getDate() - 7);
    const lastWeekEnd = new Date(weekStart);
    lastWeekEnd.setDate(weekStart.getDate() - 1);
    const lastWeekStartStr = toIsoDateStr(lastWeekStart);
    const lastWeekEndStr = toIsoDateStr(lastWeekEnd);

    // Revenue totals
    const todayRev = unifiedRevenueRecords
      .filter((r) => r.dateStr === todayStr)
      .reduce((s, r) => s + r.amount, 0);
    const yesterdayRev = unifiedRevenueRecords
      .filter((r) => r.dateStr === yesterdayStr)
      .reduce((s, r) => s + r.amount, 0);
    const weekRev = unifiedRevenueRecords
      .filter((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisWeek'))
      .reduce((s, r) => s + r.amount, 0);
    const monthRev = unifiedRevenueRecords
      .filter((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisMonth'))
      .reduce((s, r) => s + r.amount, 0);
    const allTimeRev = unifiedRevenueRecords.reduce((s, r) => s + r.amount, 0);

    const revGrowthPct =
      yesterdayRev > 0
        ? Math.round(((todayRev - yesterdayRev) / yesterdayRev) * 100)
        : todayRev > 0
        ? 100
        : 0;

    // 7-day sparkline
    const sparkline7d = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dKey = toIsoDateStr(d);
      const sum = unifiedRevenueRecords
        .filter((r) => r.dateStr === dKey)
        .reduce((acc, r) => acc + r.amount, 0);
      sparkline7d.push(sum);
    }

    // Bookings counts
    const nonCancelled = bookings.filter((b) => b.status !== 'CANCELLED');
    const todayBookings = nonCancelled.filter((b) => b.bookingDate === todayStr);
    const yesterdayBookings = nonCancelled.filter((b) => b.bookingDate === yesterdayStr);
    const weekBookings = nonCancelled.filter((b) => dashboardPeriodContains(b.bookingDate || b.createdAt, dashboardDate, 'thisWeek'));
    const monthBookings = nonCancelled.filter((b) => dashboardPeriodContains(b.bookingDate || b.createdAt, dashboardDate, 'thisMonth'));

    const bookingsGrowthPct =
      yesterdayBookings.length > 0
        ? Math.round(((todayBookings.length - yesterdayBookings.length) / yesterdayBookings.length) * 100)
        : todayBookings.length > 0
        ? 100
        : 0;

    const periodBookings = bookings.filter(b => dashboardPeriodContains(b.bookingDate || b.createdAt, dashboardDate, kpiScope));
    const pendingCount = periodBookings.filter((b) => b.status === 'PENDING').length;
    const confirmedCount = periodBookings.filter((b) => b.status === 'CONFIRMED').length;
    const inProgressCount = periodBookings.filter((b) => b.status === 'IN_PROGRESS').length;
    const completedCount = periodBookings.filter((b) => b.status === 'COMPLETED').length;

    // Unique Salon Clients (from bookings + VIP loyalty directory)
    const uniquePhones = new Set();
    periodBookings.forEach((b) => {
      const key = (b.customerPhone || b.customerName || '').trim().toLowerCase();
      if (key) uniquePhones.add(key);
    });
    const totalClients = kpiScope === 'allTime' ? Math.max(uniquePhones.size, loyaltySummary.totalMembers || 0) : uniquePhones.size;

    // Services catalog summary
    const totalServices = services.length;
    const availableServices = services.filter((s) => s.status !== 'UNAVAILABLE').length;
    const avgCatalogPrice =
      totalServices > 0
        ? Math.round(
            services.reduce((s, srv) => s + (Number(srv.price) || 0), 0) / totalServices,
          )
        : 0;

    // Chair / Slot occupancy today
    const activeChairBookings = todayBookings.filter(
      (b) => b.status === 'IN_PROGRESS' || b.status === 'CONFIRMED' || b.status === 'PENDING',
    ).length;
    const activeStylists = staffList.filter((s) => s.status === 'ACTIVE').length;
    const totalChairSlots = Math.max(activeStylists > 0 ? activeStylists * 4 : SALON_TIME_SLOTS.length * MAX_SLOT_CAPACITY, 5);
    const slotOccupancyPct = Math.min(100, Math.round((activeChairBookings / totalChairSlots) * 100));

    // Hourly Salon Revenue Series (9 AM .. 8 PM)
    const salonHours = [
      { hr: 9, label: '9:00 AM' },
      { hr: 10, label: '10:00 AM' },
      { hr: 11, label: '11:00 AM' },
      { hr: 12, label: '12:00 PM' },
      { hr: 13, label: '1:00 PM' },
      { hr: 14, label: '2:00 PM' },
      { hr: 15, label: '3:00 PM' },
      { hr: 16, label: '4:00 PM' },
      { hr: 17, label: '5:00 PM' },
      { hr: 18, label: '6:00 PM' },
      { hr: 19, label: '7:00 PM' },
      { hr: 20, label: '8:00 PM' },
    ];

    const buildHourlySeries = (filterFn) => {
      const subset = unifiedRevenueRecords.filter(filterFn);
      return salonHours.map((slot) => {
        const sales = subset
          .filter((r) => {
            if (slot.hr === 9) return r.hour <= 9;
            if (slot.hr === 20) return r.hour >= 20;
            return r.hour === slot.hr;
          })
          .reduce((acc, r) => acc + r.amount, 0);
        return { hour: slot.label, sales };
      });
    };

    const matchesPeriod = (dateVal, period, customDate) =>
      dashboardPeriodContains(
        dateVal,
        period === 'custom' ? (customDate || dashboardDate) : dashboardDate,
        period === 'custom' ? 'today' : period,
      );

    const dailyRevenueSeries = {
      today: buildHourlySeries((r) => r.dateStr === todayStr),
      yesterday: buildHourlySeries((r) => r.dateStr === yesterdayStr),
      thisWeek: buildHourlySeries((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisWeek')),
      thisMonth: buildHourlySeries((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisMonth')),
      custom: buildHourlySeries((r) => matchesPeriod(r.dateStr, 'custom', dailyRevCustomDate)),
      allTime: buildHourlySeries(() => true),
    };

    // Category Breakdown helper
    const buildCategoryBreakdown = (filterFn) => {
      const subset = unifiedRevenueRecords.filter(filterFn);
      const map = new Map();
      subset.forEach((r) => {
        const cat = r.serviceCategory || 'Hair Care & Styling';
        map.set(cat, (map.get(cat) || 0) + r.amount);
      });
      const total = [...map.values()].reduce((a, b) => a + b, 0);
      if (total <= 0) return { total: 0, items: [] };
      const items = [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, amount]) => ({
          name,
          amount,
          pct: Math.max(1, Math.round((amount / total) * 100)),
        }));
      return { total, items };
    };

    const serviceCatalogShare = (() => {
      if (services.length === 0) return [];
      const map = new Map();
      services.forEach((s) => {
        const cat = s.category || 'Hair Care & Styling';
        map.set(cat, (map.get(cat) || 0) + 1);
      });
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({
          name,
          count,
          pct: Math.max(1, Math.round((count / services.length) * 100)),
        }));
    })();

    // Glance Financials helper
    const buildGlance = (filterFn, proRateDays = 1) => {
      const subset = unifiedRevenueRecords.filter(filterFn);
      const grossRev = subset.reduce((s, r) => s + r.amount, 0);
      const upiRev = subset
        .filter((r) => r.method === 'UPI_QR' || r.method === 'UPI' || r.method === 'ONLINE_QR')
        .reduce((s, r) => s + r.amount, 0);
      const cashRev = Math.max(0, grossRev - upiRev);
      const estPayroll = monthlyPayroll > 0 ? Math.round((monthlyPayroll / 30) * proRateDays) : 0;
      const netProfit = Math.max(0, grossRev - estPayroll);
      const marginPct = grossRev > 0 ? Math.round((netProfit / grossRev) * 100) : 0;
      return {
        grossRev,
        upiRev,
        cashRev,
        estPayroll,
        netProfit,
        marginPct,
      };
    };

    // Top Booked Services helper
    const buildTopServices = (bookingSubset) => {
      const map = new Map();
      bookingSubset.forEach((b) => {
        const name = b.serviceName || 'Salon Service';
        const key = b.serviceId || `name:${name}`;
        const matches = b.serviceId ? services.filter(service => service.id === b.serviceId) : services.filter(service => service.name === name);
        const service = matches.length === 1 ? matches[0] : null;
        const prev = map.get(key) || {
          id: b.serviceId || key,
          name,
          category: b.serviceCategory || 'Hair Care & Styling',
          media: service?.media || [],
          qty: 0,
          revenue: 0,
        };
        prev.qty += 1;
        prev.revenue += Number(b.amount) || 0;
        map.set(key, prev);
      });
      return [...map.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5);
    };

    const catalogueFallback = services.slice(0, 5).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category || 'Salon Service',
      media: s.media || [],
      qty: 0,
      durationMinutes: s.durationMinutes || 30,
      revenue: Number(s.price) || 0,
    }));

    // Bookings by Mode (Online QR Paid vs Pay at Salon vs Completed Visits)
    const buildBookingsByMode = (subset) => {
      const total = subset.length;
      if (total === 0) {
        return {
          total: 0,
          onlineQr: { count: 0, pct: 0 },
          payAtSalon: { count: 0, pct: 0 },
          completed: { count: 0, pct: 0 },
        };
      }
      const onlineCount = subset.filter((b) => b.paymentMethod === 'ONLINE_QR' || b.actualPaymentMethod === 'UPI_QR').length;
      const salonCounterCount = total - onlineCount;
      const compCount = subset.filter((b) => b.status === 'COMPLETED').length;
      return {
        total,
        onlineQr: { count: onlineCount, pct: Math.round((onlineCount / total) * 100) },
        payAtSalon: { count: salonCounterCount, pct: Math.round((salonCounterCount / total) * 100) },
        completed: { count: compCount, pct: Math.round((compCount / total) * 100) },
      };
    };

    // Peak Hours (Bookings) across 6 two-hour salon windows
    const peakWindows = [
      { topLabel: '9 AM', botLabel: '11 AM', label: '9:00 AM – 11:00 AM', start: 0, end: 10 },
      { topLabel: '11 AM', botLabel: '1 PM', label: '11:00 AM – 1:00 PM', start: 11, end: 12 },
      { topLabel: '1 PM', botLabel: '3 PM', label: '1:00 PM – 3:00 PM', start: 13, end: 14 },
      { topLabel: '3 PM', botLabel: '5 PM', label: '3:00 PM – 5:00 PM', start: 15, end: 16 },
      { topLabel: '5 PM', botLabel: '7 PM', label: '5:00 PM – 7:00 PM', start: 17, end: 18 },
      { topLabel: '7 PM', botLabel: '9 PM', label: '7:00 PM – 9:00 PM', start: 19, end: 23 },
    ];

    const buildPeakSlots = (subset) =>
      peakWindows.map((win) => {
        const count = subset.filter((b) => {
          const hr = parseSlotHour(b.bookingTime, b.createdAt);
          return hr >= win.start && hr <= win.end;
        }).length;
        return {
          topLabel: win.topLabel,
          botLabel: win.botLabel,
          label: win.label,
          orders: count,
        };
      });

    // Weekly Revenue Trend
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const thisWeekSeries = dayNames.map((dayLabel, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const dKey = toIsoDateStr(d);
      const sales = unifiedRevenueRecords
        .filter((r) => r.dateStr === dKey)
        .reduce((acc, r) => acc + r.amount, 0);
      return { day: dayLabel, sales };
    });

    const lastWeekSeries = dayNames.map((dayLabel, idx) => {
      const d = new Date(lastWeekStart);
      d.setDate(lastWeekStart.getDate() + idx);
      const dKey = toIsoDateStr(d);
      const sales = unifiedRevenueRecords
        .filter((r) => r.dateStr === dKey)
        .reduce((acc, r) => acc + r.amount, 0);
      return { day: dayLabel, sales };
    });

    // Last 30 days grouped into 6 five-day buckets
    const last30Series = [];
    for (let bucket = 5; bucket >= 0; bucket--) {
      const endD = new Date(now);
      endD.setDate(now.getDate() - bucket * 5);
      const startD = new Date(endD);
      startD.setDate(endD.getDate() - 4);
      const sKey = toIsoDateStr(startD);
      const eKey = toIsoDateStr(endD);
      const label = endD.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      const sales = unifiedRevenueRecords
        .filter((r) => r.dateStr >= sKey && r.dateStr <= eKey)
        .reduce((acc, r) => acc + r.amount, 0);
      last30Series.push({ day: label, sales });
    }

    // Month grouped into weekly buckets for Weekly/Period Trend chart
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthSeries = Array.from({ length: 5 }, (_, idx) => {
      const startD = new Date(monthStart);
      startD.setDate(1 + idx * 7);
      const endD = new Date(monthStart);
      endD.setDate(Math.min(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), 7 + idx * 7));
      const sKey = toIsoDateStr(startD);
      const eKey = toIsoDateStr(endD);
      const sales = startD.getMonth() === now.getMonth()
        ? unifiedRevenueRecords.filter((r) => r.dateStr >= sKey && r.dateStr <= eKey).reduce((acc, r) => acc + r.amount, 0)
        : 0;
      return { day: `Wk ${idx + 1}`, sales };
    });

    const bookingCountsFor = (period, customDate) => {
      const subset = bookings.filter((b) => matchesPeriod(b.bookingDate || b.createdAt, period, customDate));
      return {
        total: subset.filter((b) => b.status !== 'CANCELLED').length,
        pendingCount: subset.filter((b) => b.status === 'PENDING').length,
        confirmedCount: subset.filter((b) => b.status === 'CONFIRMED').length,
        inProgressCount: subset.filter((b) => b.status === 'IN_PROGRESS').length,
        completedCount: subset.filter((b) => b.status === 'COMPLETED').length,
      };
    };

    const customBookingsFor = (period, customDate) =>
      nonCancelled.filter((b) => matchesPeriod(b.bookingDate || b.createdAt, period, customDate));

    return {
      kpis: {
        todayRev,
        yesterdayRev,
        weekRev,
        monthRev,
        allTimeRev,
        revGrowthPct,
        sparkline7d,
        todayBookings: todayBookings.length,
        yesterdayBookings: yesterdayBookings.length,
        weekBookings: weekBookings.length,
        monthBookings: monthBookings.length,
        allTimeBookings: nonCancelled.length,
        bookingsGrowthPct,
        pendingCount,
        confirmedCount,
        inProgressCount,
        completedCount,
        totalClients,
        avgCatalogPrice,
        slotOccupancyPct,
        activeChairBookings,
        totalChairSlots,
        activeStylists,
        totalServices,
        availableServices,
      },
      dailyRevenueSeries,
      categorySales: {
        today: buildCategoryBreakdown((r) => r.dateStr === todayStr),
        yesterday: buildCategoryBreakdown((r) => r.dateStr === yesterdayStr),
        thisWeek: buildCategoryBreakdown((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisWeek')),
        thisMonth: buildCategoryBreakdown((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisMonth')),
        custom: buildCategoryBreakdown((r) => matchesPeriod(r.dateStr, 'custom', categoryCustomDate)),
        allTime: buildCategoryBreakdown(() => true),
        catalogShare: serviceCatalogShare,
      },
      statusBreakdown: bookingCountsFor(statusPeriod, statusCustomDate),
      glance: {
        today: buildGlance((r) => r.dateStr === todayStr, 1),
        yesterday: buildGlance((r) => r.dateStr === yesterdayStr, 1),
        thisWeek: buildGlance((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisWeek'), 7),
        thisMonth: buildGlance((r) => dashboardPeriodContains(r.dateStr, dashboardDate, 'thisMonth'), 30),
        custom: buildGlance((r) => matchesPeriod(r.dateStr, 'custom', glanceCustomDate), 1),
        allTime: buildGlance(() => true, 30),
      },
      topServices: {
        today: buildTopServices(todayBookings),
        yesterday: buildTopServices(yesterdayBookings),
        thisWeek: buildTopServices(weekBookings),
        thisMonth: buildTopServices(monthBookings),
        allTime: buildTopServices(nonCancelled),
        catalogueFallback,
      },
      bookingsByMode: {
        today: buildBookingsByMode(todayBookings),
        yesterday: buildBookingsByMode(yesterdayBookings),
        thisWeek: buildBookingsByMode(weekBookings),
        thisMonth: buildBookingsByMode(monthBookings),
        custom: buildBookingsByMode(customBookingsFor('custom', bookingModeCustomDate)),
        allTime: buildBookingsByMode(nonCancelled),
      },
      peakHours: {
        today: buildPeakSlots(todayBookings),
        yesterday: buildPeakSlots(yesterdayBookings),
        thisWeek: buildPeakSlots(weekBookings),
        thisMonth: buildPeakSlots(monthBookings),
        custom: buildPeakSlots(customBookingsFor('custom', peakHoursCustomDate)),
        allTime: buildPeakSlots(nonCancelled),
      },
      weeklyTrend: {
        today: salonHours.map((slot) => ({
          day: slot.label.replace(':00 ', ' '),
          sales: unifiedRevenueRecords
            .filter((r) => r.dateStr === todayStr && (slot.hr === 9 ? r.hour <= 9 : slot.hr === 20 ? r.hour >= 20 : r.hour === slot.hr))
            .reduce((acc, r) => acc + r.amount, 0),
        })),
        yesterday: salonHours.map((slot) => ({
          day: slot.label.replace(':00 ', ' '),
          sales: unifiedRevenueRecords
            .filter((r) => r.dateStr === yesterdayStr && (slot.hr === 9 ? r.hour <= 9 : slot.hr === 20 ? r.hour >= 20 : r.hour === slot.hr))
            .reduce((acc, r) => acc + r.amount, 0),
        })),
        thisWeek: thisWeekSeries,
        lastWeek: lastWeekSeries,
        thisMonth: thisMonthSeries,
        custom: salonHours.map((slot) => ({
          day: slot.label.replace(':00 ', ' '),
          sales: unifiedRevenueRecords
            .filter((r) => matchesPeriod(r.dateStr, 'custom', weeklyTrendCustomDate) && (slot.hr === 9 ? r.hour <= 9 : slot.hr === 20 ? r.hour >= 20 : r.hour === slot.hr))
            .reduce((acc, r) => acc + r.amount, 0),
        })),
        last30Days: last30Series,
      },
      lastWeekRange: { lastWeekStartStr, lastWeekEndStr },
    };
  }, [
    unifiedRevenueRecords,
    bookings,
    services,
    staffList,
    loyaltySummary,
    monthlyPayroll,
    dashboardDate,
    kpiScope,
    dailyRevCustomDate,
    categoryCustomDate,
    statusPeriod,
    statusCustomDate,
    bookingModeCustomDate,
    peakHoursCustomDate,
    weeklyTrendCustomDate,
    glanceCustomDate,
  ]);

  const { kpis } = analytics;

  const visibleBookings = bookings.filter(booking => dashboardPeriodContains(booking.bookingDate || booking.createdAt, dashboardDate, kpiScope));

  // Scope-aware KPI display
  const displayedRev =
    kpiScope === 'allTime'
      ? kpis.allTimeRev
      : kpiScope === 'thisMonth'
      ? kpis.monthRev
      : kpiScope === 'thisWeek'
      ? kpis.weekRev
      : kpiScope === 'yesterday'
      ? kpis.yesterdayRev
      : kpis.todayRev;
  const displayedBookings =
    kpiScope === 'allTime'
      ? kpis.allTimeBookings
      : kpiScope === 'thisMonth'
      ? kpis.monthBookings
      : kpiScope === 'thisWeek'
      ? kpis.weekBookings
      : kpiScope === 'yesterday'
      ? kpis.yesterdayBookings
      : kpis.todayBookings;
  const displayedAvgTicket = displayedBookings > 0 ? Math.round(displayedRev / displayedBookings) : 0;

  const revenueLabel =
    kpiScope === 'allTime'
      ? 'Total Revenue'
      : kpiScope === 'thisMonth'
      ? 'Month Revenue'
      : kpiScope === 'thisWeek'
      ? 'Week Revenue'
      : kpiScope === 'yesterday'
      ? 'Previous Day Revenue'
      : `${dayLabel} Revenue`;

  // 1. Daily Revenue Chart Data & Peak Point
  const dailyChartData = useMemo(() => {
    const series = analytics.dailyRevenueSeries[dailyRevPeriod] || analytics.dailyRevenueSeries.today || [];
    let maxVal = -1;
    let peakIndex = -1;
    series.forEach((pt, idx) => {
      if (pt.sales > maxVal) {
        maxVal = pt.sales;
        peakIndex = idx;
      }
    });
    return series.map((pt, idx) => ({
      ...pt,
      isPeak: maxVal > 0 && idx === peakIndex,
    }));
  }, [analytics, dailyRevPeriod]);

  // 2. Revenue by Service Category Donut
  const categoryBreakdown = useMemo(() => {
    const src = analytics.categorySales[categoryPeriod] || analytics.categorySales.today;
    const modeLabel = formatDashboardPeriodLabel(categoryPeriod, categoryCustomDate, dayLabel);
    return { ...src, mode: `${modeLabel} Revenue` };
  }, [analytics, categoryPeriod, categoryCustomDate, dayLabel]);

  // 3. Salon Glance Financials (Ledger)
  const activeGlance = useMemo(() => {
    const src = analytics.glance[glancePeriod] || analytics.glance.today;
    const periodLabel =
      glancePeriod === 'allTime'
        ? 'Overall'
        : formatDashboardPeriodLabel(glancePeriod, glanceCustomDate, dayLabel);
    return { ...src, label: `${periodLabel} at a Glance` };
  }, [analytics, glancePeriod, glanceCustomDate, dayLabel]);

  // 4. Top Booked Services
  const topBooked = useMemo(
    () => ({
      list: analytics.topServices[kpiScope] || analytics.topServices.today,
      tag: formatDashboardPeriodLabel(kpiScope, dashboardDate, dayLabel),
      isCatalog: false,
    }),
    [analytics, kpiScope, dashboardDate, dayLabel],
  );

  // 5. Appointment Status Donut Data
  const statusStats = analytics.statusBreakdown;
  const appointmentDonutData = useMemo(() => {
    const inSrv = statusStats.inProgressCount || 0;
    const conf = statusStats.confirmedCount || 0;
    const pend = statusStats.pendingCount || 0;
    const comp = statusStats.completedCount || 0;
    if (inSrv + conf + pend + comp === 0) {
      return [{ name: 'Open Floor', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'In-Service', value: inSrv, color: '#22C55E' },
      { name: 'Confirmed', value: conf, color: '#3B82F6' },
      { name: 'Pending', value: pend, color: '#F59E0B' },
      { name: 'Completed', value: comp, color: '#8B5CF6' },
    ].filter((d) => d.value > 0);
  }, [statusStats]);

  // 6. Bookings by Mode
  const bookingModeStats = useMemo(() => {
    return analytics.bookingsByMode[bookingModePeriod] || analytics.bookingsByMode.today;
  }, [analytics, bookingModePeriod]);

  // 7. Peak Salon Hours
  const peakHoursData = useMemo(() => {
    const chosen = analytics.peakHours[peakHoursPeriod] || analytics.peakHours.today;
    let maxOrders = -1;
    let peakIdx = -1;
    chosen.forEach((s, i) => {
      if (s.orders > maxOrders) {
        maxOrders = s.orders;
        peakIdx = i;
      }
    });
    return chosen.map((s, i) => ({
      ...s,
      isPeak: maxOrders > 0 && i === peakIdx,
    }));
  }, [analytics, peakHoursPeriod]);

  // 8. Weekly Revenue Trend
  const weeklyTrendData = useMemo(() => {
    const series = analytics.weeklyTrend[weeklyTrendPeriod] || analytics.weeklyTrend.thisWeek;
    return series;
  }, [analytics, weeklyTrendPeriod]);

  // Custom Peak Dot & Callout Bubble for Daily Salon Revenue AreaChart
  const renderDailyPeakDot = (props) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload?.isPeak) return null;
    const labelText = `₹${payload.sales.toLocaleString('en-IN')}`;
    const pillW = Math.max(46, labelText.length * 7.5 + 16);
    return (
      <g key={`peak-${payload.hour}`}>
        <rect
          x={cx - pillW / 2}
          y={Math.max(4, cy - 34)}
          width={pillW}
          height={22}
          rx={11}
          fill="#C25216"
        />
        <text
          x={cx}
          y={Math.max(19, cy - 19)}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11"
          fontWeight="800"
        >
          {labelText}
        </text>
        <circle cx={cx} cy={cy} r={5.5} fill="#EA6C1E" stroke="#FFFFFF" strokeWidth={2.5} />
      </g>
    );
  };

  // Custom Crown + Callout Badge for Peak Hours BarChart
  const renderPeakCrownLabel = (props) => {
    const { x, y, width, index } = props;
    const entry = peakHoursData[index];
    if (!entry?.isPeak || entry.orders <= 0) return null;
    const cx = x + width / 2;
    const badgeText = `Peak: ${entry.orders} Bookings`;
    const bw = Math.max(98, badgeText.length * 6.2 + 16);
    return (
      <g>
        <rect x={cx - bw / 2} y={Math.max(0, y - 40)} width={bw} height={20} rx={6} fill="#6D28D9" />
        <polygon
          points={`${cx - 4},${Math.max(20, y - 20)} ${cx + 4},${Math.max(20, y - 20)} ${cx},${Math.max(24, y - 16)}`}
          fill="#6D28D9"
        />
        <text
          x={cx}
          y={Math.max(14, y - 26)}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="700"
        >
          {badgeText}
        </text>
        <path
          d={`M${cx - 8} ${Math.max(36, y - 4)} L${cx - 10} ${Math.max(26, y - 14)} L${cx - 4} ${Math.max(31, y - 9)} L${cx} ${Math.max(24, y - 16)} L${cx + 4} ${Math.max(31, y - 9)} L${cx + 10} ${Math.max(26, y - 14)} L${cx + 8} ${Math.max(36, y - 4)} Z`}
          fill="#F59E0B"
          stroke="#D97706"
          strokeWidth="0.8"
        />
      </g>
    );
  };

  const quickActions = [
    {
      label: 'Add Service',
      icon: Scissors,
      bg: 'bg-[#FFF3E6] hover:bg-[#FFE8CF] border-[#F5D8BC]',
      iconColor: 'text-[#C25216]',
      path: '/salon/services/new',
    },
    {
      label: 'All Services',
      icon: Layers,
      bg: 'bg-[#F3EEFF] hover:bg-[#E7DDFF] border-[#DDD0FF]',
      iconColor: 'text-[#6D28D9]',
      path: '/salon/services',
    },
    {
      label: 'New Booking',
      icon: CalendarDays,
      bg: 'bg-[#FFEFF2] hover:bg-[#FFE0E6] border-[#FCCDD6]',
      iconColor: 'text-[#E11D48]',
      path: '/salon/book',
    },
    {
      label: 'Create Offer',
      icon: Tag,
      bg: 'bg-[#E9FBF0] hover:bg-[#D5F6E3] border-[#BBEAD0]',
      iconColor: 'text-[#15803D]',
      path: '/salon/loyalty/coupons',
    },
    {
      label: 'Payments',
      icon: Receipt,
      bg: 'bg-[#EAF4FF] hover:bg-[#D8EAFF] border-[#C0DCFF]',
      iconColor: 'text-[#1D4ED8]',
      path: '/salon/payments',
    },
    {
      label: 'Add Stylist',
      icon: UserPlus,
      bg: 'bg-[#F9EEFF] hover:bg-[#F2DFFF] border-[#E8CEFF]',
      iconColor: 'text-[#9333EA]',
      path: '/salon/staff/new',
    },
  ];

  return (
    <div className="space-y-4 pb-10 text-[#2B1409]">
      {/* ──────────────── ROW 1: GREETING & UTILITY HEADER ──────────────── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-2.5 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b border-[#EFE2D3]/70">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
            <span>
              {getTimeGreeting()}, {firstName}!
            </span>
            <span className="inline-block animate-pulse">👋</span>
            {refreshing && (
              <RefreshCw className="w-4 h-4 text-[#C25216] animate-spin ml-1" title="Syncing salon database..." />
            )}
          </h1>
          <p className="text-[13px] text-[#6F5444] font-medium mt-0.5">
            Track appointments, services, stylists, payroll and grow your salon business.
          </p>
        </div>

        {/* Right Controls: Search, Date/Scope Selector, Quick Actions Popover */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Unified Salon Search Bar Button (Opens Ctrl+K Search Modal on Click) */}
          <button
            type="button"
            onClick={() => {
              if (outletCtx?.onOpenCommand) {
                outletCtx.onOpenCommand();
              } else {
                window.dispatchEvent(new CustomEvent('heylane_open_command_palette'));
              }
            }}
            className="h-10 flex-1 sm:flex-initial sm:w-[295px] rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D96B27] hover:bg-[#FFF9F4] px-3.5 flex items-center justify-between gap-2.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#D96B27]/20 transition-all cursor-pointer group text-left"
            title="Search salon services, appointments, stylists or clients (Ctrl+K)"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-[#8C6D5B] group-hover:text-[#C25216] shrink-0 transition-colors" />
              <span className="text-xs text-[#9C8171] group-hover:text-[#5C3D28] font-medium truncate transition-colors">
                Search bookings, services, stylists...
              </span>
            </span>
            <kbd className="shrink-0 inline-flex items-center justify-center h-6 px-2 rounded-md bg-[#F5ECE2] group-hover:bg-[#EFE0D0] border border-[#E2D0BF] text-[10.5px] font-bold text-[#6E4E3A] leading-none transition-colors">
              Ctrl+K
            </kbd>
          </button>

          {/* Date & Global Period Filter Pill */}
          <DashboardDatePicker date={dashboardDate} scope={kpiScope} onChange={changeDashboardDate} />

          {/* Quick Actions Popover Button */}
          <div ref={quickActionsRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickActionsOpen((v) => !v)}
              className="h-10 px-3 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-1.5 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
              title="Salon Quick Actions"
              aria-label="Salon Quick Actions"
            >
              <Zap className="w-4 h-4 text-[#C25216]" />
              <span className="hidden sm:inline">Quick Actions</span>
            </button>

            {quickActionsOpen && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-3.5 z-40">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="text-xs font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                    <span>Salon Quick Actions</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[#7D6252]">Shortcuts</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {quickActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          navigate(act.path);
                        }}
                        className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${act.bg}`}
                      >
                        <Icon className={`w-4 h-4 ${act.iconColor}`} strokeWidth={2.1} />
                        <span className="text-[10.5px] font-bold text-[#2B1409] leading-tight">
                          {act.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#F2E6DA] flex justify-end">
                  <button
                    type="button"
                    onClick={handleResetAllData}
                    className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                    title="Reset all salon demo records to 0"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clean Slate (Reset Data)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>


      {/* ──────────────── ROW 2: 6 COMPACT SALON KPI SUMMARY CARDS ──────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {/* 1. Today's Revenue */}
        <div
          onClick={() => navigate('/salon/payments')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FDEBD7] border border-[#F4D6B6] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/75 border border-[#F0CCA6] flex items-center justify-center shrink-0">
              <CoinsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">{revenueLabel}</div>
              <div className="text-lg font-black text-[#1F0E05] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedRev)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1">
            <span
              className={`text-[10px] font-bold flex items-center gap-0.5 ${
                kpis.revGrowthPct >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {kpiScope === 'today' && kpis.todayRev === 0 && kpis.allTimeRev > 0 ? (
                <span className="text-[#8C4A19]">All-time: {formatINR(kpis.allTimeRev)}</span>
              ) : (
                <>
                  <span>{kpis.revGrowthPct >= 0 ? '↑' : '↓'}</span>
                  <span>
                    {kpis.revGrowthPct >= 0 ? `+${kpis.revGrowthPct}%` : `${kpis.revGrowthPct}%`} vs previous day
                  </span>
                </>
              )}
            </span>
            <MiniSparkline points={kpis.sparkline7d} />
          </div>
        </div>

        {/* 2. Appointments */}
        <div
          onClick={() => navigate('/salon/bookings')}
          className="rounded-xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#5B21B6] shrink-0">
              <CalendarDays className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#463366] truncate">Appointments</div>
              <div className="text-lg font-black text-[#1E1035] tracking-tight leading-tight">
                {loading ? '...' : displayedBookings.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D] flex items-center justify-between">
            {kpis.pendingCount > 0 ? (
              <span className="text-[#B45309]">{kpis.pendingCount} pending approval</span>
            ) : kpiScope === 'today' && kpis.todayBookings === 0 && kpis.allTimeBookings > 0 ? (
              <span className="text-[#5B21B6]">All-time: {kpis.allTimeBookings} bookings</span>
            ) : (
              <span>
                {kpis.bookingsGrowthPct >= 0 ? `↑ +${kpis.bookingsGrowthPct}%` : `↓ ${kpis.bookingsGrowthPct}%`}
              </span>
            )}
          </div>
        </div>

        {/* 3. VIP Clients */}
        <div
          onClick={() => navigate('/salon/loyalty/members')}
          className="rounded-xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
              <Users className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#27563B] truncate">VIP Clients</div>
              <div className="text-lg font-black text-[#0F2E1C] tracking-tight leading-tight">
                {loading ? '...' : kpis.totalClients.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            {loyaltySummary.totalMembers > 0
              ? `${loyaltySummary.totalMembers} loyalty members`
              : '↑ +0% registered'}
          </div>
        </div>

        {/* 4. Avg. Ticket Value */}
        <div
          onClick={() => navigate('/salon/payments')}
          className="rounded-xl bg-gradient-to-br from-[#FFF0F3] to-[#FFE2E8] border border-[#FCCAD5] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#F9BCCA] flex items-center justify-center text-[#BE123C] shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#682A3A] truncate">Avg. Ticket Value</div>
              <div className="text-lg font-black text-[#2D0B14] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedAvgTicket)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            ↑ per service bill
          </div>
        </div>

        {/* 5. Slot Occupancy */}
        <div
          onClick={() => navigate('/salon/bookings')}
          className="rounded-xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B3D2FF] flex items-center justify-center shrink-0">
              <SalonChairIcon className="w-5 h-5" stroke="#1D4ED8" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#284777] truncate">Slot Occupancy</div>
              <div className="text-lg font-black text-[#0F2342] tracking-tight leading-tight">
                {loading ? '...' : `${kpis.slotOccupancyPct}%`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#284777]">
            {kpis.activeStylists > 0
              ? `${kpis.activeStylists} Stylists Active`
              : `${kpis.activeChairBookings} Active Slots`}
          </div>
        </div>

        {/* 6. Active Services */}
        <div
          onClick={() => navigate('/salon/services')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FCE9D4] border border-[#F5D4B3] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#EFC69E] flex items-center justify-center text-[#B45309] shrink-0">
              <Scissors className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">Active Services</div>
              <div className="text-lg font-black text-[#241005] tracking-tight leading-tight">
                {loading ? '...' : kpis.availableServices}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 fill-[#16A34A] text-white shrink-0" />
            <span>
              {kpis.totalServices === 0
                ? 'Add First Service'
                : kpis.availableServices === kpis.totalServices
                ? 'All Available'
                : `${kpis.availableServices} / ${kpis.totalServices} Live`}
            </span>
          </div>
        </div>
      </div>

      {/* Revenue charts with a stacked appointments and financial overview column. */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 min-w-0 min-h-[420px] grid grid-cols-1 lg:grid-cols-9 gap-4 items-stretch">
        {/* Daily Salon Revenue Smooth Area Chart (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Daily Salon Revenue</span>
            </h2>
            <DashboardPeriodFilter
              value={dailyRevPeriod}
              onChange={setDailyRevPeriod}
              customDate={dailyRevCustomDate}
              onCustomDateChange={setDailyRevCustomDate}
              dayLabel={dayLabel}
              includeAllTime
            />
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChartData} margin={{ top: 38, right: 14, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="salonDailyOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA6C1E" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#EA6C1E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10.5, fill: '#7D6252', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10.5, fill: '#7D6252', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [formatINR(val), 'Revenue']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #EAD8C7',
                    backgroundColor: '#FFFDFB',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#DF6318"
                  strokeWidth={2.6}
                  fill="url(#salonDailyOrange)"
                  dot={renderDailyPeakDot}
                  activeDot={{ r: 5, fill: '#C25216', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue by Service Category Donut Chart (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#C25216]" />
              <span>Revenue by Category</span>
            </h2>
            <DashboardPeriodFilter
              value={categoryPeriod}
              onChange={setCategoryPeriod}
              customDate={categoryCustomDate}
              onCustomDateChange={setCategoryCustomDate}
              dayLabel={dayLabel}
              includeAllTime
            />
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-xs text-[#8C6D5B]">No salon services or revenue recorded yet.</p>
              <Link
                to="/salon/services/new"
                className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Add Service</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 flex-1 min-h-[205px]">
              <div className="relative w-[170px] h-[170px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey={(entry) => Math.max(entry.amount || entry.pct, 1)}
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((_, idx) => (
                        <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(_, name, props) => [
                        categoryBreakdown.mode === 'Catalog Share'
                          ? `${props.payload.pct}% (${props.payload.amount} services)`
                          : `${formatINR(props.payload.amount)} (${props.payload.pct}%)`,
                        name,
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #EAD8C7',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                  <div className="text-[15px] font-black text-[#2B1409] leading-tight">
                    {categoryBreakdown.mode === 'Catalog Share'
                      ? `${kpis.totalServices} Services`
                      : formatINR(categoryBreakdown.total)}
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#7D6252] mt-0.5">
                    {categoryBreakdown.mode}
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 min-w-0">
                {categoryBreakdown.items.map((cat, idx) => (
                  <div key={cat.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                      />
                      <span className="font-bold text-[#3B1A0B] truncate">{cat.name}</span>
                    </div>
                    <span className="font-extrabold text-[#2B1409] shrink-0">{cat.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        </div>

        <aside aria-label="Recent appointments" className="lg:col-span-3 lg:col-start-10 lg:row-start-1 xl:row-span-2 xl:self-stretch min-h-0 min-w-0">
        {/* Recent Appointments in the former Today at a Glance position */}
        <div className="min-w-0 min-h-0 h-[420px] xl:h-full overflow-hidden rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#C25216]" />
              <span>Recent Appointments</span>
            </h2>
            <Link
              to="/salon/bookings?status=ALL"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {visibleBookings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-[#7D6252] font-medium">No salon appointments booked yet.</p>
              <Link
                to="/salon/book"
                className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>New Appointment</span>
              </Link>
            </div>
          ) : (
            <div role="region" aria-label="Recent appointment list" tabIndex={0} className="min-h-0 space-y-3 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
              {visibleBookings.slice(0, 10).map((b) => {
                const statusLabel =
                  b.status === 'COMPLETED'
                    ? 'Completed'
                    : b.status === 'IN_PROGRESS'
                    ? 'In-Service'
                    : b.status === 'CONFIRMED'
                    ? 'Confirmed'
                    : b.status === 'CANCELLED'
                    ? 'Cancelled'
                    : 'Pending';

                const statusStyle =
                  b.status === 'COMPLETED'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : b.status === 'IN_PROGRESS'
                    ? 'bg-[#F3E8FF] text-[#7E22CE]'
                    : b.status === 'CONFIRMED'
                    ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                    : b.status === 'CANCELLED'
                    ? 'bg-[#FFE4E6] text-[#BE123C]'
                    : 'bg-[#FEF3C7] text-[#B45309]';

                return (
                  <div key={b.id || b.bookingNumber} className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50/30">
                    <button type="button" onClick={() => navigate('/salon/bookings')} aria-label={`View appointment for ${b.customerName || 'client'}`} className="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-800">{(b.customerName || 'Client').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900">{b.customerName || b.bookingNumber}</span>
                        <span className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3 shrink-0" /><span className="truncate">{[b.bookingDate ? new Date(b.bookingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '', b.bookingTime].filter(Boolean).join(' \u00b7 ') || b.bookingNumber}</span></span>
                      </span>
                      <span className="shrink-0 text-sm font-extrabold text-slate-900">{formatINR(b.amount)}</span>
                    </button>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <span title={b.serviceName || 'Service'} className="min-w-0 truncate rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800">{b.serviceName || 'Service'}</span>
                      {b.status === 'PENDING' ? (
                        <button type="button" onClick={(e) => handleQuickApprove(e, b.id)} className="min-h-8 shrink-0 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2">Approve</button>
                      ) : <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle}`}>{statusLabel}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        </aside>

        <div className="lg:col-span-12 lg:col-start-1 lg:row-start-2 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4 xl:contents">
          {/* 1. Top Booked Services (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-1 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
                <span className="truncate">
                  Top Services <span className="text-xs font-semibold text-[#7D6252]">({topBooked.tag})</span>
                </span>
              </h2>
              <Link
                to="/salon/services"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {topBooked.list.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <p className="text-xs text-[#8C6D5B]">No salon services added yet.</p>
                <Link
                  to="/salon/services/new"
                  className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Add Service</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {topBooked.list.map((srv) => (
                  <div
                    key={srv.id}
                    onClick={() => navigate('/salon/services')}
                    className="flex items-center justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-[#FAF4EC] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ServiceThumbnail name={srv.name} category={srv.category} media={srv.media} />
                      <span className="text-xs font-extrabold text-[#2B1409] truncate">{srv.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="text-[#7D6252] font-semibold">
                        {topBooked.isCatalog ? `${srv.durationMinutes} min` : `${srv.qty} Bookings`}
                      </span>
                      <span className="font-black text-[#2B1409] min-w-[58px] text-right">
                        {formatINR(srv.revenue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Appointment Status (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-4 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <SalonChairIcon className="w-4 h-4" stroke="#C25216" />
                <span>Appointment Status</span>
              </h2>
              <Link
                to="/salon/bookings?status=ALL"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <DashboardPeriodFilter
              value={statusPeriod}
              onChange={setStatusPeriod}
              customDate={statusCustomDate}
              onCustomDateChange={setStatusCustomDate}
              dayLabel={dayLabel}
              includeAllTime
              className="mb-2.5"
            />

            <div className="flex items-center justify-between gap-3 flex-1">
              <div className="relative w-[132px] h-[132px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={appointmentDonutData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={60}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {appointmentDonutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <div className="text-2xl font-black text-[#2B1409] leading-none">
                    {statusStats.total}
                  </div>
                  <div className="text-[11px] font-semibold text-[#7D6252] mt-0.5">Bookings</div>
                </div>
              </div>

              <div className="flex-1 space-y-2">
                <div
                  onClick={() => navigate('/salon/bookings?status=IN_PROGRESS')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    In-Service
                  </span>
                  <CountBadge count={statusStats.inProgressCount} className="text-xs font-black text-[#14532D]" />
                </div>

                <div
                  onClick={() => navigate('/salon/bookings?status=CONFIRMED')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1E3A8A]">
                    <CheckCircle2 className="w-3.5 h-3.5 fill-[#3B82F6] text-white" />
                    Confirmed
                  </span>
                  <CountBadge count={statusStats.confirmedCount} className="text-xs font-black text-[#1E3A8A]" />
                </div>

                <div
                  onClick={() => navigate('/salon/bookings?status=PENDING')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                    <Clock className="w-3.5 h-3.5 fill-[#F59E0B] text-white" />
                    Pending
                  </span>
                  <CountBadge count={statusStats.pendingCount} className="text-xs font-black text-[#78350F]" />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bookings by Mode (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-7 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C25216]" />
                <span>Bookings by Mode</span>
              </h2>
              <DashboardPeriodFilter
                value={bookingModePeriod}
                onChange={setBookingModePeriod}
                customDate={bookingModeCustomDate}
                onCustomDateChange={setBookingModeCustomDate}
                dayLabel={dayLabel}
                includeAllTime
              />
            </div>

            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {/* Online QR Paid */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF4E8] border border-[#F2D5B8] flex items-center justify-center text-[#B45309] shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">Online QR Paid</span>
                    <span className="text-[#7D6252] font-bold">{bookingModeStats.onlineQr.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-500"
                      style={{ width: `${bookingModeStats.onlineQr.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {bookingModeStats.onlineQr.count}
                </div>
              </div>

              {/* Pay at Salon */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF3E6] border border-[#F5D6B8] flex items-center justify-center text-[#EA580C] shrink-0">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">Pay at Salon</span>
                    <span className="text-[#7D6252] font-bold">{bookingModeStats.payAtSalon.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#EA580C] transition-all duration-500"
                      style={{ width: `${bookingModeStats.payAtSalon.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {bookingModeStats.payAtSalon.count}
                </div>
              </div>

              {/* Completed Visits */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F4EEFF] border border-[#DDD0FF] flex items-center justify-center text-[#7C3AED] shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">Completed Visits</span>
                    <span className="text-[#7D6252] font-bold">{bookingModeStats.completed.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] transition-all duration-500"
                      style={{ width: `${bookingModeStats.completed.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {bookingModeStats.completed.count}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Peak Hours (Bookings) Bar Chart (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-1 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#C25216]" />
                <span>
                  Peak Hours <span className="text-xs font-semibold text-[#7D6252]">(Bookings)</span>
                </span>
              </h2>
              <DashboardPeriodFilter
                value={peakHoursPeriod}
                onChange={setPeakHoursPeriod}
                customDate={peakHoursCustomDate}
                onCustomDateChange={setPeakHoursCustomDate}
                dayLabel={dayLabel}
                includeAllTime
              />
            </div>

            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData} margin={{ top: 44, right: 4, left: -24, bottom: 8 }}>
                  <defs>
                    <linearGradient id="salonPeakPurpleBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9333EA" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#C084FC" stopOpacity={0.65} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="topLabel"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tick={({ x, y, index }) => {
                      const slot = peakHoursData[index];
                      return (
                        <g transform={`translate(${x},${y + 8})`}>
                          <text x={0} y={0} textAnchor="middle" fill="#5C4435" fontSize="9" fontWeight="700">
                            {slot?.topLabel}
                          </text>
                          <text x={0} y={11} textAnchor="middle" fill="#8C6D5B" fontSize="8.5" fontWeight="600">
                            {slot?.botLabel}
                          </text>
                        </g>
                      );
                    }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} Bookings`, 'Appointments']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    fill="url(#salonPeakPurpleBar)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={24}
                    label={renderPeakCrownLabel}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Weekly Revenue Trend Area Chart (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-4 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#C25216]" />
                <span>Revenue Trend</span>
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={weeklyTrendPeriod}
                  onChange={(e) => {
                    const next = e.target.value;
                    setWeeklyTrendPeriod(next);
                    if (next === 'custom' && !weeklyTrendCustomDate) setWeeklyTrendCustomDate(dashboardDayKey());
                  }}
                  className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-[11px] font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
                >
                  <option value="today">{dayLabel}</option>
                  <option value="yesterday">Previous Day</option>
                  <option value="thisWeek">This Week</option>
                  <option value="lastWeek">Last Week</option>
                  <option value="thisMonth">This Month</option>
                  <option value="custom">Custom Date</option>
                </select>
                {weeklyTrendPeriod === 'custom' && (
                  <input
                    type="date"
                    max={dashboardDayKey()}
                    value={weeklyTrendCustomDate}
                    onChange={(e) => {
                      if (e.target.value) setWeeklyTrendCustomDate(e.target.value);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[#FFFDFB] border border-[#E6D5C3] text-[11px] font-semibold text-[#3B1A0B] focus:outline-none"
                  />
                )}
              </div>
            </div>

            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData} margin={{ top: 14, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salonWeeklyEmerald" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22C55E" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: '#6F5444', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactAxis}
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatINR(val), 'Revenue']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    fill="url(#salonWeeklyEmerald)"
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#16A34A', strokeWidth: 2.2 }}
                    activeDot={{ r: 5, fill: '#16A34A', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Stylist & Staff Status (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-7 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#C25216]" />
                <span>Stylist & Staff Status</span>
              </h2>
              <Link
                to="/salon/staff"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {staffList.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <AlertCircle className="w-7 h-7 text-[#C25216]/50 mb-1.5" />
                <p className="text-xs text-[#7D6252] font-medium">No stylists or staff registered yet.</p>
                <Link
                  to="/salon/staff/new"
                  className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Add Stylist</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                {staffList.slice(0, 4).map((stf) => {
                  const mKey = formatMonthKey();
                  const dayNum = new Date().getDate();
                  const attCode = attendanceMap?.[`${stf.id}_${mKey}`]?.[dayNum];
                  const isInactive = stf.status === 'INACTIVE';
                  let statusText = isInactive ? 'Off Duty' : 'Present';
                  let statusCls = isInactive
                    ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                    : 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
                  if (attCode === 'ABSENT' || attCode === 'LEAVE') {
                    statusText = 'On Leave';
                    statusCls = 'bg-[#FFE4E6] text-[#BE123C] border-[#FECDD3]';
                  } else if (attCode === 'HALF_DAY') {
                    statusText = 'Half Day';
                    statusCls = 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
                  } else if (attCode === 'PRESENT') {
                    statusText = 'Present';
                    statusCls = 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
                  }
                  const displayName = stf.name || stf.fullName || 'Salon Stylist';
                  return (
                    <div
                      key={stf.id}
                      onClick={() => navigate('/salon/staff/attendance')}
                      className="flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2.5 py-2 rounded-xl border border-[#F5ECE2] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[#FFF4E8] border border-[#EED3B8] flex items-center justify-center text-[#9A4A17] font-extrabold text-xs shrink-0">
                          {displayName[0].toUpperCase()}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="font-extrabold text-[#2B1409] truncate">{displayName}</div>
                          <div className="text-[10.5px] font-medium text-[#7D6252] truncate">
                            {stf.role || stf.specialization || 'Stylist'}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 min-w-[80px] text-center px-2.5 py-1 rounded-lg border text-[10.5px] font-extrabold ${statusCls}`}
                      >
                        {statusText}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        {/* Financial overview ledger in the lower-right analytics position */}
        <div className="xl:col-span-3 xl:col-start-10 xl:row-start-3 self-start h-fit rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2 min-w-0">
              <Target className="w-4 h-4 text-[#C25216] shrink-0" />
              <span className="truncate">{activeGlance.label}</span>
            </h2>
            <DashboardPeriodFilter
              value={glancePeriod}
              onChange={setGlancePeriod}
              customDate={glanceCustomDate}
              onCustomDateChange={setGlanceCustomDate}
              dayLabel={dayLabel}
              includeAllTime
            />
          </div>

          <div className="space-y-2 flex flex-col">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Scissors className="w-3.5 h-3.5 text-[#D97706]" />
                Service Revenue
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.grossRev)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <QrCode className="w-3.5 h-3.5 text-[#EA580C]" />
                UPI / QR Collected
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.upiRev)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <IndianRupee className="w-3.5 h-3.5 text-[#B45309]" />
                Cash on Counter
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.cashRev)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-1">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <TrendingUp className="w-3.5 h-3.5 text-[#16A34A]" />
                Net Salon Earnings
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.netProfit)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#E8F8EE] border border-[#BBEAD0] px-3.5 py-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-extrabold text-[#15803D]">
              <span className="font-black text-sm">%</span>
              <span>Profit Margin</span>
            </span>
            <span className="text-sm font-black text-[#15803D]">{activeGlance.marginPct}%</span>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
