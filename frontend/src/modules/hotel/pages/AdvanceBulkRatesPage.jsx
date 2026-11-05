import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  Sliders,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  TrendingUp,
  Percent,
  ReceiptIndianRupee,
  Lock,
  Unlock,
  Trash2,
  Edit2,
  X,
  Check,
  Layers,
  Sparkles,
  ArrowRight,
  Eye,
  Clock,
  Info,
  CalendarRange
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

// Default initial advance price rules
const DEFAULT_RULES = [
  {
    id: 'rule-adv-1',
    name: 'Upcoming Weekend Surge Rate',
    startDate: '2026-11-06',
    endDate: '2026-11-08',
    status: 'ACTIVE',
    categories: ['Deluxe Suite Room', 'Executive King Room'],
    days: ['Fri', 'Sat', 'Sun'],
    adjustType: 'PERCENT',
    adjustValue: 20, // +20%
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
    status: 'UPCOMING',
    categories: ['Deluxe Suite Room', 'Executive King Room', 'Standard Room'],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    adjustType: 'FIXED',
    adjustValue: 5499, // Flat ₹5,499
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
    status: 'UPCOMING',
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
  },
  {
    id: 'rule-adv-4',
    name: 'December Year-End Holiday Peak',
    startDate: '2026-12-24',
    endDate: '2026-12-31',
    status: 'UPCOMING',
    categories: ['Deluxe Suite Room', 'Executive King Room', 'Standard Room'],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    adjustType: 'PERCENT',
    adjustValue: 35, // +35%
    minStay: 3,
    stopSell: false,
    reason: 'Christmas & New Year Gala advance premium',
    ratesPreview: [
      { category: 'Deluxe Suite Room', baseRate: 4899, advanceRate: 6614, minStay: 3, stopSell: false },
      { category: 'Executive King Room', baseRate: 3499, advanceRate: 4724, minStay: 3, stopSell: false },
      { category: 'Standard Room', baseRate: 2499, advanceRate: 3374, minStay: 3, stopSell: false }
    ]
  }
];

