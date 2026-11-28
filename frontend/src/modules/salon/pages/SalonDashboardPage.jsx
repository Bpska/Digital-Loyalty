import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, Link, useOutletContext } from 'react-router-dom';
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
  Receipt,
  Clock,
  AlertCircle,
  Check,
  RefreshCw,
  QrCode,
  IndianRupee,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { salonStaffService } from '../services/salonStaffService';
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
function ServiceThumbnail({ name = '', category = '' }) {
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
  const [loyaltySummary, setLoyaltySummary] = useState({
    totalMembers: 0,
    totalPointsEarned: 0,
    totalPointsRedeemed: 0,
    totalActiveCoupons: 0,
  });
  const [monthlyPayroll, setMonthlyPayroll] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Interactive Period Selectors per Widget (identical structure to Café Dashboard)
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [dailyRevPeriod, setDailyRevPeriod] = useState('today'); // 'today' | 'yesterday' | 'allTime'
  const [bookingModePeriod, setBookingModePeriod] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [weeklyTrendPeriod, setWeeklyTrendPeriod] = useState('thisWeek'); // 'thisWeek' | 'lastWeek' | 'last30Days'
  const [userChangedScope, setUserChangedScope] = useState(false);

  // Header UI states
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const dateMenuRef = useRef(null);
  const quickActionsRef = useRef(null);

  const refreshAllData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        // Hydrate immediately from local cache first
        const localBookings = salonBookingService.getBookings();
        const localPayments = salonBookingService.getPayments();
        const localServices = salonServiceService.getServices();
        const localStaff = salonStaffService.getStaffList();
        const localSal = salonStaffService.getSalarySummary();
        const localLoy = salonLoyaltyService.getLoyaltySummaryStats();

        setBookings(localBookings);
        setPayments(localPayments);
        setServices(localServices);
        setStaffList(localStaff);
        setMonthlyPayroll(localSal?.totalNetPayable || 0);
        setLoyaltySummary(localLoy);

        // Fetch live updates from PostgreSQL API
        const [liveBookings, liveServices, liveStaff, livePayments, liveMembers] = await Promise.all([
          salonBookingService.fetchLiveBookings(),
          salonServiceService.fetchLiveServices(),
          salonStaffService.fetchLiveStaff(),
          salonBookingService.fetchLivePayments(),
          salonLoyaltyService.fetchLiveMembers(),
          salonLoyaltyService.fetchLiveCoupons(),
        ]);

        const resolvedBookings = Array.isArray(liveBookings) ? liveBookings : localBookings;
        const resolvedPayments = Array.isArray(livePayments) ? livePayments : localPayments;
        const resolvedServices = Array.isArray(liveServices) ? liveServices : localServices;
        const resolvedStaff = Array.isArray(liveStaff) ? liveStaff : localStaff;

        setBookings(resolvedBookings);
        setPayments(resolvedPayments);
        setServices(resolvedServices);
        setStaffList(resolvedStaff);

        const updatedSal = salonStaffService.getSalarySummary();
        setMonthlyPayroll(updatedSal?.totalNetPayable || 0);
        if (Array.isArray(liveMembers)) {
          setLoyaltySummary(salonLoyaltyService.getLoyaltySummaryStats());
        }

        // Smart initial chart scope: if 0 activity today but historical salon records exist, surface them cleanly
        if (!userChangedScope) {
          const todayKey = toIsoDateStr(new Date());
          const hasTodayBooking = resolvedBookings.some((b) => b.bookingDate === todayKey);
          const hasTodayPayment = resolvedPayments.some((p) => p.paymentDate === todayKey);
          if (!hasTodayBooking && !hasTodayPayment && (resolvedBookings.length > 0 || resolvedPayments.length > 0)) {
            setDailyRevPeriod('allTime');
            setBookingModePeriod('allTime');
          } else {
            setDailyRevPeriod('today');
            setBookingModePeriod('today');
          }
        }
      } catch (_) {
        // Fallback already populated from local cache
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userChangedScope],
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
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target)) setDateMenuOpen(false);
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

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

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
    const now = new Date();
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
      .filter((r) => r.dateStr >= weekStartStr)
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
    const weekBookings = nonCancelled.filter((b) => (b.bookingDate || '') >= weekStartStr);

    const bookingsGrowthPct =
      yesterdayBookings.length > 0
        ? Math.round(((todayBookings.length - yesterdayBookings.length) / yesterdayBookings.length) * 100)
        : todayBookings.length > 0
        ? 100
        : 0;

    const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
    const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const inProgressCount = bookings.filter((b) => b.status === 'IN_PROGRESS').length;
    const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;

    // Unique Salon Clients (from bookings + VIP loyalty directory)
    const uniquePhones = new Set();
    bookings.forEach((b) => {
      const key = (b.customerPhone || b.customerName || '').trim().toLowerCase();
      if (key) uniquePhones.add(key);
    });
    const totalClients = Math.max(uniquePhones.size, loyaltySummary.totalMembers || 0);

    // Services catalog summary
    const totalServices = services.length;
    const availableServices = services.filter((s) => s.status !== 'UNAVAILABLE').length;
    const avgCatalogPrice =
      totalServices > 0
        ? Math.round(
            services.reduce((s, srv) => s + (Number(srv.offerPrice || srv.price) || 0), 0) / totalServices,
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

    const dailyRevenueSeries = {
      today: buildHourlySeries((r) => r.dateStr === todayStr),
      yesterday: buildHourlySeries((r) => r.dateStr === yesterdayStr),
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
        const key = b.serviceName || 'Salon Service';
        const prev = map.get(key) || {
          id: b.serviceId || key,
          name: key,
          category: b.serviceCategory || 'Hair Care & Styling',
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
      qty: 0,
      durationMinutes: s.durationMinutes || 30,
      revenue: Number(s.offerPrice || s.price) || 0,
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

    return {
      kpis: {
        todayRev,
        weekRev,
        allTimeRev,
        revGrowthPct,
        sparkline7d,
        todayBookings: todayBookings.length,
        weekBookings: weekBookings.length,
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
        thisWeek: buildCategoryBreakdown((r) => r.dateStr >= weekStartStr),
        allTime: buildCategoryBreakdown(() => true),
        catalogShare: serviceCatalogShare,
      },
      glance: {
        today: buildGlance((r) => r.dateStr === todayStr, 1),
        thisWeek: buildGlance((r) => r.dateStr >= weekStartStr, 7),
        allTime: buildGlance(() => true, 30),
      },
      topServices: {
        today: buildTopServices(todayBookings),
        thisWeek: buildTopServices(weekBookings),
        allTime: buildTopServices(nonCancelled),
        catalogueFallback,
      },
      bookingsByMode: {
        today: buildBookingsByMode(todayBookings),
        thisWeek: buildBookingsByMode(weekBookings),
        allTime: buildBookingsByMode(nonCancelled),
      },
      peakHours: {
        today: buildPeakSlots(todayBookings),
        allTime: buildPeakSlots(nonCancelled),
      },
      weeklyTrend: {
        thisWeek: thisWeekSeries,
        lastWeek: lastWeekSeries,
        last30Days: last30Series,
      },
      lastWeekRange: { lastWeekStartStr, lastWeekEndStr },
    };
  }, [unifiedRevenueRecords, bookings, services, staffList, loyaltySummary, monthlyPayroll]);

  const { kpis } = analytics;

  // Scope-aware KPI display
  const displayedRev =
    kpiScope === 'allTime' ? kpis.allTimeRev : kpiScope === 'thisWeek' ? kpis.weekRev : kpis.todayRev;
  const displayedBookings =
    kpiScope === 'allTime'
      ? kpis.allTimeBookings
      : kpiScope === 'thisWeek'
      ? kpis.weekBookings
      : kpis.todayBookings;
  const displayedAvgTicket =
    displayedBookings > 0
      ? Math.round(displayedRev / displayedBookings)
      : kpis.allTimeBookings > 0 && kpis.allTimeRev > 0
      ? Math.round(kpis.allTimeRev / kpis.allTimeBookings)
      : kpis.avgCatalogPrice;

  const revenueLabel =
    kpiScope === 'allTime' ? 'Total Revenue' : kpiScope === 'thisWeek' ? 'Week Revenue' : "Today's Revenue";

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
    const todayCat = analytics.categorySales.today;
    const weekCat = analytics.categorySales.thisWeek;
    const allCat = analytics.categorySales.allTime;
    const catalogShare = analytics.categorySales.catalogShare || [];

    if (kpiScope === 'today' && todayCat.items.length > 0) {
      return { total: todayCat.total, items: todayCat.items, mode: 'Today Revenue' };
    }
    if (kpiScope === 'thisWeek' && weekCat.items.length > 0) {
      return { total: weekCat.total, items: weekCat.items, mode: 'Week Revenue' };
    }
    if (allCat.items.length > 0) {
      return {
        total: allCat.total,
        items: allCat.items,
        mode: todayCat.items.length > 0 ? 'Total Revenue' : 'All-Time Revenue',
      };
    }
    if (catalogShare.length > 0) {
      return {
        total: 0,
        items: catalogShare.map((c) => ({ name: c.name, amount: c.count, pct: c.pct })),
        mode: 'Catalog Share',
      };
    }
    return { total: 0, items: [], mode: 'Service Revenue' };
  }, [analytics, kpiScope]);

  // 3. Salon Glance Financials
  const activeGlance = useMemo(() => {
    const gToday = analytics.glance.today;
    const gWeek = analytics.glance.thisWeek;
    const gAll = analytics.glance.allTime;
    if (kpiScope === 'allTime') return { ...gAll, label: 'Overall at a Glance' };
    if (kpiScope === 'thisWeek') return { ...gWeek, label: 'This Week at a Glance' };
    if (gToday.grossRev > 0) return { ...gToday, label: 'Today at a Glance' };
    if (gAll.grossRev > 0) return { ...gAll, label: 'Today at a Glance (Cumulative)' };
    return { ...gToday, label: 'Today at a Glance' };
  }, [analytics, kpiScope]);

  // 4. Top Booked Services
  const topBooked = useMemo(() => {
    const tToday = analytics.topServices.today;
    const tWeek = analytics.topServices.thisWeek;
    const tAll = analytics.topServices.allTime;
    const tCat = analytics.topServices.catalogueFallback;

    if (kpiScope === 'today' && tToday.length > 0) return { list: tToday, tag: 'Today', isCatalog: false };
    if (kpiScope === 'thisWeek' && tWeek.length > 0) return { list: tWeek, tag: 'This Week', isCatalog: false };
    if (tAll.length > 0) return { list: tAll, tag: tToday.length > 0 ? 'Today' : 'All Time', isCatalog: false };
    return { list: tCat, tag: 'Service Menu', isCatalog: true };
  }, [analytics, kpiScope]);

  // 5. Appointment Status Donut Data
  const appointmentDonutData = useMemo(() => {
    const inSrv = kpis.inProgressCount || 0;
    const conf = kpis.confirmedCount || 0;
    const pend = kpis.pendingCount || 0;
    const comp = kpis.completedCount || 0;
    if (inSrv + conf + pend + comp === 0) {
      return [{ name: 'Open Floor', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'In-Service', value: inSrv, color: '#22C55E' },
      { name: 'Confirmed', value: conf, color: '#3B82F6' },
      { name: 'Pending', value: pend, color: '#F59E0B' },
      { name: 'Completed', value: comp, color: '#8B5CF6' },
    ].filter((d) => d.value > 0);
  }, [kpis.inProgressCount, kpis.confirmedCount, kpis.pendingCount, kpis.completedCount]);

  // 6. Bookings by Mode
  const bookingModeStats = useMemo(() => {
    return analytics.bookingsByMode[bookingModePeriod] || analytics.bookingsByMode.allTime;
  }, [analytics, bookingModePeriod]);

  // 7. Peak Salon Hours
  const peakHoursData = useMemo(() => {
    const todaySlots = analytics.peakHours.today;
    const allSlots = analytics.peakHours.allTime;
    const hasToday = todaySlots.some((s) => s.orders > 0);
    const chosen = kpiScope === 'today' && hasToday ? todaySlots : allSlots;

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
  }, [analytics, kpiScope]);

  // 8. Weekly Revenue Trend
  const weeklyTrendData = useMemo(() => {
    const series = analytics.weeklyTrend[weeklyTrendPeriod] || analytics.weeklyTrend.thisWeek;
    if (
      weeklyTrendPeriod === 'thisWeek' &&
      series.every((d) => d.sales === 0) &&
      analytics.weeklyTrend.last30Days.some((d) => d.sales > 0)
    ) {
      return analytics.weeklyTrend.last30Days;
    }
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-0.5">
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
          <div ref={dateMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setDateMenuOpen((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-[#9A4A17]" />
              <span>
                {kpiScope === 'today'
                  ? formattedToday
                  : kpiScope === 'thisWeek'
                  ? `This Week · ${formattedToday}`
                  : `All Time · ${formattedToday}`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8C6D5B]" />
            </button>

            {dateMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-1.5 z-30 text-xs">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B69]">
                  Salon Analytics Scope
                </div>
                {[
                  { key: 'today', label: `Today (${formattedToday})` },
                  { key: 'thisWeek', label: 'This Week (Mon – Sun)' },
                  { key: 'allTime', label: 'All Time (Full History)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setUserChangedScope(true);
                      setKpiScope(opt.key);
                      if (opt.key === 'today') {
                        setDailyRevPeriod('today');
                        setBookingModePeriod('today');
                      } else if (opt.key === 'thisWeek') {
                        setBookingModePeriod('thisWeek');
                      } else {
                        setDailyRevPeriod('allTime');
                        setBookingModePeriod('allTime');
                      }
                      setDateMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-semibold transition-colors ${
                      kpiScope === opt.key
                        ? 'bg-[#FFF3E6] text-[#C25216]'
                        : 'text-[#3B1A0B] hover:bg-[#FAF4EC]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {kpiScope === opt.key && <Check className="w-3.5 h-3.5 text-[#C25216]" />}
                  </button>
                ))}
                <div className="border-t border-[#F2E6DA] my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setDateMenuOpen(false);
                    refreshAllData(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#6E4E3A] hover:bg-[#FAF4EC] font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Live Data</span>
                </button>
              </div>
            )}
          </div>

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
                    {kpis.revGrowthPct >= 0 ? `+${kpis.revGrowthPct}%` : `${kpis.revGrowthPct}%`} vs yesterday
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

      {/* ──────────────── ROW 3: DAILY REVENUE + REVENUE BY SERVICE CATEGORY + TODAY AT A GLANCE ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Salon Revenue Smooth Area Chart (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Daily Salon Revenue</span>
            </h2>
            <select
              value={dailyRevPeriod}
              onChange={(e) => {
                setUserChangedScope(true);
                setDailyRevPeriod(e.target.value);
              }}
              className="px-3 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="allTime">All Time</option>
            </select>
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
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#C25216]" />
              <span>Revenue by Category</span>
            </h2>
            <span className="text-[11px] font-bold text-[#8C6D5B]">{categoryBreakdown.mode}</span>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-xs text-[#8C6D5B]">No salon services or revenue recorded yet.</p>
              <Link
                to="/salon/services/new"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Add Service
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

        {/* Today at a Glance Financial Card (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-[#C25216]" />
            <span className="truncate">{activeGlance.label}</span>
          </h2>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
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

      {/* ──────────────── ROW 4 & 5: 6 SALON ANALYTICS CARDS (LEFT 9 COLS) + FULL-HEIGHT RECENT APPOINTMENTS (RIGHT 3 COLS) ──────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-9 gap-4">
          {/* 1. Top Booked Services (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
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
                  className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
                >
                  + Add Service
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
                      <ServiceThumbnail name={srv.name} category={srv.category} />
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
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <SalonChairIcon className="w-4 h-4" stroke="#C25216" />
                <span>Appointment Status</span>
              </h2>
              <Link
                to="/salon/bookings"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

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
                    {kpis.allTimeBookings}
                  </div>
                  <div className="text-[11px] font-semibold text-[#7D6252] mt-0.5">Bookings</div>
                </div>
              </div>

              <div className="flex-1 space-y-2">
                <div
                  onClick={() => navigate('/salon/bookings')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    In-Service
                  </span>
                  <span className="text-xs font-black text-[#14532D]">{kpis.inProgressCount}</span>
                </div>

                <div
                  onClick={() => navigate('/salon/bookings')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1E3A8A]">
                    <CheckCircle2 className="w-3.5 h-3.5 fill-[#3B82F6] text-white" />
                    Confirmed
                  </span>
                  <span className="text-xs font-black text-[#1E3A8A]">{kpis.confirmedCount}</span>
                </div>

                <div
                  onClick={() => navigate('/salon/bookings')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                    <Clock className="w-3.5 h-3.5 fill-[#F59E0B] text-white" />
                    Pending
                  </span>
                  <span className="text-xs font-black text-[#78350F]">{kpis.pendingCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bookings by Mode (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C25216]" />
                <span>Bookings by Mode</span>
              </h2>
              <select
                value={bookingModePeriod}
                onChange={(e) => {
                  setUserChangedScope(true);
                  setBookingModePeriod(e.target.value);
                }}
                className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
              >
                <option value="today">Today</option>
                <option value="thisWeek">This Week</option>
                <option value="allTime">All Time</option>
              </select>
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
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 mb-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>
                Peak Hours <span className="text-xs font-semibold text-[#7D6252]">(Bookings)</span>
              </span>
            </h2>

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
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#C25216]" />
                <span>Weekly Revenue Trend</span>
              </h2>
              <select
                value={weeklyTrendPeriod}
                onChange={(e) => setWeeklyTrendPeriod(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
              >
                <option value="thisWeek">This Week</option>
                <option value="lastWeek">Last Week</option>
                <option value="last30Days">Last 30 Days</option>
              </select>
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
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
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
                  className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
                >
                  + Add Stylist
                </Link>
              </div>
            ) : (
              <div className="space-y-3 flex-1 flex flex-col justify-center">
                {staffList.slice(0, 4).map((stf) => {
                  const isActive = stf.status !== 'INACTIVE';
                  return (
                    <div
                      key={stf.id}
                      onClick={() => navigate('/salon/staff/attendance')}
                      className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#FFF4E8] border border-[#EED3B8] flex items-center justify-center text-[#9A4A17] font-extrabold text-[11px] shrink-0">
                          {(stf.name || 'S')[0].toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#2B1409] truncate">{stf.name}</div>
                          <div className="text-[10px] text-[#7D6252] truncate">{stf.role || 'Stylist'}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                            isActive
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {isActive ? 'On Floor' : 'Off Duty'}
                        </span>
                        <span className="font-bold text-[#5C4435] min-w-[62px] text-right">
                          {formatINR(stf.baseSalary || 0)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT FULL-HEIGHT COLUMN: Recent Appointments (Spans both Row 4 & Row 5) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#C25216]" />
              <span>Recent Appointments</span>
            </h2>
            <Link
              to="/salon/bookings"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-[#7D6252] font-medium">No salon appointments booked yet.</p>
              <Link
                to="/salon/book"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + New Appointment
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
              {bookings.slice(0, 10).map((b) => {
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
                  <div
                    key={b.id || b.bookingNumber}
                    onClick={() => navigate('/salon/bookings')}
                    title={`${b.customerName || 'Client'} · ${b.serviceName || 'Service'} · ${b.bookingDate || ''} ${b.bookingTime || ''}`}
                    className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                  >
                    <div className="min-w-0 max-w-[92px]">
                      <div className="font-extrabold text-[#2B1409] truncate">
                        {b.customerName || b.bookingNumber}
                      </div>
                      <div className="text-[10px] text-[#7D6252] truncate">{b.bookingTime || b.bookingNumber}</div>
                    </div>

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F3E8FF] text-[#7E22CE] truncate max-w-[84px]">
                      {b.serviceName || 'Service'}
                    </span>

                    <span className="font-black text-[#2B1409] shrink-0">{formatINR(b.amount)}</span>

                    {b.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={(e) => handleQuickApprove(e, b.id)}
                        className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#16A34A] hover:bg-[#15803D] text-white shrink-0 cursor-pointer"
                      >
                        Approve
                      </button>
                    ) : (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${statusStyle}`}>
                        {statusLabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
