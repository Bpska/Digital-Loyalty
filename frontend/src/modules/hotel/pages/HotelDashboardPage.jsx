import CountBadge from '@/shared/components/ui/CountBadge';
import '../components/hotelQuickActions.css';
import DashboardDatePicker from '@/shared/components/ui/DashboardDatePicker';
import DashboardPeriodFilter from '@/shared/components/ui/DashboardPeriodFilter';
import {
  dashboardDayKey,
  dashboardCalendarDate,
  dashboardPeriodContains,
  formatDashboardDate,
  formatDashboardPeriodLabel,
} from '@/shared/utils/dashboardDate';
import RecentActivityRow from '@/shared/components/ui/RecentActivityRow';
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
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
  Hotel,
  BedDouble,
  Calendar,
  CalendarDays,
  CalendarCheck,
  TrendingUp,
  ReceiptIndianRupee as Receipt,
  RefreshCw,
  CheckCircle2,
  Zap,
  Smartphone,
  Search,
  AlertCircle,
  AlertTriangle,
  Layers,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  Trophy,
  ArrowRight,
  ChevronDown,
  Users,
  Building2,
  Check,
  Sparkles,
  Wrench,
  LogIn,
  LogOut,
  ShieldCheck,
  Sliders,
  IndianRupee,
  CreditCard,
  Clock,
  Crown,
  Plus,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { hotelApi } from '../api/hotelApi';

const CATEGORY_COLORS = ['#F97316', '#FACC15', '#38BDF8', '#22C55E', '#8B5CF6', '#EC4899'];

const formatINR = (val) => {
  const num = Math.round(Number(val) || 0);
  return `₹ ${num.toLocaleString('en-IN')}`;
};

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const isSameDay = (dateInput, refDate) => {
  if (!dateInput) return false;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
};

const isWithinDays = (dateInput, days) => {
  if (!dateInput) return false;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  return diff >= -86400000 * 2 && diff <= days * 86400000;
};

/** Stacked Coins Icon matching Café / Salon / Kirana Revenue KPI card */
function CoinsIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <ellipse cx="15" cy="12" rx="9" ry="4" fill="#FDE6C4" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 12V17C6 19.2 10 21 15 21C20 21 24 19.2 24 17V12" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 17V22C6 24.2 10 26 15 26C20 26 24 24.2 24 22V17" stroke="#9A4A17" strokeWidth="1.8" />
      <ellipse cx="23" cy="20" rx="7.5" ry="3.5" fill="#FCD39B" stroke="#9A4A17" strokeWidth="1.8" />
      <path
        d="M15.5 20V25C15.5 26.9 18.8 28.5 23 28.5C27.2 28.5 30.5 26.9 30.5 25V20"
        fill="#FDE6C4"
        stroke="#9A4A17"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** Hotel Suite Key / Door SVG Icon matching Room Status & Available Rooms cards */
