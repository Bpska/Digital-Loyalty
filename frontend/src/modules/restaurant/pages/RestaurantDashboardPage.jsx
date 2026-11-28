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
  Bell,
  ChevronDown,
  ShoppingCart,
  Users,
  TrendingUp,
  Coffee,
  CheckCircle2,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  Tag,
  Layers,
  Trophy,
  ArrowRight,
  ShoppingBag,
  Zap,
  Package,
  CalendarPlus,
  Printer,
  Clock,
  AlertCircle,
  User,
  LogOut,
  SlidersHorizontal,
  Building2,
  Check,
  RefreshCw,
  UtensilsCrossed,
  Bike,
  Smartphone,
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore, ROLES } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';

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

/** Stacked Coins Icon matching Today's Sales reference */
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

/** Cafe Table Icon matching Table Occupancy & Table Status */
function CafeTableIcon({ className = 'w-7 h-7', stroke = '#1D4ED8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="4" y="9" width="24" height="4" rx="2" fill={stroke} fillOpacity="0.16" stroke={stroke} strokeWidth="2" />
      <path d="M9 13L7 25M23 13L25 25M10 19H22" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Mini Sparkline inside Today's Sales KPI card */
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

/** Smart food/beverage thumbnail when item has no custom uploaded photo */
function DishThumbnail({ name = '', category = '', imageUrl = '' }) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className="w-9 h-9 rounded-lg object-cover border border-[#EAD8C7] shrink-0 bg-[#FAF2E8]"
      />
    );
  }
  const lower = `${name} ${category}`.toLowerCase();
  let emoji = '☕';
  let bg = 'from-[#FDE8D0] to-[#F6C89F]';
  if (lower.includes('cold') || lower.includes('iced') || lower.includes('shake') || lower.includes('frappe')) {
    emoji = '🧋';
    bg = 'from-[#FDE6CE] to-[#EBB98A]';
  } else if (lower.includes('sandwich') || lower.includes('burger') || lower.includes('sub') || lower.includes('toast')) {
    emoji = '🥪';
    bg = 'from-[#E9F7E4] to-[#C6E8BA]';
  } else if (lower.includes('brownie') || lower.includes('cake') || lower.includes('pastry') || lower.includes('dessert') || lower.includes('croissant')) {
    emoji = '🍰';
    bg = 'from-[#F8E4D8] to-[#E5BEA7]';
  } else if (lower.includes('pizza') || lower.includes('pasta') || lower.includes('fries') || lower.includes('snack')) {
    emoji = '🍕';
    bg = 'from-[#FFF1D6] to-[#FBD38D]';
  } else if (lower.includes('tea') || lower.includes('chai') || lower.includes('matcha')) {
    emoji = '🍵';
    bg = 'from-[#E6F6E2] to-[#BFE3B4]';
  }
  return (
    <div
      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${bg} border border-[#E8D2BD] flex items-center justify-center text-lg shrink-0 shadow-2xs`}
    >
      {emoji}
    </div>
  );
}

