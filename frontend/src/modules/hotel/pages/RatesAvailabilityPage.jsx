import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Calendar as CalendarIcon,
  Layers,
  ChevronLeft,
  ChevronRight,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ReceiptIndianRupee,
  Lock,
  Unlock,
  Sparkles,
  TrendingUp,
  X,
  Check,
  Percent,
  Plus,
  ArrowRight,
  RefreshCw,
  Eye,
  Info,
  Table,
  LayoutGrid
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

// Fallback default advance rate rules if none created yet
const DEFAULT_ADVANCE_RULES = [
  {
    id: 'rule-adv-1',
    name: 'Upcoming Weekend Surge Rate',
    startDate: '2026-11-06',
    endDate: '2026-11-08',
    status: 'ACTIVE',
    categories: ['Deluxe Suite Room', 'Executive King Room'],
    days: ['Fri', 'Sat', 'Sun'],
    adjustType: 'PERCENT',
    adjustValue: 20,
    minStay: 2,
    stopSell: false,
    reason: 'High weekend leisure demand & wedding season surge',
    ratesPreview: [
      { category: 'Deluxe Suite Room', baseRate: 4899, advanceRate: 5879, minStay: 2, stopSell: false },
      { category: 'Executive King Room', baseRate: 3499, advanceRate: 4199, minStay: 2, stopSell: false }
    ]
  },
  {
    id: 'rule-adv-2',
    name: 'Mid-November Festival Advance Tariff',
    startDate: '2026-11-12',
    endDate: '2026-11-18',
    status: 'ACTIVE',
    categories: ['Deluxe Suite Room', 'Executive King Room', 'Standard Room'],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    adjustType: 'FIXED',
    adjustValue: 5499,
    minStay: 3,
    stopSell: false,
    reason: 'Diwali & festive holiday advance booking package',
    ratesPreview: [
      { category: 'Deluxe Suite Room', baseRate: 4899, advanceRate: 5499, minStay: 3, stopSell: false },
      { category: 'Executive King Room', baseRate: 3499, advanceRate: 5499, minStay: 3, stopSell: false },
      { category: 'Standard Room', baseRate: 2499, advanceRate: 4499, minStay: 3, stopSell: false }
    ]
  },
  {
    id: 'rule-adv-3',
    name: 'Late November Maintenance Stop-Sell',
    startDate: '2026-11-24',
    endDate: '2026-11-26',
    status: 'ACTIVE',
    categories: ['Executive King Room'],
    days: ['Tue', 'Wed', 'Thu'],
    adjustType: 'PERCENT',
    adjustValue: 0,
    minStay: 1,
    stopSell: true,
    reason: 'HVAC duct overhaul & preventative room deep clean',
    ratesPreview: [
      { category: 'Executive King Room', baseRate: 3499, advanceRate: 3499, minStay: 1, stopSell: true }
    ]
  }
];

