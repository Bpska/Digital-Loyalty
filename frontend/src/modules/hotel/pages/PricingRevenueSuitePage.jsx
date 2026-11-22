import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  CalendarDays,
  Percent,
  Tag,
  Package,
  Layers,
  BarChart3,
  PieChart,
  FileText,
  Plus,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  X,
  CreditCard,
  Building,
  ArrowUpRight,
  ArrowDownRight,
  BedDouble,
  Users,
  Clock,
  Sparkles,
  ShieldCheck,
  Check,
  Trash2,
  Power,
  Award,
  Receipt,
  Tv,
  Snowflake,
  Wind,
  Wifi,
  Coffee,
  HelpCircle,
  Bed,
  Info,
  Copy,
  Ticket,
  Calculator,
  Eye,
  Globe,
  PhoneCall,
  Smartphone
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';

export default function PricingRevenueSuitePage({
  defaultTab = 'dashboard',
  showHeader = true,
  activeTabOverride = null,
  onTabChange = null
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Active Tab (5 Core Subsections: Room Pricing, Seasonal Pricing, Discounts & Packages, Revenue Dashboard, Revenue Reports)
  const validTabs = ['room-pricing', 'seasonal', 'discounts', 'dashboard', 'reports'];
  const rawTab = activeTabOverride || searchParams.get('tab') || defaultTab;
  const activeTab = useMemo(() => {
    if (rawTab === '3.4' || rawTab === 'discounts' || rawTab === 'promotions' || rawTab === 'discount' || rawTab === 'packages') return 'discounts';
    if (rawTab === '3.1' || rawTab === 'room-pricing') return 'room-pricing';
    if (rawTab === '3.2' || rawTab === 'seasonal') return 'seasonal';
    if (rawTab === '3.5' || rawTab === 'dashboard' || rawTab === 'revenue-dashboard') return 'dashboard';
    if (rawTab === '3.6' || rawTab === 'reports' || rawTab === 'revenue-reports') return 'reports';
    return validTabs.includes(rawTab) ? rawTab : 'room-pricing';
  }, [rawTab, defaultTab]);
  const setActiveTab = (tab) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        return next;
      });
    }
  };

  // State Management
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Subsection Data
  const [roomTypes, setRoomTypes] = useState([]);
  const [ratePlans, setRatePlans] = useState([]);
  const [seasonalRules, setSeasonalRules] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [revenueData, setRevenueData] = useState(null);

  // Filter States for Reports (Subsection 3.6)
  const [reportPeriod, setReportPeriod] = useState('this-month');
  const [reportRoomType, setReportRoomType] = useState('ALL');
  const [reportChannel, setReportChannel] = useState('ALL');
  const [reportSubTab, setReportSubTab] = useState('categories'); // 'categories' | 'daily' | 'sources' | 'ledger'
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');

  // Modals
  const [showAddSeasonalModal, setShowAddSeasonalModal] = useState(false);
  const [showAddPromoModal, setShowAddPromoModal] = useState(false);
  const [showAddPackageModal, setShowAddPackageModal] = useState(false);
  const [showEditPricingModal, setShowEditPricingModal] = useState(false);
  const [selectedRoomTypeForEdit, setSelectedRoomTypeForEdit] = useState(null);

  // Form states
  const [seasonalForm, setSeasonalForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
    selectedRoomTypeIds: ['ALL'],
    adjustmentType: 'FIXED_PRICE', // 'FIXED_PRICE' or 'PERCENT_INCREASE'
    adjustmentValue: '',
    minStayNights: 1,
    notes: '',
  });
  const [isSavingSeasonal, setIsSavingSeasonal] = useState(false);

  const [promoForm, setPromoForm] = useState({
    name: '',
    discountType: 'PERCENT', // 'PERCENT' | 'FIXED'
    discountValue: 10,
    selectedRoomTypeIds: ['ALL'],
    minNights: 2,
    minBookingAmount: '',
    code: '',
    validFrom: '',
    validTo: '',
    usageLimit: '',
    isActive: true,
  });
  const [isSavingPromo, setIsSavingPromo] = useState(false);
  const [promoFilter, setPromoFilter] = useState('ALL');
  const [copiedCode, setCopiedCode] = useState('');
  const [simTariff, setSimTariff] = useState(1500);

  const [packageForm, setPackageForm] = useState({
    name: '',
    description: '',
    roomTypeId: '',
    packagePrice: '',
    includedServices: 'Breakfast Buffet, Free High-Speed Wi-Fi, Late Checkout',
    minStayNights: 2,
    validFrom: '',
    validTo: '',
  });

  const [editPriceForm, setEditPriceForm] = useState({
    roomTypeId: '',
    name: '',
    baseRate: '',
    extraAdultCharge: 500,
    extraChildCharge: 300,
    extraBedCharge: 600,
  });

  // Room Category Pricing & Optional Add-on Charges State (Subsection 3.1)
  const [showCategoryPricingModal, setShowCategoryPricingModal] = useState(false);
  const [selectedPricingCategoryId, setSelectedPricingCategoryId] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [pricingForm, setPricingForm] = useState({
    roomTypeId: '',
    name: '',
    baseRate: 2500,
    weekendRate: 2800,
    extraAdultCharge: 500,
    extraChildCharge: 300,
    extraBedCharge: 600,
    optionalCharges: {
      ac: { enabled: true, charge: 350, label: 'Air Conditioning (AC)', note: 'Customer can choose Non-AC to avoid this charge and save money' },
      tv: { enabled: true, charge: 150, label: 'Smart / Cable TV', note: 'Customer can opt-out to avoid this charge if TV is not needed' },
      wifi: { enabled: false, charge: 100, label: 'High-Speed Wi-Fi', note: 'Optional high-speed internet' },
      breakfast: { enabled: false, charge: 250, label: 'Daily Breakfast Buffet', note: 'Per person buffet breakfast' },
      custom: [],
    },
  });
  const [isSavingPricing, setIsSavingPricing] = useState(false);
  const [customChargeInput, setCustomChargeInput] = useState({ name: '', charge: 200 });

  // Quick inline category creation (NO redirect)
  const [showInlineCreateCategory, setShowInlineCreateCategory] = useState(false);
  const [inlineCategoryForm, setInlineCategoryForm] = useState({
    name: '',
    bedType: 'Queen Double Bed',
    maxOccupancy: 2,
    description: '',
  });
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // Revenue Dashboard Interactive Controls (Subsection 3.5)
  const [dashboardDateRange, setDashboardDateRange] = useState('this-month'); // 'today' | 'this-week' | 'this-month' | 'last-month' | 'this-year' | 'custom'
  const [dashboardCustomStart, setDashboardCustomStart] = useState('');
  const [dashboardCustomEnd, setDashboardCustomEnd] = useState('');
  const [dashboardRoomTypeFilter, setDashboardRoomTypeFilter] = useState('ALL');
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionModalFilter, setTransactionModalFilter] = useState('ALL'); // 'ALL' | 'UPI' | 'CASH' | 'CARD'
  const [transactionSearchQuery, setTransactionSearchQuery] = useState('');
  const [activeDrilldownTitle, setActiveDrilldownTitle] = useState('All Revenue Transactions');
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);

  // Load properties & initial data
  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const props = await hotelApi.getProperties();
      const list = Array.isArray(props) ? props : (props?.data || []);
      setProperties(list);
      const propId = selectedPropertyId || list[0]?.id;
      if (propId) {
        setSelectedPropertyId(propId);
        await refreshSectionData(propId);
      }
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to load hotel properties'));
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId]);

  const refreshSectionData = async (propId) => {
    try {
      const [rTypes, rPlans, sRules, promos, pkgs, rev] = await Promise.all([
        hotelApi.getRoomPricing(propId).catch(() => hotelApi.getRoomTypes(propId).catch(() => [])),
        hotelApi.getRatePlans(propId).catch(() => []),
        hotelApi.getSeasonalPricing(propId).catch(() => []),
        hotelApi.getPromotions(propId).catch(() => []),
        hotelApi.getPackages(propId).catch(() => []),
        hotelApi.getRevenueAnalytics(propId).catch(() => null),
      ]);
      setRoomTypes(Array.isArray(rTypes) ? rTypes : (rTypes?.data || []));
      setRatePlans(Array.isArray(rPlans) ? rPlans : (rPlans?.data || []));
      setSeasonalRules(Array.isArray(sRules) ? sRules : (sRules?.data || []));
      setPromotions(Array.isArray(promos) ? promos : (promos?.data || []));
      setPackages(Array.isArray(pkgs) ? pkgs : (pkgs?.data || []));
      setRevenueData(rev || null);
    } catch (err) {
      console.error('[PricingRevenue] Refresh error:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handlePropertyChange = async (e) => {
    const id = e.target.value;
    setSelectedPropertyId(id);
    setLoading(true);
    await refreshSectionData(id);
    setLoading(false);
  };

  // Dynamic filtered computations for Dashboard (Subsection 3.5)
  const dashboardFilteredRoomBreakdown = useMemo(() => {
    const list = revenueData?.roomTypeBreakdown || [];
    if (dashboardRoomTypeFilter === 'ALL') return list;
    return list.filter((r) => r.roomTypeId === dashboardRoomTypeFilter);
  }, [revenueData, dashboardRoomTypeFilter]);

  const dashboardFilteredTransactions = useMemo(() => {
    let list = revenueData?.recentTransactions || [];
    if (dashboardRoomTypeFilter !== 'ALL') {
      const targetType = roomTypes.find((rt) => rt.id === dashboardRoomTypeFilter)?.name?.toLowerCase();
      if (targetType) {
        list = list.filter((tx) => tx.roomCategory?.toLowerCase().includes(targetType));
      }
    }
    if (transactionModalFilter !== 'ALL') {
      list = list.filter((tx) => tx.method === transactionModalFilter);
    }
    if (transactionSearchQuery.trim()) {
      const q = transactionSearchQuery.toLowerCase();
      list = list.filter((tx) =>
        tx.guestName?.toLowerCase().includes(q) ||
        tx.bookingNumber?.toLowerCase().includes(q) ||
        tx.roomNumber?.toLowerCase().includes(q) ||
        tx.reference?.toLowerCase().includes(q) ||
        tx.guestPhone?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [revenueData, dashboardRoomTypeFilter, transactionModalFilter, transactionSearchQuery, roomTypes]);

  const currentGrossRevenue = useMemo(() => {
    if (!revenueData?.summary) return 0;
    if (dashboardRoomTypeFilter !== 'ALL') {
      const match = revenueData.roomTypeBreakdown?.find((r) => r.roomTypeId === dashboardRoomTypeFilter);
      return match ? match.revenue : 0;
    }
    if (dashboardDateRange === 'today') return revenueData.summary.todayRevenue || 0;
    if (dashboardDateRange === 'this-week') return revenueData.summary.weekRevenue || 0;
    if (dashboardDateRange === 'last-month') return revenueData.summary.prevMonthRevenue || 0;
    if (dashboardDateRange === 'this-year') return revenueData.summary.yearRevenue || 0;
    return revenueData.summary.monthRevenue || revenueData.summary.yearRevenue || 0;
  }, [revenueData, dashboardDateRange, dashboardRoomTypeFilter]);

  const previousPeriodRevenue = useMemo(() => {
    if (!revenueData?.summary) return 0;
    if (dashboardDateRange === 'today') return revenueData.summary.yesterdayRevenue || 0;
    return revenueData.summary.prevMonthRevenue || 0;
  }, [revenueData, dashboardDateRange]);

  const periodGrowthPct = useMemo(() => {
    if (!previousPeriodRevenue || previousPeriodRevenue === 0) return currentGrossRevenue > 0 ? 100 : 0;
    return Number((((currentGrossRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100).toFixed(1));
  }, [currentGrossRevenue, previousPeriodRevenue]);

  const handleRefreshRevenueDashboard = async () => {
    if (!selectedPropertyId) return;
    setIsRefreshingDashboard(true);
    try {
      const rev = await hotelApi.getRevenueAnalytics(selectedPropertyId);
      setRevenueData(rev || null);
    } catch (err) {
      console.error('[Dashboard] Refresh error:', err);
    } finally {
      setIsRefreshingDashboard(false);
    }
  };

  // ── 3.6 REVENUE REPORTS AUDITED DB DATA & METRICS ───────────────────
  const activeProperty = useMemo(() => {
    return properties.find((p) => p.id === selectedPropertyId) || properties[0] || null;
  }, [properties, selectedPropertyId]);

  const filteredDailyTrend = useMemo(() => {
    const list = Array.isArray(revenueData?.dailyTrend) ? revenueData.dailyTrend : [];
    if (list.length === 0) return [];
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    if (reportPeriod === 'today') {
      return list.filter((d) => d.date === todayStr);
    }
    if (reportPeriod === 'yesterday') {
      return list.filter((d) => d.date === yesterdayStr);
    }
    if (reportPeriod === 'this-week') {
      return list.slice(-7);
    }
    if (reportPeriod === 'this-month') {
      const monthPrefix = todayStr.slice(0, 7);
      return list.filter((d) => d.date.startsWith(monthPrefix));
    }
    if (reportPeriod === 'custom' && reportStartDate && reportEndDate) {
      return list.filter((d) => d.date >= reportStartDate && d.date <= reportEndDate);
    }
    return list;
  }, [revenueData?.dailyTrend, reportPeriod, reportStartDate, reportEndDate]);

  const filteredReportRoomTypes = useMemo(() => {
    const list = Array.isArray(revenueData?.roomTypeBreakdown) ? revenueData.roomTypeBreakdown : [];
    if (list.length === 0) return [];
    let result = list;
    if (reportRoomType !== 'ALL') {
      result = result.filter((rt) => rt.roomTypeId === reportRoomType || rt.name === reportRoomType);
    }
    const totalRev = result.reduce((s, r) => s + Number(r.revenue || 0), 0);
    return result.map((rt) => ({
      ...rt,
      sharePct: totalRev > 0 ? Number(((Number(rt.revenue || 0) / totalRev) * 100).toFixed(1)) : 0,
    }));
  }, [revenueData?.roomTypeBreakdown, reportRoomType]);

  const filteredReportSources = useMemo(() => {
    const list = Array.isArray(revenueData?.bookingSources) ? revenueData.bookingSources : [];
    if (list.length === 0) return [];
    let result = list;
    if (reportChannel !== 'ALL') {
      result = result.filter((s) => s.source.toUpperCase() === reportChannel.toUpperCase());
    }
    const totalCollected = result.reduce((s, r) => s + Number(r.collected || 0), 0);
    return result.map((s) => ({
      ...s,
      sharePct: totalCollected > 0 ? Number(((Number(s.collected || 0) / totalCollected) * 100).toFixed(1)) : 0,
    }));
  }, [revenueData?.bookingSources, reportChannel]);

  const filteredReportLedger = useMemo(() => {
    const list = Array.isArray(revenueData?.recentTransactions) ? revenueData.recentTransactions : [];
    if (list.length === 0) return [];
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    return list.filter((t) => {
      if (reportPeriod === 'today' && t.date !== todayStr) return false;
      if (reportPeriod === 'yesterday' && t.date !== yesterdayStr) return false;
      if (reportPeriod === 'custom' && reportStartDate && reportEndDate) {
        if (t.date < reportStartDate || t.date > reportEndDate) return false;
      }
      if (reportRoomType !== 'ALL') {
        const targetType = roomTypes.find((rt) => rt.id === reportRoomType);
        if (targetType && t.roomCategory !== targetType.name) return false;
      }
      if (reportChannel !== 'ALL') {
        if (t.channel?.toUpperCase() !== reportChannel.toUpperCase()) return false;
      }
      return true;
    });
  }, [revenueData?.recentTransactions, reportPeriod, reportStartDate, reportEndDate, reportRoomType, reportChannel, roomTypes]);

  const reportSummaryMetrics = useMemo(() => {
    const days = filteredDailyTrend;
    const grossRev = days.reduce((s, d) => s + Number(d.revenue || 0), 0);
    const roomRev = days.reduce((s, d) => s + Number(d.roomRevenue || 0), 0);
    const otherRev = days.reduce((s, d) => s + Number(d.otherRevenue || 0), 0);
    const bookings = days.reduce((s, d) => s + Number(d.bookings || 0), 0);
    const totalUnits = (roomTypes || []).reduce((s, rt) => s + Number(rt.totalRooms || rt.rooms?.length || 1), 0);
    const daysCount = Math.max(1, days.length);
    const availableNights = totalUnits * daysCount;
    const taxRev = Math.round(grossRev * 0.12);

    return {
      grossRevenue: grossRev,
      roomRevenue: roomRev,
      otherRevenue: otherRev,
      taxRevenue: taxRev,
      bookingsCount: bookings,
      totalUnits,
      adr: bookings > 0 ? Math.round(roomRev / bookings) : 0,
      revpar: availableNights > 0 ? Math.round(grossRev / availableNights) : 0,
    };
  }, [filteredDailyTrend, roomTypes]);

  const handleExportReportCsv = () => {
    let csv = 'Hotel Revenue Report — HeyLane PMS\r\n';
    csv += `Property:,"${activeProperty?.name || 'Hotel Property'}"\r\n`;
    csv += `Period:,"${reportPeriod}"\r\n`;
    csv += `Exported:,"${new Date().toLocaleString('en-IN')}"\r\n\r\n`;

    if (reportSubTab === 'categories') {
      csv += 'Room Category,Units,Max Capacity,Reservations,Tariff Revenue (INR),Share (%)\r\n';
      filteredReportRoomTypes.forEach((rt) => {
        csv += `"${rt.name}",${rt.totalRooms || 0},${rt.maxOccupancy || 2},${rt.bookingsCount || 0},${rt.revenue || 0},${rt.sharePct || 0}%\r\n`;
      });
      const totRev = filteredReportRoomTypes.reduce((s, r) => s + Number(r.revenue || 0), 0);
      csv += `Total,,,"${filteredReportRoomTypes.reduce((s, r) => s + Number(r.bookingsCount || 0), 0)}",${totRev},100%\r\n`;
    } else if (reportSubTab === 'daily') {
      csv += 'Date,Day,Reservations,Room Revenue (INR),Other Services (INR),Total Revenue (INR)\r\n';
      filteredDailyTrend.forEach((d) => {
        csv += `"${d.date}","${d.day}",${d.bookings || 0},${d.roomRevenue || 0},${d.otherRevenue || 0},${d.revenue || 0}\r\n`;
      });
    } else if (reportSubTab === 'sources') {
      csv += 'Booking Source / Channel,Reservations,Gross Value (INR),Collected (INR),Cancelled,Share (%)\r\n';
      filteredReportSources.forEach((s) => {
        csv += `"${s.source}",${s.count || 0},${s.totalValue || 0},${s.collected || 0},${s.cancelled || 0},${s.sharePct || 0}%\r\n`;
      });
    } else {
      csv += 'Date,Time,Booking Ref,Guest Name,Category,Room,Channel,Payment Method,Amount (INR),Status\r\n';
      filteredReportLedger.forEach((t) => {
        csv += `"${t.date}","${t.time}","${t.bookingNumber}","${t.guestName}","${t.roomCategory}","${t.roomNumber}","${t.channel}","${t.method}",${t.amount},"${t.status}"\r\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `hotel_revenue_report_${reportPeriod}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handlers for Seasonal Pricing (Subsection 3.2)
  const handleToggleSeasonalCategory = (catId) => {
    setSeasonalForm((prev) => {
      let current = prev.selectedRoomTypeIds || ['ALL'];
      if (catId === 'ALL') {
        return { ...prev, selectedRoomTypeIds: ['ALL'] };
      }
      if (current.includes('ALL')) {
        return { ...prev, selectedRoomTypeIds: [catId] };
      }
      if (current.includes(catId)) {
        const next = current.filter((id) => id !== catId);
        return { ...prev, selectedRoomTypeIds: next.length === 0 ? ['ALL'] : next };
      }
      return { ...prev, selectedRoomTypeIds: [...current, catId] };
    });
  };

  const seasonalDurationDays = useMemo(() => {
    if (!seasonalForm.startDate || !seasonalForm.endDate) return 0;
    const s = new Date(seasonalForm.startDate);
    const e = new Date(seasonalForm.endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diff);
  }, [seasonalForm.startDate, seasonalForm.endDate]);

  const getRuleTimeStatus = (startDate, endDate, isActive) => {
    if (!isActive) return { label: 'Disabled', color: 'bg-slate-100 text-slate-500 border-slate-200' };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    if (today >= start && today <= end) {
      return { label: 'Active Today', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    }
    if (today < start) {
      return { label: 'Upcoming', color: 'bg-sky-100 text-sky-800 border-sky-300' };
    }
    return { label: 'Past / Expired', color: 'bg-amber-100 text-amber-800 border-amber-300' };
  };

  const handleCreateSeasonal = async (e) => {
    if (e) e.preventDefault();
    if (!seasonalForm.name.trim()) {
      setError('Please enter a season name (e.g. New Year Special)');
      return;
    }
    if (!seasonalForm.startDate || !seasonalForm.endDate) {
      setError('Please select both start and end dates');
      return;
    }
    if (new Date(seasonalForm.startDate) > new Date(seasonalForm.endDate)) {
      setError('End date must be on or after start date');
      return;
    }
    if (!seasonalForm.adjustmentValue || Number(seasonalForm.adjustmentValue) <= 0) {
      setError('Please enter a valid price or percentage value greater than 0');
      return;
    }

    setIsSavingSeasonal(true);
    setError('');
    try {
      const selectedCats = seasonalForm.selectedRoomTypeIds || [];
      const isAll = selectedCats.length === 0 || selectedCats.includes('ALL');

      await hotelApi.createSeasonalPricing({
        name: seasonalForm.name.trim(),
        startDate: seasonalForm.startDate,
        endDate: seasonalForm.endDate,
        roomTypeIds: isAll ? ['ALL'] : selectedCats,
        roomTypeId: !isAll && selectedCats.length === 1 ? selectedCats[0] : undefined,
        adjustmentType: seasonalForm.adjustmentType,
        adjustmentValue: Number(seasonalForm.adjustmentValue),
        minStayDays: Number(seasonalForm.minStayNights || 1),
        description: seasonalForm.notes || undefined,
      }, selectedPropertyId);

      setShowAddSeasonalModal(false);
      const ruleName = seasonalForm.name.trim();
      setSeasonalForm({
        name: '',
        startDate: '',
        endDate: '',
        selectedRoomTypeIds: ['ALL'],
        adjustmentType: 'FIXED_PRICE',
        adjustmentValue: '',
        minStayNights: 1,
        notes: '',
      });
      setSuccessMsg(`Seasonal pricing rule "${ruleName}" created and activated successfully!`);
      setTimeout(() => setSuccessMsg(''), 4500);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to create seasonal pricing rule'));
    } finally {
      setIsSavingSeasonal(false);
    }
  };

  const handleDeleteSeasonal = async (id) => {
    if (!window.confirm('Are you sure you want to delete this seasonal pricing rule?')) return;
    try {
      await hotelApi.deleteSeasonalPricing(id);
      setSuccessMsg('Seasonal rule deleted');
      setTimeout(() => setSuccessMsg(''), 3000);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to delete rule'));
    }
  };

  const handleToggleSeasonal = async (id, currentStatus) => {
    try {
      await hotelApi.toggleSeasonalPricing(id, !currentStatus);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to update rule status'));
    }
  };

  // Handlers for Promotions (Subsection 3.4 Discounts & Packages)
  const handleTogglePromoCategory = (catId) => {
    setPromoForm((prev) => {
      let current = prev.selectedRoomTypeIds || ['ALL'];
      if (catId === 'ALL') {
        return { ...prev, selectedRoomTypeIds: ['ALL'] };
      }
      if (current.includes('ALL')) {
        return { ...prev, selectedRoomTypeIds: [catId] };
      }
      if (current.includes(catId)) {
        const next = current.filter((id) => id !== catId);
        return { ...prev, selectedRoomTypeIds: next.length === 0 ? ['ALL'] : next };
      }
      return { ...prev, selectedRoomTypeIds: [...current, catId] };
    });
  };

  const promoDurationDays = useMemo(() => {
    if (!promoForm.validFrom || !promoForm.validTo) return 0;
    const s = new Date(promoForm.validFrom);
    const e = new Date(promoForm.validTo);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;
    return Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  }, [promoForm.validFrom, promoForm.validTo]);

  const handleCopyCode = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleCreatePromo = async (e) => {
    if (e) e.preventDefault();
    if (!promoForm.name.trim()) {
      setError('Please enter an offer name (e.g. New Year Special, Festive Early Bird)');
      return;
    }
    if (!promoForm.discountValue || Number(promoForm.discountValue) <= 0) {
      setError('Please enter a valid discount amount greater than 0');
      return;
    }
    if (promoForm.discountType === 'PERCENT' && Number(promoForm.discountValue) > 100) {
      setError('Percentage discount cannot exceed 100%');
      return;
    }
    if (promoForm.validFrom && promoForm.validTo && new Date(promoForm.validFrom) > new Date(promoForm.validTo)) {
      setError('Validity end date must be on or after start date');
      return;
    }

    setIsSavingPromo(true);
    setError('');
    try {
      const selectedCats = promoForm.selectedRoomTypeIds || [];
      const isAll = selectedCats.length === 0 || selectedCats.includes('ALL');

      await hotelApi.createPromotion({
        name: promoForm.name.trim(),
        code: promoForm.code ? promoForm.code.trim().toUpperCase() : undefined,
        discountType: promoForm.discountType,
        discountValue: Number(promoForm.discountValue),
        roomTypeIds: isAll ? ['ALL'] : selectedCats,
        minNights: Number(promoForm.minNights || 1),
        minBookingValue: promoForm.minBookingAmount ? Number(promoForm.minBookingAmount) : undefined,
        validFrom: promoForm.validFrom || undefined,
        validTo: promoForm.validTo || undefined,
        usageLimit: promoForm.usageLimit ? Number(promoForm.usageLimit) : undefined,
        isActive: promoForm.isActive,
      }, selectedPropertyId);

      setShowAddPromoModal(false);
      const offerName = promoForm.name.trim();
      setPromoForm({
        name: '',
        discountType: 'PERCENT',
        discountValue: 10,
        selectedRoomTypeIds: ['ALL'],
        minNights: 2,
        minBookingAmount: '',
        code: '',
        validFrom: '',
        validTo: '',
        usageLimit: '',
        isActive: true,
      });
      setSuccessMsg(`Discount offer "${offerName}" saved and activated successfully!`);
      setTimeout(() => setSuccessMsg(''), 4500);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to create discount'));
    } finally {
      setIsSavingPromo(false);
    }
  };

  const handleDeletePromo = async (id) => {
    if (!window.confirm('Delete this promotional discount?')) return;
    try {
      await hotelApi.deletePromotion(id);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to delete promotion'));
    }
  };

  const handleTogglePromo = async (id, currentStatus) => {
    try {
      await hotelApi.togglePromotion(id, currentStatus !== 'ACTIVE');
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to update promotion'));
    }
  };

  // Handlers for Packages
  const handleCreatePackage = async (e) => {
    e.preventDefault();
    try {
      await hotelApi.createPackage({
        name: packageForm.name,
        description: packageForm.description,
        roomTypeId: packageForm.roomTypeId || undefined,
        packagePrice: Number(packageForm.packagePrice),
        includedServices: packageForm.includedServices ? packageForm.includedServices.split(',').map((s) => s.trim()) : [],
        minStayNights: Number(packageForm.minStayNights || 1),
        validFrom: packageForm.validFrom || undefined,
        validTo: packageForm.validTo || undefined,
      }, selectedPropertyId);
      setShowAddPackageModal(false);
      setPackageForm({
        name: '',
        description: '',
        roomTypeId: '',
        packagePrice: '',
        includedServices: 'Breakfast Buffet, Free High-Speed Wi-Fi, Late Checkout',
        minStayNights: 2,
        validFrom: '',
        validTo: '',
      });
      setSuccessMsg('Stay package published!');
      setTimeout(() => setSuccessMsg(''), 4000);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to create package'));
    }
  };

  const handleDeletePackage = async (id) => {
    if (!window.confirm('Delete this package?')) return;
    try {
      await hotelApi.deletePackage(id);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to delete package'));
    }
  };

  const handleTogglePackage = async (id, currentStatus) => {
    try {
      await hotelApi.togglePackage(id, !currentStatus);
      refreshSectionData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to update package'));
    }
  };

  // Edit Room Price Form Handler
  const openEditPriceModal = (rt) => openCategoryPricing(rt);

  // Room Category Pricing & Optional Add-ons Handlers (Subsection 3.1)
  const openCategoryPricing = (category) => {
    const rt = category || roomTypes[0];
    if (!rt) {
      setShowInlineCreateCategory(true);
      return;
    }
    const pricing = rt.pricing || {};
    const opt = pricing.optionalCharges || {};
    setSelectedPricingCategoryId(rt.id);
    setPricingForm({
      roomTypeId: rt.id,
      name: rt.name,
      baseRate: Number(pricing.baseRate || rt.baseRate || 2500),
      weekendRate: Number(pricing.weekendRate || Math.round(Number(pricing.baseRate || rt.baseRate || 2500) * 1.15)),
      extraAdultCharge: Number(pricing.extraAdultCharge || 500),
      extraChildCharge: Number(pricing.extraChildCharge || 300),
      extraBedCharge: Number(pricing.extraBedCharge || 600),
      optionalCharges: {
        ac: {
          enabled: opt.ac?.enabled !== false,
          charge: Number(opt.ac?.charge ?? 350),
          label: opt.ac?.label || 'Air Conditioning (AC)',
          note: opt.ac?.note || 'Customer can choose Non-AC to avoid this charge and save money',
        },
        tv: {
          enabled: opt.tv?.enabled !== false,
          charge: Number(opt.tv?.charge ?? 150),
          label: opt.tv?.label || 'Smart / Cable TV',
          note: opt.tv?.note || 'Customer can opt-out to avoid this charge if TV is not needed',
        },
        wifi: {
          enabled: Boolean(opt.wifi?.enabled),
          charge: Number(opt.wifi?.charge ?? 100),
          label: opt.wifi?.label || 'High-Speed Wi-Fi',
          note: opt.wifi?.note || 'Optional high-speed internet',
        },
        breakfast: {
          enabled: Boolean(opt.breakfast?.enabled),
          charge: Number(opt.breakfast?.charge ?? 250),
          label: opt.breakfast?.label || 'Daily Breakfast Buffet',
          note: opt.breakfast?.note || 'Per person buffet breakfast',
        },
        custom: Array.isArray(opt.custom) ? opt.custom : [],
      },
    });
    setShowCategoryPricingModal(true);
  };

  const handleSelectPricingCategory = (catId) => {
    const cat = roomTypes.find((r) => r.id === catId);
    if (!cat) return;
    const pricing = cat.pricing || {};
    const opt = pricing.optionalCharges || {};
    setSelectedPricingCategoryId(catId);
    setPricingForm({
      roomTypeId: cat.id,
      name: cat.name,
      baseRate: Number(pricing.baseRate || cat.baseRate || 2500),
      weekendRate: Number(pricing.weekendRate || Math.round(Number(pricing.baseRate || cat.baseRate || 2500) * 1.15)),
      extraAdultCharge: Number(pricing.extraAdultCharge || 500),
      extraChildCharge: Number(pricing.extraChildCharge || 300),
      extraBedCharge: Number(pricing.extraBedCharge || 600),
      optionalCharges: {
        ac: {
          enabled: opt.ac?.enabled !== false,
          charge: Number(opt.ac?.charge ?? 350),
          label: opt.ac?.label || 'Air Conditioning (AC)',
          note: opt.ac?.note || 'Customer can choose Non-AC to avoid this charge and save money',
        },
        tv: {
          enabled: opt.tv?.enabled !== false,
          charge: Number(opt.tv?.charge ?? 150),
          label: opt.tv?.label || 'Smart / Cable TV',
          note: opt.tv?.note || 'Customer can opt-out to avoid this charge if TV is not needed',
        },
        wifi: {
          enabled: Boolean(opt.wifi?.enabled),
          charge: Number(opt.wifi?.charge ?? 100),
          label: opt.wifi?.label || 'High-Speed Wi-Fi',
          note: opt.wifi?.note || 'Optional high-speed internet',
        },
        breakfast: {
          enabled: Boolean(opt.breakfast?.enabled),
          charge: Number(opt.breakfast?.charge ?? 250),
          label: opt.breakfast?.label || 'Daily Breakfast Buffet',
          note: opt.breakfast?.note || 'Per person buffet breakfast',
        },
        custom: Array.isArray(opt.custom) ? opt.custom : [],
      },
    });
  };

  const handleSaveCategoryPricing = async (e) => {
    if (e) e.preventDefault();
    if (!pricingForm.roomTypeId) return;
    setIsSavingPricing(true);
    setError('');
    try {
      await hotelApi.updateRoomPricing({
        roomTypeId: pricingForm.roomTypeId,
        baseRate: Number(pricingForm.baseRate),
        weekendRate: Number(pricingForm.weekendRate),
        extraAdultCharge: Number(pricingForm.extraAdultCharge),
        extraChildCharge: Number(pricingForm.extraChildCharge),
        extraBedCharge: Number(pricingForm.extraBedCharge),
        optionalCharges: pricingForm.optionalCharges,
      }, selectedPropertyId);

      const updatedList = await hotelApi.getRoomPricing(selectedPropertyId);
      if (Array.isArray(updatedList)) {
        setRoomTypes(updatedList);
      }
      setSuccessMsg(`Pricing & charges for "${pricingForm.name}" updated successfully!`);
      setShowCategoryPricingModal(false);
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to save room pricing'));
    } finally {
      setIsSavingPricing(false);
    }
  };

  const handleInlineCreateCategory = async (e) => {
    if (e) e.preventDefault();
    if (!inlineCategoryForm.name.trim()) return;
    setIsCreatingCategory(true);
    setError('');
    try {
      const catName = inlineCategoryForm.name.trim();
      const created = await hotelApi.createRoomType(selectedPropertyId, {
        name: catName,
        bedType: inlineCategoryForm.bedType,
        baseOccupancy: 2,
        maxOccupancy: Number(inlineCategoryForm.maxOccupancy) || 2,
        description: inlineCategoryForm.description || `${catName} room`,
      });
      setShowInlineCreateCategory(false);
      setInlineCategoryForm({
        name: '',
        bedType: 'Queen Double Bed',
        maxOccupancy: 2,
        description: '',
      });
      const updatedList = await hotelApi.getRoomPricing(selectedPropertyId);
      if (Array.isArray(updatedList)) {
        setRoomTypes(updatedList);
        const match = updatedList.find((r) => r.id === created?.id || r.name === catName) || updatedList[0];
        if (match) {
          openCategoryPricing(match);
        }
      }
      setSuccessMsg(`Room category "${catName}" added! Set its pricing and charges below.`);
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to create room category'));
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleAddCustomCharge = () => {
    if (!customChargeInput.name.trim()) return;
    const item = {
      id: `custom_${Date.now()}`,
      name: customChargeInput.name.trim(),
      charge: Number(customChargeInput.charge) || 0,
      optional: true,
      enabled: true,
    };
    setPricingForm((prev) => ({
      ...prev,
      optionalCharges: {
        ...prev.optionalCharges,
        custom: [...(prev.optionalCharges?.custom || []), item],
      },
    }));
    setCustomChargeInput({ name: '', charge: 200 });
  };

  const handleRemoveCustomCharge = (id) => {
    setPricingForm((prev) => ({
      ...prev,
      optionalCharges: {
        ...prev.optionalCharges,
        custom: (prev.optionalCharges?.custom || []).filter((c) => c.id !== id),
      },
    }));
  };

  // Tab Definitions (Active Subsections: Dynamic Pricing & Booking Sources removed)
  const SUBSECTIONS = [
    { id: 'room-pricing', label: '3.1 Room Pricing', icon: DollarSign, badge: `${roomTypes.length} Types` },
    { id: 'seasonal', label: '3.2 Seasonal Pricing', icon: Calendar, badge: `${seasonalRules.length} Rules` },
    { id: 'discounts', label: '3.4 Discounts & Packages', icon: Tag, badge: `${promotions.length + packages.length} Active` },
    { id: 'dashboard', label: '3.5 Revenue Dashboard', icon: BarChart3, badge: 'Live Analytics' },
    { id: 'reports', label: '3.6 Revenue Reports', icon: FileText, badge: 'Statements' },
  ];

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* ── 🌟 Master Pricing & Revenue Header Banner with 3D Hotel Model ── */}
      {showHeader && (
        <div className="w-full rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="relative overflow-hidden bg-gradient-to-r from-[#00271D] via-[#00382B] to-[#004A37] px-6 sm:px-8 lg:px-10 py-7 sm:py-8 lg:py-9 min-h-[240px] lg:min-h-[270px] text-white flex items-center">
            {/* Subtle Organic Background Waves */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <svg
                className="absolute -bottom-2 left-0 w-full h-24 sm:h-32 text-[#001D14] opacity-60"
                viewBox="0 0 1440 120"
                fill="none"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,60 C320,110 500,20 740,60 C980,100 1200,30 1440,75 L1440,120 L0,120 Z"
                  fill="currentColor"
                />
                <path
                  d="M0,85 C380,30 640,110 920,50 C1160,10 1340,70 1440,85 L1440,120 L0,120 Z"
                  fill="#00140E"
                  fillOpacity="0.75"
                />
              </svg>
              {/* Warm Ambient Radial Glow Behind Hotel Model */}
              <div className="absolute top-1/2 right-12 -translate-y-1/2 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl" />
              <div className="absolute bottom-0 right-0 w-72 h-72 bg-emerald-400/10 rounded-full blur-2xl" />
            </div>

            <div className="w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 z-10">
              {/* Left Content Column - Constrained to prevent any overlap */}
              <div className="w-full lg:w-[48%] xl:w-[46%] max-w-lg lg:max-w-[480px] xl:max-w-[540px] space-y-3 z-20 relative">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Section 3 · Revenue Suite</span>
                  </span>
                  {properties.length > 1 && (
                    <select
                      value={selectedPropertyId}
                      onChange={handlePropertyChange}
                      className="inline-flex items-center rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1 text-xs font-semibold text-emerald-100 border border-white/20 focus:outline-none focus:ring-1 focus:ring-emerald-400 cursor-pointer transition-all"
                    >
                      {properties.map((p) => (
                        <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                          {p.name} {p.city ? `· ${p.city}` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="inline-block">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white drop-shadow-sm flex items-center gap-2">
                      <span>3. Pricing & Revenue</span>
                    </h1>
                    {/* Yellow/Golden Curved Underline Swoosh */}
                    <svg
                      className="w-48 sm:w-56 h-3 sm:h-3.5 mt-1"
                      viewBox="0 0 240 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M4 13C65 2 175 2 236 13C185 6 75 6 4 13Z"
                        fill="url(#goldUnderlineSwooshPricing)"
                      />
                      <defs>
                        <linearGradient id="goldUnderlineSwooshPricing" x1="4" y1="8" x2="236" y2="8" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#EAB308" />
                          <stop offset="0.5" stopColor="#FDE047" />
                          <stop offset="1" stopColor="#EAB308" stopOpacity="0.85" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  <p className="text-emerald-100/90 text-xs sm:text-sm font-normal mt-2 leading-relaxed max-w-md lg:max-w-lg">
                    Standard room pricing, seasonal holiday rates, promotional packages, revenue analytics, and financial reports.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="px-3 py-1.5 rounded-xl bg-black/25 backdrop-blur-md border border-white/10 text-xs font-medium text-emerald-100 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-300" />
                    <span>100% Live DB Sync</span>
                  </div>
                </div>
              </div>

              {/* Right: 3D Luxury Hotel Model - Crystal Clear with Complete Roof Clearance */}
              <div className="relative lg:absolute lg:inset-y-0 lg:right-4 xl:right-8 z-10 flex items-end justify-end pointer-events-none select-none w-full lg:w-[48%] xl:w-[50%] pb-3 sm:pb-4 lg:pb-5">
                <img
                  src="/hotel_resort_illustration.png"
                  alt="3D Hotel Resort"
                  className="w-auto h-auto max-h-48 sm:max-h-52 md:max-h-56 lg:max-h-[210px] xl:max-h-[225px] max-w-full object-contain object-right-bottom drop-shadow-[0_16px_32px_rgba(0,0,0,0.6)] filter contrast-[1.04] brightness-[1.02]"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-500 hover:text-emerald-700">✕</button>
        </div>
      )}

      {/* ── SUBSECTION 3.1: ROOM PRICING ── */}
      {activeTab === 'room-pricing' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Room Pricing Studio
                </span>
                <span className="text-xs text-slate-400 font-medium">• {roomTypes.length} Active Categories</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                <DollarSign className="w-5 h-5 text-[#007F5F]" />
                <span>Standard Room Tariffs & Optional Guest Charges</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Configure base room rates and optional customer add-on charges (such as <strong className="text-slate-700">AC, Smart TV, Wi-Fi, and Breakfast</strong>).
                Guests can freely include or avoid these add-ons to save money.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => openCategoryPricing()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black transition-all shadow-sm active:scale-95"
              >
                <DollarSign className="w-4 h-4" />
                <span>+ Set Room Category Pricing & Charges</span>
              </button>
              <button
                type="button"
                onClick={() => setShowInlineCreateCategory(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all active:scale-95 border border-slate-200"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Room Category</span>
              </button>
            </div>
          </div>

          {/* Category Quick Filter & Selection Pills */}
          {roomTypes.length > 0 && (
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2 overflow-x-auto scrollbar-none">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 shrink-0">
                Filter Category:
              </span>
              <button
                type="button"
                onClick={() => setActiveCategoryFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeCategoryFilter === 'ALL'
                    ? 'bg-[#007F5F] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories ({roomTypes.length})
              </button>
              {roomTypes.map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => setActiveCategoryFilter(rt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                    activeCategoryFilter === rt.id
                      ? 'bg-[#007F5F] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{rt.name}</span>
                  <span className="text-[10px] font-mono opacity-80">₹{rt.baseRate || 2500}</span>
                </button>
              ))}
            </div>
          )}

          {/* Room Categories Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {roomTypes.length > 0 ? (
              roomTypes
                .filter((rt) => activeCategoryFilter === 'ALL' || activeCategoryFilter === rt.id)
                .map((rt) => {
                  const pricing = rt.pricing || {};
                  const opt = pricing.optionalCharges || {};
                  const hasAc = opt.ac?.enabled !== false;
                  const acCharge = Number(opt.ac?.charge ?? 350);
                  const hasTv = opt.tv?.enabled !== false;
                  const tvCharge = Number(opt.tv?.charge ?? 150);
                  const hasWifi = Boolean(opt.wifi?.enabled);
                  const wifiCharge = Number(opt.wifi?.charge ?? 100);
                  const hasBreakfast = Boolean(opt.breakfast?.enabled);
                  const breakfastCharge = Number(opt.breakfast?.charge ?? 250);
                  const baseRate = Number(pricing.baseRate || rt.baseRate || 2500);

                  return (
                    <div
                      key={rt.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div className="p-5 border-b border-slate-100">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {rt.bedType || 'Room Category'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              rt.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {rt.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 mt-2">{rt.name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                          {rt.cleanDescription || rt.description || 'Essential luxury room comfort and hospitality'}
                        </p>
                      </div>

                      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                        {/* Base Non-AC Rate */}
                        <div>
                          <div className="flex items-baseline justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div>
                              <span className="text-[11px] font-bold text-slate-500 block">Base Room Rate</span>
                              <span className="text-[10px] text-emerald-600 font-semibold">(Non-AC Basic Tariff)</span>
                            </div>
                            <div className="text-right">
                              <span className="text-xl font-black text-slate-900">₹{baseRate.toLocaleString('en-IN')}</span>
                              <span className="text-[11px] text-slate-400 font-normal"> / night</span>
                            </div>
                          </div>

                          {/* Occupancy and Capacity */}
                          <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                            <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100">
                              <span className="text-[10px] text-slate-400 font-medium block">Base Pax</span>
                              <span className="text-xs font-bold text-slate-800">{rt.baseOccupancy || 2} Guests</span>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100">
                              <span className="text-[10px] text-slate-400 font-medium block">Max Pax</span>
                              <span className="text-xs font-bold text-slate-800">{rt.maxOccupancy || 3} Guests</span>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100">
                              <span className="text-[10px] text-slate-400 font-medium block">Inventory</span>
                              <span className="text-xs font-bold text-slate-800">{rt.totalRooms || 0} Rooms</span>
                            </div>
                          </div>

                          {/* Optional Charges Configuration Box */}
                          <div className="mt-3.5 p-3.5 rounded-xl bg-gradient-to-br from-emerald-50/60 to-teal-50/40 border border-emerald-100/90 space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold text-[11px] text-emerald-950 pb-1 border-b border-emerald-200/50">
                              <span className="flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Optional Add-on Charges:</span>
                              </span>
                              <span className="text-[10px] text-emerald-700 font-semibold">Guest can avoid</span>
                            </div>

                            {/* AC Charge */}
                            <div className="flex items-center justify-between text-slate-700">
                              <span className="flex items-center gap-1.5">
                                <Snowflake className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                                <span>Air Conditioning (AC):</span>
                              </span>
                              {hasAc ? (
                                <span className="font-extrabold text-slate-900 bg-white/80 px-2 py-0.5 rounded-md border border-emerald-200">
                                  +₹{acCharge} / day
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Non-AC Only</span>
                              )}
                            </div>

                            {/* TV Charge */}
                            <div className="flex items-center justify-between text-slate-700">
                              <span className="flex items-center gap-1.5">
                                <Tv className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                                <span>Smart / Cable TV:</span>
                              </span>
                              {hasTv ? (
                                <span className="font-extrabold text-slate-900 bg-white/80 px-2 py-0.5 rounded-md border border-emerald-200">
                                  +₹{tvCharge} / day
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">No TV</span>
                              )}
                            </div>

                            {/* Wi-Fi Charge */}
                            {hasWifi && (
                              <div className="flex items-center justify-between text-slate-700">
                                <span className="flex items-center gap-1.5">
                                  <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>High-Speed Wi-Fi:</span>
                                </span>
                                <span className="font-extrabold text-slate-900 bg-white/80 px-2 py-0.5 rounded-md border border-emerald-200">
                                  +₹{wifiCharge} / day
                                </span>
                              </div>
                            )}

                            {/* Breakfast Charge */}
                            {hasBreakfast && (
                              <div className="flex items-center justify-between text-slate-700">
                                <span className="flex items-center gap-1.5">
                                  <Coffee className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>Buffet Breakfast:</span>
                                </span>
                                <span className="font-extrabold text-slate-900 bg-white/80 px-2 py-0.5 rounded-md border border-emerald-200">
                                  +₹{breakfastCharge} / pax
                                </span>
                              </div>
                            )}

                            {/* Extra Bed */}
                            <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-emerald-100">
                              <span className="flex items-center gap-1.5">
                                <Bed className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <span>Extra Bed / Rollaway:</span>
                              </span>
                              <span className="font-bold text-slate-800">
                                ₹{pricing.extraBedCharge || 600} / night
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openCategoryPricing(rt)}
                          className="w-full mt-3 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-[#007F5F] hover:text-white text-slate-700 text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 group border border-slate-200/80 hover:border-[#007F5F]"
                        >
                          <DollarSign className="w-3.5 h-3.5 text-emerald-600 group-hover:text-white" />
                          <span>Set Pricing & Optional Charges</span>
                        </button>
                      </div>
                    </div>
                  );
                })
            ) : (
              <div className="col-span-full py-14 text-center bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
                <BedDouble className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-extrabold text-slate-800">No Room Categories Found</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Add your hotel's room categories right here inside this section to establish base room tariffs, AC charges, TV charges, and optional services.
                </p>
                <button
                  type="button"
                  onClick={() => setShowInlineCreateCategory(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-sm transition-all active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add Room Category (No Redirect)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── SUBSECTION 3.2: SEASONAL PRICING ── */}
      {activeTab === 'seasonal' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Seasonal & Holiday Pricing
                </span>
                <span className="text-xs text-slate-400 font-medium">• {seasonalRules.length} Configured Rules</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                <Calendar className="w-5 h-5 text-[#007F5F]" />
                <span>Seasonal & Holiday Pricing Manager</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Configure special holiday rates, peak season surcharges, and festive package tariffs (e.g. New Year Special, Diwali Peak) applied to all or specific room categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSeasonalModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black transition-all shadow-sm active:scale-95 shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Create Seasonal Price</span>
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Total Seasonal Rules</span>
                <span className="text-lg font-black text-slate-900">{seasonalRules.length}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Active Rules</span>
                <span className="text-lg font-black text-sky-700">
                  {seasonalRules.filter((r) => r.isActive).length} Active
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs col-span-2 sm:col-span-1 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                <BedDouble className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Room Categories</span>
                <span className="text-lg font-black text-purple-700">{roomTypes.length} Available</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Season / Event Name</th>
                    <th className="py-3 px-4">Date Range & Duration</th>
                    <th className="py-3 px-4">Timeline Status</th>
                    <th className="py-3 px-4">Applicable Room Category</th>
                    <th className="py-3 px-4">Price / Surcharge</th>
                    <th className="py-3 px-4 text-center">Rule Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {seasonalRules.length > 0 ? (
                    seasonalRules.map((r) => {
                      const matchedRt = roomTypes.find((t) => t.id === r.roomTypeId);
                      const timeStatus = getRuleTimeStatus(r.startDate, r.endDate, r.isActive);
                      const startDateStr = String(r.startDate).slice(0, 10);
                      const endDateStr = String(r.endDate).slice(0, 10);
                      const isFixed = r.adjustmentType === 'FIXED_PRICE' || r.adjustmentType === 'FIXED_AMOUNT';

                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-extrabold text-slate-900 block text-xs">{r.name}</span>
                            {r.description && (
                              <span className="text-[11px] text-slate-400 font-normal block">{r.description}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-slate-800 font-bold block">
                              {startDateStr} → {endDateStr}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${timeStatus.color}`}>
                              {timeStatus.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-extrabold border border-emerald-200 inline-block">
                              {r.roomTypeName || (matchedRt ? matchedRt.name : 'All Room Categories')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-black">
                            {isFixed ? (
                              <span className="text-emerald-700 font-mono text-sm">
                                ₹{Number(r.adjustmentValue).toLocaleString('en-IN')}
                                <span className="text-[10px] text-slate-400 font-normal"> / night (Fixed)</span>
                              </span>
                            ) : (
                              <span className="text-purple-700 font-mono text-sm">
                                +{Number(r.adjustmentValue)}%
                                <span className="text-[10px] text-slate-400 font-normal"> Surge</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleSeasonal(r.id, r.isActive)}
                              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all ${
                                r.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {r.isActive ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteSeasonal(r.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete rule"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-14 text-center text-slate-400">
                        <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <h4 className="text-sm font-extrabold text-slate-700">No Seasonal Pricing Rules Configured</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                          Create seasonal tariffs for holidays, peak festive dates, and long weekends.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAddSeasonalModal(true)}
                          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <PlusCircle className="w-4 h-4" />
                          <span>+ Create Seasonal Price</span>
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── SUBSECTION 3.4: DISCOUNTS & PACKAGES ── */}
      {activeTab === 'discounts' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Discounts & Packages Suite
                </span>
                <span className="text-xs text-slate-400 font-medium">• {promotions.length} Active Offers</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                <Tag className="w-5 h-5 text-[#007F5F]" />
                <span>Discounts, Promo Codes & Hotel Packages</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Create and manage percentage discounts, flat rate deductions, front-desk coupon codes, stay conditions, and packaged guest experiences.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddPromoModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black transition-all shadow-sm active:scale-95 shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Create Discount</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddPackageModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm shrink-0"
              >
                <Package className="w-4 h-4" />
                <span>+ Stay Package</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Total Discounts</span>
                <span className="text-lg font-black text-slate-900">{promotions.length}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Active Offers</span>
                <span className="text-lg font-black text-sky-700">
                  {promotions.filter((p) => p.status === 'ACTIVE').length} Active
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <Percent className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Percentage Rules</span>
                <span className="text-lg font-black text-amber-700">
                  {promotions.filter((p) => p.type === 'PERCENT').length} Rules
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-semibold block">Stay Packages</span>
                <span className="text-lg font-black text-purple-700">{packages.length} Published</span>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setPromoFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  promoFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Discounts ({promotions.length})
              </button>
              <button
                type="button"
                onClick={() => setPromoFilter('PERCENT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  promoFilter === 'PERCENT' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                % Percentage ({promotions.filter((p) => p.type === 'PERCENT').length})
              </button>
              <button
                type="button"
                onClick={() => setPromoFilter('FLAT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  promoFilter === 'FLAT' ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ₹ Fixed Flat ({promotions.filter((p) => p.type === 'FLAT').length})
              </button>
              <button
                type="button"
                onClick={() => setPromoFilter('ACTIVE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  promoFilter === 'ACTIVE' ? 'bg-[#007F5F] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Active Only ({promotions.filter((p) => p.status === 'ACTIVE').length})
              </button>
            </div>

            <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Real-time Guest Billing Engine Synchronized</span>
            </div>
          </div>

          {/* Active Discounts Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Offer Name & Code</th>
                    <th className="py-3 px-4">Discount Value</th>
                    <th className="py-3 px-4">Eligible Categories</th>
                    <th className="py-3 px-4">Booking Conditions</th>
                    <th className="py-3 px-4">Validity & Limits</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {promotions.filter((p) => {
                    if (promoFilter === 'PERCENT') return p.type === 'PERCENT';
                    if (promoFilter === 'FLAT') return p.type === 'FLAT';
                    if (promoFilter === 'ACTIVE') return p.status === 'ACTIVE';
                    return true;
                  }).length > 0 ? (
                    promotions.filter((p) => {
                      if (promoFilter === 'PERCENT') return p.type === 'PERCENT';
                      if (promoFilter === 'FLAT') return p.type === 'FLAT';
                      if (promoFilter === 'ACTIVE') return p.status === 'ACTIVE';
                      return true;
                    }).map((p) => {
                      const timeStatus = getRuleTimeStatus(p.stayFrom, p.stayTo, p.status === 'ACTIVE');
                      const isPercent = p.type === 'PERCENT';
                      const categoryNames = p.applicableCategories || (p.roomTypeIds && p.roomTypeIds.length > 0 ? p.roomTypeIds.map((id) => roomTypes.find((r) => r.id === id)?.name || 'Category') : ['All Room Categories']);

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-start gap-2.5">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isPercent ? 'bg-emerald-100 text-[#00382B]' : 'bg-sky-100 text-sky-800'}`}>
                                {isPercent ? <Percent className="w-4 h-4" /> : <DollarSign className="w-4 h-4" />}
                              </div>
                              <div>
                                <span className="font-extrabold text-slate-900 block text-xs">
                                  {p.displayName || p.name}
                                </span>
                                {p.code ? (
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="font-mono text-[10px] font-black uppercase tracking-wider bg-slate-900 text-white px-2 py-0.5 rounded-md flex items-center gap-1">
                                      <Ticket className="w-3 h-3 text-amber-400" />
                                      <span>{p.code}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyCode(p.code)}
                                      className="text-slate-400 hover:text-slate-700 transition-colors"
                                      title="Copy Coupon Code"
                                    >
                                      {copiedCode === p.code ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="inline-block mt-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    Auto-Applied Discount
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black ${isPercent ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-sky-50 text-sky-800 border border-sky-200'}`}>
                              {isPercent ? `${p.value}% OFF` : `₹${Number(p.value).toLocaleString('en-IN')} FLAT OFF`}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                              {isPercent ? 'Percentage off room rate' : 'Flat bill deduction'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 max-w-[220px]">
                            <div className="flex flex-wrap gap-1">
                              {categoryNames.map((cat, idx) => (
                                <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200">
                                  {cat}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-0.5 text-[11px]">
                              <div className="text-slate-700 font-bold flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>Min {p.minNights || 1} Night(s) Stay</span>
                              </div>
                              {p.minBookingAmount ? (
                                <div className="text-slate-500 font-medium">
                                  Min Bill: ₹{Number(p.minBookingAmount).toLocaleString('en-IN')}
                                </div>
                              ) : null}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border ${timeStatus.color}`}>
                                {timeStatus.label}
                              </span>
                              <div className="text-[11px] text-slate-600 font-medium">
                                {p.stayFrom ? new Date(p.stayFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Any'}
                                {' - '}
                                {p.stayTo ? new Date(p.stayTo).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Ongoing'}
                              </div>
                              {p.usageLimit && (
                                <div className="text-[10px] text-slate-400">
                                  Limit: {p.usageLimit} redemptions
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePromo(p.id, p.status)}
                              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all ${
                                p.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {p.status === 'ACTIVE' ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeletePromo(p.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete discount"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-14 text-center text-slate-400">
                        <Tag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <h4 className="text-sm font-extrabold text-slate-700">No Discounts Found</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                          Launch special promotional discount offers and coupon codes for your guests.
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAddPromoModal(true)}
                          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <PlusCircle className="w-4 h-4" />
                          <span>+ Create Discount</span>
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Simulation & Stay Packages Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live Calculation Example Card (Matching user specification) */}
            <div className="bg-gradient-to-br from-emerald-950 via-[#00382B] to-[#004D39] text-white p-5 rounded-2xl border border-emerald-800/40 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-emerald-700/50 pb-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-300" />
                  <h3 className="text-sm font-extrabold text-white">Guest Discount Calculation Example</h3>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                  Live Simulator
                </span>
              </div>

              <p className="text-xs text-emerald-100/80 leading-relaxed">
                Here is exactly how the booking engine computes discount deductions for guests:
              </p>

              <div className="p-4 rounded-xl bg-black/25 border border-emerald-500/30 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between text-emerald-100">
                  <span className="text-emerald-300">Room Category:</span>
                  <span className="font-bold text-white">Standard Room</span>
                </div>
                <div className="flex items-center justify-between text-emerald-100">
                  <span className="text-emerald-300">Room Price / Tariff:</span>
                  <span className="font-bold text-white">₹1,500 / night</span>
                </div>
                <div className="flex items-center justify-between text-emerald-100">
                  <span className="text-emerald-300">Nights Stayed:</span>
                  <span className="font-bold text-white">2 nights</span>
                </div>
                <div className="flex items-center justify-between text-emerald-100 pt-1.5 border-t border-emerald-700/50">
                  <span className="text-emerald-300">Total Room Price:</span>
                  <span className="font-bold text-white">2 × ₹1,500 = ₹3,000</span>
                </div>
                <div className="flex items-center justify-between text-amber-300">
                  <span className="font-bold">Applied Discount (10%):</span>
                  <span className="font-bold">-₹300</span>
                </div>
                <div className="flex items-center justify-between text-base font-extrabold text-emerald-300 pt-2 border-t border-emerald-500/40">
                  <span>Final Guest Payable:</span>
                  <span className="text-lg text-emerald-200">₹2,700</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-emerald-200 bg-emerald-900/40 p-2.5 rounded-xl border border-emerald-700/40">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Guest saves ₹300! Front desk receipt and GST will calculate automatically on ₹2,700 net tariff.</span>
              </div>
            </div>

            {/* Bundled Stay Packages */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#007F5F]" />
                  <span>Hotel Stay Packages</span>
                </h3>
                <span className="text-[10px] font-bold text-slate-400">{packages.length} Published</span>
              </div>

              <div className="space-y-3">
                {packages.length > 0 ? (
                  packages.map((pkg) => (
                    <div key={pkg.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-xs font-black text-slate-900">{pkg.name}</h4>
                          <p className="text-[11px] text-slate-500">{pkg.description}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-black text-slate-900">₹{Number(pkg.packagePrice).toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-slate-400 block">/ package</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Array.isArray(pkg.includedServices) && pkg.includedServices.map((svc, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-semibold">
                            <Check className="w-3 h-3 text-emerald-600" />
                            {svc}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                        <span>Min Stay: {pkg.minStayNights || 1} Night(s)</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleTogglePackage(pkg.id, pkg.isActive)}
                            className={`px-2 py-0.5 rounded-full font-black uppercase ${
                              pkg.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {pkg.isActive ? 'ACTIVE' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePackage(pkg.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    No hotel stay packages published yet. Click &ldquo;+ Stay Package&rdquo; to bundle meals, spa & stays.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SUBSECTION 3.5: REVENUE DASHBOARD ── */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Revenue Suite · Live Analytics
                </span>
                <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>100% Live DB Sync ({revenueData?.recentTransactions?.length || 0} Transactions)</span>
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                <BarChart3 className="w-5 h-5 text-[#007F5F]" />
                <span>Revenue Performance & Financial Dashboard</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Automatic real-time hotel collections, ADR, RevPAR, room category yield, channel distribution, and audited ledger transactions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshRevenueDashboard}
                disabled={isRefreshingDashboard}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingDashboard ? 'animate-spin' : ''}`} />
                <span>Refresh Live DB</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDrilldownTitle('All Revenue Transactions');
                  setShowTransactionModal(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black transition-all shadow-sm active:scale-95 shrink-0"
              >
                <Eye className="w-4 h-4" />
                <span>View Underlying Transactions</span>
              </button>
            </div>
          </div>

          {/* ── STEP 2 & STEP 6: DATE RANGE SELECTOR & ROOM TYPE FILTER TOOLBAR ── */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Date Range Selector (Step 2) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#007F5F]" />
                  <span>Date Range:</span>
                </span>
                {[
                  { id: 'today', label: 'Today' },
                  { id: 'this-week', label: 'This Week' },
                  { id: 'this-month', label: 'This Month' },
                  { id: 'last-month', label: 'Last Month' },
                  { id: 'this-year', label: 'This Fiscal Year' },
                  { id: 'custom', label: 'Custom Range' },
                ].map((range) => (
                  <button
                    key={range.id}
                    type="button"
                    onClick={() => setDashboardDateRange(range.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      dashboardDateRange === range.id
                        ? 'bg-[#007F5F] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>

              {/* Room Type Filter (Step 6) */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1 shrink-0">
                  <BedDouble className="w-3.5 h-3.5 text-[#007F5F]" />
                  <span>Room Type:</span>
                </span>
                <select
                  value={dashboardRoomTypeFilter}
                  onChange={(e) => setDashboardRoomTypeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-[#007F5F]"
                >
                  <option value="ALL">All Room Categories ({roomTypes.length})</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Date Pickers */}
            {dashboardDateRange === 'custom' && (
              <div className="pt-2 border-t border-slate-100 flex items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-600">From:</span>
                  <input
                    type="date"
                    value={dashboardCustomStart}
                    onChange={(e) => setDashboardCustomStart(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-slate-800"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-600">To:</span>
                  <input
                    type="date"
                    value={dashboardCustomEnd}
                    onChange={(e) => setDashboardCustomEnd(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 font-bold text-slate-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRefreshRevenueDashboard}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800"
                >
                  Apply Range
                </button>
              </div>
            )}
          </div>

          {/* ── STEP 3 & STEP 5: REVENUE SUMMARY CARDS WITH PERIOD COMPARISON ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Gross Revenue Card */}
            <div
              onClick={() => {
                setActiveDrilldownTitle('Gross Revenue Transactions');
                setShowTransactionModal(true);
              }}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-[#007F5F] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Gross Revenue
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                  <span>+{periodGrowthPct}% vs prev</span>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-[#007F5F] transition-colors">
                  ₹{Number(currentGrossRevenue).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Prev Period: ₹{Number(previousPeriodRevenue).toLocaleString('en-IN')}</span>
                <span className="font-bold text-[#007F5F] group-hover:underline flex items-center gap-0.5">
                  View Ledger →
                </span>
              </div>
            </div>

            {/* ADR Card */}
            <div
              onClick={() => {
                setActiveDrilldownTitle('ADR Yield Transactions');
                setShowTransactionModal(true);
              }}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-[#007F5F] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Average Daily Rate (ADR)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                  <span>+{revenueData?.summary?.adrGrowthPct || 0}%</span>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-[#007F5F] transition-colors">
                  ₹{Number(revenueData?.summary?.adr || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-slate-400 font-semibold">/ room night</span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Room Tariff ÷ Occupied Nights</span>
                <span className="font-bold text-[#007F5F] group-hover:underline">Inspect →</span>
              </div>
            </div>

            {/* RevPAR Card */}
            <div
              onClick={() => {
                setActiveDrilldownTitle('RevPAR Yield Transactions');
                setShowTransactionModal(true);
              }}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-[#007F5F] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  RevPAR (Per Available Room)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                  <span>+{revenueData?.summary?.revparGrowthPct || 0}%</span>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-[#007F5F] transition-colors">
                  ₹{Number(revenueData?.summary?.revpar || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-slate-400 font-semibold">/ room</span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Gross Rev ÷ {revenueData?.summary?.totalRooms || 0} Total Rooms</span>
                <span className="font-bold text-[#007F5F] group-hover:underline">Inspect →</span>
              </div>
            </div>

            {/* Occupancy Card */}
            <div
              onClick={() => {
                setActiveDrilldownTitle('Occupancy Active Bookings');
                setShowTransactionModal(true);
              }}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-[#007F5F] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Occupancy Rate
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                  <span>+{revenueData?.summary?.occupancyGrowthPct || 0}%</span>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 group-hover:text-[#007F5F] transition-colors">
                  {revenueData?.summary?.occupancyRate || 0}%
                </span>
                <span className="text-xs text-slate-400 font-semibold">occupied</span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">{revenueData?.summary?.occupiedRooms || 0} of {revenueData?.summary?.totalRooms || 0} Rooms Occupied</span>
                <span className="font-bold text-[#007F5F] group-hover:underline">Rooms →</span>
              </div>
            </div>
          </div>

          {/* ── STEP 4: REVENUE CHARTS (TRENDS & CATEGORY YIELD) ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Daily Revenue Trend (Last 14 Days) */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    <span>Daily Revenue Trend (Last 14 Days from Database)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Day-by-day room tariffs and service collections recorded in guest folios.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-700" />
                    <span>Room Tariff</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-400" />
                    <span>Dining / Extras</span>
                  </div>
                </div>
              </div>

              {/* Bar Chart Visualization */}
              <div className="pt-2">
                {(() => {
                  const trend = revenueData?.dailyTrend || [];
                  const maxRev = Math.max(...trend.map((d) => d.revenue || 0), 10000);

                  return (
                    <div className="space-y-2">
                      <div className="h-44 flex items-end gap-1.5 sm:gap-2 pt-4 px-1">
                        {trend.map((day, idx) => {
                          const heightPct = Math.max(8, Math.round((day.revenue / maxRev) * 100));
                          const roomHeight = day.revenue > 0 ? Math.round(((day.roomRevenue || day.revenue * 0.9) / day.revenue) * heightPct) : 0;
                          const otherHeight = heightPct - roomHeight;

                          return (
                            <div
                              key={idx}
                              className="flex-1 flex flex-col items-center h-full justify-end group relative"
                            >
                              {/* Hover Tooltip */}
                              <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                                <div className="bg-slate-900 text-white text-[10px] py-1.5 px-2.5 rounded-xl shadow-lg whitespace-nowrap">
                                  <span className="font-extrabold block">{day.dayLabel}</span>
                                  <span className="text-emerald-300 font-bold">₹{Number(day.revenue).toLocaleString('en-IN')} Total</span>
                                  {day.bookingsCount > 0 && (
                                    <span className="text-slate-400 block">{day.bookingsCount} Booking(s)</span>
                                  )}
                                </div>
                                <div className="w-2 h-2 bg-slate-900 rotate-45 -mt-1" />
                              </div>

                              {/* Stacked Bar */}
                              <div className="w-full max-w-[28px] rounded-t-md overflow-hidden transition-all duration-300 group-hover:brightness-110 flex flex-col justify-end" style={{ height: `${heightPct}%` }}>
                                {otherHeight > 0 && (
                                  <div className="w-full bg-emerald-400" style={{ height: `${otherHeight}%` }} />
                                )}
                                <div className="w-full bg-[#007F5F]" style={{ height: `${roomHeight > 0 ? 100 : 100}%` }} />
                              </div>

                              {/* Day Label */}
                              <span className="text-[10px] text-slate-400 font-mono mt-1 group-hover:text-slate-900 transition-colors">
                                {day.shortDay}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                        <span>14 Days Ago</span>
                        <span className="font-bold text-slate-700">Peak Day: ₹{Number(maxRev).toLocaleString('en-IN')}</span>
                        <span>Today (Live)</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Chart 2: Room Category Yield Distribution */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-[#007F5F]" />
                  <span>Room Category Yield</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Revenue contribution by room category.
                </p>
              </div>

              <div className="space-y-3 pt-1">
                {(() => {
                  const list = dashboardFilteredRoomBreakdown;
                  const totalCategoryRev = list.reduce((s, r) => s + Number(r.revenue || 0), 0) || 1;

                  return list.map((rt, i) => {
                    const sharePct = Number(((rt.revenue / totalCategoryRev) * 100).toFixed(1));
                    const colors = ['bg-emerald-600', 'bg-sky-600', 'bg-purple-600', 'bg-amber-600'];
                    const barColor = colors[i % colors.length];

                    return (
                      <div key={rt.roomTypeId || i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-slate-800">{rt.name}</span>
                          <span className="font-black text-slate-900">
                            ₹{Number(rt.revenue).toLocaleString('en-IN')}
                            <span className="text-[10px] text-slate-400 font-normal ml-1">({sharePct}%)</span>
                          </span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.max(5, sharePct)}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>{rt.bookingsCount || 0} Bookings</span>
                          <span>Avg: ₹{Number(rt.avgRate || 0).toLocaleString('en-IN')} / stay</span>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>

          {/* ── STEP 7: REVENUE BY BOOKING SOURCE & FINANCIAL YIELD BREAKDOWN ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Booking Source Yield (Step 7) */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    <span>Revenue by Booking Source / Channel</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Yield analysis across Direct Walk-in, Direct Website, OTAs, Phone, and Guest App.
                  </p>
                </div>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  {revenueData?.bookingSources?.length || 0} Channels
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Booking Channel</th>
                      <th className="py-2.5 px-3 text-center">Bookings</th>
                      <th className="py-2.5 px-3 text-center">Share (%)</th>
                      <th className="py-2.5 px-3">Avg Value</th>
                      <th className="py-2.5 px-3 text-right">Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {Array.isArray(revenueData?.bookingSources) && revenueData.bookingSources.length > 0 ? (
                      revenueData.bookingSources.map((src, i) => {
                        const channelLabels = {
                          WALK_IN: { label: 'Direct Walk-in (Front Desk)', icon: Users, color: 'text-emerald-700 bg-emerald-50' },
                          WEB: { label: 'Official Website Engine', icon: Globe, color: 'text-sky-700 bg-sky-50' },
                          CHANNEL_MANAGER: { label: 'Online Travel Agencies (OTAs)', icon: Layers, color: 'text-purple-700 bg-purple-50' },
                          PHONE: { label: 'Phone & Direct Contact', icon: PhoneCall, color: 'text-amber-700 bg-amber-50' },
                          APP: { label: 'HeyLane Mobile App', icon: Smartphone, color: 'text-rose-700 bg-rose-50' },
                        };
                        const conf = channelLabels[src.source] || { label: src.source, icon: Tag, color: 'text-slate-700 bg-slate-50' };
                        const Icon = conf.icon;

                        return (
                          <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${conf.color}`}>
                                  <Icon className="w-3.5 h-3.5" />
                                </div>
                                <div>
                                  <span className="font-extrabold text-slate-900 block">{conf.label}</span>
                                  <span className="text-[10px] text-slate-400 font-mono font-medium">{src.source}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-slate-900">
                              {src.count}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                                {src.sharePct}%
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-600 font-bold">
                              ₹{Number(src.avgBookingValue).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3 text-right font-black text-slate-900 font-mono text-xs">
                              ₹{Number(src.totalValue).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400 text-xs">
                          No booking source records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Ledger Yield Breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#007F5F]" />
                  <span>Financial Yield Summary</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Audited income and operating results.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Room Accommodation:</span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    ₹{Number(revenueData?.summary?.totalRoomRevenue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Dining & Services:</span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    ₹{Number(revenueData?.summary?.totalOtherRevenue || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Discounts Granted:</span>
                  <span className="font-extrabold text-rose-600 font-mono">
                    -₹{Number(revenueData?.summary?.totalDiscounts || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600 font-medium">Property Expenses:</span>
                  <span className="font-extrabold text-slate-700 font-mono">
                    -₹{Number(revenueData?.summary?.totalExpenses || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-3 rounded-xl bg-emerald-50 px-3 border border-emerald-200">
                  <span className="font-black text-[#00382B]">Net Operating Result:</span>
                  <span className="font-black text-emerald-800 font-mono text-sm">
                    ₹{Number(revenueData?.summary?.netOperatingResult || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveDrilldownTitle('Audited Ledger Transactions');
                  setShowTransactionModal(true);
                }}
                className="w-full mt-2 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect Full Transactions Ledger</span>
              </button>
            </div>
          </div>

          {/* ── STEP 8: RECENT FOLIO TRANSACTIONS TABLE ── */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>Recent Folio Revenue Transactions</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any transaction or summary card to view full underlying guest billing details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveDrilldownTitle('All Revenue Transactions');
                  setShowTransactionModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
              >
                <span>View All ({dashboardFilteredTransactions.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Booking ID</th>
                    <th className="py-2.5 px-3">Guest Name</th>
                    <th className="py-2.5 px-3">Category & Room</th>
                    <th className="py-2.5 px-3 text-center">Payment Mode</th>
                    <th className="py-2.5 px-3 text-right">Settled Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {dashboardFilteredTransactions.slice(0, 8).map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => {
                        setActiveDrilldownTitle(`Booking ${tx.bookingNumber} Details`);
                        setShowTransactionModal(true);
                      }}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                        {tx.date} <span className="text-slate-400 ml-1">{tx.time}</span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        {tx.bookingNumber}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-extrabold text-slate-900 block">{tx.guestName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{tx.guestPhone}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-800 block">{tx.roomCategory}</span>
                        <span className="text-[10px] text-slate-400">Room {tx.roomNumber}</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono ${
                          tx.method === 'UPI' ? 'bg-emerald-100 text-emerald-800' :
                          tx.method === 'CARD' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {tx.method}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-black text-emerald-800 font-mono text-xs">
                        ₹{Number(tx.amount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── SUBSECTION 3.6: REVENUE REPORTS ── */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Printable Report Header (Optimized for PDF/Print) */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-black text-slate-900">{activeProperty?.name || 'Hotel Property'}</h1>
                <p className="text-xs text-slate-600 mt-1">
                  {activeProperty?.addressLine1 || 'Beach Road, Marine Drive'}, {activeProperty?.city || 'Puri'}, {activeProperty?.state || 'Odisha'} {activeProperty?.postalCode || '752001'}
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">Audited Financial Revenue Statement</p>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p className="font-bold text-slate-800">Period: <span className="uppercase">{reportPeriod}</span></p>
                <p>Printed: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
              </div>
            </div>
          </div>

          {/* Screen Top Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm print:hidden">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Live Database Reports
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#007F5F]" />
                <span>Revenue Reports & Audited Statements</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate date-wise revenue statements, category yield, channel distribution, and printable financial records from live database records.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshRevenueDashboard}
                disabled={isRefreshingDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all disabled:opacity-60 shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingDashboard ? 'animate-spin text-[#007F5F]' : ''}`} />
                <span>Refresh Data</span>
              </button>
              <button
                type="button"
                onClick={handleExportReportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-all shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#00382B] text-white text-xs font-bold transition-all shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Statement</span>
              </button>
            </div>
          </div>

          {/* Interactive Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#007F5F]" />
                  <span>Period:</span>
                </span>
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="this-week">Last 7 Days</option>
                  <option value="this-month">This Month</option>
                  <option value="last-month">Last Month</option>
                  <option value="this-year">This Fiscal Year</option>
                  <option value="custom">Custom Date Range</option>
                </select>
              </div>

              {reportPeriod === 'custom' && (
                <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500">From:</span>
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    className="bg-transparent border-0 text-xs font-bold text-slate-800 focus:ring-0 p-0"
                  />
                  <span className="text-[11px] font-bold text-slate-500 ml-1">To:</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    className="bg-transparent border-0 text-xs font-bold text-slate-800 focus:ring-0 p-0"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 flex items-center gap-1">
                  <BedDouble className="w-3.5 h-3.5 text-[#007F5F]" />
                  <span>Category:</span>
                </span>
                <select
                  value={reportRoomType}
                  onChange={(e) => setReportRoomType(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
                >
                  <option value="ALL">All Categories</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>{rt.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#007F5F]" />
                  <span>Channel:</span>
                </span>
                <select
                  value={reportChannel}
                  onChange={(e) => setReportChannel(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#007F5F]"
                >
                  <option value="ALL">All Booking Sources</option>
                  <option value="DIRECT">Direct Walk-In</option>
                  <option value="WEBSITE">Direct Website</option>
                  <option value="OTA">OTA / Marketplace</option>
                  <option value="PHONE">Phone / Desk</option>
                </select>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 font-medium">
              Source: <span className="font-bold text-slate-600 font-mono">PostgreSQL Database</span>
            </div>
          </div>

          {/* Audited Summary KPI Cards (Strict DB Metrics) */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Gross Revenue</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-slate-900 font-mono">
                  ₹{Number(reportSummaryMetrics.grossRevenue).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold block mt-1">Realized Receipts</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Room Tariff</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-slate-900 font-mono">
                  ₹{Number(reportSummaryMetrics.roomRevenue).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">Accommodation</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">F&B & Services</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-slate-900 font-mono">
                  ₹{Number(reportSummaryMetrics.otherRevenue).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">Add-on Charges</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">GST Liability</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-slate-900 font-mono">
                  ₹{Number(reportSummaryMetrics.taxRevenue).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">12% Tax Realized</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Reservations</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-slate-900 font-mono">
                  {reportSummaryMetrics.bookingsCount}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">Nights Booked</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Average Rate (ADR)</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-xl font-black text-[#007F5F] font-mono">
                  ₹{Number(reportSummaryMetrics.adr).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">Per Occupied Night</span>
            </div>
          </div>

          {/* Sub-View Navigation Tabs */}
          <div className="flex border-b border-slate-200 print:hidden overflow-x-auto gap-2">
            {[
              { id: 'categories', label: 'Category Yield Statement', icon: BedDouble },
              { id: 'daily', label: 'Time-Wise Daily Log', icon: CalendarDays },
              { id: 'sources', label: 'Booking Sources & Channels', icon: Layers },
              { id: 'ledger', label: 'Audited Folio Ledger', icon: Receipt },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = reportSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReportSubTab(tab.id)}
                  className={`inline-flex items-center gap-2 py-3 px-4 font-bold text-xs border-b-2 transition-all whitespace-nowrap ${
                    isActive
                      ? 'border-[#007F5F] text-[#007F5F] bg-emerald-50/50'
                      : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ── SUB-VIEW 1: ROOM CATEGORY YIELD STATEMENT ── */}
          {reportSubTab === 'categories' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Category-Wise Room Tariff & Yield Breakdown
                  </h3>
                  <p className="text-[11px] text-slate-400">Inventory breakdown and realized revenue share by category</p>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-mono">
                  {filteredReportRoomTypes.length} Categories
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Room Category</th>
                      <th className="py-3 px-4 text-center">Property Units</th>
                      <th className="py-3 px-4 text-center">Max Capacity</th>
                      <th className="py-3 px-4 text-center">Reservations Realized</th>
                      <th className="py-3 px-4 text-right">Tariff Revenue Realized</th>
                      <th className="py-3 px-4 text-right">Revenue Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredReportRoomTypes.length > 0 ? (
                      filteredReportRoomTypes.map((rt) => (
                        <tr key={rt.roomTypeId} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900">{rt.name}</td>
                          <td className="py-3.5 px-4 text-center font-mono">{rt.totalRooms || 1} Rooms</td>
                          <td className="py-3.5 px-4 text-center text-slate-600">{rt.maxOccupancy || 2} Guests</td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-800 font-mono">{rt.bookingsCount}</td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-800">
                            ₹{Number(rt.revenue).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-slate-600">
                            {rt.sharePct}%
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                          <div className="max-w-sm mx-auto space-y-1">
                            <p className="font-bold text-slate-600">No category breakdown records available</p>
                            <p className="text-[11px] text-slate-400">
                              When room categories are configured and reservations are checked out in the database, category revenue figures will appear here.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {filteredReportRoomTypes.length > 0 && (
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900 text-xs">
                      <tr>
                        <td className="py-3 px-4 font-extrabold uppercase">Total Audited Yield</td>
                        <td className="py-3 px-4 text-center font-mono font-bold">
                          {filteredReportRoomTypes.reduce((s, r) => s + Number(r.totalRooms || 1), 0)} Rooms
                        </td>
                        <td className="py-3 px-4 text-center">—</td>
                        <td className="py-3 px-4 text-center font-mono font-extrabold">
                          {filteredReportRoomTypes.reduce((s, r) => s + Number(r.bookingsCount || 0), 0)}
                        </td>
                        <td className="py-3 px-4 text-right font-black font-mono text-emerald-900">
                          ₹{filteredReportRoomTypes.reduce((s, r) => s + Number(r.revenue || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-slate-800">100%</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* ── SUB-VIEW 2: TIME-WISE DAILY REVENUE LOG ── */}
          {reportSubTab === 'daily' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Time-Wise Daily Revenue Log
                  </h3>
                  <p className="text-[11px] text-slate-400">Day-by-day revenue transactions realized in the selected timeframe</p>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-mono">
                  {filteredDailyTrend.length} Days Logged
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Day</th>
                      <th className="py-3 px-4 text-center">Reservations</th>
                      <th className="py-3 px-4 text-right">Room Tariff (₹)</th>
                      <th className="py-3 px-4 text-right">F&B & Services (₹)</th>
                      <th className="py-3 px-4 text-right">Total Realized (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredDailyTrend.length > 0 && filteredDailyTrend.some((d) => d.revenue > 0 || d.bookings > 0) ? (
                      filteredDailyTrend.map((d) => (
                        <tr key={d.date} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{d.date}</td>
                          <td className="py-3.5 px-4 text-slate-600">{d.day}</td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-800 font-mono">{d.bookings || 0}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                            ₹{Number(d.roomRevenue || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                            ₹{Number(d.otherRevenue || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-800">
                            ₹{Number(d.revenue || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                          <div className="max-w-sm mx-auto space-y-1">
                            <p className="font-bold text-slate-600">No daily transactions recorded for this period</p>
                            <p className="text-[11px] text-slate-400">
                              Daily revenue figures will appear here automatically as bookings and folios are settled in the database.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {filteredDailyTrend.length > 0 && filteredDailyTrend.some((d) => d.revenue > 0 || d.bookings > 0) && (
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900 text-xs">
                      <tr>
                        <td className="py-3 px-4 font-extrabold uppercase" colSpan={2}>Period Total</td>
                        <td className="py-3 px-4 text-center font-mono font-extrabold">
                          {filteredDailyTrend.reduce((s, d) => s + Number(d.bookings || 0), 0)}
                        </td>
                        <td className="py-3 px-4 text-right font-black font-mono text-slate-900">
                          ₹{filteredDailyTrend.reduce((s, d) => s + Number(d.roomRevenue || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-black font-mono text-slate-900">
                          ₹{filteredDailyTrend.reduce((s, d) => s + Number(d.otherRevenue || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-black font-mono text-emerald-900">
                          ₹{filteredDailyTrend.reduce((s, d) => s + Number(d.revenue || 0), 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* ── SUB-VIEW 3: BOOKING SOURCES & CHANNELS ── */}
          {reportSubTab === 'sources' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Booking Channels & Sources Statement
                  </h3>
                  <p className="text-[11px] text-slate-400">Reservation acquisition channels and collection performance</p>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-mono">
                  {filteredReportSources.length} Channels
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Booking Source / Channel</th>
                      <th className="py-3 px-4 text-center">Reservations</th>
                      <th className="py-3 px-4 text-right">Gross Booking Value</th>
                      <th className="py-3 px-4 text-right">Payments Collected</th>
                      <th className="py-3 px-4 text-center">Cancelled</th>
                      <th className="py-3 px-4 text-right">Contribution Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredReportSources.length > 0 && filteredReportSources.some((s) => s.count > 0 || s.collected > 0) ? (
                      filteredReportSources.map((s) => (
                        <tr key={s.source} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span>{s.source}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">{s.count}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                            ₹{Number(s.totalValue).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-800">
                            ₹{Number(s.collected).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono text-rose-600 font-bold">{s.cancelled}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-slate-600">{s.sharePct}%</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                          <div className="max-w-sm mx-auto space-y-1">
                            <p className="font-bold text-slate-600">No booking channel records recorded</p>
                            <p className="text-[11px] text-slate-400">
                              Direct walk-ins, website reservations, and OTA bookings will be broken down here as guests confirm reservations.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {filteredReportSources.length > 0 && filteredReportSources.some((s) => s.count > 0 || s.collected > 0) && (
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900 text-xs">
                      <tr>
                        <td className="py-3 px-4 font-extrabold uppercase">Total Channels</td>
                        <td className="py-3 px-4 text-center font-mono font-extrabold">
                          {filteredReportSources.reduce((s, r) => s + Number(r.count || 0), 0)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black">
                          ₹{filteredReportSources.reduce((s, r) => s + Number(r.totalValue || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-emerald-900">
                          ₹{filteredReportSources.reduce((s, r) => s + Number(r.collected || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-rose-700">
                          {filteredReportSources.reduce((s, r) => s + Number(r.cancelled || 0), 0)}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-slate-800">100%</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* ── SUB-VIEW 4: AUDITED FOLIO TRANSACTION LEDGER ── */}
          {reportSubTab === 'ledger' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Itemized Audited Folio Transactions
                  </h3>
                  <p className="text-[11px] text-slate-400">Chronological transaction record of all guest payments and checkout receipts</p>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-mono">
                  {filteredReportLedger.length} Transactions
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Booking Ref</th>
                      <th className="py-3 px-4">Guest Name</th>
                      <th className="py-3 px-4">Category / Room</th>
                      <th className="py-3 px-4">Channel</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-4 text-right">Settled Amount</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredReportLedger.length > 0 ? (
                      filteredReportLedger.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-mono text-slate-600">
                            {t.date} <span className="text-[10px] text-slate-400">{t.time}</span>
                          </td>
                          <td className="py-3 px-4 font-bold font-mono text-[#007F5F]">{t.bookingNumber}</td>
                          <td className="py-3 px-4 text-slate-900 font-bold">{t.guestName}</td>
                          <td className="py-3 px-4 text-slate-700">
                            {t.roomCategory} <span className="font-mono text-xs font-bold text-slate-500">#{t.roomNumber}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 font-mono">
                              {t.channel}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-800">{t.method}</td>
                          <td className="py-3 px-4 text-right font-black font-mono text-emerald-800">
                            ₹{Number(t.amount).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                          <div className="max-w-sm mx-auto space-y-1">
                            <p className="font-bold text-slate-600">No transaction folios found in the database</p>
                            <p className="text-[11px] text-slate-400">
                              When checkout payments are settled and guest folios are closed, individual line items will appear in this audited ledger.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {filteredReportLedger.length > 0 && (
                    <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900 text-xs">
                      <tr>
                        <td className="py-3 px-4 font-extrabold uppercase" colSpan={6}>
                          Total Settled Folios ({filteredReportLedger.length})
                        </td>
                        <td className="py-3 px-4 text-right font-black font-mono text-emerald-900">
                          ₹{filteredReportLedger.reduce((s, t) => s + Number(t.amount || 0), 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-center text-emerald-700 font-bold">100% RECONCILED</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: CREATE SEASONAL PRICE (Subsection 3.2) ── */}
      {showAddSeasonalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Step-by-Step Wizard
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                  <Calendar className="w-5 h-5 text-[#007F5F]" />
                  <span>Create Seasonal Price</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure special holiday rates, peak festive surcharges, and high-demand pricing rules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSeasonalModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSeasonal} className="space-y-5 text-xs font-semibold">
              {/* Step 1: Season Name */}
              <div className="space-y-1">
                <label className="block text-slate-800 font-bold">
                  1. Season Name *
                  <span className="block text-[11px] text-slate-400 font-normal">
                    Give a memorable name to this holiday or peak period
                  </span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Year Special, Diwali Peak Festive, Summer Vacation"
                  value={seasonalForm.name}
                  onChange={(e) => setSeasonalForm({ ...seasonalForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F] placeholder:font-normal"
                />
              </div>

              {/* Step 2: Room Categories Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-800 font-bold">
                    2. Select Room Categories *
                    <span className="block text-[11px] text-slate-400 font-normal">
                      Choose which room categories this seasonal pricing applies to
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleToggleSeasonalCategory('ALL')}
                    className="text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Select All Categories
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50/50">
                  {/* Option: All Categories */}
                  <button
                    type="button"
                    onClick={() => handleToggleSeasonalCategory('ALL')}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                      (seasonalForm.selectedRoomTypeIds || []).includes('ALL')
                        ? 'bg-emerald-100/70 border-[#007F5F] text-emerald-900 font-black shadow-xs ring-1 ring-[#007F5F]'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold block">All Room Categories</span>
                      <span className="text-[10px] text-slate-400 font-normal">Applies across whole hotel</span>
                    </div>
                    {(seasonalForm.selectedRoomTypeIds || []).includes('ALL') && (
                      <Check className="w-4 h-4 text-[#007F5F] stroke-[3]" />
                    )}
                  </button>

                  {/* Individual Categories */}
                  {roomTypes.map((rt) => {
                    const isSelected =
                      (seasonalForm.selectedRoomTypeIds || []).includes(rt.id) &&
                      !(seasonalForm.selectedRoomTypeIds || []).includes('ALL');

                    return (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() => handleToggleSeasonalCategory(rt.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-emerald-100/70 border-[#007F5F] text-emerald-900 font-black shadow-xs ring-1 ring-[#007F5F]'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="truncate mr-2">
                          <span className="text-xs font-bold block truncate">{rt.name}</span>
                          <span className="text-[10px] text-slate-500 font-normal">
                            Base: ₹{rt.baseRate || 2500}/night
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#007F5F] stroke-[3] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3 & 4: Start Date and End Date */}
              <div className="space-y-1">
                <label className="block text-slate-800 font-bold">
                  3. Select Season Date Range *
                  <span className="block text-[11px] text-slate-400 font-normal">
                    Specify the effective period for these seasonal tariffs
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-600 font-bold mb-1">Start Date</label>
                    <input
                      type="date"
                      required
                      value={seasonalForm.startDate}
                      onChange={(e) => setSeasonalForm({ ...seasonalForm, startDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-[#007F5F]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 font-bold mb-1">End Date</label>
                    <input
                      type="date"
                      required
                      value={seasonalForm.endDate}
                      onChange={(e) => setSeasonalForm({ ...seasonalForm, endDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-[#007F5F]"
                    />
                  </div>
                </div>

                {seasonalDurationDays > 0 && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center justify-between mt-2">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Season Duration: <strong>{seasonalDurationDays} Days</strong></span>
                    </span>
                    <span className="font-mono text-[10px] text-emerald-700 font-normal">
                      {seasonalForm.startDate} to {seasonalForm.endDate}
                    </span>
                  </div>
                )}
              </div>

              {/* Step 5: Choose Adjustment Type */}
              <div className="space-y-1.5">
                <label className="block text-slate-800 font-bold">
                  4. Choose Adjustment Type *
                  <span className="block text-[11px] text-slate-400 font-normal">
                    Select whether to charge a direct fixed tariff or add a percentage surge
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: Fixed Price */}
                  <button
                    type="button"
                    onClick={() => setSeasonalForm({ ...seasonalForm, adjustmentType: 'FIXED_PRICE' })}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      seasonalForm.adjustmentType === 'FIXED_PRICE' || seasonalForm.adjustmentType === 'FIXED_AMOUNT'
                        ? 'border-[#007F5F] bg-emerald-50/70 shadow-xs ring-2 ring-[#007F5F]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                        <span>Fixed Price (₹)</span>
                      </span>
                      {(seasonalForm.adjustmentType === 'FIXED_PRICE' || seasonalForm.adjustmentType === 'FIXED_AMOUNT') && (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#007F5F] text-white flex items-center justify-center text-[9px] font-bold">✓</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal mt-1 leading-relaxed">
                      Directly set an exact flat nightly tariff (e.g. ₹4,500/night).
                    </p>
                  </button>

                  {/* Option B: Increase by Percentage */}
                  <button
                    type="button"
                    onClick={() => setSeasonalForm({ ...seasonalForm, adjustmentType: 'PERCENT_INCREASE' })}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      seasonalForm.adjustmentType === 'PERCENT_INCREASE'
                        ? 'border-[#007F5F] bg-emerald-50/70 shadow-xs ring-2 ring-[#007F5F]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <Percent className="w-4 h-4 text-purple-600" />
                        <span>Increase by Percentage (%)</span>
                      </span>
                      {seasonalForm.adjustmentType === 'PERCENT_INCREASE' && (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#007F5F] text-white flex items-center justify-center text-[9px] font-bold">✓</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal mt-1 leading-relaxed">
                      Add a percentage surge to base rates (e.g. +25% or +50%).
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 6: Enter the New Price or Percentage */}
              <div className="space-y-1">
                <label className="block text-slate-800 font-bold">
                  5. Enter New Price or Percentage *
                </label>
                {seasonalForm.adjustmentType === 'FIXED_PRICE' || seasonalForm.adjustmentType === 'FIXED_AMOUNT' ? (
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 4500"
                      value={seasonalForm.adjustmentValue}
                      onChange={(e) => setSeasonalForm({ ...seasonalForm, adjustmentValue: e.target.value })}
                      className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                    />
                    <span className="absolute right-3.5 top-3 text-[11px] text-slate-400 font-normal">
                      Flat tariff / night
                    </span>
                  </div>
                ) : (
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-purple-600 font-black text-sm">+</span>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      required
                      placeholder="e.g. 25"
                      value={seasonalForm.adjustmentValue}
                      onChange={(e) => setSeasonalForm({ ...seasonalForm, adjustmentValue: e.target.value })}
                      className="w-full pl-8 pr-8 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                    />
                    <span className="absolute right-3.5 top-2.5 text-slate-400 font-bold text-sm">%</span>
                  </div>
                )}
              </div>

              {/* Step 7: Live Rate Preview */}
              {seasonalForm.adjustmentValue && Number(seasonalForm.adjustmentValue) > 0 && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-950 text-white space-y-2">
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                    <span className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Live Seasonal Rate Simulation</span>
                    </span>
                    <span className="text-[10px] text-slate-300 font-normal">
                      Effective during selected dates
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {roomTypes
                      .filter((rt) => {
                        const sel = seasonalForm.selectedRoomTypeIds || ['ALL'];
                        return sel.includes('ALL') || sel.includes(rt.id);
                      })
                      .map((rt) => {
                        const base = Number(rt.baseRate || 2500);
                        const isFixed = seasonalForm.adjustmentType === 'FIXED_PRICE' || seasonalForm.adjustmentType === 'FIXED_AMOUNT';
                        const newRate = isFixed
                          ? Number(seasonalForm.adjustmentValue)
                          : Math.round(base * (1 + Number(seasonalForm.adjustmentValue) / 100));
                        const diff = newRate - base;

                        return (
                          <div
                            key={rt.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-white/10 text-xs"
                          >
                            <span className="font-bold text-slate-100">{rt.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400 font-mono line-through text-[11px]">
                                ₹{base.toLocaleString('en-IN')}
                              </span>
                              <span className="text-slate-400 font-bold">→</span>
                              <span className="font-mono font-black text-emerald-400 text-sm">
                                ₹{newRate.toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] text-amber-300 font-bold">
                                ({diff >= 0 ? `+₹${diff}` : `-₹${Math.abs(diff)}`})
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Step 8: Actions */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddSeasonalModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSeasonal}
                  className="px-6 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black shadow-md transition-all active:scale-95 flex items-center gap-2 disabled:opacity-60"
                >
                  {isSavingSeasonal ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving & Activating...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Save and Activate Seasonal Pricing Rule</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ── MODAL: CREATE DISCOUNT & PACKAGES (11 STEPS) ── */}
      {showAddPromoModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-slate-200 my-8 space-y-5 max-h-[90vh] overflow-y-auto font-sans">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Discount & Promotion Wizard
                  </span>
                  <span className="text-xs text-slate-400 font-medium">• 11-Step Rule Setup</span>
                </div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                  <Tag className="w-5 h-5 text-[#007F5F]" />
                  <span>Create Discount & Promotional Rule</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set up offer details, discount type, eligible room categories, validity dates, and booking limits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPromoModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePromo} className="space-y-5 text-xs font-semibold">
              {/* Step 3: Offer Name */}
              <div>
                <label className="block text-slate-800 font-black mb-1.5">
                  1. Offer / Promotion Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Year Special, Festive Early Bird, Weekend Saver"
                  value={promoForm.name}
                  onChange={(e) => setPromoForm({ ...promoForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#007F5F] focus:border-[#007F5F]"
                />
                <span className="text-[11px] text-slate-400 font-normal mt-1 block">
                  A recognizable title shown in marketing, front-desk checkout, and invoices.
                </span>
              </div>

              {/* Step 4 & 5: Discount Type and Discount Amount */}
              <div className="space-y-2">
                <label className="block text-slate-800 font-black">
                  2. Select Discount Type & Amount <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Percentage Discount Card */}
                  <button
                    type="button"
                    onClick={() => setPromoForm({ ...promoForm, discountType: 'PERCENT', discountValue: promoForm.discountType === 'PERCENT' ? promoForm.discountValue : 10 })}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      promoForm.discountType === 'PERCENT'
                        ? 'border-[#007F5F] bg-emerald-50/50 ring-2 ring-[#007F5F]'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#00382B] flex items-center justify-center font-bold">
                          <Percent className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-slate-900 text-xs">Percentage Discount</span>
                      </div>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${promoForm.discountType === 'PERCENT' ? 'border-[#007F5F] bg-[#007F5F]' : 'border-slate-300'}`}>
                        {promoForm.discountType === 'PERCENT' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal mt-2 leading-tight">
                      Deducts a percentage (e.g. 10% OFF) from each night's room rate.
                    </p>
                  </button>

                  {/* Fixed Discount Card */}
                  <button
                    type="button"
                    onClick={() => setPromoForm({ ...promoForm, discountType: 'FIXED', discountValue: promoForm.discountType === 'FIXED' ? promoForm.discountValue : 500 })}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      promoForm.discountType === 'FIXED'
                        ? 'border-[#007F5F] bg-emerald-50/50 ring-2 ring-[#007F5F]'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
                          <DollarSign className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-slate-900 text-xs">Fixed Discount</span>
                      </div>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${promoForm.discountType === 'FIXED' ? 'border-[#007F5F] bg-[#007F5F]' : 'border-slate-300'}`}>
                        {promoForm.discountType === 'FIXED' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal mt-2 leading-tight">
                      Deducts a flat rupee amount (e.g. ₹500 FLAT OFF) from the total booking.
                    </p>
                  </button>
                </div>

                {/* Amount Input */}
                <div className="mt-2">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-bold">
                      {promoForm.discountType === 'PERCENT' ? '%' : '₹'}
                    </div>
                    <input
                      type="number"
                      required
                      min="1"
                      max={promoForm.discountType === 'PERCENT' ? '100' : '100000'}
                      placeholder={promoForm.discountType === 'PERCENT' ? 'Enter percentage (e.g. 10)' : 'Enter flat amount (e.g. 500)'}
                      value={promoForm.discountValue}
                      onChange={(e) => setPromoForm({ ...promoForm, discountValue: e.target.value })}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                    />
                  </div>

                  {/* Preset Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[11px] text-slate-400 font-semibold mr-1">Quick Select:</span>
                    {promoForm.discountType === 'PERCENT' ? (
                      [5, 10, 15, 20, 25, 30].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setPromoForm({ ...promoForm, discountValue: pct })}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            Number(promoForm.discountValue) === pct
                              ? 'bg-[#007F5F] text-white border-[#007F5F]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {pct}% OFF
                        </button>
                      ))
                    ) : (
                      [200, 300, 500, 750, 1000, 1500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setPromoForm({ ...promoForm, discountValue: amt })}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            Number(promoForm.discountValue) === amt
                              ? 'bg-[#007F5F] text-white border-[#007F5F]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          ₹{amt} OFF
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Step 6: Choose eligible room categories */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-800 font-black">
                    3. Choose Eligible Room Categories <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-bold text-[#007F5F]">
                    {promoForm.selectedRoomTypeIds?.includes('ALL') || promoForm.selectedRoomTypeIds?.length === 0
                      ? '✓ Applies to All Categories'
                      : `✓ ${promoForm.selectedRoomTypeIds?.length} Categories Selected`}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {/* All Categories Pill */}
                    <button
                      type="button"
                      onClick={() => handleTogglePromoCategory('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                        promoForm.selectedRoomTypeIds?.includes('ALL') || promoForm.selectedRoomTypeIds?.length === 0
                          ? 'bg-[#007F5F] text-white border-[#007F5F] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>All Room Categories</span>
                    </button>

                    {/* Category Specific Pills */}
                    {roomTypes.map((rt) => {
                      const isSelected = promoForm.selectedRoomTypeIds?.includes(rt.id);
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => handleTogglePromoCategory(rt.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-[#007F5F] text-white border-[#007F5F] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <span>{rt.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Step 7 & 8: Minimum Booking Conditions & Coupon Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Minimum Nights */}
                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    4. Min Stay Nights
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={promoForm.minNights}
                    onChange={(e) => setPromoForm({ ...promoForm, minNights: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">e.g. 2 nights min</span>
                </div>

                {/* Minimum Booking Amount */}
                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    5. Min Bill Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional (e.g. 2000)"
                    value={promoForm.minBookingAmount}
                    onChange={(e) => setPromoForm({ ...promoForm, minBookingAmount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Min stay subtotal</span>
                </div>

                {/* Coupon Code (Optional) */}
                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    6. Coupon Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. NEWYEAR10, SAVE10"
                    value={promoForm.code}
                    onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 uppercase font-mono font-black text-xs text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Leave blank for auto-apply</span>
                </div>
              </div>

              {/* Step 9 & 10: Validity Dates & Usage Limits */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    7. Valid From Date
                  </label>
                  <input
                    type="date"
                    value={promoForm.validFrom}
                    onChange={(e) => setPromoForm({ ...promoForm, validFrom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    8. Valid To Date
                  </label>
                  <input
                    type="date"
                    value={promoForm.validTo}
                    onChange={(e) => setPromoForm({ ...promoForm, validTo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                  {promoDurationDays > 0 && (
                    <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
                      ✓ Active for {promoDurationDays} days
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-slate-800 font-black mb-1">
                    9. Usage Limits
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Optional (e.g. 100 uses)"
                    value={promoForm.usageLimit}
                    onChange={(e) => setPromoForm({ ...promoForm, usageLimit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#007F5F]"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Max redemptions</span>
                </div>
              </div>

              {/* 💡 LIVE INTERACTIVE CALCULATION EXAMPLE (Matching User Specification) */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 border border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-emerald-400" />
                    <span className="font-black text-xs text-white">Live Booking Calculation Example</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                    A guest books a Standard Room for 2 nights
                  </span>
                </div>

                {/* Calculation breakdown */}
                {(() => {
                  const nights = Number(promoForm.minNights || 2);
                  const roomPrice = 1500;
                  const totalRoomPrice = roomPrice * nights;
                  let discountDeduction = 0;
                  if (promoForm.discountType === 'PERCENT') {
                    discountDeduction = Math.round((totalRoomPrice * Number(promoForm.discountValue || 0)) / 100);
                  } else {
                    discountDeduction = Math.min(totalRoomPrice, Number(promoForm.discountValue || 0));
                  }
                  const finalPayable = Math.max(0, totalRoomPrice - discountDeduction);

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                      <div className="p-2.5 rounded-xl bg-slate-800/80">
                        <span className="text-slate-400 block text-[10px]">Room Price / Night</span>
                        <span className="text-white font-extrabold">₹{roomPrice.toLocaleString('en-IN')}/night</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-800/80">
                        <span className="text-slate-400 block text-[10px]">Nights Stayed</span>
                        <span className="text-white font-extrabold">{nights} Night(s)</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-800/80">
                        <span className="text-slate-400 block text-[10px]">Total Room Price</span>
                        <span className="text-white font-extrabold">₹{totalRoomPrice.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40">
                        <span className="text-emerald-300 block text-[10px]">
                          Discount ({promoForm.discountType === 'PERCENT' ? `${promoForm.discountValue}%` : 'Flat'})
                        </span>
                        <span className="text-amber-400 font-extrabold">-₹{discountDeduction.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="col-span-2 sm:col-span-4 p-2.5 rounded-xl bg-emerald-900/60 border border-emerald-600/50 flex items-center justify-between">
                        <span className="font-black text-emerald-200">Final Guest Payable:</span>
                        <span className="text-base font-black text-emerald-300">
                          ₹{finalPayable.toLocaleString('en-IN')}
                          <span className="text-xs font-normal text-emerald-200 ml-1.5">(Guest saves ₹{discountDeduction}!)</span>
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Step 11: Activate the discount */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Power className="w-4 h-4 text-[#007F5F]" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-900 block">
                      10. Activate Discount Immediately
                    </span>
                    <span className="text-[11px] text-slate-500">
                      If enabled, this rule becomes active and ready for bookings right away.
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoForm.isActive}
                    onChange={(e) => setPromoForm({ ...promoForm, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#007F5F]"></div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPromoModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPromo}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-black shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSavingPromo ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving Discount...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save and Activate Discount Rule</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD STAY PACKAGE ── */}
      {showAddPackageModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Publish Stay Package</h3>
              <button onClick={() => setShowAddPackageModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePackage} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Package Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekend Romantic Getaway, Business Executive Package"
                  value={packageForm.name}
                  onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Package Description</label>
                <textarea
                  rows="2"
                  placeholder="Includes deluxe room, breakfast for two, high speed internet, and late checkout..."
                  value={packageForm.description}
                  onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Package Price (₹) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 5999"
                    value={packageForm.packagePrice}
                    onChange={(e) => setPackageForm({ ...packageForm, packagePrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Min Stay Nights</label>
                  <input
                    type="number"
                    min="1"
                    value={packageForm.minStayNights}
                    onChange={(e) => setPackageForm({ ...packageForm, minStayNights: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Included Services (comma separated)</label>
                <input
                  type="text"
                  placeholder="Breakfast Buffet, Spa Access, Airport Transfer"
                  value={packageForm.includedServices}
                  onChange={(e) => setPackageForm({ ...packageForm, includedServices: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPackageModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-bold"
                >
                  Publish Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ROOM CATEGORY PRICING & OPTIONAL CHARGES STUDIO (Subsection 3.1) ── */}
      {showCategoryPricingModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-auto max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Pricing & Add-on Studio
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                  <DollarSign className="w-5 h-5 text-[#007F5F]" />
                  <span>Configure Room Category Pricing & Optional Charges</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set base room rates and optional customer charges (AC, Smart TV, Wi-Fi, Breakfast). Guests can avoid optional charges to save money.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoryPricingModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Select Room Category */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-emerald-600" />
                  <span>Step 1: Select Room Category to Configure:</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowInlineCreateCategory(true)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Category</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {roomTypes.map((rt) => {
                  const isSelected = pricingForm.roomTypeId === rt.id;
                  return (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => handleSelectPricingCategory(rt.id)}
                      className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#007F5F] bg-emerald-50/70 shadow-sm ring-2 ring-[#007F5F]/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-extrabold text-xs text-slate-900 leading-snug line-clamp-1">{rt.name}</span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-[#007F5F] text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-baseline justify-between text-[11px]">
                        <span className="text-slate-500">{rt.bedType ? rt.bedType.split(' ')[0] : 'Room'}</span>
                        <span className="font-mono font-bold text-emerald-700">₹{rt.baseRate || 2500}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Currently Editing Banner */}
            <div className="p-3 rounded-2xl bg-slate-900 text-white flex items-center justify-between text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                  ACTIVE SELECTION
                </span>
                <span>Configuring Pricing For: <strong className="text-emerald-400 font-black">{pricingForm.name}</strong></span>
              </div>
              <span className="text-slate-400 text-[11px]">Category ID: {pricingForm.roomTypeId?.slice(0, 12)}...</span>
            </div>

            {/* Form Fields Container */}
            <form onSubmit={handleSaveCategoryPricing} className="space-y-6">
              {/* SECTION A: BASE TARIFF & EXTRA GUEST CHARGES */}
              <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200/90 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Section A: Base Nightly Tariff (Non-AC Basic Room Rate)</span>
                  </h4>
                  <span className="text-[11px] text-slate-500 font-medium">Mandatory Room-Only Tariff</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-bold text-slate-700">
                  <div>
                    <label className="block mb-1 text-slate-800">
                      Base Room Rate / Night (₹) *
                      <span className="block text-[10px] text-slate-400 font-normal">Mandatory basic tariff (Non-AC)</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        required
                        value={pricingForm.baseRate}
                        onChange={(e) => setPricingForm({ ...pricingForm, baseRate: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 text-slate-800">
                      Weekend Night Surcharge (₹)
                      <span className="block text-[10px] text-slate-400 font-normal">Fri & Sat nightly tariff</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={pricingForm.weekendRate}
                        onChange={(e) => setPricingForm({ ...pricingForm, weekendRate: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 text-slate-800">
                      Extra Adult Charge (₹ / night)
                      <span className="block text-[10px] text-slate-400 font-normal">Beyond base occupancy</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={pricingForm.extraAdultCharge}
                        onChange={(e) => setPricingForm({ ...pricingForm, extraAdultCharge: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 text-slate-800">
                      Extra Child Charge (₹ / night)
                      <span className="block text-[10px] text-slate-400 font-normal">Age 5-12 years</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={pricingForm.extraChildCharge}
                        onChange={(e) => setPricingForm({ ...pricingForm, extraChildCharge: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 text-slate-800">
                      Rollaway Bed / Extra Mattress (₹)
                      <span className="block text-[10px] text-slate-400 font-normal">Per night additional bed</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={pricingForm.extraBedCharge}
                        onChange={(e) => setPricingForm({ ...pricingForm, extraBedCharge: e.target.value })}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION B: OPTIONAL CUSTOMER CHARGES (AC, TV, WI-FI, MEALS) */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200 gap-1">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Section B: Optional Customer Charges (AC, TV, Wi-Fi, Breakfast)</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Customers can opt in or opt out of these charges to customize their stay and save money.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 self-start sm:self-auto">
                    Guest Opt-out Supported
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* AC CHARGES */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    pricingForm.optionalCharges?.ac?.enabled
                      ? 'border-sky-300 bg-sky-50/40 ring-1 ring-sky-200'
                      : 'border-slate-200 bg-slate-50/50 opacity-70'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pricingForm.optionalCharges?.ac?.enabled !== false}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                ac: { ...pricingForm.optionalCharges.ac, enabled: e.target.checked },
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                        />
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Snowflake className="w-4 h-4 text-sky-600" />
                          <span>Air Conditioning (AC) Option</span>
                        </span>
                      </label>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                        {pricingForm.optionalCharges?.ac?.enabled ? 'Active Option' : 'Disabled'}
                      </span>
                    </div>

                    <div className="space-y-2 mt-3">
                      <div>
                        <span className="text-[11px] font-bold text-slate-600 block mb-1">
                          AC Charge / Day (₹)
                        </span>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">₹</span>
                          <input
                            type="number"
                            min="0"
                            disabled={!pricingForm.optionalCharges?.ac?.enabled}
                            value={pricingForm.optionalCharges?.ac?.charge ?? 350}
                            onChange={(e) =>
                              setPricingForm({
                                ...pricingForm,
                                optionalCharges: {
                                  ...pricingForm.optionalCharges,
                                  ac: { ...pricingForm.optionalCharges.ac, charge: Number(e.target.value) },
                                },
                              })
                            }
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-sky-500 disabled:bg-slate-100"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-sky-800 bg-sky-100/70 p-2 rounded-xl flex items-center gap-1.5 leading-snug">
                        <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>Guests choosing <strong>Non-AC</strong> avoid this ₹{pricingForm.optionalCharges?.ac?.charge || 350} fee and pay only the base room rate.</span>
                      </p>
                    </div>
                  </div>

                  {/* TV CHARGES */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    pricingForm.optionalCharges?.tv?.enabled
                      ? 'border-purple-300 bg-purple-50/40 ring-1 ring-purple-200'
                      : 'border-slate-200 bg-slate-50/50 opacity-70'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pricingForm.optionalCharges?.tv?.enabled !== false}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                tv: { ...pricingForm.optionalCharges.tv, enabled: e.target.checked },
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Tv className="w-4 h-4 text-purple-600" />
                          <span>Smart / Cable TV Option</span>
                        </span>
                      </label>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                        {pricingForm.optionalCharges?.tv?.enabled ? 'Active Option' : 'Disabled'}
                      </span>
                    </div>

                    <div className="space-y-2 mt-3">
                      <div>
                        <span className="text-[11px] font-bold text-slate-600 block mb-1">
                          TV Charge / Day (₹)
                        </span>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">₹</span>
                          <input
                            type="number"
                            min="0"
                            disabled={!pricingForm.optionalCharges?.tv?.enabled}
                            value={pricingForm.optionalCharges?.tv?.charge ?? 150}
                            onChange={(e) =>
                              setPricingForm({
                                ...pricingForm,
                                optionalCharges: {
                                  ...pricingForm.optionalCharges,
                                  tv: { ...pricingForm.optionalCharges.tv, charge: Number(e.target.value) },
                                },
                              })
                            }
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-purple-500 disabled:bg-slate-100"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-purple-900 bg-purple-100/70 p-2 rounded-xl flex items-center gap-1.5 leading-snug">
                        <Info className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>Guests who don't watch TV can opt out to avoid this ₹{pricingForm.optionalCharges?.tv?.charge || 150} charge.</span>
                      </p>
                    </div>
                  </div>

                  {/* WI-FI CHARGES */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    pricingForm.optionalCharges?.wifi?.enabled
                      ? 'border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(pricingForm.optionalCharges?.wifi?.enabled)}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                wifi: { ...pricingForm.optionalCharges.wifi, enabled: e.target.checked },
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Wifi className="w-4 h-4 text-emerald-600" />
                          <span>High-Speed Wi-Fi Add-on</span>
                        </span>
                      </label>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {pricingForm.optionalCharges?.wifi?.enabled ? 'Chargeable' : 'Complementary / Off'}
                      </span>
                    </div>

                    <div className="mt-3">
                      <span className="text-[11px] font-bold text-slate-600 block mb-1">
                        Wi-Fi Charge / Day (₹)
                      </span>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          disabled={!pricingForm.optionalCharges?.wifi?.enabled}
                          value={pricingForm.optionalCharges?.wifi?.charge ?? 100}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                wifi: { ...pricingForm.optionalCharges.wifi, charge: Number(e.target.value) },
                              },
                            })
                          }
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>

                  {/* BREAKFAST CHARGES */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    pricingForm.optionalCharges?.breakfast?.enabled
                      ? 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-200'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(pricingForm.optionalCharges?.breakfast?.enabled)}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                breakfast: { ...pricingForm.optionalCharges.breakfast, enabled: e.target.checked },
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                        />
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Coffee className="w-4 h-4 text-amber-600" />
                          <span>Daily Buffet Breakfast</span>
                        </span>
                      </label>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {pricingForm.optionalCharges?.breakfast?.enabled ? 'Chargeable' : 'Room Only'}
                      </span>
                    </div>

                    <div className="mt-3">
                      <span className="text-[11px] font-bold text-slate-600 block mb-1">
                        Breakfast / Person / Day (₹)
                      </span>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          disabled={!pricingForm.optionalCharges?.breakfast?.enabled}
                          value={pricingForm.optionalCharges?.breakfast?.charge ?? 250}
                          onChange={(e) =>
                            setPricingForm({
                              ...pricingForm,
                              optionalCharges: {
                                ...pricingForm.optionalCharges,
                                breakfast: { ...pricingForm.optionalCharges.breakfast, charge: Number(e.target.value) },
                              },
                            })
                          }
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Add-on Charges */}
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800">Custom Optional Services & Facilities:</span>
                    <span className="text-[11px] text-slate-400">e.g. Balcony View, Room Heater, Airport Shuttle</span>
                  </div>

                  {pricingForm.optionalCharges?.custom?.length > 0 && (
                    <div className="space-y-2">
                      {pricingForm.optionalCharges.custom.map((c) => (
                        <div key={c.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                          <span className="font-bold text-slate-800">{c.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-extrabold text-emerald-700">₹{c.charge} / day</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomCharge(c.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Add custom charge name (e.g. Room Heater)"
                      value={customChargeInput.name}
                      onChange={(e) => setCustomChargeInput({ ...customChargeInput, name: e.target.value })}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-medium"
                    />
                    <div className="relative w-32">
                      <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="Price"
                        value={customChargeInput.charge}
                        onChange={(e) => setCustomChargeInput({ ...customChargeInput, charge: e.target.value })}
                        className="w-full pl-6 pr-2 py-1.5 rounded-xl border border-slate-300 text-xs font-mono font-bold"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomCharge}
                      className="px-3 py-1.5 rounded-xl bg-[#007F5F] text-white text-xs font-bold hover:bg-[#004D39] shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              {/* SECTION C: LIVE DYNAMIC CUSTOMER BILLING CALCULATOR */}
              {(() => {
                const base = Number(pricingForm.baseRate) || 0;
                const ac = pricingForm.optionalCharges?.ac?.enabled !== false ? (Number(pricingForm.optionalCharges?.ac?.charge) || 0) : 0;
                const tv = pricingForm.optionalCharges?.tv?.enabled !== false ? (Number(pricingForm.optionalCharges?.tv?.charge) || 0) : 0;
                const wifi = pricingForm.optionalCharges?.wifi?.enabled ? (Number(pricingForm.optionalCharges?.wifi?.charge) || 0) : 0;
                const bf = pricingForm.optionalCharges?.breakfast?.enabled ? (Number(pricingForm.optionalCharges?.breakfast?.charge) || 0) : 0;
                const customSum = (pricingForm.optionalCharges?.custom || []).reduce((s, c) => s + (Number(c.charge) || 0), 0);

                const rateRoomOnly = base;
                const rateWithAc = base + ac;
                const rateWithAcTv = base + ac + tv;
                const rateFullPackage = base + ac + tv + wifi + bf + customSum;

                return (
                  <div className="bg-gradient-to-br from-slate-900 to-emerald-950 p-5 rounded-2xl text-white space-y-3.5 shadow-md">
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                          <Receipt className="w-4 h-4" />
                          <span>Live Customer Billing Simulation (How Guests Will See Pricing)</span>
                        </h4>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Guests select exactly what they want during booking. Avoiding AC or TV gives direct savings:
                        </p>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                        Dynamic Engine
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      {/* Scenario 1: Non-AC Basic Saver */}
                      <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-emerald-300 block">
                            🟢 Non-AC / Room Only
                          </span>
                          <span className="text-[10px] text-slate-300 mt-0.5 block">Avoids AC & TV</span>
                        </div>
                        <div className="mt-2">
                          <span className="text-lg font-black text-white">₹{rateRoomOnly.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-emerald-400 block font-bold">Max Savings Option</span>
                        </div>
                      </div>

                      {/* Scenario 2: With AC */}
                      <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-sky-300 block">
                            🔵 Base + AC
                          </span>
                          <span className="text-[10px] text-slate-300 mt-0.5 block">Includes AC (+₹{ac})</span>
                        </div>
                        <div className="mt-2">
                          <span className="text-lg font-black text-white">₹{rateWithAc.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-slate-400 block">Cooling comfort</span>
                        </div>
                      </div>

                      {/* Scenario 3: With AC & TV */}
                      <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-purple-300 block">
                            🟣 Base + AC + TV
                          </span>
                          <span className="text-[10px] text-slate-300 mt-0.5 block">AC & Smart TV</span>
                        </div>
                        <div className="mt-2">
                          <span className="text-lg font-black text-white">₹{rateWithAcTv.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-slate-400 block">Popular standard</span>
                        </div>
                      </div>

                      {/* Scenario 4: Full Package */}
                      <div className="p-3 rounded-xl bg-amber-400/20 border border-amber-400/40 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-300 block">
                            🟡 Full Comfort
                          </span>
                          <span className="text-[10px] text-amber-200 mt-0.5 block">All services included</span>
                        </div>
                        <div className="mt-2">
                          <span className="text-lg font-black text-white">₹{rateFullPackage.toLocaleString('en-IN')}</span>
                          <span className="text-[10px] text-amber-300 block font-bold">All-Inclusive</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCategoryPricingModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPricing}
                  className="px-6 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-black shadow-md transition-all active:scale-95 flex items-center gap-2 disabled:opacity-60"
                >
                  {isSavingPricing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving to Database...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Save Pricing & Charges to Database</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: INLINE CREATE ROOM CATEGORY (NO REDIRECT) ── */}
      {showInlineCreateCategory && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Create Room Category</h3>
                <span className="text-xs text-slate-500">Adds category right here without navigating away</span>
              </div>
              <button
                type="button"
                onClick={() => setShowInlineCreateCategory(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInlineCreateCategory} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Standard Room, Deluxe Room, Suite"
                  value={inlineCategoryForm.name}
                  onChange={(e) => setInlineCategoryForm({ ...inlineCategoryForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 text-sm focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Bed Type</label>
                  <select
                    value={inlineCategoryForm.bedType}
                    onChange={(e) => setInlineCategoryForm({ ...inlineCategoryForm, bedType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="Queen Double Bed">Queen Double Bed</option>
                    <option value="King Double Bed">King Double Bed</option>
                    <option value="Twin Single Beds">Twin Single Beds</option>
                    <option value="Suite Master Bed">Suite Master Bed</option>
                    <option value="Family Quad Bed">Family Quad Bed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Max Guests</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={inlineCategoryForm.maxOccupancy}
                    onChange={(e) => setInlineCategoryForm({ ...inlineCategoryForm, maxOccupancy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  rows="2"
                  placeholder="Essential room amenities and features..."
                  value={inlineCategoryForm.description}
                  onChange={(e) => setInlineCategoryForm({ ...inlineCategoryForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInlineCreateCategory(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCategory}
                  className="px-5 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-bold transition-all disabled:opacity-60"
                >
                  {isCreatingCategory ? 'Creating...' : 'Save & Set Pricing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: UNDERLYING REVENUE TRANSACTIONS DRILLDOWN (STEP 8) ── */}
      {showTransactionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 shadow-2xl border border-slate-200 my-8 space-y-4 max-h-[90vh] overflow-y-auto font-sans">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Live Extranet Database Ledger
                  </span>
                  <span className="text-xs text-slate-400 font-medium">• Step 8 Drilldown</span>
                </div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2 mt-1">
                  <Receipt className="w-5 h-5 text-[#007F5F]" />
                  <span>{activeDrilldownTitle}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Audited room accommodation, dining services, and folio settlements coming directly from the database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTransactionModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs font-semibold">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search guest name, booking ID, room number, or phone..."
                  value={transactionSearchQuery}
                  onChange={(e) => setTransactionSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 bg-white focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              {/* Payment Mode Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {['ALL', 'UPI', 'CASH', 'CARD'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTransactionModalFilter(mode)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      transactionModalFilter === mode
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {mode === 'ALL' ? 'All Modes' : mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Metrics Tally Bar */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
              <span className="font-bold text-[#00382B]">
                Showing {dashboardFilteredTransactions.length} Settled Transactions
              </span>
              <span className="font-black text-emerald-800 font-mono text-sm">
                Total: ₹
                {dashboardFilteredTransactions
                  .reduce((s, tx) => s + Number(tx.amount || 0), 0)
                  .toLocaleString('en-IN')}
              </span>
            </div>

            {/* Full Transaction Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3">Date & Time</th>
                      <th className="py-2.5 px-3">Booking ID</th>
                      <th className="py-2.5 px-3">Guest Details</th>
                      <th className="py-2.5 px-3">Room & Type</th>
                      <th className="py-2.5 px-3">Channel Source</th>
                      <th className="py-2.5 px-3 text-center">Payment Mode</th>
                      <th className="py-2.5 px-3 text-right">Settled Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {dashboardFilteredTransactions.length > 0 ? (
                      dashboardFilteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {tx.date} <span className="text-slate-400 block text-[10px]">{tx.time}</span>
                          </td>
                          <td className="py-3 px-3 font-mono font-black text-slate-900 whitespace-nowrap">
                            {tx.bookingNumber}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-extrabold text-slate-900 block">{tx.guestName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{tx.guestPhone}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-800 block">{tx.roomCategory}</span>
                            <span className="text-[10px] text-slate-400">Room {tx.roomNumber}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                              {tx.channel || 'DIRECT'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono ${
                              tx.method === 'UPI' ? 'bg-emerald-100 text-emerald-800' :
                              tx.method === 'CARD' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {tx.method}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-black text-emerald-800 font-mono text-xs whitespace-nowrap">
                            ₹{Number(tx.amount).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                          No transactions found matching your filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-2 flex justify-between items-center border-t border-slate-100">
              <span className="text-[11px] text-slate-400">
                🔒 Figures automatically synchronized with hotel folios and accounting ledgers.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-all flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Ledger</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTransactionModal(false)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}