export default function AdvanceBulkRatesPage() {
  const navigate = useNavigate();

  // Load persisted rules from localStorage or use defaults
  const [rules, setRules] = useState(() => {
    try {
      const saved = localStorage.getItem('klyro_hotel_advance_rate_rules');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return DEFAULT_RULES;
  });

  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [roomTypes, setRoomTypes] = useState([
    { id: 'rt-1', name: 'Deluxe Suite Room', basePrice: 4899 },
    { id: 'rt-2', name: 'Executive King Room', basePrice: 3499 },
    { id: 'rt-3', name: 'Standard Room', basePrice: 2499 }
  ]);

  // UI States
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'UPCOMING' | 'PAUSED'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState(''); // e.g. '2026-11-07'
  const [expandedRuleIds, setExpandedRuleIds] = useState(new Set(['rule-adv-1']));
  const [toastMessage, setToastMessage] = useState(null);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState(null);

  // Create/Edit Form State
  const [form, setForm] = useState({
    name: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    categories: ['Deluxe Suite Room', 'Executive King Room'],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    adjustType: 'PERCENT', // 'PERCENT' | 'FIXED'
    adjustValue: 15,
    minStay: 1,
    stopSell: false,
    reason: ''
  });

  // Save rules to localStorage on modification
  useEffect(() => {
    try {
      localStorage.setItem('klyro_hotel_advance_rate_rules', JSON.stringify(rules));
    } catch {
      // ignore
    }
  }, [rules]);

  // Load property & room types from API
  useEffect(() => {
    async function initData() {
      try {
        const props = await hotelApi.getProperties();
        const list = Array.isArray(props) ? props : (props?.data || []);
        setProperties(list);
        if (list && list.length > 0) {
          const propId = list[0].id;
          setSelectedPropertyId(propId);
          const detailed = await hotelApi.getProperty(propId);
          if (detailed?.roomTypes && detailed.roomTypes.length > 0) {
            setRoomTypes(detailed.roomTypes.map(rt => ({
              id: rt.id,
              name: rt.name,
              basePrice: rt.basePrice || (rt.name.includes('Suite') ? 4899 : 3499)
            })));
          }
        }
      } catch (err) {
        console.warn('API sync fallback for bulk rates:', err);
      }
    }
    initData();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const toggleExpand = (id) => {
    setExpandedRuleIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleRuleStatus = (id) => {
    setRules(prev => prev.map(r => {
      if (r.id !== id) return r;
      const nextStatus = r.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      showToast(`Rule "${r.name}" is now ${nextStatus}`);
      return { ...r, status: nextStatus };
    }));
  };

  const deleteRule = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" advance rate rule?`)) return;
    setRules(prev => prev.filter(r => r.id !== id));
    showToast(`Advance rate rule "${name}" removed.`);
  };

  // Open modal for editing
  const handleEdit = (rule) => {
    setEditingRuleId(rule.id);
    setForm({
      name: rule.name,
      startDate: rule.startDate,
      endDate: rule.endDate,
      categories: rule.categories,
      days: rule.days,
      adjustType: rule.adjustType,
      adjustValue: rule.adjustValue,
      minStay: rule.minStay,
      stopSell: rule.stopSell,
      reason: rule.reason || ''
    });
    setIsCreateModalOpen(true);
  };

  // Open modal for new
  const handleOpenNew = () => {
    setEditingRuleId(null);
    const today = new Date();
    const end = new Date(today.getTime() + 5 * 86400000);
    setForm({
      name: '',
      startDate: today.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      categories: roomTypes.map(r => r.name),
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      adjustType: 'PERCENT',
      adjustValue: 15,
      minStay: 1,
      stopSell: false,
      reason: ''
    });
    setIsCreateModalOpen(true);
  };

  // Submit form (create or edit)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate) {
      alert('Please specify both Start Date and End Date');
      return;
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      alert('End Date cannot be earlier than Start Date');
      return;
    }
    if (form.categories.length === 0) {
      alert('Please select at least one Room Category');
      return;
    }

    // Build calculated preview for each selected category
    const ratesPreview = form.categories.map(catName => {
      const match = roomTypes.find(rt => rt.name === catName);
      const base = match ? Number(match.basePrice) : 3499;
      let adv = base;
      if (form.adjustType === 'PERCENT') {
        adv = Math.round(base * (1 + Number(form.adjustValue) / 100));
      } else {
        adv = Number(form.adjustValue);
      }
      return {
        category: catName,
        baseRate: base,
        advanceRate: adv,
        minStay: form.minStay,
        stopSell: form.stopSell
      };
    });

    const ruleData = {
      name: form.name || `Advance Rate (${form.startDate} to ${form.endDate})`,
      startDate: form.startDate,
      endDate: form.endDate,
      status: 'ACTIVE',
      categories: form.categories,
      days: form.days,
      adjustType: form.adjustType,
      adjustValue: Number(form.adjustValue),
      minStay: Number(form.minStay),
      stopSell: Boolean(form.stopSell),
      reason: form.reason,
      ratesPreview
    };

    if (editingRuleId) {
      setRules(prev => prev.map(r => r.id === editingRuleId ? { ...r, ...ruleData } : r));
      showToast(`Rule "${ruleData.name}" updated successfully.`);
    } else {
      const newRule = {
        id: `rule-adv-${Date.now()}`,
        ...ruleData
      };
      setRules(prev => [newRule, ...prev]);
      setExpandedRuleIds(prev => new Set([...prev, newRule.id]));
      showToast(`New Advance Rate rule created for ${form.startDate} ➔ ${form.endDate}!`);
    }

    // Attempt to sync with backend API bulkUpdateAri
    if (selectedPropertyId) {
      try {
        const selectedRtIds = roomTypes
          .filter(rt => form.categories.includes(rt.name))
          .map(rt => rt.id);

        const weekdayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
        const weekdays = form.days.map(d => weekdayMap[d]).filter(Boolean);

        await hotelApi.bulkUpdateAri(selectedPropertyId, {
          from: form.startDate,
          to: form.endDate,
          roomTypeIds: selectedRtIds.length > 0 ? selectedRtIds : [roomTypes[0]?.id],
          weekdays: weekdays.length > 0 ? weekdays : undefined,
          basePrice: form.adjustType === 'FIXED' ? Number(form.adjustValue) : undefined,
          minStay: Number(form.minStay),
          restrictionStopSell: Boolean(form.stopSell)
        });
      } catch (err) {
        console.warn('Backend sync attempted with local fallback:', err);
      }
    }

    setIsCreateModalOpen(false);
  };

  // Helper date formatter
  const formatDateFriendly = (iso) => {
    if (!iso) return '—';
    try {
      const [y, m, d] = iso.split('-');
      const date = new Date(Number(y), Number(m) - 1, Number(d));
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  };

  // Calculate day difference
  const getDaysCount = (start, end) => {
    try {
      const d1 = new Date(start);
      const d2 = new Date(end);
      const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
      return diff > 0 ? diff : 1;
    } catch {
      return 1;
    }
  };

  // Filtered Rules
  const filteredRules = useMemo(() => {
    return rules.filter(r => {
      // Tab filter
      if (activeTab === 'ACTIVE' && r.status !== 'ACTIVE') return false;
      if (activeTab === 'UPCOMING' && r.status !== 'UPCOMING') return false;
      if (activeTab === 'PAUSED' && r.status !== 'PAUSED') return false;

      // Single Date filter
      if (selectedDateFilter) {
        const filterTime = new Date(selectedDateFilter).getTime();
        const startTime = new Date(r.startDate).getTime();
        const endTime = new Date(r.endDate).getTime();
        if (filterTime < startTime || filterTime > endTime) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = r.name.toLowerCase().includes(q);
        const reasonMatch = r.reason?.toLowerCase().includes(q);
        const catMatch = r.categories.some(c => c.toLowerCase().includes(q));
        if (!nameMatch && !reasonMatch && !catMatch) return false;
      }

      return true;
    });
  }, [rules, activeTab, selectedDateFilter, searchQuery]);

  // Selected date inspector calculation
  const selectedDateInspectorData = useMemo(() => {
    if (!selectedDateFilter) return null;

    // Find all active rules covering this date
    const targetTime = new Date(selectedDateFilter).getTime();
    const targetDayName = new Date(selectedDateFilter).toLocaleDateString('en-US', { weekday: 'short' });

    const matchingRules = rules.filter(r => {
      if (r.status === 'PAUSED') return false;
      const s = new Date(r.startDate).getTime();
      const e = new Date(r.endDate).getTime();
      const inRange = targetTime >= s && targetTime <= e;
      const inDay = r.days.includes(targetDayName);
      return inRange && inDay;
    });

    // Compute effective pricing for each room category on this date
    const categoryBreakdown = roomTypes.map(rt => {
      const base = Number(rt.basePrice);
      // Find latest rule applying to this category
      const appliedRule = matchingRules.find(r => r.categories.includes(rt.name));
      let finalPrice = base;
      let minStay = 1;
      let stopSell = false;
      let ruleName = 'Default Base Rate';
      let adjustmentLabel = 'Standard';

      if (appliedRule) {
        ruleName = appliedRule.name;
        minStay = appliedRule.minStay;
        stopSell = appliedRule.stopSell;
        if (appliedRule.adjustType === 'PERCENT') {
          finalPrice = Math.round(base * (1 + appliedRule.adjustValue / 100));
          adjustmentLabel = `${appliedRule.adjustValue >= 0 ? '+' : ''}${appliedRule.adjustValue}%`;
        } else {
          finalPrice = appliedRule.adjustValue;
          adjustmentLabel = 'Fixed Override';
        }
      }

      return {
        categoryName: rt.name,
        basePrice: base,
        advancePrice: finalPrice,
        minStay,
        stopSell,
        appliedRuleName: ruleName,
        adjustmentLabel,
        hasAdvanceRate: !!appliedRule
      };
    });

    return {
      date: selectedDateFilter,
      dayName: targetDayName,
      matchingRulesCount: matchingRules.length,
      categoryBreakdown
    };
  }, [selectedDateFilter, rules, roomTypes]);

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
        title="Advance & Bulk Rates Update"
        subtitle="Manage date-to-date advance price schedules, festival tariffs, weekend surge rules, and stop-sell windows."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/hotel/rates-availability"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold px-3.5 py-2 text-xs border border-slate-700 transition-all active:scale-95"
            >
              <CalendarDays className="h-4 w-4 text-teal-400" />
              <span>Full ARI Calendar</span>
            </Link>
            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>+ Create Advance Price Schedule</span>
            </button>
          </div>
        }
      />

      {/* ── Top KPI Stat Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Schedules</span>
            <CalendarRange className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{rules.length}</span>
            <span className="text-xs font-semibold text-emerald-600">Configured</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Active Schedules</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">
              {rules.filter(r => r.status === 'ACTIVE').length}
            </span>
            <span className="text-xs font-medium text-slate-500">Live in system</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Upcoming Windows</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-700">
              {rules.filter(r => r.status === 'UPCOMING').length}
            </span>
            <span className="text-xs font-medium text-slate-500">Future dates</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Stop-Sell Enforced</span>
            <Lock className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-700">
              {rules.filter(r => r.stopSell).length}
            </span>
            <span className="text-xs font-medium text-slate-500">Window(s)</span>
          </div>
        </div>
      </div>

      {/* ── Search, Tabs & Single-Date Filter Ribbon ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Filter Tabs */}
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
            {[
              { id: 'ALL', label: 'All Schedules' },
              { id: 'ACTIVE', label: 'Active Now' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'PAUSED', label: 'Paused' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by rule name or room category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-teal-600 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ── Specific Date Filter / Inspector Bar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-teal-600" />
              Filter by Specific Date:
            </span>
            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            {selectedDateFilter && (
              <button
                onClick={() => setSelectedDateFilter('')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 px-2 py-1 text-[11px] font-bold transition-colors"
              >
                <X className="h-3 w-3" />
                Clear Date Filter
              </button>
            )}
          </div>

          {/* Quick Date Shortcuts */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <span>Quick Jumps:</span>
            <button
              onClick={() => setSelectedDateFilter(new Date().toISOString().slice(0, 10))}
              className="rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 border border-slate-200"
            >
              Today
            </button>
            <button
              onClick={() => {
                const tmrw = new Date();
                tmrw.setDate(tmrw.getDate() + 1);
                setSelectedDateFilter(tmrw.toISOString().slice(0, 10));
              }}
              className="rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 border border-slate-200"
            >
              Tomorrow
            </button>
            <button
              onClick={() => {
                const sat = new Date();
                const distToSat = (6 - sat.getDay() + 7) % 7 || 7;
                sat.setDate(sat.getDate() + distToSat);
                setSelectedDateFilter(sat.toISOString().slice(0, 10));
              }}
              className="rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 border border-slate-200"
            >
              Upcoming Weekend
            </button>
          </div>
        </div>
      </div>

      {/* ── Single-Date Inspector Panel (Shows when a specific date is selected) ── */}
      {selectedDateInspectorData && (
        <div className="rounded-3xl border-2 border-teal-500 bg-gradient-to-br from-teal-50/70 via-white to-teal-50/30 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-teal-800 bg-teal-100 px-2 py-0.5 rounded-md">
                    Single Date Inspector
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {selectedDateInspectorData.matchingRulesCount} Active Rule(s) applying to this date
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">
                  Advance Pricing for {formatDateFriendly(selectedDateInspectorData.date)} ({selectedDateInspectorData.dayName})
                </h3>
              </div>
            </div>

            <button
              onClick={() => setSelectedDateFilter('')}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-600 border border-slate-200 hover:bg-slate-100"
            >
              Close Date Inspector
            </button>
          </div>

          {/* Pricing table for this selected date */}
          <div className="overflow-x-auto rounded-2xl border border-teal-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white font-extrabold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3.5">Room Category</th>
                  <th className="p-3.5">Base Tariff</th>
                  <th className="p-3.5 text-teal-300">Advance Tariff for This Date</th>
                  <th className="p-3.5">Price Adjustment</th>
                  <th className="p-3.5">Min Stay</th>
                  <th className="p-3.5">Stop-Sell Status</th>
                  <th className="p-3.5">Applied Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {selectedDateInspectorData.categoryBreakdown.map((item, idx) => (
                  <tr key={idx} className="hover:bg-teal-50/40 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{item.categoryName}</td>
                    <td className="p-3.5 text-slate-500">₹{item.basePrice.toLocaleString()}</td>
                    <td className="p-3.5 font-black text-slate-900 text-sm">
                      <span className={item.hasAdvanceRate ? 'text-teal-700 font-black' : ''}>
                        ₹{item.advancePrice.toLocaleString()}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {item.hasAdvanceRate ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-teal-100 px-2 py-0.5 font-bold text-teal-800 text-[11px]">
                          <TrendingUp className="h-3 w-3" />
                          {item.adjustmentLabel}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-semibold text-[11px]">Default</span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold">
                      {item.minStay} Night{item.minStay > 1 ? 's' : ''}
                    </td>
                    <td className="p-3.5">
                      {item.stopSell ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-800 text-[11px]">
                          <Lock className="h-3 w-3" />
                          Stop-Sell (Closed)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800 text-[11px]">
                          <Unlock className="h-3 w-3" />
                          Open
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-600 truncate max-w-xs">
                      {item.appliedRuleName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Advance Rate Date-to-Date Schedules List ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Configured Date-to-Date Advance Rate Schedules
            </h2>
            <p className="text-xs text-slate-500">
              Click any schedule to view or hide full category room pricing details.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Showing {filteredRules.length} of {rules.length} schedule(s)
          </span>
        </div>

        {filteredRules.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <CalendarRange className="h-10 w-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Advance Price Schedules Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              {selectedDateFilter
                ? `No advance price schedule is configured for ${formatDateFriendly(selectedDateFilter)}. Click below to create one.`
                : 'There are no advance price rules matching the current filters.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {selectedDateFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter('')}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Clear Date Filter
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenNew}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500 shadow-sm"
              >
                + Create Advance Schedule
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredRules.map((rule) => {
              const isExpanded = expandedRuleIds.has(rule.id);
              const daysCount = getDaysCount(rule.startDate, rule.endDate);

              return (
                <div
                  key={rule.id}
                  className={`rounded-3xl border transition-all duration-200 bg-white overflow-hidden ${
                    isExpanded
                      ? 'border-teal-500 shadow-md ring-1 ring-teal-500/30'
                      : 'border-slate-200 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  {/* Card Header Bar (Click to toggle details) */}
                  <div
                    onClick={() => toggleExpand(rule.id)}
                    className="p-4 sm:p-5 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 select-none hover:bg-slate-50/50 transition-colors"
                  >
                    {/* Left: Date Range & Title */}
                    <div className="flex items-start sm:items-center gap-3.5">
                      {/* Date Badge */}
                      <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-900 text-white p-2.5 min-w-[125px] text-center shadow-xs shrink-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                          {daysCount} Day{daysCount > 1 ? 's' : ''} Window
                        </span>
                        <div className="text-xs font-black mt-0.5 leading-tight">
                          {formatDateFriendly(rule.startDate).slice(0, 6)} ➔ {formatDateFriendly(rule.endDate).slice(0, 6)}
                        </div>
                        <span className="text-[10px] font-medium text-slate-400">
                          {rule.startDate.slice(0, 4)}
                        </span>
                      </div>

                      {/* Rule Info */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {rule.name}
                          </h3>
                          {/* Status Badge */}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                              rule.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : rule.status === 'UPCOMING'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {rule.status}
                          </span>

                          {rule.stopSell && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                              <Lock className="h-3 w-3" /> Stop-Sell
                            </span>
                          )}
                        </div>

                        {rule.reason && (
                          <p className="text-xs text-slate-500 font-medium line-clamp-1">
                            {rule.reason}
                          </p>
                        )}

                        {/* Sub-tags */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Layers className="h-3.5 w-3.5 text-teal-600" />
                            {rule.categories.length} Categor{rule.categories.length > 1 ? 'ies' : 'y'}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="font-semibold text-slate-600">
                            Days: {rule.days.length === 7 ? 'All Week' : rule.days.join(', ')}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="font-semibold text-slate-600">
                            Min Stay: {rule.minStay} Night{rule.minStay > 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Price Adjustment Badge & Actions */}
                    <div className="flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      {/* Price Adjustment Pill */}
                      <div className="text-right">
                        <div className="inline-flex items-center gap-1 rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-black text-teal-800">
                          {rule.adjustType === 'PERCENT' ? (
                            <>
                              <Percent className="h-3.5 w-3.5 text-teal-600" />
                              <span>{rule.adjustValue >= 0 ? `+${rule.adjustValue}%` : `${rule.adjustValue}%`} Markup</span>
                            </>
                          ) : (
                            <>
                              <ReceiptIndianRupee className="h-3.5 w-3.5 text-teal-600" />
                              <span>₹{rule.adjustValue.toLocaleString()} Fixed</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Expand / Collapse Indicator */}
                      <div className="flex items-center gap-1.5 pl-2">
                        <span className="text-xs font-bold text-slate-500 hidden sm:inline">
                          {isExpanded ? 'Hide Details' : 'View Details'}
                        </span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Expanded Detail Drawer / Subsection ── */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4 animate-in fade-in duration-150">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Advance Price Breakdown for {formatDateFriendly(rule.startDate)} ➔ {formatDateFriendly(rule.endDate)}
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Calculated room prices for guests booking within this advance date window.
                          </p>
                        </div>

                        {/* Schedule Management Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRuleStatus(rule.id);
                            }}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                              rule.status === 'PAUSED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {rule.status === 'PAUSED' ? 'Resume Schedule' : 'Pause Schedule'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(rule);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 border border-slate-200 hover:bg-slate-100 transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteRule(rule.id, rule.name);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* Detailed Pricing Table */}
                      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 text-slate-700 font-extrabold uppercase tracking-wider text-[11px]">
                            <tr>
                              <th className="p-3">Room Category</th>
                              <th className="p-3">Default Tariff</th>
                              <th className="p-3 text-teal-700">Advance Adjusted Tariff</th>
                              <th className="p-3">Delta / Night</th>
                              <th className="p-3">Min Stay Rule</th>
                              <th className="p-3">Booking Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {(rule.ratesPreview || []).map((rp, ridx) => {
                              const diff = rp.advanceRate - rp.baseRate;
                              return (
                                <tr key={ridx} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-3 font-bold text-slate-900">{rp.category}</td>
                                  <td className="p-3 text-slate-500">₹{rp.baseRate.toLocaleString()}</td>
                                  <td className="p-3 font-black text-teal-700 text-sm">
                                    ₹{rp.advanceRate.toLocaleString()}
                                  </td>
                                  <td className="p-3">
                                    <span className={`inline-flex items-center gap-0.5 font-bold ${
                                      diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-600' : 'text-slate-400'
                                    }`}>
                                      {diff > 0 ? `+₹${diff.toLocaleString()}` : diff < 0 ? `-₹${Math.abs(diff).toLocaleString()}` : '—'}
                                    </span>
                                  </td>
                                  <td className="p-3 font-semibold text-slate-700">
                                    {rp.minStay} Night{rp.minStay > 1 ? 's' : ''} Min
                                  </td>
                                  <td className="p-3">
                                    {rp.stopSell ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                                        <Lock className="h-3 w-3" /> Closed (Stop-Sell)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                        <Unlock className="h-3 w-3" /> Open for Bookings
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Rule metadata footer */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                        <span>
                          Applied to: <strong className="text-slate-700">{rule.days.join(', ')}</strong> only
                        </span>
                        <span>
                          Schedule ID: <code className="font-mono text-slate-400">{rule.id}</code>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT ADVANCE RATE SCHEDULE MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-700">
                  <Sliders className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingRuleId ? 'Edit Advance Rate Schedule' : 'Create Advance Price Schedule'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure dates, categories, price markups or overrides, and booking restrictions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Schedule Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Schedule Name / Label *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diwali Advance Tariff, Weekend Surge, Winter Peak"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Date Range Selection (From & To) */}
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    Date-to-Date Window *
                  </span>
                  <span className="text-[11px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-md">
                    {getDaysCount(form.startDate, form.endDate)} Day(s) Selected
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Start Date (From)</label>
                    <input
                      type="date"
                      required
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">End Date (To)</label>
                    <input
                      type="date"
                      required
                      value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Room Categories Checkboxes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Applicable Room Categories *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const allNames = roomTypes.map(rt => rt.name);
                      if (form.categories.length === allNames.length) {
                        setForm({ ...form, categories: [] });
                      } else {
                        setForm({ ...form, categories: allNames });
                      }
                    }}
                    className="text-[11px] font-bold text-teal-700 hover:underline"
                  >
                    {form.categories.length === roomTypes.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {roomTypes.map(rt => {
                    const isChecked = form.categories.includes(rt.name);
                    return (
                      <label
                        key={rt.id}
                        className={`flex items-center justify-between rounded-xl border p-2.5 cursor-pointer text-xs font-bold transition-all ${
                          isChecked
                            ? 'bg-teal-50 border-teal-300 text-teal-900'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm({ ...form, categories: [...form.categories, rt.name] });
                              } else {
                                setForm({ ...form, categories: form.categories.filter(c => c !== rt.name) });
                              }
                            }}
                            className="rounded text-teal-600"
                          />
                          <span>{rt.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          ₹{Number(rt.basePrice).toLocaleString()}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Days of Week */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Applicable Days of Week</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
                    const active = form.days.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => {
                          if (active) {
                            if (form.days.length === 1) return; // keep at least 1
                            setForm({ ...form, days: form.days.filter(d => d !== day) });
                          } else {
                            setForm({ ...form, days: [...form.days, day] });
                          }
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Adjustment Mode */}
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Price Adjustment Mode</span>
                  <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, adjustType: 'PERCENT' })}
                      className={`px-3 py-1 text-xs font-bold rounded ${
                        form.adjustType === 'PERCENT'
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Percentage (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, adjustType: 'FIXED' })}
                      className={`px-3 py-1 text-xs font-bold rounded ${
                        form.adjustType === 'FIXED'
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Fixed Tariff (₹)
                    </button>
                  </div>
                </div>

                {form.adjustType === 'PERCENT' ? (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">
                      Rate Markup or Discount (%)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        required
                        value={form.adjustValue}
                        onChange={(e) => setForm({ ...form, adjustValue: Number(e.target.value) })}
                        className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                      <span className="text-xs font-medium text-slate-500">
                        e.g. +20% for peak dates, or -10% for off-season
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">
                      New Flat Rate (₹ / night)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        required
                        value={form.adjustValue}
                        onChange={(e) => setForm({ ...form, adjustValue: Number(e.target.value) })}
                        className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                      <span className="text-xs font-medium text-slate-500">
                        Exact flat tariff charged per night
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Restrictions: MinLoS & Stop-Sell */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Minimum Length of Stay</label>
                  <select
                    value={form.minStay}
                    onChange={(e) => setForm({ ...form, minStay: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value={1}>1 Night (Standard)</option>
                    <option value={2}>2 Nights (Weekend Rule)</option>
                    <option value={3}>3 Nights (Holiday Package)</option>
                    <option value={4}>4 Nights</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Booking Availability</label>
                  <label className="flex items-center gap-2 pt-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.stopSell}
                      onChange={(e) => setForm({ ...form, stopSell: e.target.checked })}
                      className="rounded text-rose-600"
                    />
                    <span className={form.stopSell ? 'text-rose-700' : 'text-slate-700'}>
                      Enforce Stop-Sell (Close bookings)
                    </span>
                  </label>
                </div>
              </div>

              {/* Internal Notes / Reason */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Internal Reason / Memo (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Wedding block, local festival, corporate conference"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-teal-500 transition-all active:scale-95"
                >
                  {editingRuleId ? 'Save Changes' : 'Create Advance Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