function HotelSuiteIcon({ className = 'w-7 h-7', stroke = '#1D4ED8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect
        x="7"
        y="4"
        width="18"
        height="24"
        rx="2.5"
        fill={stroke}
        fillOpacity="0.14"
        stroke={stroke}
        strokeWidth="2"
      />
      <path d="M4 28H28" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <circle cx="20.5" cy="16.5" r="1.5" fill={stroke} />
      <rect x="11" y="8.5" width="10" height="4.5" rx="1" stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

/** Mini Sparkline inside Revenue KPI card */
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

/** Smart Hotel Room Category Thumbnail */
function RoomCategoryThumbnail({ name = '' }) {
  const lower = String(name).toLowerCase();
  let emoji = '🛏️';
  let bg = 'from-[#FDE8D0] to-[#F6C89F]';
  if (lower.includes('suite') || lower.includes('presidential') || lower.includes('royal') || lower.includes('luxury')) {
    emoji = '👑';
    bg = 'from-[#FEF3C7] to-[#FDE68A]';
  } else if (lower.includes('villa') || lower.includes('cottage') || lower.includes('resort') || lower.includes('pool')) {
    emoji = '🏝️';
    bg = 'from-[#E0F2FE] to-[#BAE6FD]';
  } else if (lower.includes('deluxe') || lower.includes('executive') || lower.includes('club')) {
    emoji = '🏨';
    bg = 'from-[#F3E8FF] to-[#D8B4FE]';
  } else if (lower.includes('family') || lower.includes('quad') || lower.includes('triple')) {
    emoji = '👨‍👩‍👧‍👦';
    bg = 'from-[#E9F7E4] to-[#C6E8BA]';
  } else if (lower.includes('dorm') || lower.includes('bunk') || lower.includes('hostel')) {
    emoji = '🧳';
    bg = 'from-[#FCE7F3] to-[#F9A8D4]';
  }
  return (
    <div
      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${bg} border border-[#E8D2BD] flex items-center justify-center text-lg shrink-0 shadow-2xs`}
    >
      {emoji}
    </div>
  );
}

export default function HotelDashboardPage() {
  const { user } = useAuthStore();
  const businessId = user?.business?.id || user?.businessId || user?.memberships?.[0]?.businessId || '';
  return <HotelDashboardContent key={`${user?.id || ''}:${businessId}`} />;
}

function HotelDashboardContent() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuthStore();

  // ── Staff RBAC Guard (100% preserved) ──
  const [localStaffPanel, setLocalStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const syncStaff = () => {
      try {
        const saved = localStorage.getItem('heylane_active_staff_panel');
        setLocalStaffPanel(saved ? JSON.parse(saved) : null);
      } catch {}
    };
    window.addEventListener('storage', syncStaff);
    window.addEventListener('heylane_staff_panel_changed', syncStaff);
    return () => {
      window.removeEventListener('storage', syncStaff);
      window.removeEventListener('heylane_staff_panel_changed', syncStaff);
    };
  }, []);

  const activeStaffPanel = user?.staffPanel || localStaffPanel;

  const hasDashboardAccess =
    !activeStaffPanel ||
    activeStaffPanel.allowedItems?.includes('hotel-dashboard') ||
    activeStaffPanel.allowedPaths?.includes('/hotel/dashboard') ||
    activeStaffPanel.allowedSections?.includes('hotel-overview') ||
    activeStaffPanel.allowedSections?.includes('hotel-dashboard');

  useEffect(() => {
    if (!hasDashboardAccess && activeStaffPanel) {
      const target = getStaffPrimaryRoute(activeStaffPanel, '/hotel/front-desk/dashboard');
      if (target && target !== '/hotel/dashboard') {
        navigate(target, { replace: true });
      }
    }
  }, [hasDashboardAccess, activeStaffPanel, navigate]);

  // ── Property & PMS Live Data State ──
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [ops, setOps] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const loadRequest = useRef(0);

  // Interactive Period Selectors per Widget (Graph, Pie Chart & Ledger)
  const [dashboardDate, setDashboardDate] = useState(dashboardDayKey);
  const dayLabel = dashboardDate === dashboardDayKey() ? 'Today' : formatDashboardDate(dashboardDate);
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'yesterday' | 'thisWeek' | 'thisMonth' | 'allTime'
  const [dailyRevPeriod, setDailyRevPeriod] = useState('today');
  const [dailyRevCustomDate, setDailyRevCustomDate] = useState(dashboardDayKey);
  const [categoryPeriod, setCategoryPeriod] = useState('today');
  const [categoryCustomDate, setCategoryCustomDate] = useState(dashboardDayKey);
  const [channelPeriod, setChannelPeriod] = useState('today');
  const [channelCustomDate, setChannelCustomDate] = useState(dashboardDayKey);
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
    setChannelPeriod(scope);
    setPeakHoursPeriod(scope);
    setGlancePeriod(scope);
    setWeeklyTrendPeriod(scope === 'thisMonth' ? 'thisMonth' : 'thisWeek');
  }

  // Header Popover states
  const [propertyMenuOpen, setPropertyMenuOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const propertyMenuRef = useRef(null);
  const quickActionsRef = useRef(null);

  const loadPropertiesAndData = useCallback(
    async (explicitPropId, showSpinner = false) => {
      if (!hasDashboardAccess) return;
      const requestId = ++loadRequest.current;
      const isPreview = typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
      if (showSpinner) setRefreshing(true);
      try {
        setError('');
        const propsRes = await hotelApi.getProperties();
        if (requestId !== loadRequest.current) return;
        const propList = Array.isArray(propsRes)
          ? propsRes
          : Array.isArray(propsRes?.properties)
          ? propsRes.properties
          : [];
        setProperties(propList);

        const activePropId = [explicitPropId, selectedPropertyId].find(id => propList.some(p => p.id === id)) || propList[0]?.id || '';
        setSelectedPropertyId(activePropId);
        if (activePropId && activePropId !== selectedPropertyId) {
          setSelectedPropertyId(activePropId);
        }

        const [opsSettled, bookingsSettled, rtSettled, maintSettled, expSettled] = await Promise.allSettled([
          activePropId ? hotelApi.getOperationsDashboard(activePropId) : Promise.resolve(null),
          activePropId
            ? hotelApi.getBookings({ propertyId: activePropId })
            : Promise.resolve([]),
          activePropId ? hotelApi.getRoomTypes(activePropId) : Promise.resolve([]),
          activePropId && !isPreview ? hotelApi.getMaintenance(activePropId) : Promise.resolve([]),
          activePropId && !isPreview ? hotelApi.getExpenses(activePropId) : Promise.resolve([]),
        ]);

        const opsRes = opsSettled.status === 'fulfilled' ? opsSettled.value : null;
        const bookingsRes = bookingsSettled.status === 'fulfilled' ? bookingsSettled.value : [];
        const rtRes = rtSettled.status === 'fulfilled' ? rtSettled.value : [];
        const maintRes = maintSettled.status === 'fulfilled' ? maintSettled.value : [];
        const expRes = expSettled.status === 'fulfilled' ? expSettled.value : [];

        if (activePropId && opsSettled.status === 'rejected' && bookingsSettled.status === 'rejected' && rtSettled.status === 'rejected') {
          throw opsSettled.reason || new Error('Failed to load hotel data');
        }

        if (requestId !== loadRequest.current) return;
        setOps(opsRes || null);

        const rawBookings = Array.isArray(bookingsRes)
          ? bookingsRes
          : Array.isArray(bookingsRes?.bookings)
          ? bookingsRes.bookings
          : Array.isArray(opsRes?.recentBookings)
          ? opsRes.recentBookings
          : [];
        setBookings(rawBookings);
        setRoomTypes(Array.isArray(rtRes) ? rtRes : []);
        setMaintenanceTickets(
          Array.isArray(maintRes) ? maintRes : Array.isArray(maintRes?.tickets) ? maintRes.tickets : [],
        );
        setExpensesList(
          Array.isArray(expRes) ? expRes : Array.isArray(expRes?.expenses) ? expRes.expenses : [],
        );


      } catch (err) {
        if (requestId !== loadRequest.current) return;
        console.warn('[HotelDashboardPage] Failed to sync hotel PMS data:', err);
        setOps(null);
        setBookings([]);
        setRoomTypes([]);
        setMaintenanceTickets([]);
        setExpensesList([]);
        setError('Unable to load hotel data. Please retry.');
      } finally {
        if (requestId === loadRequest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [hasDashboardAccess, selectedPropertyId],
  );

  useEffect(() => {
    loadPropertiesAndData(undefined, false);
    const timer = setInterval(() => loadPropertiesAndData(undefined, false), 15000);
    return () => clearInterval(timer);
  }, [loadPropertiesAndData]);

  // Close popovers on outside click
  useEffect(() => {
    const handleDocClick = (e) => {
      if (propertyMenuRef.current && !propertyMenuRef.current.contains(e.target)) setPropertyMenuOpen(false);
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) setQuickActionsOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || properties[0] || null,
    [properties, selectedPropertyId],
  );

  const fullUserName = user?.name || activeProperty?.name || user?.business?.name || 'Hotelier';
  const firstName = fullUserName.trim().split(/\s+/)[0] || 'Owner';


  // ── Core Hotel PMS Analytics & Metrics Computation ──
  const analytics = useMemo(() => {
    const now = dashboardCalendarDate(dashboardDate);
    const historical = dashboardDate !== dashboardDayKey();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const stats = historical ? {} : ops?.stats || {};
    const rooms = Array.isArray(ops?.rooms) ? ops.rooms : [];
    const arrivals = historical ? bookings.filter(b => dashboardPeriodContains(b.checkInDate || b.checkIn, dashboardDate)) : Array.isArray(ops?.arrivals) ? ops.arrivals : [];
    const departures = historical ? bookings.filter(b => dashboardPeriodContains(b.checkOutDate || b.checkOut, dashboardDate)) : Array.isArray(ops?.departures) ? ops.departures : [];
    const inHouse = !historical && Array.isArray(ops?.inHouse) ? ops.inHouse : [];
    const opsRevDays = !historical && Array.isArray(ops?.revenueDays) ? ops.revenueDays : [];

    // Valid non-cancelled reservations
    const validBookings = bookings.filter(
      (b) => !['CANCELLED', 'VOID', 'REJECTED'].includes(String(b.status || '').toUpperCase()),
    );

    const getBookingAmount = (b) =>
      Number(b.totalAmount ?? b.grandTotal ?? b.amount ?? b.roomTariff ?? b.paidAmount ?? 0);
    const getBookingPaid = (b) =>
      Number(
        b.paidAmount ??
          b.advanceAmount ??
          (String(b.paymentStatus || '').toUpperCase() === 'PAID' ? getBookingAmount(b) : 0),
      );
    const getBookingDate = (b) => b.checkInDate || b.checkIn || b.createdAt || b.updatedAt;

    const matchesPeriod = (dateVal, period, customDate) =>
      dashboardPeriodContains(
        dateVal,
        period === 'custom' ? (customDate || dashboardDate) : dashboardDate,
        period === 'custom' ? 'today' : period,
      );

    const todayBookingsList = validBookings.filter(
      (b) => dashboardPeriodContains(getBookingDate(b), dashboardDate),
    );
    const yesterdayBookingsList = validBookings.filter(
      (b) => dashboardPeriodContains(getBookingDate(b), dashboardDate, 'yesterday'),
    );
    const weekBookingsList = validBookings.filter((b) => dashboardPeriodContains(getBookingDate(b), dashboardDate, 'thisWeek'));
    const monthBookingsList = validBookings.filter((b) => dashboardPeriodContains(getBookingDate(b), dashboardDate, 'thisMonth'));

    const useLiveOps = !historical && Boolean(ops?.stats);
    const calcTodayRev = todayBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const todayRevenue = useLiveOps ? Number(stats.todayRevenue || 0) : calcTodayRev;
    const yesterdayRevenue = yesterdayBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const weekRevenueFromOps = opsRevDays.reduce((s, d) => s + Number(d.revenue || 0), 0);
    const weekRevenue = opsRevDays.length > 0
      ? weekRevenueFromOps
      : weekBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const monthRevenue = monthBookingsList.reduce((s, b) => s + getBookingPaid(b), 0);
    const allTimeRevenue = Math.max(
      weekRevenue,
      monthRevenue,
      validBookings.reduce((s, b) => s + getBookingPaid(b), 0),
    );

    const revGrowthPct =
      yesterdayRevenue > 0
        ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
        : todayRevenue > 0
        ? 100
        : 0;

    // Rooms Inventory Counts
    const totalRooms =
      (useLiveOps && stats.totalRooms != null ? Number(stats.totalRooms) : null) ??
      (rooms.length ||
        roomTypes.reduce((s, rt) => s + Number(rt.totalRooms || rt.roomCount || rt.rooms?.length || 0), 0));
    const occupiedStayBookings = validBookings.filter(
      (b) =>
        ['CHECKED_IN', 'CHECKED_OUT'].includes(b.status) &&
        dashboardDayKey(b.checkInDate || b.checkIn) <= dashboardDate &&
        dashboardDayKey(b.checkOutDate || b.checkOut) > dashboardDate,
    );
    const historicalOccupied = occupiedStayBookings.reduce((sum, b) => sum + Math.max(1, b.rooms?.length || 0), 0);
    const occupiedRooms = historical
      ? Math.min(totalRooms, historicalOccupied)
      : (useLiveOps && stats.occupiedRooms != null
          ? Number(stats.occupiedRooms)
          : inHouse.length);
    const cleaningRooms = historical ? 0 :
      (useLiveOps && stats.cleaningRooms != null
        ? Number(stats.cleaningRooms)
        : rooms.filter((r) => {
            const hk = String(r.housekeepingStatus || r.status || '').toUpperCase();
            return hk.includes('DIRTY') || hk.includes('CLEANING');
          }).length);
    const maintenanceRooms = historical ? 0 :
      (useLiveOps && stats.maintenanceRooms != null
        ? Number(stats.maintenanceRooms)
        : rooms.filter((r) => {
            const st = String(r.status || r.housekeepingStatus || '').toUpperCase();
            return st.includes('MAINT') || st.includes('OOO') || st.includes('OUT_OF_ORDER');
          }).length);
    const vacantRooms = Math.max(
      0,
      Number((useLiveOps ? stats.vacantRooms : null) ?? totalRooms - occupiedRooms - maintenanceRooms),
    );

    const occupancyPct =
      useLiveOps && stats.occupancyPct != null
        ? Number(stats.occupancyPct)
        : (totalRooms > 0 ? Math.min(100, Math.round((occupiedRooms / totalRooms) * 100)) : 0);

    const historicalDailyRoomTariff = occupiedStayBookings.reduce((sum, b) => {
      const nights = Math.max(1, Number(b.nightsCount || 0) || Math.round((new Date(b.checkOutDate || b.checkOut) - new Date(b.checkInDate || b.checkIn)) / 86400000) || 1);
      return sum + Number(b.roomTotal || 0) / nights;
    }, 0);

    const adr = useLiveOps
      ? Number(stats.adr || 0)
      : (historicalOccupied > 0 ? Math.round(historicalDailyRoomTariff / historicalOccupied) : 0);

    const revPar = useLiveOps
      ? Number(stats.revPar || 0)
      : (totalRooms > 0 ? Math.round(historicalDailyRoomTariff / totalRooms) : 0);

    const sparkline7d =
      opsRevDays.length >= 2
        ? opsRevDays.map((d) => Number(d.revenue || 0))
        : [0, 0, 0, 0, 0, yesterdayRevenue, todayRevenue];

    // 1. Hourly Check-in & Tariff Series (8 AM – 10 PM)
    const buildHourlySeries = (list) => {
      const slots = [
        { hour: '8 AM', start: 0, end: 9, revenue: 0 },
        { hour: '10 AM', start: 10, end: 11, revenue: 0 },
        { hour: '12 PM', start: 12, end: 13, revenue: 0 },
        { hour: '2 PM', start: 14, end: 15, revenue: 0 },
        { hour: '4 PM', start: 16, end: 17, revenue: 0 },
        { hour: '6 PM', start: 18, end: 19, revenue: 0 },
        { hour: '8 PM', start: 20, end: 21, revenue: 0 },
        { hour: '10 PM', start: 22, end: 24, revenue: 0 },
      ];
      list.forEach((b) => {
        const dt = new Date(getBookingDate(b));
        if (Number.isNaN(dt.getTime())) return;
        const hr = dt.getHours();
        const amt = getBookingAmount(b);
        const slot = slots.find((s) => hr >= s.start && hr <= s.end) || slots[3];
        slot.revenue += amt;
      });
      return slots;
    };

    const customRevList = (period, customDate) =>
      validBookings.filter((b) => matchesPeriod(getBookingDate(b), period, customDate));

    const customRevDailyList = customRevList('custom', dailyRevCustomDate);
    const dailyRevSeries = {
      today: buildHourlySeries(todayBookingsList, todayRevenue),
      yesterday: buildHourlySeries(yesterdayBookingsList, yesterdayRevenue),
      thisWeek: buildHourlySeries(weekBookingsList, weekRevenue),
      thisMonth: buildHourlySeries(monthBookingsList, monthRevenue),
      custom: buildHourlySeries(customRevDailyList),
      allTime: buildHourlySeries(validBookings, allTimeRevenue),
    };

    // 2. Revenue by Room Type (Donut)
    const buildRoomTypeBreakdown = (list) => {
      const map = new Map();
      list.forEach((b) => {
        const typeName =
          b.roomTypeName ||
          b.roomType?.name ||
          b.rooms?.[0]?.roomType?.name ||
          b.categoryName ||
          'Unspecified room type';
        const amt = getBookingAmount(b);
        map.set(typeName, (map.get(typeName) || 0) + amt);
      });
      const total = Array.from(map.values()).reduce((s, v) => s + v, 0);
      const items = Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, amount]) => ({
          name,
          amount,
          pct: total > 0 ? Math.max(1, Math.round((amount / total) * 100)) : 0,
        }));
      return { total, items };
    };

    // 3. Glance Financials
    const expensesFor = (scope, customDate) =>
      expensesList
        .filter((ex) => matchesPeriod(ex.expenseDate || ex.date || ex.createdAt, scope, customDate))
        .reduce((sum, ex) => sum + Number(ex.amount || 0), 0);
    const buildGlance = (list, fallbackGross = 0, scopeKey = 'today', customDate) => {
      const gross = Math.max(
        fallbackGross,
        list.reduce((s, b) => s + getBookingAmount(b), 0),
      );
      const settled = list.reduce((s, b) => s + getBookingPaid(b), 0);
      const pendingFromStats = Number(stats.pendingPayments || 0);
      const pending = Math.max(0, gross - settled, scopeKey === 'today' ? pendingFromStats : 0);
      return {
        grossRevenue: gross,
        settledPaid: settled > 0 ? settled : Math.max(0, gross - pending),
        pendingFolio: pending,
        expenses: expensesFor(scopeKey, customDate),
      };
    };

    // 4. Top Room Categories
    const buildTopRoomTypes = (list) => {
      const map = new Map();
      list.forEach((b) => {
        const name =
          b.roomTypeName ||
          b.roomType?.name ||
          b.rooms?.[0]?.roomType?.name ||
          'Unspecified room type';
        const prev = map.get(name) || { id: name, name, bookings: 0, revenue: 0 };
        prev.bookings += 1;
        prev.revenue += getBookingAmount(b);
        map.set(name, prev);
      });
      return Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings)
        .slice(0, 4);
    };

    // 5. Bookings by Channel
    const buildChannelMix = (list) => {
      let walkIn = 0;
      let heylaneApp = 0;
      let otaCorp = 0;
      list.forEach((b) => {
        const ch = String(b.source || b.channel || b.bookingSource || 'WALK_IN').toUpperCase();
        if (ch.includes('OTA') || ch.includes('MMT') || ch.includes('BOOKING') || ch.includes('CORP') || ch.includes('AGODA')) {
          otaCorp += 1;
        } else if (ch.includes('HEYLANE') || ch.includes('ONLINE') || ch.includes('APP') || ch.includes('WEB')) {
          heylaneApp += 1;
        } else {
          walkIn += 1;
        }
      });
      const tot = walkIn + heylaneApp + otaCorp || 1;
      return {
        total: walkIn + heylaneApp + otaCorp,
        walkIn,
        walkInPct: list.length ? Math.round((walkIn / tot) * 100) : 0,
        heylaneApp,
        heylaneAppPct: list.length ? Math.round((heylaneApp / tot) * 100) : 0,
        otaCorp,
        otaCorpPct: list.length ? Math.round((otaCorp / tot) * 100) : 0,
      };
    };

    // 6. Peak Check-in & Booking Hours BarChart
    const buildPeakHours = (list) => {
      const buckets = [
        { slot: '9 AM', start: 6, end: 10, bookings: 0 },
        { slot: '12 PM', start: 11, end: 13, bookings: 0 },
        { slot: '2 PM', start: 14, end: 15, bookings: 0 },
        { slot: '5 PM', start: 16, end: 18, bookings: 0 },
        { slot: '8 PM', start: 19, end: 21, bookings: 0 },
        { slot: '11 PM', start: 22, end: 24, bookings: 0 },
      ];
      list.forEach((b) => {
        const dt = new Date(getBookingDate(b));
        if (Number.isNaN(dt.getTime())) return;
        const hr = dt.getHours();
        const found = buckets.find((bk) => hr >= bk.start && hr <= bk.end) || buckets[2];
        found.bookings += 1;
      });
      return buckets;
    };

    // 7. Weekly Revenue Trend
    const buildDayTrend = (numDays, offsetDays = 0) => {
      const series = [];
      for (let i = numDays - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(numDays === 7 ? now.getDate() - (now.getDay() + 6) % 7 + (6 - i) - offsetDays : now.getDate() - i - offsetDays);
        const label =
          numDays <= 7
            ? d.toLocaleDateString('en-GB', { weekday: 'short' })
            : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        const dayBookings = validBookings.filter((b) => isSameDay(getBookingDate(b), d));
        let rev = dayBookings.reduce((s, b) => s + getBookingAmount(b), 0);
        if (offsetDays === 0 && numDays === 7 && opsRevDays.length === 7) {
          const opsDay = opsRevDays[6 - i];
          if (opsDay && Number(opsDay.revenue || 0) > rev) {
            rev = Number(opsDay.revenue || 0);
          }
        }
        series.push({ day: label, revenue: rev });
      }
      return series;
    };

    // 8. Housekeeping & Maintenance Alerts
    const dirtyRoomAlerts = rooms
      .filter((r) => {
        const hk = String(r.housekeepingStatus || r.status || '').toUpperCase();
        return hk.includes('DIRTY') || hk.includes('CLEANING') || hk.includes('MAINT') || hk.includes('OOO');
      })
      .map((r) => ({
        id: `rm-${r.id || r.roomNumber}`,
        title: `Room ${r.roomNumber || r.number || r.name}`,
        subtitle: r.roomTypeName || `Floor ${r.floor ?? 'G'}`,
        badge: String(r.status || r.housekeepingStatus || 'DIRTY').toUpperCase().includes('MAINT')
          ? 'Maintenance'
          : 'Needs Cleaning',
        isUrgent: String(r.status || r.housekeepingStatus || '').toUpperCase().includes('MAINT'),
        path: String(r.status || '').toUpperCase().includes('MAINT')
          ? '/hotel/room-maintenance'
          : '/hotel/housekeeping',
      }));

    const openMaintAlerts = maintenanceTickets
      .filter((t) => !['RESOLVED', 'COMPLETED', 'CLOSED'].includes(String(t.status || '').toUpperCase()))
      .map((t) => ({
        id: `mt-${t.id}`,
        title: t.roomNumber ? `Room ${t.roomNumber} · ${t.issue || t.title || 'Repair'}` : t.title || 'Maintenance Ticket',
        subtitle: t.priority || 'Open Work Order',
        badge: 'OOO / Repair',
        isUrgent: true,
        path: '/hotel/room-maintenance',
      }));

    const combinedAlerts = [...openMaintAlerts, ...dirtyRoomAlerts].slice(0, 4);

    // 9. Recent Reservations & Arrivals (Sorted newest first)
    const mergedReservations = validBookings.filter(b => dashboardPeriodContains(getBookingDate(b), dashboardDate, kpiScope))
      .sort((a, b) => new Date(getBookingDate(b) || 0) - new Date(getBookingDate(a) || 0))
      .slice(0, 9);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const thisMonthSeries = Array.from({ length: 5 }, (_, idx) => {
      const startD = new Date(monthStart);
      startD.setDate(1 + idx * 7);
      const endD = new Date(monthStart);
      endD.setDate(Math.min(daysInMonth, 7 + idx * 7));
      const rev = startD.getMonth() === now.getMonth()
        ? monthBookingsList
            .filter((b) => {
              const dt = dashboardCalendarDate(dashboardDayKey(getBookingDate(b)));
              return dt >= startD && dt <= endD;
            })
            .reduce((s, b) => s + getBookingAmount(b), 0)
        : 0;
      return { day: `Wk ${idx + 1}`, revenue: rev };
    });

    const customCatList = customRevList('custom', categoryCustomDate);
    const customChannelList = customRevList('custom', channelCustomDate);
    const customPeakList = customRevList('custom', peakHoursCustomDate);
    const customGlanceList = customRevList('custom', glanceCustomDate);
    const customTrendHourly = buildHourlySeries(customRevList('custom', weeklyTrendCustomDate)).map((pt) => ({
      day: pt.hour,
      revenue: pt.revenue,
    }));

    return {
      todayRevenue,
      yesterdayRevenue,
      weekRevenue,
      monthRevenue,
      allTimeRevenue,
      revGrowthPct,
      sparkline7d,
      todayBookingsCount: Math.max(Number(stats.todayBookings || 0), todayBookingsList.length),
      yesterdayBookingsCount: yesterdayBookingsList.length,
      weekBookingsCount: weekBookingsList.length,
      monthBookingsCount: monthBookingsList.length,
      allTimeBookingsCount: Math.max(Number(stats.activeBookingsCount || 0), validBookings.length),
      totalRooms,
      occupiedRooms,
      vacantRooms,
      cleaningRooms,
      maintenanceRooms,
      occupancyPct,
      adr,
      revPar,
      arrivalsCount: Number(stats.todayArrivals ?? stats.todayCheckIns ?? arrivals.length),
      departuresCount: Number(stats.todayDepartures ?? stats.todayCheckOuts ?? departures.length),
      inHouseCount: inHouse.length || occupiedRooms,
      vipCount: Number(stats.vipGuestsCount || 0),
      dailyRevSeries,
      roomTypeSales: {
        today: buildRoomTypeBreakdown(todayBookingsList),
        yesterday: buildRoomTypeBreakdown(yesterdayBookingsList),
        thisWeek: buildRoomTypeBreakdown(weekBookingsList),
        thisMonth: buildRoomTypeBreakdown(monthBookingsList),
        custom: buildRoomTypeBreakdown(customCatList),
        allTime: buildRoomTypeBreakdown(validBookings),
      },
      glance: {
        today: buildGlance(todayBookingsList, todayRevenue, 'today'),
        yesterday: buildGlance(yesterdayBookingsList, yesterdayRevenue, 'yesterday'),
        thisWeek: buildGlance(weekBookingsList, weekRevenue, 'thisWeek'),
        thisMonth: buildGlance(monthBookingsList, monthRevenue, 'thisMonth'),
        custom: buildGlance(customGlanceList, 0, 'custom', glanceCustomDate),
        allTime: buildGlance(validBookings, allTimeRevenue, 'allTime'),
      },
      topRoomTypes: {
        today: buildTopRoomTypes(todayBookingsList),
        yesterday: buildTopRoomTypes(yesterdayBookingsList),
        thisWeek: buildTopRoomTypes(weekBookingsList),
        thisMonth: buildTopRoomTypes(monthBookingsList),
        allTime: buildTopRoomTypes(validBookings),
      },
      channelMix: {
        today: buildChannelMix(todayBookingsList),
        yesterday: buildChannelMix(yesterdayBookingsList),
        thisWeek: buildChannelMix(weekBookingsList),
        thisMonth: buildChannelMix(monthBookingsList),
        custom: buildChannelMix(customChannelList),
        allTime: buildChannelMix(validBookings),
      },
      peakHours: {
        today: buildPeakHours(todayBookingsList),
        yesterday: buildPeakHours(yesterdayBookingsList),
        thisWeek: buildPeakHours(weekBookingsList),
        thisMonth: buildPeakHours(monthBookingsList),
        custom: buildPeakHours(customPeakList),
        allTime: buildPeakHours(validBookings),
      },
      weeklyTrend: {
        today: buildHourlySeries(todayBookingsList, todayRevenue).map((pt) => ({ day: pt.hour, revenue: pt.revenue })),
        yesterday: buildHourlySeries(yesterdayBookingsList, yesterdayRevenue).map((pt) => ({ day: pt.hour, revenue: pt.revenue })),
        thisWeek: buildDayTrend(7, 0),
        lastWeek: buildDayTrend(7, 7),
        thisMonth: thisMonthSeries,
        custom: customTrendHourly,
        last30Days: buildDayTrend(10, 0),
      },
      combinedAlerts,
      mergedReservations,
    };
  }, [
    ops,
    bookings,
    roomTypes,
    maintenanceTickets,
    expensesList,
    dashboardDate,
    kpiScope,
    dailyRevCustomDate,
    categoryCustomDate,
    channelCustomDate,
    peakHoursCustomDate,
    weeklyTrendCustomDate,
    glanceCustomDate,
  ]);

  // Scoped Display Values
  const displayedRevenue =
    kpiScope === 'allTime'
      ? analytics.allTimeRevenue
      : kpiScope === 'thisMonth'
      ? analytics.monthRevenue
      : kpiScope === 'thisWeek'
      ? analytics.weekRevenue
      : kpiScope === 'yesterday'
      ? analytics.yesterdayRevenue
      : analytics.todayRevenue;

  const displayedBookingsCount =
    kpiScope === 'allTime'
      ? analytics.allTimeBookingsCount
      : kpiScope === 'thisMonth'
      ? analytics.monthBookingsCount
      : kpiScope === 'thisWeek'
      ? analytics.weekBookingsCount
      : kpiScope === 'yesterday'
      ? analytics.yesterdayBookingsCount
      : analytics.todayBookingsCount;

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

  // 1. Daily Tariff Chart Data with Peak Bubble
  const dailyChartData = useMemo(() => {
    const series = analytics.dailyRevSeries[dailyRevPeriod] || analytics.dailyRevSeries.today || [];
    let maxVal = -1;
    let peakIndex = -1;
    series.forEach((pt, idx) => {
      if (pt.revenue > maxVal) {
        maxVal = pt.revenue;
        peakIndex = idx;
      }
    });
    return series.map((pt, idx) => ({
      ...pt,
      isPeak: maxVal > 0 && idx === peakIndex,
    }));
  }, [analytics, dailyRevPeriod]);

  // 2. Room Category Donut Breakdown
  const categoryBreakdown = useMemo(() => {
    const data = analytics.roomTypeSales[categoryPeriod] || analytics.roomTypeSales.today;
    const modeLabel = formatDashboardPeriodLabel(categoryPeriod, categoryCustomDate, dayLabel);
    return { ...data, mode: `${modeLabel} Tariff` };
  }, [analytics, categoryPeriod, categoryCustomDate, dayLabel]);

  // 3. Glance Financials
  const activeGlance = useMemo(() => {
    const block = analytics.glance[glancePeriod] || analytics.glance.today;
    const periodLabel =
      glancePeriod === 'allTime'
        ? 'Overall'
        : formatDashboardPeriodLabel(glancePeriod, glanceCustomDate, dayLabel);
    return { ...block, label: `${periodLabel} at a Glance` };
  }, [analytics, glancePeriod, glanceCustomDate, dayLabel]);

  // 4. Top Room Types
  const topRooms = useMemo(() => {
    return {
      list: analytics.topRoomTypes[kpiScope] || analytics.topRoomTypes.today,
      tag: formatDashboardPeriodLabel(kpiScope, dashboardDate, dayLabel),
      isCatalog: false,
    };
  }, [analytics, kpiScope, dashboardDate, dayLabel]);

  // 5. Room Status Donut Data
  const roomStatusDonutData = useMemo(() => {
    const occ = analytics.occupiedRooms || 0;
    const vac = analytics.vacantRooms || 0;
    const cln = analytics.cleaningRooms || 0;
    const mnt = analytics.maintenanceRooms || 0;
    if (occ + vac + cln + mnt === 0) {
      return [{ name: 'Unconfigured', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'Occupied', value: occ, color: '#3B82F6' },
      { name: 'Available', value: vac, color: '#22C55E' },
      { name: 'Cleaning', value: cln, color: '#F59E0B' },
      { name: 'Maintenance', value: mnt, color: '#EF4444' },
    ].filter((d) => d.value > 0);
  }, [analytics]);

  // 6. Bookings by Channel
  const channelStats = useMemo(
    () => analytics.channelMix[channelPeriod] || analytics.channelMix.today,
    [analytics, channelPeriod],
  );

  // 7. Peak Check-in Hours
  const peakHoursData = useMemo(() => {
    const chosen = analytics.peakHours[peakHoursPeriod] || analytics.peakHours.today;

    let maxB = -1;
    let peakIdx = -1;
    chosen.forEach((s, i) => {
      if (s.bookings > maxB) {
        maxB = s.bookings;
        peakIdx = i;
      }
    });
    return chosen.map((s, i) => ({
      ...s,
      isPeak: maxB > 0 && i === peakIdx,
    }));
  }, [analytics, peakHoursPeriod]);

  // 8. Weekly Revenue Trend
  const weeklyTrendData = useMemo(() => {
    const series = analytics.weeklyTrend[weeklyTrendPeriod] || analytics.weeklyTrend.thisWeek;
    return series;
  }, [analytics, weeklyTrendPeriod]);

  if (!hasDashboardAccess) return null;

  // Custom Peak Dot & Callout Bubble for Daily Room Revenue AreaChart
  const renderDailyPeakDot = (props) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload?.isPeak) return null;
    const labelText = `₹${Math.round(payload.revenue).toLocaleString('en-IN')}`;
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

  // Custom Crown + Callout Badge for Peak Check-in Hours BarChart
  const renderPeakCrownLabel = (props) => {
    const { x, y, width, index } = props;
    const entry = peakHoursData[index];
    if (!entry?.isPeak || entry.bookings <= 0) return null;
    const cx = x + width / 2;
    const badgeText = `Peak: ${entry.bookings} Stays`;
    const bw = Math.max(88, badgeText.length * 6.2 + 16);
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
      label: 'Front Desk',
      icon: Hotel,
      bg: 'bg-[#FFF3E6] hover:bg-[#FFE8CF] border-[#F5D8BC]',
      iconColor: 'text-[#C25216]',
      path: '/hotel/front-desk/dashboard',
    },
    {
      label: analytics.arrivalsCount > 0 ? `Check-In (${analytics.arrivalsCount})` : 'Check-In',
      icon: LogIn,
      bg: 'bg-[#E9FBF0] hover:bg-[#D5F6E3] border-[#BBEAD0]',
      iconColor: 'text-[#15803D]',
      path: '/hotel/front-desk/check-in',
    },
    {
      label: analytics.departuresCount > 0 ? `Check-Out (${analytics.departuresCount})` : 'Check-Out',
      icon: LogOut,
      bg: 'bg-[#FFEFF2] hover:bg-[#FFE0E6] border-[#FCCDD6]',
      iconColor: 'text-[#E11D48]',
      path: '/hotel/front-desk/check-out',
    },
    {
      label: 'Manage Rooms',
      icon: BedDouble,
      bg: 'bg-[#EAF4FF] hover:bg-[#D8EAFF] border-[#C0DCFF]',
      iconColor: 'text-[#1D4ED8]',
      path: '/hotel/rooms',
    },
    {
      label: 'Housekeeping',
      icon: Sparkles,
      bg: 'bg-[#F3EEFF] hover:bg-[#E7DDFF] border-[#DDD0FF]',
      iconColor: 'text-[#6D28D9]',
      path: '/hotel/housekeeping',
    },
    {
      label: 'Guest Folios',
      icon: Receipt,
      bg: 'bg-[#F9EEFF] hover:bg-[#F2DFFF] border-[#E8CEFF]',
      iconColor: 'text-[#9333EA]',
      path: '/hotel/finance/guest-bills',
    },
  ];

  const getReservationStatusBadge = (rawStatus) => {
    const st = String(rawStatus || 'CONFIRMED').toUpperCase();
    if (st.includes('CHECKED_IN') || st === 'IN_HOUSE') {
      return { label: 'In-House', cls: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]' };
    }
    if (st.includes('CHECKED_OUT') || st === 'COMPLETED') {
      return { label: 'Checked Out', cls: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]' };
    }
    if (st.includes('PENDING') || st.includes('HOLD')) {
      return { label: 'Pending', cls: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' };
    }
    return { label: 'Confirmed', cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' };
  };

  return (
    <div className="space-y-4 pb-10 text-[#2B1409]">
      {/* Notice Banner if offline fallback */}
      {error && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-800 font-medium">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadPropertiesAndData(selectedPropertyId, true)}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}


      {/* ──────────────── ROW 1: GREETING & UTILITY HEADER ──────────────── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-2.5 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b border-[#EFE2D3]/70">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
            <span>
              {getTimeGreeting()}, {firstName}!
            </span>
            <span className="inline-block animate-pulse">👋</span>
            {refreshing && (
              <RefreshCw
                className="w-4 h-4 text-[#C25216] animate-spin ml-1"
                title="Syncing hotel PMS database..."
              />
            )}
          </h1>
          <p className="text-[13px] text-[#6F5444] font-medium mt-0.5">
            Track room occupancy, guest arrivals, folios, housekeeping and grow your hotel property.
          </p>
        </div>

        {/* Right Controls: Property Selector (if multi-property), Search, Date/Scope Selector, Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Multi-Property Switcher (if owner manages >1 hotel property) */}
          {properties.length > 1 && (
            <div ref={propertyMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setPropertyMenuOpen((v) => !v)}
                className="h-10 px-3.5 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-[#C25216]" />
                <span className="max-w-[140px] truncate">{activeProperty?.name || 'Select Property'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#8C6D5B]" />
              </button>
              {propertyMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-1.5 z-30 text-xs">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B69]">
                    Switch Hotel Property
                  </div>
                  {properties.map((prop) => (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => {
                        setSelectedPropertyId(prop.id);
                        setPropertyMenuOpen(false);
                        loadPropertiesAndData(prop.id, true);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-semibold transition-colors cursor-pointer ${
                        prop.id === selectedPropertyId
                          ? 'bg-[#FFF3E6] text-[#C25216]'
                          : 'text-[#3B1A0B] hover:bg-[#FAF4EC]'
                      }`}
                    >
                      <span className="truncate">{prop.name}</span>
                      {prop.id === selectedPropertyId && <Check className="w-3.5 h-3.5 text-[#C25216]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Unified Hotel PMS Search Bar Button (Opens Ctrl+K Search Modal on Click) */}
          <button
            type="button"
            onClick={() => {
              if (outletCtx?.onOpenCommand) {
                outletCtx.onOpenCommand();
              } else {
                window.dispatchEvent(new CustomEvent('heylane_open_command_palette'));
              }
            }}
            className="h-10 flex-1 sm:flex-initial sm:w-[290px] rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D96B27] hover:bg-[#FFF9F4] px-3.5 flex items-center justify-between gap-2.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#D96B27]/20 transition-all cursor-pointer group text-left"
            title="Search hotel rooms, reservations, check-ins or guests (Ctrl+K)"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-[#8C6D5B] group-hover:text-[#C25216] shrink-0 transition-colors" />
              <span className="text-xs text-[#9C8171] group-hover:text-[#5C3D28] font-medium truncate transition-colors">
                Search rooms, bookings, guests...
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
              title="Hotel Quick Actions"
              aria-label="Hotel Quick Actions"
              aria-expanded={quickActionsOpen}
              aria-controls="hotel-dashboard-quick-actions"
            >
              <Zap className="w-4 h-4 text-[#C25216]" />
              <span className="hidden sm:inline">Quick Actions</span>
              {analytics.arrivalsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            {quickActionsOpen && (
              <div id="hotel-dashboard-quick-actions" role="region" aria-label="Hotel quick action shortcuts" className="hotel-dashboard-quick-actions absolute right-0 mt-1.5 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-3.5 z-40">
                <div className="hotel-quick-actions-heading flex items-center justify-between mb-2.5">
                  <div className="text-xs font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                    <span>Hotel PMS Quick Actions</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[#7D6252]">Reception Shortcuts</span>
                </div>
                <div className="hotel-quick-actions-primary grid grid-cols-3 gap-2">
                  {quickActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.path}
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

                {/* PMS Operations & Statutory Shortcuts */}
                <div className="mt-3 pt-2.5 border-t border-[#F2E6DA] space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C6D5B] px-1">
                    PMS Operations & Compliance
                  </div>
                  <div className="hotel-quick-actions-secondary grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        navigate('/hotel/tape-chart');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-[#C25216]" />
                      <span>Full Booking Calendar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        navigate('/hotel/room-availability');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarDays className="w-3.5 h-3.5 text-[#C25216]" />
                      <span>ARI Rate Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        navigate('/hotel/front-desk/police-register');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Police Register</span>
                    </button>

                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 2: 6 COMPACT HOTEL PMS KPI SUMMARY CARDS ──────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {/* 1. Room & Folio Revenue */}
        <div
          onClick={() => navigate('/hotel/front-desk/revenue-dashboard')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FDEBD7] border border-[#F4D6B6] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/75 border border-[#F0CCA6] flex items-center justify-center shrink-0">
              <CoinsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">{revenueLabel}</div>
              <div className="text-lg font-black text-[#1F0E05] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedRevenue)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1">
            <span
              className={`text-[10px] font-bold flex items-center gap-0.5 ${
                analytics.revGrowthPct >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {kpiScope === 'today' && analytics.todayRevenue === 0 && analytics.allTimeRevenue > 0 ? (
                <span className="text-[#8C4A19]">Total: {formatINR(analytics.allTimeRevenue)}</span>
              ) : (
                <>
                  <span>{analytics.revGrowthPct >= 0 ? '↑' : '↓'}</span>
                  <span>
                    {analytics.revGrowthPct >= 0
                      ? `+${analytics.revGrowthPct}%`
                      : `${analytics.revGrowthPct}%`}{' '}
                    vs previous day
                  </span>
                </>
              )}
            </span>
            <MiniSparkline points={analytics.sparkline7d} />
          </div>
          {kpiScope === 'today' && ops?.stats?.hourlyBookings != null && <p className="mt-1 text-[10px] font-semibold text-[#8C4A19]">Hourly stays · {ops.stats.hourlyBookings} bookings · {formatINR(ops.stats.hourlyRoomRevenue)} in room charges</p>}
        </div>

        {/* 2. Reservations */}
        <div
          onClick={() => navigate('/hotel/front-desk/bookings')}
          className="rounded-xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#5B21B6] shrink-0">
              <CalendarCheck className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#463366] truncate">Reservations</div>
              <div className="text-lg font-black text-[#1E1035] tracking-tight leading-tight">
                {loading ? '...' : displayedBookingsCount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#5B21B6] flex items-center justify-between">
            {kpiScope === 'today' &&
            analytics.todayBookingsCount === 0 &&
            analytics.allTimeBookingsCount > 0 ? (
              <span>All-time: {analytics.allTimeBookingsCount} stays</span>
            ) : (
              <span>{analytics.inHouseCount} guests in-house</span>
            )}
          </div>
        </div>

        {/* 3. Live Occupancy */}
        <div
          onClick={() => navigate('/hotel/front-desk/dashboard')}
          className="rounded-xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
              <BedDouble className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#27563B] truncate">Live Occupancy</div>
              <div className="text-lg font-black text-[#0F2E1C] tracking-tight leading-tight">
                {loading ? '...' : `${analytics.occupancyPct}%`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            {analytics.occupiedRooms} / {analytics.totalRooms} Rooms Occupied
          </div>
        </div>

        {/* 4. Average Daily Rate (ADR) & RevPAR */}
        <div
          onClick={() => navigate('/hotel/front-desk/revenue-reports')}
          className="rounded-xl bg-gradient-to-br from-[#FFF0F3] to-[#FFE2E8] border border-[#FCCAD5] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#F9BCCA] flex items-center justify-center text-[#BE123C] shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#682A3A] truncate">Avg. Daily Rate</div>
              <div className="text-lg font-black text-[#2D0B14] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(analytics.adr)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            RevPAR: {formatINR(analytics.revPar)}
          </div>
        </div>

        {/* 5. Arrivals & Departures */}
        <div
          onClick={() => navigate('/hotel/front-desk/check-in')}
          className="rounded-xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B3D2FF] flex items-center justify-center text-[#1D4ED8] shrink-0">
              <LogIn className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#284777] truncate">Check-In / Out</div>
              <div className="text-lg font-black text-[#0F2342] tracking-tight leading-tight">
                {loading ? '...' : `${analytics.arrivalsCount} / ${analytics.departuresCount}`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#284777]">
            {analytics.arrivalsCount} Arrivals · {analytics.departuresCount} Departures
          </div>
        </div>

        {/* 6. Available Rooms */}
        <div
          onClick={() => navigate('/hotel/rooms')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FCE9D4] border border-[#F5D4B3] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#EFC69E] flex items-center justify-center shrink-0">
              <HotelSuiteIcon className="w-5 h-5" stroke="#B45309" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">Available Rooms</div>
              <div className="text-lg font-black text-[#241005] tracking-tight leading-tight">
                {loading ? '...' : analytics.vacantRooms}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold flex items-center gap-1">
            {analytics.cleaningRooms + analytics.maintenanceRooms > 0 ? (
              <span className="text-[#DC2626] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>
                  {analytics.cleaningRooms} Dirty · {analytics.maintenanceRooms} OOO
                </span>
              </span>
            ) : (
              <span className="text-[#15803D] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 fill-[#16A34A] text-white shrink-0" />
                <span>
                  {analytics.totalRooms === 0 ? 'Add Hotel Rooms' : 'All Ready for Check-in'}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Shared business dashboard arrangement: tall activity panel and lower-right financial summary. */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 min-w-0 min-h-[420px] grid grid-cols-1 lg:grid-cols-9 gap-4 items-stretch">
        {/* Daily Room & Folio Revenue Smooth Area Chart (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Daily Room & Folio Revenue</span>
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
                  <linearGradient id="hotelDailyOrange" x1="0" y1="0" x2="0" y2="1">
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
                  dataKey="revenue"
                  stroke="#DF6318"
                  strokeWidth={2.6}
                  fill="url(#hotelDailyOrange)"
                  dot={renderDailyPeakDot}
                  activeDot={{ r: 5, fill: '#C25216', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue by Room Category Donut Chart (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#C25216]" />
              <span>Revenue by Room Type</span>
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
              <p className="text-xs text-[#8C6D5B]">No room categories or reservations recorded yet.</p>
              <Link
                to="/hotel/room-types"
                className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Add Room Categories</span>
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
                        categoryBreakdown.mode === 'Room Inventory'
                          ? `${props.payload.pct}% (${props.payload.amount} Rooms)`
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
                    {categoryBreakdown.mode === 'Room Inventory'
                      ? `${analytics.totalRooms} Rooms`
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
        <aside aria-label="Recent business activity" className="lg:col-span-3 lg:col-start-10 lg:row-start-1 xl:row-span-2 xl:self-stretch min-h-0 min-w-0">
        {/* ──────────────── RIGHT COLUMN (3 COLS): FULL-HEIGHT RECENT RESERVATIONS & ARRIVALS (NO SCROLLBAR) ──────────────── */}
        <div className="min-w-0 min-h-0 h-[420px] xl:h-full overflow-hidden rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="min-h-0 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#C25216]" />
                <span>Recent Reservations</span>
              </h2>
              <Link
                to="/hotel/front-desk/bookings"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {analytics.mergedReservations.length === 0 ? (
              <div className="py-14 text-center space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-[#FAF4EC] border border-[#EAD8C7] flex items-center justify-center mx-auto text-[#9A4A17]">
                  <BedDouble className="w-5 h-5" />
                </div>
                <div className="text-xs font-extrabold text-[#3B1A0B]">No Reservations Yet</div>
                <p className="text-[11px] text-[#7D6252] max-w-[210px] mx-auto">
                  Walk-in check-ins and online HeyLane room bookings appear live here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/hotel/front-desk/bookings')}
                  className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#6E2E0B] px-3.5 py-2 text-center text-xs font-bold leading-5 text-white cursor-pointer hover:opacity-95"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>New Walk-in Booking</span>
                </button>
              </div>
            ) : (
              <div className="min-h-0 flex-1 space-y-3 no-scrollbar overflow-y-auto">
                {analytics.mergedReservations.slice(0, 7).map((bk, idx) => {
                  const guest =
                    bk.guestName ||
                    bk.primaryGuestName ||
                    bk.customer?.name ||
                    'Walk-in Guest';
                  const ref =
                    bk.bookingReference ||
                    bk.bookingNumber ||
                    `RES-${String(bk.id || idx + 101).slice(0, 5).toUpperCase()}`;
                  const roomLabel = bk.roomNumber
                    ? `Room ${bk.roomNumber}`
                    : bk.roomTypeName || bk.roomType?.name || 'Room Stay';
                  const amt = Number(
                    bk.totalAmount ?? bk.grandTotal ?? bk.amount ?? bk.roomTariff ?? 0,
                  );
                  const badge = getReservationStatusBadge(bk.status);
                  const checkInStr = bk.checkInDate || bk.checkIn;
                  const formattedIn = checkInStr
                    ? new Date(checkInStr).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                      })
                    : 'Today';

                  return <RecentActivityRow key={bk.id || `${ref}-${idx}`} title={guest} subtitle={`${ref} - ${formattedIn}`} detail={roomLabel} amount={formatINR(amt)} status={badge.label} statusClass={badge.cls} onOpen={() => navigate(bk.id ? `/hotel/bookings/${bk.id}` : '/hotel/front-desk/bookings')} />;
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/hotel/front-desk/bookings')}
            className="mt-4 w-full py-2.5 rounded-xl bg-[#FAF4EC] hover:bg-[#FFF3E6] border border-[#E6D5C3] text-xs font-extrabold text-[#3B1A0B] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Open Full Reservations Desk</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#C25216]" />
          </button>
        </div>
        </aside>
        <div className="lg:col-span-12 lg:col-start-1 lg:row-start-2 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4 xl:contents">
          {/* 1. Top Room Categories (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-1 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
                <span className="truncate">
                  Top Rooms <span className="text-xs font-semibold text-[#7D6252]">({topRooms.tag})</span>
                </span>
              </h2>
              <Link
                to="/hotel/room-types"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {topRooms.list.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <p className="text-xs text-[#8C6D5B]">No room categories configured yet.</p>
                <Link
                  to="/hotel/room-types"
                  className="mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FFF3E6] px-3.5 py-2 text-center text-xs font-bold leading-5 text-[#C25216]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Add Room Type</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {topRooms.list.map((rt) => (
                  <div
                    key={rt.id}
                    onClick={() => navigate('/hotel/room-types')}
                    className="flex items-center justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-[#FAF4EC] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RoomCategoryThumbnail name={rt.name} />
                      <span className="text-xs font-extrabold text-[#2B1409] truncate">{rt.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="text-[#7D6252] font-semibold">
                        {topRooms.isCatalog ? `${rt.bookings} Rooms` : `${rt.bookings} Stays`}
                      </span>
                      <span className="font-black text-[#2B1409] min-w-[58px] text-right">
                        {formatINR(rt.revenue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Room Inventory Status Donut (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-4 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <HotelSuiteIcon className="w-4 h-4" stroke="#C25216" />
                <span>Room Status</span>
              </h2>
              <Link
                to="/hotel/front-desk/dashboard"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>Room Matrix</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex items-center justify-between gap-3 flex-1">
              <div className="relative w-[132px] h-[132px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roomStatusDonutData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={60}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {roomStatusDonutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <div className="text-2xl font-black text-[#2B1409] leading-none">
                    {analytics.totalRooms}
                  </div>
                  <div className="text-[11px] font-semibold text-[#7D6252] mt-0.5">Rooms</div>
                </div>
              </div>

              <div className="flex-1 space-y-1.5">
                <div
                  onClick={() => navigate('/hotel/front-desk/dashboard')}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#1E3A8A]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
                    Occupied
                  </span>
                  <span className="text-xs font-black text-[#1E3A8A]">{analytics.occupiedRooms}</span>
                </div>

                <div
                  onClick={() => navigate('/hotel/rooms')}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    Available
                  </span>
                  <span className="text-xs font-black text-[#14532D]">{analytics.vacantRooms}</span>
                </div>

                <div
                  onClick={() => navigate('/hotel/housekeeping')}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                    <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                    Cleaning
                  </span>
                  <span className="text-xs font-black text-[#78350F]">{analytics.cleaningRooms}</span>
                </div>

                <div
                  onClick={() => navigate('/hotel/room-maintenance')}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#FFE4E6] border border-[#FECDD3] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#9F1239]">
                    <Wrench className="w-3 h-3 text-[#E11D48]" />
                    Maint / OOO
                  </span>
                  <span className="text-xs font-black text-[#9F1239]">{analytics.maintenanceRooms}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bookings by Channel (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-7 xl:row-start-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Hotel className="w-4 h-4 text-[#C25216]" />
                <span>Booking Channels</span>
              </h2>
              <DashboardPeriodFilter
                value={channelPeriod}
                onChange={setChannelPeriod}
                customDate={channelCustomDate}
                onCustomDateChange={setChannelCustomDate}
                dayLabel={dayLabel}
                includeAllTime
              />
            </div>

            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {/* Walk-in & Direct Reception */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF4E8] border border-[#F2D5B8] flex items-center justify-center text-[#B45309] shrink-0">
                  <Hotel className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#3B1A0B]">Direct & Walk-In</span>
                    <span className="font-black text-[#2B1409]">
                      {channelStats.walkInPct}%{' '}
                      <span className="text-[11px] font-semibold text-[#7D6252]">
                        ({channelStats.walkIn})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3E7DB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#EA6C1E] transition-all duration-500"
                      style={{ width: `${channelStats.walkInPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* HeyLane App & Web Direct */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F3EEFF] border border-[#DDD0FF] flex items-center justify-center text-[#6D28D9] shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#3B1A0B]">HeyLane App & Web</span>
                    <span className="font-black text-[#2B1409]">
                      {channelStats.heylaneAppPct}%{' '}
                      <span className="text-[11px] font-semibold text-[#7D6252]">
                        ({channelStats.heylaneApp})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3E7DB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B5CF6] transition-all duration-500"
                      style={{ width: `${channelStats.heylaneAppPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* OTA & Corporate */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] flex items-center justify-center text-[#15803D] shrink-0">
                  <Crown className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#3B1A0B]">OTA & Corporate</span>
                    <span className="font-black text-[#2B1409]">
                      {channelStats.otaCorpPct}%{' '}
                      <span className="text-[11px] font-semibold text-[#7D6252]">
                        ({channelStats.otaCorp})
                      </span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3E7DB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#22C55E] transition-all duration-500"
                      style={{ width: `${channelStats.otaCorpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Peak Check-in & Booking Hours BarChart (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-1 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#C25216]" />
                <span>Peak Check-in Hours</span>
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

            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData} margin={{ top: 44, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="slot"
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v) => [`${v} Check-ins`, 'Activity']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Bar dataKey="bookings" radius={[8, 8, 0, 0]} label={renderPeakCrownLabel}>
                    {peakHoursData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.isPeak ? '#8B5CF6' : '#F4B183'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Weekly Revenue Trend AreaChart (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-4 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#16A34A]" />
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

            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData} margin={{ top: 14, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="hotelWeeklyGreen" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatINR(val), 'Tariff Revenue']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    fill="url(#hotelWeeklyGreen)"
                    activeDot={{ r: 4.5, fill: '#15803D', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Housekeeping & Maintenance Alerts (3 cols) */}
          <div className="xl:self-stretch xl:col-span-3 xl:col-start-7 xl:row-start-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C25216]" />
                <span>Room Turnaround</span>
              </h2>
              <Link
                to="/hotel/housekeeping"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>Board</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {analytics.combinedAlerts.length === 0 ? (
              <div className="flex-1 rounded-2xl bg-[#F2FBF5] border border-[#CBEED8] p-4 flex flex-col items-center justify-center text-center">
                <div className="w-10 h-10 rounded-full bg-[#DCFCE7] flex items-center justify-center text-[#15803D] mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-xs font-extrabold text-[#14532D]">
                  All Rooms Clean & Operational
                </div>
                <p className="text-[11px] text-[#276749] mt-0.5">
                  Zero pending housekeeping or maintenance blocks.
                </p>
              </div>
            ) : (
              <div className="space-y-2 flex-1">
                {analytics.combinedAlerts.map((al) => (
                  <div
                    key={al.id}
                    onClick={() => navigate(al.path)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF4EC] hover:bg-[#FFF3E6] border border-[#EFE0CF] cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#2B1409] truncate">{al.title}</div>
                      <div className="text-[10.5px] text-[#7D6252] truncate">{al.subtitle}</div>
                    </div>
                    <CountBadge count={al.badge}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 border ${
                        al.isUrgent
                          ? 'bg-[#FFE4E6] text-[#BE123C] border-[#FECDD3]'
                          : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                      }`}
                     />
                  </div>
                ))}
              </div>
            )}
          </div>
        {/* Financial Ledger Card (3 cols) */}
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
                <Receipt className="w-3.5 h-3.5 text-[#D97706]" />
                Gross Room Tariff
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.grossRevenue)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <CreditCard className="w-3.5 h-3.5 text-[#16A34A]" />
                Settled & Advance
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.settledPaid)}
              </span>
            </div>

            <div
              onClick={() => navigate('/hotel/finance/guest-bills')}
              className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2] cursor-pointer hover:opacity-80"
              title="Open Guest Bills & Folios"
            >
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <IndianRupee className="w-3.5 h-3.5 text-[#EA580C]" />
                Pending Folio Due
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.pendingFolio)}
              </span>
            </div>

            <div
              onClick={() => navigate('/hotel/operations/expenses')}
              className="flex items-center justify-between text-xs pb-1 cursor-pointer hover:opacity-80"
              title="Open Property Expenses Ledger"
            >
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Building2 className="w-3.5 h-3.5 text-[#6D28D9]" />
                Property Expenses
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.expenses)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#E8F8EE] border border-[#BBEAD0] px-3.5 py-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-extrabold text-[#15803D]">
              <BedDouble className="w-3.5 h-3.5" />
              <span>Occupancy Rate</span>
            </span>
            <span className="text-sm font-black text-[#15803D]">{analytics.occupancyPct}%</span>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