export default function RatesAvailabilityMatrixPage() {
  const navigate = useNavigate();

  // Selected Month & Year (Default to November 2026 or Current Month)
  const [currentDate, setCurrentDate] = useState(() => {
    return new Date(2026, 10, 1); // 10 is November (0-indexed)
  });

  // View Mode: 'GRID' (Monthly visual calendar) or 'TABLE' (30-day matrix)
  const [viewMode, setViewMode] = useState('GRID');

  // Selected Category Filter ('ALL' or category name)
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');

  // Modal State for clicking any date
  const [selectedDateModal, setSelectedDateModal] = useState(null); // ISO date string '2026-11-06'
  const [dateModalValues, setDateModalValues] = useState([]); // Array of category pricing for this date
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  // Property & Room Types
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [roomTypes, setRoomTypes] = useState([
    { id: 'rt-1', name: 'Deluxe Suite Room', code: 'DELU', basePrice: 4899, totalRooms: 4 },
    { id: 'rt-2', name: 'Executive King Room', code: 'EXEC', basePrice: 3499, totalRooms: 10 },
    { id: 'rt-3', name: 'Standard Room', code: 'STAN', basePrice: 2499, totalRooms: 15 }
  ]);

  // Advance / Bulk Rate Rules loaded from localStorage (synced with AdvanceBulkRatesPage)
  const [advanceRules, setAdvanceRules] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_hotel_advance_rate_rules');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ADVANCE_RULES;
  });

  // Manual Date-Specific Overrides (Date -> Category -> { rate, available, minStay, stopSell })
  const [dateOverrides, setDateOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_hotel_date_overrides');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return {};
  });

  // Persist date overrides
  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_date_overrides', JSON.stringify(dateOverrides));
    } catch {
      // ignore
    }
  }, [dateOverrides]);

  // Load API properties & room types
  useEffect(() => {
    async function initData() {
      setLoading(true);
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        setProperties(list);
        if (list.length > 0) {
          const propId = list[0].id;
          setSelectedPropertyId(propId);
          const detailed = await hotelApi.getProperty(propId);
          if (detailed?.roomTypes && detailed.roomTypes.length > 0) {
            setRoomTypes(detailed.roomTypes.map(rt => ({
              id: rt.id,
              name: rt.name,
              code: rt.name.slice(0, 4).toUpperCase(),
              basePrice: Number(rt.basePrice) || (rt.name.includes('Suite') ? 4899 : 3499),
              totalRooms: rt.rooms?.length || rt.totalRooms || 10
            })));
          }
        }
      } catch (err) {
        console.warn('API sync fallback for rate calendar:', err);
      } finally {
        setLoading(false);
      }
    }
    initData();
  }, []);

  // Sync advance rules whenever user comes to this tab
  useEffect(() => {
    const refreshRules = () => {
      try {
        const saved = localStorage.getItem('klyro_hotel_advance_rate_rules');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) setAdvanceRules(parsed);
        }
      } catch {
        // ignore
      }
    };
    refreshRules();
    window.addEventListener('storage', refreshRules);
    return () => window.removeEventListener('storage', refreshRules);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Month navigation helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-11
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const setMonthToToday = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  // Generate all days in the selected month
  const monthDays = useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const d = new Date(year, month, dayNum);
      const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayIndex = d.getDay(); // 0 is Sun, 6 is Sat
      const isWeekend = dayIndex === 0 || dayIndex === 6 || dayIndex === 5; // Fri, Sat, Sun

      // Find applicable advance rate rules for this date
      const targetTime = d.getTime();
      const activeAdvanceRules = advanceRules.filter(r => {
        if (r.status === 'PAUSED') return false;
        const s = new Date(r.startDate).getTime();
        const e = new Date(r.endDate).getTime();
        const inRange = targetTime >= s && targetTime <= e;
        const inDay = r.days.includes(dayOfWeek);
        return inRange && inDay;
      });

      // Compute pricing and availability for each room category on this date
      const categoriesData = roomTypes.map(rt => {
        const catName = rt.name;
        const baseRate = Number(rt.basePrice);
        const totalRooms = rt.totalRooms || 10;

        // Check if an advance rule covers this category
        const appliedAdvRule = activeAdvanceRules.find(r => r.categories.includes(catName));

        let effectiveRate = baseRate;
        let minStay = 1;
        let stopSell = false;
        let ruleTag = null;
        let isAdvanceApplied = false;

        if (appliedAdvRule) {
          isAdvanceApplied = true;
          minStay = appliedAdvRule.minStay || 1;
          stopSell = Boolean(appliedAdvRule.stopSell);
          if (appliedAdvRule.adjustType === 'PERCENT') {
            effectiveRate = Math.round(baseRate * (1 + appliedAdvRule.adjustValue / 100));
            ruleTag = `${appliedAdvRule.adjustValue >= 0 ? '+' : ''}${appliedAdvRule.adjustValue}%`;
          } else {
            effectiveRate = Number(appliedAdvRule.adjustValue);
            ruleTag = `₹${appliedAdvRule.adjustValue}`;
          }
        }

        // Layer any manual date override saved for this specific date & category
        const manualOverride = dateOverrides[isoDate]?.[catName];
        if (manualOverride) {
          if (manualOverride.rate !== undefined) effectiveRate = Number(manualOverride.rate);
          if (manualOverride.minStay !== undefined) minStay = Number(manualOverride.minStay);
          if (manualOverride.stopSell !== undefined) stopSell = Boolean(manualOverride.stopSell);
        }

        const availableUnits = manualOverride?.available !== undefined
          ? Number(manualOverride.available)
          : (stopSell ? 0 : totalRooms);

        return {
          categoryId: rt.id,
          categoryName: catName,
          code: rt.code,
          baseRate,
          effectiveRate,
          availableUnits,
          totalRooms,
          minStay,
          stopSell,
          isAdvanceApplied,
          appliedAdvRuleName: appliedAdvRule?.name || null,
          ruleTag: manualOverride ? 'Custom' : ruleTag
        };
      });

      // Filtered categories based on selected category filter
      const visibleCategories = selectedCategoryFilter === 'ALL'
        ? categoriesData
        : categoriesData.filter(c => c.categoryName === selectedCategoryFilter);

      // Aggregate day metrics
      const lowestRate = visibleCategories.length > 0
        ? Math.min(...visibleCategories.map(c => c.effectiveRate))
        : 0;

      const totalAvailable = visibleCategories.reduce((sum, c) => sum + c.availableUnits, 0);
      const isAnyStopSell = visibleCategories.some(c => c.stopSell);
      const isAllStopSell = visibleCategories.every(c => c.stopSell);
      const hasAdvanceSurge = visibleCategories.some(c => c.isAdvanceApplied);

      // Primary advance badge label for the date cell
      let dayBadge = null;
      if (isAllStopSell) {
        dayBadge = { label: 'Stop-Sell', type: 'STOP_SELL' };
      } else if (hasAdvanceSurge) {
        const topAdv = activeAdvanceRules[0];
        dayBadge = {
          label: topAdv?.adjustType === 'PERCENT' ? `+${topAdv.adjustValue}% Surge` : `₹${topAdv?.adjustValue}`,
          type: 'SURGE',
          title: topAdv?.name
        };
      }

      days.push({
        dayNum,
        isoDate,
        dateObj: d,
        dayOfWeek,
        dayIndex,
        isWeekend,
        lowestRate,
        totalAvailable,
        isAnyStopSell,
        isAllStopSell,
        hasAdvanceSurge,
        dayBadge,
        activeAdvanceRules,
        categoriesData
      });
    }

    return days;
  }, [year, month, advanceRules, dateOverrides, roomTypes, selectedCategoryFilter]);

  // Calendar grid padding (empty boxes for previous month)
  // getDay() gives 0 for Sunday. Convert to Monday=0 .. Sunday=6
  const startDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7;
  const paddingDays = Array.from({ length: startDayOfWeek });

  // Open modal for a clicked date
  const handleDateClick = (dayData) => {
    setSelectedDateModal(dayData.isoDate);
    // Initialize form values from current calculated values for all room types
    setDateModalValues(
      dayData.categoriesData.map(cat => ({
        categoryName: cat.categoryName,
        baseRate: cat.baseRate,
        rate: cat.effectiveRate,
        available: cat.availableUnits,
        totalRooms: cat.totalRooms,
        minStay: cat.minStay,
        stopSell: cat.stopSell,
        isAdvanceApplied: cat.isAdvanceApplied,
        appliedAdvRuleName: cat.appliedAdvRuleName
      }))
    );
  };

  // Save changes from modal
  const handleSaveDateModal = async (e) => {
    e.preventDefault();
    if (!selectedDateModal) return;

    const nextOverrides = { ...dateOverrides };
    if (!nextOverrides[selectedDateModal]) {
      nextOverrides[selectedDateModal] = {};
    }

    dateModalValues.forEach(item => {
      nextOverrides[selectedDateModal][item.categoryName] = {
        rate: Number(item.rate),
        available: Number(item.available),
        minStay: Number(item.minStay),
        stopSell: Boolean(item.stopSell)
      };
    });

    setDateOverrides(nextOverrides);
    showToast(`Rates & Availability updated for ${selectedDateModal}!`);

    // Sync to backend API if property selected
    if (selectedPropertyId) {
      try {
        const selectedRtIds = roomTypes.map(rt => rt.id);
        const avgBasePrice = Math.round(
          dateModalValues.reduce((acc, c) => acc + Number(c.rate), 0) / (dateModalValues.length || 1)
        );

        await hotelApi.bulkUpdateAri(selectedPropertyId, {
          from: selectedDateModal,
          to: selectedDateModal,
          roomTypeIds: selectedRtIds,
          basePrice: avgBasePrice,
          restrictionStopSell: dateModalValues.some(c => c.stopSell)
        });
      } catch (err) {
        console.warn('API sync attempted with local persistence:', err);
      }
    }

    setSelectedDateModal(null);
  };

  // Quick helper to reset a date back to default base rates
  const handleResetDateOverrides = (isoDate) => {
    if (!window.confirm(`Reset custom overrides for ${isoDate} back to default rates?`)) return;
    setDateOverrides(prev => {
      const copy = { ...prev };
      delete copy[isoDate];
      return copy;
    });
    setSelectedDateModal(null);
    showToast(`Rates for ${isoDate} reset to default.`);
  };

  // Selected date modal day info
  const selectedDayInfo = useMemo(() => {
    if (!selectedDateModal) return null;
    return monthDays.find(d => d.isoDate === selectedDateModal);
  }, [selectedDateModal, monthDays]);

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Top Header Banner ── */}
      <HotelNavHeader
        title="Rates & Availability Calendar"
        subtitle="Manage one-month rates, room inventory, advance surge pricing, and stop-sell restrictions by clicking any date."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/hotel/rates/bulk-update"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <Sliders className="h-4 w-4" />
              <span>Advance / Bulk Rates Update</span>
            </Link>
          </div>
        }
      />

      {/* ── Month Selector & Control Toolbar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
        {/* Month Navigator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-2xl bg-slate-100 p-1 border border-slate-200 shadow-inner">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs hover:bg-slate-50 transition-all active:scale-95"
              title="Previous Month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="px-4 py-1.5 text-center min-w-[170px]">
              <span className="text-sm font-black text-slate-900 flex items-center justify-center gap-2">
                <CalendarIcon className="h-4 w-4 text-teal-600" />
                {monthName}
              </span>
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs hover:bg-slate-50 transition-all active:scale-95"
              title="Next Month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={setMonthToToday}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            This Month
          </button>
        </div>

        {/* Category Filter & View Mode Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Category:</span>
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Categories ({roomTypes.length})</option>
              {roomTypes.map(rt => (
                <option key={rt.id} value={rt.name}>{rt.name}</option>
              ))}
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === 'GRID'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-teal-600" />
              <span>Calendar Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === 'TABLE'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="h-3.5 w-3.5 text-teal-600" />
              <span>30-Day Matrix</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Advance Rates Sync Banner ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-teal-900 via-slate-900 to-slate-900 p-4 text-white shadow-sm border border-teal-800/40">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-300 bg-teal-500/30 px-2 py-0.5 rounded">
                Live Advance Rates Synced
              </span>
              <span className="text-xs font-medium text-slate-300">
                {advanceRules.filter(r => r.status === 'ACTIVE').length} Active Advance Price Rules
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Dates with advance rates (like upcoming weekend surges or festival packages) are highlighted below with prices and badges. Click any date to edit.
            </p>
          </div>
        </div>

        <Link
          to="/hotel/rates/bulk-update"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold px-3 py-1.5 text-xs border border-white/20 transition-all shrink-0 self-start sm:self-auto"
        >
          <span>Manage Advance Rules</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* ── VIEW 1: MONTHLY CALENDAR GRID ── */}
      {viewMode === 'GRID' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-3">
          {/* Weekday Header */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-black uppercase tracking-wider text-slate-500 pb-2 border-b border-slate-100">
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div className="text-amber-600">Fri (Wknd)</div>
            <div className="text-amber-600">Sat (Wknd)</div>
            <div className="text-amber-600">Sun (Wknd)</div>
          </div>

          {/* Calendar Grid Days */}
          <div className="grid grid-cols-7 gap-2">
            {/* Empty padding boxes for days before day 1 */}
            {paddingDays.map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[105px] rounded-2xl bg-slate-50/50 border border-transparent" />
            ))}

            {/* Days in Month */}
            {monthDays.map((day) => {
              const isSelected = selectedDateModal === day.isoDate;

              return (
                <div
                  key={day.isoDate}
                  onClick={() => handleDateClick(day)}
                  className={`min-h-[110px] rounded-2xl p-2.5 flex flex-col justify-between cursor-pointer border transition-all duration-200 select-none group relative ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/60 shadow-md ring-2 ring-teal-500/30'
                      : day.isAllStopSell
                      ? 'border-rose-200 bg-rose-50/40 hover:border-rose-400'
                      : day.hasAdvanceSurge
                      ? 'border-teal-200 bg-teal-50/20 hover:border-teal-400 hover:bg-teal-50/40'
                      : 'border-slate-200 bg-white hover:border-teal-400 hover:shadow-xs'
                  }`}
                >
                  {/* Top Bar: Date Number & Badges */}
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-black ${
                        day.isWeekend
                          ? 'bg-slate-900 text-amber-400'
                          : 'bg-slate-100 text-slate-800 group-hover:bg-teal-600 group-hover:text-white transition-colors'
                      }`}
                    >
                      {day.dayNum}
                    </span>

                    {/* Surge / Stop-Sell Indicator Badge */}
                    {day.dayBadge && (
                      <span
                        title={day.dayBadge.title || day.dayBadge.label}
                        className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md truncate max-w-[70px] ${
                          day.dayBadge.type === 'STOP_SELL'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-teal-100 text-teal-800 border border-teal-200'
                        }`}
                      >
                        {day.dayBadge.label}
                      </span>
                    )}
                  </div>

                  {/* Middle: Room Rate */}
                  <div className="my-1">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      {selectedCategoryFilter === 'ALL' ? 'From' : 'Rate'}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span
                        className={`text-sm sm:text-base font-black ${
                          day.isAllStopSell
                            ? 'text-rose-600 line-through'
                            : day.hasAdvanceSurge
                            ? 'text-teal-700 font-black'
                            : 'text-slate-900'
                        }`}
                      >
                        ₹{day.lowestRate.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Bottom: Available Units & Status */}
                  <div className="flex items-center justify-between text-[10px] font-bold pt-1 border-t border-slate-100">
                    <span
                      className={
                        day.isAllStopSell
                          ? 'text-rose-600'
                          : day.totalAvailable < 5
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }
                    >
                      {day.isAllStopSell ? 'Closed' : `${day.totalAvailable} left`}
                    </span>

                    <span className="text-[9px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                      Edit ➔
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-white border border-slate-300" />
                Standard Base Rate
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-teal-100 border border-teal-300" />
                ⚡ Advance Surge / Festival Rate Active
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-md bg-rose-100 border border-rose-300" />
                ⛔ Stop-Sell Enforced
              </span>
            </div>
            <span className="font-semibold text-slate-500">
              💡 Tip: Click any date box to open the full Rate & Availability Editor.
            </span>
          </div>
        </div>
      )}

      {/* ── VIEW 2: 30-DAY MATRIX TABLE ── */}
      {viewMode === 'TABLE' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              30-Day Multi-Category Matrix for {monthName}
            </h3>
            <span className="text-xs text-slate-500 font-semibold">
              Click any cell to edit that day's rates
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-extrabold uppercase text-[11px]">
                  <th className="p-3 sticky left-0 bg-slate-900 z-10 min-w-[160px] border-r border-slate-800">
                    Category / Day
                  </th>
                  {monthDays.map(d => (
                    <th
                      key={d.isoDate}
                      onClick={() => handleDateClick(d)}
                      className={`p-2.5 text-center min-w-[70px] cursor-pointer hover:bg-slate-800 transition-colors border-r border-slate-800 ${
                        d.isWeekend ? 'bg-slate-950 text-amber-400' : ''
                      }`}
                    >
                      <div className="text-[10px] text-slate-400 font-semibold">{d.dayOfWeek}</div>
                      <div className="text-xs font-black">{d.dayNum}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {roomTypes.map(rt => (
                  <tr key={rt.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-bold text-slate-900 sticky left-0 bg-white z-10 border-r border-slate-200 shadow-xs">
                      <div>{rt.name}</div>
                      <span className="text-[10px] text-slate-400">Base: ₹{rt.basePrice}</span>
                    </td>
                    {monthDays.map(d => {
                      const catData = d.categoriesData.find(c => c.categoryName === rt.name);
                      const isStopSell = catData?.stopSell;
                      const hasAdv = catData?.isAdvanceApplied;

                      return (
                        <td
                          key={d.isoDate}
                          onClick={() => handleDateClick(d)}
                          className={`p-2 text-center cursor-pointer border-r border-slate-100 hover:bg-teal-50/60 transition-colors ${
                            isStopSell
                              ? 'bg-rose-50 text-rose-800'
                              : hasAdv
                              ? 'bg-teal-50/40 text-teal-900'
                              : ''
                          }`}
                        >
                          <div className={`font-black text-xs ${hasAdv ? 'text-teal-700' : 'text-slate-900'}`}>
                            {isStopSell ? 'STOP' : `₹${catData?.effectiveRate}`}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {catData?.availableUnits} left
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL: DATE RATE & AVAILABILITY EDITOR ── */}
      {selectedDateModal && selectedDayInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Set Rate & Availability for {selectedDayInfo.dateObj.toLocaleDateString('en-IN', {
                      weekday: 'long',
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Update room base rates, available inventory, minimum stay, and stop-sell for this date.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDateModal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Advance Rule Indicator if active */}
            {selectedDayInfo.activeAdvanceRules.length > 0 && (
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-black text-teal-900">
                  <Sparkles className="h-4 w-4 text-teal-600" />
                  <span>Active Advance Price Rule:</span>
                </div>
                {selectedDayInfo.activeAdvanceRules.map(ar => (
                  <p key={ar.id} className="text-xs text-teal-800">
                    <strong>{ar.name}</strong> ({ar.adjustType === 'PERCENT' ? `+${ar.adjustValue}% surge` : `Flat ₹${ar.adjustValue}`}) — covering {ar.categories.join(', ')}.
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveDateModal} className="space-y-4">
              {/* Category-by-category inputs */}
              <div className="space-y-3">
                {dateModalValues.map((val, idx) => (
                  <div
                    key={val.categoryName}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900">{val.categoryName}</span>
                        <span className="text-[10px] text-slate-500 font-semibold">
                          (Default: ₹{val.baseRate.toLocaleString()})
                        </span>
                        {val.isAdvanceApplied && (
                          <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-black text-teal-800">
                            Advance Surge Active
                          </span>
                        )}
                      </div>

                      {/* Stop-sell switch */}
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={val.stopSell}
                          onChange={(e) => {
                            const copy = [...dateModalValues];
                            copy[idx].stopSell = e.target.checked;
                            setDateModalValues(copy);
                          }}
                          className="rounded text-rose-600"
                        />
                        <span className={val.stopSell ? 'text-rose-700' : 'text-slate-600'}>
                          Stop-Sell (Close)
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Nightly Rate */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600">Rate for this date (₹)</label>
                        <input
                          type="number"
                          required
                          value={val.rate}
                          onChange={(e) => {
                            const copy = [...dateModalValues];
                            copy[idx].rate = Number(e.target.value);
                            setDateModalValues(copy);
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      {/* Available Inventory */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600">Available Rooms</label>
                        <input
                          type="number"
                          required
                          value={val.available}
                          onChange={(e) => {
                            const copy = [...dateModalValues];
                            copy[idx].available = Number(e.target.value);
                            setDateModalValues(copy);
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      {/* Min Stay */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600">Min Stay (Nights)</label>
                        <select
                          value={val.minStay}
                          onChange={(e) => {
                            const copy = [...dateModalValues];
                            copy[idx].minStay = Number(e.target.value);
                            setDateModalValues(copy);
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                        >
                          <option value={1}>1 Night</option>
                          <option value={2}>2 Nights</option>
                          <option value={3}>3 Nights</option>
                          <option value={4}>4 Nights</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Batch Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="font-bold text-slate-500">Quick Shortcuts:</span>
                <button
                  type="button"
                  onClick={() => {
                    setDateModalValues(prev => prev.map(c => ({
                      ...c,
                      rate: Math.round(c.baseRate * 1.15)
                    })));
                  }}
                  className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                >
                  +15% Surge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateModalValues(prev => prev.map(c => ({
                      ...c,
                      rate: Math.round(c.baseRate * 1.25)
                    })));
                  }}
                  className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                >
                  +25% Surge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateModalValues(prev => prev.map(c => ({
                      ...c,
                      rate: c.baseRate
                    })));
                  }}
                  className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                >
                  Reset to Base
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateModalValues(prev => prev.map(c => ({
                      ...c,
                      stopSell: true
                    })));
                  }}
                  className="rounded-lg bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700"
                >
                  Stop-Sell All
                </button>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleResetDateOverrides(selectedDateModal)}
                  className="rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  Reset to Defaults
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDateModal(null)}
                    className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-teal-500 transition-all active:scale-95"
                  >
                    Save Changes for {selectedDayInfo.dayNum} {selectedDayInfo.dateObj.toLocaleDateString('en-US', { month: 'short' })}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