export default function RestaurantDashboardPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user, logout } = useAuthStore();
  const {
    role,
    branches,
    activeBranchId,
    setActiveBranch,
    getActiveBranch,
    badges,
  } = useMockSessionStore();

  const activeBranch = getActiveBranch();
  const currentRole = ROLES[role] || ROLES.OWNER;

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Interactive Period Selectors per Widget
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [dailySalesPeriod, setDailySalesPeriod] = useState('today'); // 'today' | 'yesterday' | 'allTime'
  const [ordersTypePeriod, setOrdersTypePeriod] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [weeklyTrendPeriod, setWeeklyTrendPeriod] = useState('thisWeek'); // 'thisWeek' | 'lastWeek' | 'last30Days'
  const [userChangedScope, setUserChangedScope] = useState(false);

  // Header UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const profileRef = useRef(null);
  const dateMenuRef = useRef(null);
  const quickActionsRef = useRef(null);
  const searchRef = useRef(null);

  const fetchDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await restaurantApi.getDashboardAnalytics(activeBranch?.id ? { branchId: activeBranch.id } : {});
        const data = res?.data ?? res;
        setAnalytics(data);
        setError('');

        // Smart initial period selection: if today has 0 orders in DB but historical orders exist,
        // automatically surface real DB orders in charts while keeping Today selectable at any time
        if (!userChangedScope && data?.kpis) {
          if (data.kpis.todayOrders === 0 && data.kpis.allTimeOrders > 0) {
            setDailySalesPeriod('allTime');
            setOrdersTypePeriod('allTime');
          } else {
            setDailySalesPeriod('today');
            setOrdersTypePeriod('today');
          }
        }
      } catch (err) {
        setError(err?.message || 'Unable to load café dashboard data from server.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeBranch?.id, userChangedScope],
  );

  useEffect(() => {
    fetchDashboard(false);
    const interval = setInterval(() => fetchDashboard(true), 15000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  // Close popovers on outside click
  useEffect(() => {
    const handleDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target)) setDateMenuOpen(false);
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) setQuickActionsOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // Real Owner Identity
  const fullUserName = user?.name || user?.business?.name || 'Café Owner';
  const firstName = fullUserName.trim().split(/\s+/)[0] || 'Owner';
  const userInitials = fullUserName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  const kpis = analytics?.kpis || {
    todaySales: 0,
    yesterdaySales: 0,
    thisWeekSales: 0,
    allTimeSales: 0,
    salesGrowthPct: 0,
    sparkline7d: [0, 0, 0, 0, 0, 0, 0],
    todayOrders: 0,
    thisWeekOrders: 0,
    allTimeOrders: 0,
    ordersGrowthPct: 0,
    totalCustomers: 0,
    customersGrowthPct: 0,
    todayAov: 0,
    allTimeAov: 0,
    aovGrowthPct: 0,
    tableOccupancyPct: 0,
    occupiedTables: 0,
    availableTables: 0,
    reservedTables: 0,
    totalTables: 0,
    activeMenuItems: 0,
    availableMenuItems: 0,
    allMenuAvailable: true,
  };

  // Scope-aware primary KPI values (Today by default, switchable via top Date/Scope pill)
  const displayedSales =
    kpiScope === 'allTime'
      ? kpis.allTimeSales
      : kpiScope === 'thisWeek'
      ? kpis.thisWeekSales
      : kpis.todaySales;
  const displayedOrders =
    kpiScope === 'allTime'
      ? kpis.allTimeOrders
      : kpiScope === 'thisWeek'
      ? kpis.thisWeekOrders
      : kpis.todayOrders;
  const displayedAov =
    displayedOrders > 0
      ? Math.round(displayedSales / displayedOrders)
      : kpis.todayAov || kpis.allTimeAov || 0;

  const salesLabel =
    kpiScope === 'allTime' ? 'Total Sales' : kpiScope === 'thisWeek' ? 'Week Sales' : "Today's Sales";

  // 1. Daily Sales Chart Data & Peak Point
  const dailyChartData = useMemo(() => {
    const raw =
      analytics?.dailySalesSeries?.[dailySalesPeriod] ||
      analytics?.dailySalesSeries?.today ||
      [];
    // Focus cafe operating hours 10:00 AM .. 8:00 PM if outer hours are zero, else full series
    const trimmed = raw.filter((_, idx) => idx >= 2 && idx <= 12); // 10 AM .. 8 PM
    const hasOuterActivity = raw.some((pt, idx) => (idx < 2 || idx > 12) && pt.sales > 0);
    const activeSeries = hasOuterActivity ? raw : trimmed.length ? trimmed : raw;

    let maxVal = -1;
    let peakIndex = -1;
    activeSeries.forEach((pt, idx) => {
      if (pt.sales > maxVal) {
        maxVal = pt.sales;
        peakIndex = idx;
      }
    });
    return activeSeries.map((pt, idx) => ({
      ...pt,
      isPeak: maxVal > 0 && idx === peakIndex,
    }));
  }, [analytics, dailySalesPeriod]);

  // 2. Sales by Category Data (uses selected scope; falls back to allTime sales or menuShare if 0 sales today)
  const categoryBreakdown = useMemo(() => {
    const todayCat = analytics?.categorySales?.today;
    const weekCat = analytics?.categorySales?.thisWeek;
    const allCat = analytics?.categorySales?.allTime;
    const menuShare = analytics?.categorySales?.menuShare || [];

    if (kpiScope === 'today' && todayCat?.items?.length > 0) {
      return { total: todayCat.total, items: todayCat.items.slice(0, 5), mode: 'Today Sales' };
    }
    if (kpiScope === 'thisWeek' && weekCat?.items?.length > 0) {
      return { total: weekCat.total, items: weekCat.items.slice(0, 5), mode: 'Week Sales' };
    }
    if (allCat?.items?.length > 0) {
      return {
        total: allCat.total,
        items: allCat.items.slice(0, 5),
        mode: todayCat?.items?.length > 0 ? 'Total Sales' : 'All-Time Sales',
      };
    }
    if (menuShare.length > 0) {
      return {
        total: 0,
        items: menuShare.slice(0, 5).map((m) => ({ name: m.name, amount: m.count, pct: m.pct })),
        mode: 'Menu Share',
      };
    }
    return { total: 0, items: [], mode: 'Total Sales' };
  }, [analytics, kpiScope]);

  // 3. Glance Financials
  const activeGlance = useMemo(() => {
    const gToday = analytics?.glance?.today;
    const gWeek = analytics?.glance?.thisWeek;
    const gAll = analytics?.glance?.allTime;
    if (kpiScope === 'allTime' && gAll) return { ...gAll, label: 'Overall at a Glance' };
    if (kpiScope === 'thisWeek' && gWeek) return { ...gWeek, label: 'This Week at a Glance' };
    if (gToday && (gToday.grossSales > 0 || gToday.totalExpenses > 0)) {
      return { ...gToday, label: 'Today at a Glance' };
    }
    if (gAll && (gAll.grossSales > 0 || gAll.totalExpenses > 0)) {
      return { ...gAll, label: 'Today at a Glance (Cumulative)' };
    }
    return {
      grossSales: 0,
      netRevenue: 0,
      discountGiven: 0,
      totalExpenses: 0,
      grossProfit: 0,
      profitMarginPct: 0,
      label: 'Today at a Glance',
    };
  }, [analytics, kpiScope]);

  // 4. Top Selling Items
  const topSelling = useMemo(() => {
    const tToday = analytics?.topSellingItems?.today || [];
    const tWeek = analytics?.topSellingItems?.thisWeek || [];
    const tAll = analytics?.topSellingItems?.allTime || [];
    const tCat = analytics?.topSellingItems?.catalogueFallback || [];

    if (kpiScope === 'today' && tToday.length > 0) return { list: tToday.slice(0, 5), tag: 'Today' };
    if (kpiScope === 'thisWeek' && tWeek.length > 0) return { list: tWeek.slice(0, 5), tag: 'This Week' };
    if (tAll.length > 0) return { list: tAll.slice(0, 5), tag: tToday.length > 0 ? 'Today' : 'All Time' };
    return { list: tCat.slice(0, 5), tag: 'Menu Catalogue' };
  }, [analytics, kpiScope]);

  // 5. Table Donut Chart Data
  const tableDonutData = useMemo(() => {
    const occ = kpis.occupiedTables || 0;
    const avail = kpis.availableTables || 0;
    const res = kpis.reservedTables || 0;
    if (occ + avail + res === 0) {
      return [{ name: 'Empty', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'Occupied', value: occ, color: '#22C55E' },
      { name: 'Available', value: avail, color: '#3B82F6' },
      { name: 'Reserved', value: res, color: '#F59E0B' },
    ].filter((d) => d.value > 0);
  }, [kpis.occupiedTables, kpis.availableTables, kpis.reservedTables]);

  // 6. Orders by Type
  const ordersTypeStats = useMemo(() => {
    const block =
      analytics?.ordersByType?.[ordersTypePeriod] ||
      analytics?.ordersByType?.allTime || {
        total: 0,
        dineIn: { count: 0, pct: 0 },
        takeaway: { count: 0, pct: 0 },
        delivery: { count: 0, pct: 0 },
      };
    return block;
  }, [analytics, ordersTypePeriod]);

  // 7. Peak Hours Data
  const peakHoursData = useMemo(() => {
    const todaySlots = analytics?.peakHours?.today || [];
    const allSlots = analytics?.peakHours?.allTime || [];
    const hasToday = todaySlots.some((s) => s.orders > 0);
    const chosen = kpiScope === 'today' && hasToday ? todaySlots : allSlots.length ? allSlots : todaySlots;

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

  // 8. Weekly Sales Trend
  const weeklyTrendData = useMemo(() => {
    const series =
      analytics?.weeklySalesTrend?.[weeklyTrendPeriod] ||
      analytics?.weeklySalesTrend?.thisWeek ||
      [];
    if (
      weeklyTrendPeriod === 'thisWeek' &&
      series.every((d) => d.sales === 0) &&
      (analytics?.weeklySalesTrend?.last30Days || []).some((d) => d.sales > 0)
    ) {
      return analytics.weeklySalesTrend.last30Days;
    }
    return series;
  }, [analytics, weeklyTrendPeriod]);

  // Live Instant Search Results across Café Screens, Menu Items & Orders
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { screens: [], orders: [], items: [] };
    const cafeScreenLinks = [
      { id: 'sc-pos', label: 'Quick Item POS', section: 'POS & Billing', path: '/pos/items' },
      { id: 'sc-tbill', label: 'Table Billing', section: 'POS & Billing', path: '/pos/tables' },
      { id: 'sc-cat', label: 'Menu Categories', section: 'Inventory System', path: '/inventory/categories' },
      { id: 'sc-add', label: 'Add Menu Item', section: 'Inventory System', path: '/inventory/items/new' },
      { id: 'sc-flr', label: 'Table Management', section: 'Table Management', path: '/restaurant/tables' },
      { id: 'sc-ord', label: 'Live Orders Board', section: 'Table Management', path: '/restaurant/live-orders' },
      { id: 'sc-kds', label: 'Kitchen Display (KDS)', section: 'Table Management', path: '/restaurant/kds' },
      { id: 'sc-cus', label: 'Customers Directory', section: 'Customer & Loyalty', path: '/customers' },
      { id: 'sc-cpn', label: 'Offers & Coupons', section: 'Customer & Loyalty', path: '/loyalty/coupons' },
      { id: 'sc-loy', label: 'Loyalty Settings & Rewards', section: 'Customer & Loyalty', path: '/loyalty/settings' },
      { id: 'sc-stf', label: 'Staff & Roles Management', section: 'Staff & Roles', path: '/settings/staff-panels' },
      { id: 'sc-str', label: 'My Café Storefront', section: 'Discovery', path: '/settings/heylane-page' },
    ].filter(
      (s) => s.label.toLowerCase().includes(q) || s.section.toLowerCase().includes(q),
    );
    const ordMatches = (analytics?.recentOrders || []).filter(
      (o) =>
        o.orderNo.toLowerCase().includes(q) ||
        o.type.toLowerCase().includes(q) ||
        (o.itemSummary || '').toLowerCase().includes(q),
    );
    const allKnownItems = [
      ...(analytics?.topSellingItems?.allTime || []),
      ...(analytics?.topSellingItems?.catalogueFallback || []),
    ];
    const dedup = new Map();
    allKnownItems.forEach((it) => {
      if (!dedup.has(it.id) && (it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q))) {
        dedup.set(it.id, it);
      }
    });
    return {
      screens: cafeScreenLinks.slice(0, 4),
      orders: ordMatches.slice(0, 4),
      items: [...dedup.values()].slice(0, 4),
    };
  }, [searchQuery, analytics]);

  // Custom Peak Dot & Callout Bubble for Daily Sales AreaChart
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
    const badgeText = `Peak: ${entry.orders} Orders`;
    const bw = Math.max(92, badgeText.length * 6.2 + 16);
    return (
      <g>
        {/* Purple Callout Pill */}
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
        {/* Golden Crown */}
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
      label: 'Add Menu',
      icon: Coffee,
      bg: 'bg-[#FFF3E6] hover:bg-[#FFE8CF] border-[#F5D8BC]',
      iconColor: 'text-[#C25216]',
      path: '/inventory/items/new',
    },
    {
      label: 'Categories',
      icon: Package,
      bg: 'bg-[#F3EEFF] hover:bg-[#E7DDFF] border-[#DDD0FF]',
      iconColor: 'text-[#6D28D9]',
      path: '/inventory/categories',
    },
    {
      label: 'New Booking',
      icon: CalendarPlus,
      bg: 'bg-[#FFEFF2] hover:bg-[#FFE0E6] border-[#FCCDD6]',
      iconColor: 'text-[#E11D48]',
      path: '/restaurant/tables',
    },
    {
      label: 'Create Offer',
      icon: Tag,
      bg: 'bg-[#E9FBF0] hover:bg-[#D5F6E3] border-[#BBEAD0]',
      iconColor: 'text-[#15803D]',
      path: '/loyalty/coupons',
    },
    {
      label: 'Bill History',
      icon: BarChart3,
      bg: 'bg-[#EAF4FF] hover:bg-[#D8EAFF] border-[#C0DCFF]',
      iconColor: 'text-[#1D4ED8]',
      path: '/pos/history',
    },
    {
      label: 'Print Bill',
      icon: Printer,
      bg: 'bg-[#F9EEFF] hover:bg-[#F2DFFF] border-[#E8CEFF]',
      iconColor: 'text-[#9333EA]',
      path: '/pos/bill',
    },
  ];

  return (
    <div className="space-y-4 pb-10 text-[#2B1409]">
      {/* Error Banner if API unreachable */}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center justify-between text-xs text-rose-700 font-medium">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchDashboard(false)}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ──────────────── ROW 1: GREETING & UTILITY HEADER ──────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-0.5">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
            <span>
              {getTimeGreeting()}, {firstName}!
            </span>
            <span className="inline-block animate-pulse">👋</span>
            {refreshing && (
              <RefreshCw className="w-4 h-4 text-[#C25216] animate-spin ml-1" title="Syncing live database..." />
            )}
          </h1>
          <p className="text-[13px] text-[#6F5444] font-medium mt-0.5">
            Track sales, operations, inventory and grow your café business.
          </p>
        </div>

        {/* Right Controls: Search, Date/Scope Selector, Notifications, Owner Profile */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Unified Café Search Bar Button (Opens Ctrl+K Café Search Modal on Click Anywhere) */}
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
            title="Search café screens, menu items, categories, tables, orders or customers (Ctrl+K)"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-[#8C6D5B] group-hover:text-[#C25216] shrink-0 transition-colors" />
              <span className="text-xs text-[#9C8171] group-hover:text-[#5C3D28] font-medium truncate transition-colors">
                Search orders, items, customers...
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
                  Dashboard Data Scope
                </div>
                {[
                  { key: 'today', label: `Today (${formattedToday})` },
                  { key: 'thisWeek', label: 'This Week (Mon – Sun)' },
                  { key: 'allTime', label: 'All Time (Full DB History)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setUserChangedScope(true);
                      setKpiScope(opt.key);
                      if (opt.key === 'today') {
                        setDailySalesPeriod('today');
                        setOrdersTypePeriod('today');
                      } else if (opt.key === 'thisWeek') {
                        setOrdersTypePeriod('thisWeek');
                      } else {
                        setDailySalesPeriod('allTime');
                        setOrdersTypePeriod('allTime');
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
                    fetchDashboard(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#6E4E3A] hover:bg-[#FAF4EC] font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Live Data</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions Popover Button (Next to Notification Bell) */}
          <div ref={quickActionsRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickActionsOpen((v) => !v)}
              className="h-10 px-3 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-1.5 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
              title="Quick Actions"
              aria-label="Quick Actions"
            >
              <Zap className="w-4 h-4 text-[#C25216]" />
              <span className="hidden sm:inline">Quick Actions</span>
            </button>

            {quickActionsOpen && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-3.5 z-40">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="text-xs font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                    <span>Quick Actions</span>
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
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 2: 6 COMPACT KPI SUMMARY CARDS ──────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {/* 1. Today's Sales */}
        <div
          onClick={() => navigate('/reports/sales')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FDEBD7] border border-[#F4D6B6] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/75 border border-[#F0CCA6] flex items-center justify-center shrink-0">
              <CoinsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">{salesLabel}</div>
              <div className="text-lg font-black text-[#1F0E05] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedSales)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1">
            <span
              className={`text-[10px] font-bold flex items-center gap-0.5 ${
                kpis.salesGrowthPct >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {kpiScope === 'today' && kpis.todaySales === 0 && kpis.allTimeSales > 0 ? (
                <span className="text-[#8C4A19]">All-time: {formatINR(kpis.allTimeSales)}</span>
              ) : (
                <>
                  <span>{kpis.salesGrowthPct >= 0 ? '↑' : '↓'}</span>
                  <span>
                    {kpis.salesGrowthPct >= 0 ? `+${kpis.salesGrowthPct}%` : `${kpis.salesGrowthPct}%`} vs yesterday
                  </span>
                </>
              )}
            </span>
            <MiniSparkline points={kpis.sparkline7d} />
          </div>
        </div>

        {/* 2. Total Orders */}
        <div
          onClick={() => navigate('/pos/history')}
          className="rounded-xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#5B21B6] shrink-0">
              <ShoppingCart className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#463366] truncate">Total Orders</div>
              <div className="text-lg font-black text-[#1E1035] tracking-tight leading-tight">
                {loading ? '...' : displayedOrders.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D] flex items-center justify-between">
            {kpiScope === 'today' && kpis.todayOrders === 0 && kpis.allTimeOrders > 0 ? (
              <span className="text-[#5B21B6]">All-time: {kpis.allTimeOrders} orders</span>
            ) : (
              <span>
                {kpis.ordersGrowthPct >= 0 ? `↑ +${kpis.ordersGrowthPct}%` : `↓ ${kpis.ordersGrowthPct}%`}
              </span>
            )}
          </div>
        </div>

        {/* 3. Customers */}
        <div
          onClick={() => navigate('/customers')}
          className="rounded-xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
              <Users className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#27563B] truncate">Customers</div>
              <div className="text-lg font-black text-[#0F2E1C] tracking-tight leading-tight">
                {loading ? '...' : kpis.totalCustomers.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            ↑ +{kpis.customersGrowthPct}% registered
          </div>
        </div>

        {/* 4. Avg. Order Value */}
        <div
          onClick={() => navigate('/reports/sales')}
          className="rounded-xl bg-gradient-to-br from-[#FFF0F3] to-[#FFE2E8] border border-[#FCCAD5] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#F9BCCA] flex items-center justify-center text-[#BE123C] shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#682A3A] truncate">Avg. Order Value</div>
              <div className="text-lg font-black text-[#2D0B14] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedAov)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            {kpis.aovGrowthPct >= 0 ? `↑ +${kpis.aovGrowthPct}%` : `↓ ${kpis.aovGrowthPct}%`} per bill
          </div>
        </div>

        {/* 5. Table Occupancy */}
        <div
          onClick={() => navigate('/restaurant/tables')}
          className="rounded-xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B3D2FF] flex items-center justify-center shrink-0">
              <CafeTableIcon className="w-5 h-5" stroke="#1D4ED8" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#284777] truncate">Table Occupancy</div>
              <div className="text-lg font-black text-[#0F2342] tracking-tight leading-tight">
                {loading ? '...' : `${kpis.tableOccupancyPct}%`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#284777]">
            {kpis.occupiedTables} / {kpis.totalTables} Tables
          </div>
        </div>

        {/* 6. Active Menu Items */}
        <div
          onClick={() => navigate('/inventory/items')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FCE9D4] border border-[#F5D4B3] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#EFC69E] flex items-center justify-center text-[#B45309] shrink-0">
              <Coffee className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">Active Menu Items</div>
              <div className="text-lg font-black text-[#241005] tracking-tight leading-tight">
                {loading ? '...' : kpis.activeMenuItems}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 fill-[#16A34A] text-white shrink-0" />
            <span>
              {kpis.activeMenuItems === 0
                ? 'Add First Dish'
                : kpis.allMenuAvailable
                ? 'All Available'
                : `${kpis.availableMenuItems} Available`}
            </span>
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 3: DAILY SALES + SALES BY CATEGORY + TODAY AT A GLANCE ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Sales Smooth Area Chart (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Daily Sales</span>
            </h2>
            <select
              value={dailySalesPeriod}
              onChange={(e) => {
                setUserChangedScope(true);
                setDailySalesPeriod(e.target.value);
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
                  <linearGradient id="cafeDailyOrange" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(val) => [formatINR(val), 'Sales']}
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
                  fill="url(#cafeDailyOrange)"
                  dot={renderDailyPeakDot}
                  activeDot={{ r: 5, fill: '#C25216', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Category Donut Chart (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#C25216]" />
              <span>Sales by Category</span>
            </h2>
            <span className="text-[11px] font-bold text-[#8C6D5B]">{categoryBreakdown.mode}</span>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-xs text-[#8C6D5B]">No categories or sales recorded yet.</p>
              <Link
                to="/inventory/categories"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Add Category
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
                        categoryBreakdown.mode === 'Menu Share'
                          ? `${props.payload.pct}% (${props.payload.amount} items)`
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
                    {categoryBreakdown.mode === 'Menu Share'
                      ? `${kpis.activeMenuItems} Items`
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
                <Calendar className="w-3.5 h-3.5 text-[#D97706]" />
                Net Revenue
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.netRevenue)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Tag className="w-3.5 h-3.5 text-[#EA580C]" />
                Discount Given
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.discountGiven)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Layers className="w-3.5 h-3.5 text-[#B45309]" />
                Total Expenses
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.totalExpenses)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-1">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <TrendingUp className="w-3.5 h-3.5 text-[#16A34A]" />
                Gross Profit
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.grossProfit)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#E8F8EE] border border-[#BBEAD0] px-3.5 py-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-extrabold text-[#15803D]">
              <span className="font-black text-sm">%</span>
              <span>Profit Margin</span>
            </span>
            <span className="text-sm font-black text-[#15803D]">{activeGlance.profitMarginPct}%</span>
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 4 & 5: 6 ANALYTICS CARDS (LEFT 9 COLS) + FULL-HEIGHT RECENT ORDERS (RIGHT 3 COLS) ──────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-9 gap-4">
        {/* 1. Top Selling Items (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 min-w-0">
              <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
              <span className="truncate">
                Top Selling Items <span className="text-xs font-semibold text-[#7D6252]">({topSelling.tag})</span>
              </span>
            </h2>
            <Link
              to="/inventory/items"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5 shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {topSelling.list.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-[#8C6D5B]">No menu items added yet.</p>
              <Link
                to="/inventory/items/new"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Add Menu Item
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {topSelling.list.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate('/pos/items')}
                  className="flex items-center justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-[#FAF4EC] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <DishThumbnail name={item.name} category={item.category} imageUrl={item.imageUrl} />
                    <span className="text-xs font-extrabold text-[#2B1409] truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs">
                    <span className="text-[#7D6252] font-semibold">{item.qty} Orders</span>
                    <span className="font-black text-[#2B1409] min-w-[58px] text-right">
                      {formatINR(item.revenue)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Table Status (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <CafeTableIcon className="w-4 h-4" stroke="#C25216" />
              <span>Table Status</span>
            </h2>
            <Link
              to="/restaurant/tables"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View Plan</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex items-center justify-between gap-3 flex-1">
            <div className="relative w-[132px] h-[132px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tableDonutData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={60}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {tableDonutData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-2xl font-black text-[#2B1409] leading-none">{kpis.totalTables}</div>
                <div className="text-[11px] font-semibold text-[#7D6252] mt-0.5">Tables</div>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div
                onClick={() => navigate('/restaurant/tables')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                  Occupied
                </span>
                <span className="text-xs font-black text-[#14532D]">{kpis.occupiedTables}</span>
              </div>

              <div
                onClick={() => navigate('/restaurant/tables')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#1E3A8A]">
                  <CheckCircle2 className="w-3.5 h-3.5 fill-[#3B82F6] text-white" />
                  Available
                </span>
                <span className="text-xs font-black text-[#1E3A8A]">{kpis.availableTables}</span>
              </div>

              <div
                onClick={() => navigate('/restaurant/tables')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                  <Clock className="w-3.5 h-3.5 fill-[#F59E0B] text-white" />
                  Reserved
                </span>
                <span className="text-xs font-black text-[#78350F]">{kpis.reservedTables}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Orders by Type (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#C25216]" />
              <span>Orders by Type</span>
            </h2>
            <select
              value={ordersTypePeriod}
              onChange={(e) => {
                setUserChangedScope(true);
                setOrdersTypePeriod(e.target.value);
              }}
              className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="thisWeek">This Week</option>
              <option value="allTime">All Time</option>
            </select>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {/* Dine-in */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFF4E8] border border-[#F2D5B8] flex items-center justify-center text-[#B45309] shrink-0">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[#2B1409]">Dine-in</span>
                  <span className="text-[#7D6252] font-bold">{ordersTypeStats.dineIn.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-500"
                    style={{ width: `${ordersTypeStats.dineIn.pct}%` }}
                  />
                </div>
              </div>
              <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                {ordersTypeStats.dineIn.count}
              </div>
            </div>

            {/* Takeaway */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFF3E6] border border-[#F5D6B8] flex items-center justify-center text-[#EA580C] shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[#2B1409]">Takeaway</span>
                  <span className="text-[#7D6252] font-bold">{ordersTypeStats.takeaway.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#EA580C] transition-all duration-500"
                    style={{ width: `${ordersTypeStats.takeaway.pct}%` }}
                  />
                </div>
              </div>
              <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                {ordersTypeStats.takeaway.count}
              </div>
            </div>

            {/* Delivery */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F4EEFF] border border-[#DDD0FF] flex items-center justify-center text-[#7C3AED] shrink-0">
                <Bike className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[#2B1409]">Delivery</span>
                  <span className="text-[#7D6252] font-bold">{ordersTypeStats.delivery.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] transition-all duration-500"
                    style={{ width: `${ordersTypeStats.delivery.pct}%` }}
                  />
                </div>
              </div>
              <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                {ordersTypeStats.delivery.count}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Peak Hours (Orders) Bar Chart (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 mb-2">
            <BarChart3 className="w-4 h-4 text-[#C25216]" />
            <span>
              Peak Hours <span className="text-xs font-semibold text-[#7D6252]">(Orders)</span>
            </span>
          </h2>

          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHoursData} margin={{ top: 44, right: 4, left: -24, bottom: 8 }}>
                <defs>
                  <linearGradient id="peakPurpleBar" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(val) => [`${val} Orders`, 'Volume']}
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
                  fill="url(#peakPurpleBar)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={24}
                  label={renderPeakCrownLabel}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Weekly Sales Trend Line/Area Chart (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Weekly Sales Trend</span>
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
                  <linearGradient id="weeklyEmerald" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(val) => [formatINR(val), 'Sales']}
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
                  fill="url(#weeklyEmerald)"
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#16A34A', strokeWidth: 2.2 }}
                  activeDot={{ r: 5, fill: '#16A34A', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Inventory Alerts (3 cols) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#C25216]" />
              <span>Inventory Alerts</span>
            </h2>
            <Link
              to="/inventory/items"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {(analytics?.inventoryAlerts || []).length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <AlertCircle className="w-7 h-7 text-[#C25216]/50 mb-1.5" />
              <p className="text-xs text-[#7D6252] font-medium">No stock-tracked items configured yet.</p>
              <Link
                to="/inventory/stock"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                Manage Inventory
              </Link>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col justify-center">
              {(analytics.inventoryAlerts || []).slice(0, 4).map((inv) => {
                const isLow = inv.status === 'Low Stock';
                const isMed = inv.status === 'Medium';
                return (
                  <div
                    key={inv.id}
                    onClick={() => navigate('/inventory/stock')}
                    className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#FFF4E8] border border-[#EED3B8] flex items-center justify-center text-[#9A4A17] shrink-0">
                        <Package className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-extrabold text-[#2B1409] truncate">{inv.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                          isLow
                            ? 'bg-[#FFE4E8] text-[#E11D48]'
                            : isMed
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        {inv.status}
                      </span>
                      <span className="font-bold text-[#5C4435] min-w-[74px] text-right">
                        {isLow ? `Only ${inv.onHand} ${inv.unit} left` : `${inv.onHand} ${inv.unit} left`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>

        {/* RIGHT FULL-HEIGHT COLUMN: Recent Orders (Spans both Row 4 & Row 5) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-[#C25216]" />
              <span>Recent Orders</span>
            </h2>
            <Link
              to="/pos/history"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {(analytics?.recentOrders || []).length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-[#7D6252] font-medium">No café orders placed yet.</p>
              <Link
                to="/pos/items"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Create First Order
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
              {(analytics.recentOrders || []).slice(0, 10).map((ord) => {
                const typeStyle =
                  ord.type === 'Dine-in'
                    ? 'bg-[#F3E8FF] text-[#7E22CE]'
                    : ord.type === 'Delivery'
                    ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                    : 'bg-[#FFEDD5] text-[#C2410C]';

                const statusStyle =
                  ord.status === 'Completed'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : ord.status === 'Ready'
                    ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                    : 'bg-[#FEF3C7] text-[#B45309]';

                return (
                  <div
                    key={ord.id}
                    onClick={() =>
                      navigate(ord.status === 'Completed' ? '/pos/history' : '/restaurant/live-orders')
                    }
                    title={ord.itemSummary}
                    className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                  >
                    <span className="font-extrabold text-[#2B1409] truncate max-w-[82px]">
                      {ord.orderNo}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${typeStyle}`}>
                      {ord.type}
                    </span>
                    <span className="font-black text-[#2B1409] shrink-0">{formatINR(ord.amount)}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${statusStyle}`}>
                      {ord.status}
                    </span>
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
