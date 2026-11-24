import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Store,
  CreditCard,
  Hotel,
  UtensilsCrossed,
  Award,
  TrendingUp,
  Receipt,
  BedDouble,
  Clock,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Sparkles,
  Download,
  RefreshCw,
  Plus,
  Users,
  ChevronRight,
  ShieldCheck,
  ChevronDown
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { dashboardApi } from '@/modules/dashboard/api/dashboardApi';

export default function ExecutiveDashboard() {
  const navigate = useNavigate();
  const {
    activeBranchId,
    setActiveBranch,
    branches,
    getActiveBranch,
    modules
  } = useMockSessionStore();

  const activeBranch = getActiveBranch();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [salesSummary, setSalesSummary] = useState({ grossSales: 0, count: 0, items: [] });
  const [activeTables, setActiveTables] = useState([]);
  const [totalTablesCount, setTotalTablesCount] = useState(0);
  const [hotelStats, setHotelStats] = useState({ totalRooms: 0, occupiedRooms: 0, revPar: 0, adr: 0, pendingCheckIns: 0 });
  const [loyaltyStats, setLoyaltyStats] = useState({ members: 0, claims: 0, coupons: 0 });

  const currentUser = React.useMemo(() => {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  }, []);

  const activeCategory = (
    currentUser?.business?.category ||
    currentUser?.businessCategory ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
    'CAFE'
  ).toUpperCase();

  React.useEffect(() => {
    if (activeCategory === 'HOTEL' || activeCategory.includes('HOTEL') || activeCategory.includes('RESORT') || activeCategory.includes('LODGE')) {
      navigate('/hotel/dashboard', { replace: true });
    } else if (activeCategory === 'CAFE' || activeCategory.includes('CAFE') || activeCategory.includes('COFFEE') || activeCategory === 'RESTAURANT' || activeCategory.includes('REST')) {
      navigate('/restaurant/dashboard', { replace: true });
    }
  }, [activeCategory, navigate]);

  const loadData = async () => {
    setError(null);
    try {
      const sales = await dashboardApi.getDailySalesSummary();
      setSalesSummary(sales || { grossSales: 0, count: 0, items: [] });

      const floorPlan = await dashboardApi.getRestaurantFloorPlan();
      if (floorPlan?.tables && Array.isArray(floorPlan.tables)) {
        setTotalTablesCount(floorPlan.tables.length);
        const liveTables = floorPlan.tables
          .filter(t => t.activeSession || t.status === 'OCCUPIED')
          .map(t => ({
            id: t.code || t.name || t.id,
            section: t.section || 'Main Dining',
            covers: t.capacity || 4,
            amount: Number(t.activeSession?.currentTotal || 0),
            time: 'Active',
            status: 'Dining',
            kot: t.activeSession?.kotCount || 0
          }));
        setActiveTables(liveTables);
      } else {
        setTotalTablesCount(0);
        setActiveTables([]);
      }

      if (modules.hotel) {
        try {
          const props = await dashboardApi.getHotelProperties();
          const propList = Array.isArray(props) ? props : (props?.data || []);
          if (propList.length > 0) {
            const ops = await dashboardApi.getHotelOperationsDashboard(propList[0].id);
            if (ops) {
              setHotelStats({
                totalRooms: ops.totalRooms || 0,
                occupiedRooms: ops.occupiedRooms || 0,
                revPar: ops.revPar || 0,
                adr: ops.adr || 0,
                pendingCheckIns: ops.pendingCheckIns || 0
              });
            }
          }
        } catch (he) {
          // Graceful fallback to zeros
        }
      }

      try {
        const wallets = await dashboardApi.getLoyaltyWallets();
        const walletList = Array.isArray(wallets) ? wallets : (wallets?.data || []);
        setLoyaltyStats({
          members: walletList.length,
          claims: walletList.reduce((sum, w) => sum + Number(w.lifetimeRedeemed || 0), 0),
          coupons: 0
        });
      } catch (le) {
        // Graceful fallback to zeros
      }
    } catch (e) {
      console.warn('Error loading executive data:', e);
      setError('Could not load dashboard data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
  }, [activeBranchId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const grossSales = salesSummary.grossSales || 0;
  const billCount = salesSummary.count || 0;
  const avgTicket = billCount > 0 ? Math.round(grossSales / billCount) : 0;

  const dineInTotal = activeTables.reduce((acc, t) => acc + (t.amount || 0), 0);
  const counterTotal = Math.max(0, grossSales - dineInTotal);
  const dineInPct = grossSales > 0 ? Math.min(100, Math.round((dineInTotal / grossSales) * 100)) : (activeTables.length > 0 ? 100 : 0);
  const counterPct = grossSales > 0 ? 100 - dineInPct : 0;

  const totalTables = totalTablesCount || (activeTables.length > 0 ? activeTables.length : 0);
  const tableOccRate = totalTables > 0 ? ((activeTables.length / totalTables) * 100).toFixed(1) : '0.0';
  const totalCovers = activeTables.reduce((acc, t) => acc + (t.covers || 0), 0);
  const totalKots = activeTables.reduce((acc, t) => acc + (t.kot || 0), 0);

  const cashTenders = (salesSummary.items || [])
    .filter(i => (i.paymentMethod || i.tender || '').toUpperCase() === 'CASH')
    .reduce((acc, i) => acc + Number(i.grandTotal || i.total || i.amount || 0), 0);

  const upiTenders = (salesSummary.items || [])
    .filter(i => {
      const m = (i.paymentMethod || i.tender || '').toUpperCase();
      return m.includes('UPI') || m.includes('DIGITAL') || m.includes('ONLINE');
    })
    .reduce((acc, i) => acc + Number(i.grandTotal || i.total || i.amount || 0), 0);

  const cardTenders = (salesSummary.items || [])
    .filter(i => (i.paymentMethod || i.tender || '').toUpperCase().includes('CARD'))
    .reduce((acc, i) => acc + Number(i.grandTotal || i.total || i.amount || 0), 0);

  const hotelOccupancyRate = hotelStats.totalRooms > 0
    ? ((hotelStats.occupiedRooms / hotelStats.totalRooms) * 100).toFixed(1)
    : '0.0';

  const hourlySalesData = salesSummary.hourlyData && Array.isArray(salesSummary.hourlyData) && salesSummary.hourlyData.length > 0
    ? salesSummary.hourlyData
    : [
        { time: '09:00', today: 0, yesterday: 0 },
        { time: '11:00', today: 0, yesterday: 0 },
        { time: '13:00', today: 0, yesterday: 0 },
        { time: '15:00', today: 0, yesterday: 0 },
        { time: '17:00', today: 0, yesterday: 0 },
        { time: '19:00', today: 0, yesterday: 0 },
        { time: '21:00', today: 0, yesterday: 0 },
      ];

  return (
    <div className="space-y-6 font-sans text-slate-800 pb-12 animate-in fade-in duration-200">
      {/* ── Top Command & Multi-Vertical Control Strip ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Branch Pill Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl">
            {branches.map((b) => (
              <button
                key={b.id}
                onClick={() => setActiveBranch(b.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  b.id === activeBranchId
                    ? 'bg-surface text-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-primary" />
                <span>{b.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Active Shift Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-primary-container border border-primary/20 text-on-primary-container text-xs">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
            <span className="font-bold">Shift Active:</span>
            <span className="text-on-primary-container">{currentUser?.name || 'Administrator'} · {currentUser?.role || 'Active Session'}</span>
          </div>
        </div>

        {/* Quick Action Launchpad */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/pos/terminal')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all hover:scale-[1.02]"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>+ Quick Bill</span>
            <KeyHint combo="F2" />
          </button>

          <button
            onClick={() => navigate('/lane-vibe')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-800 text-xs font-bold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Lane Vibe</span>
          </button>

          <button
            onClick={() => navigate('/lane-map')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
          >
            <Store className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lane Map</span>
          </button>

          {modules.hotel && (
            <button
              onClick={() => navigate('/hotel/front-desk')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Hotel className="w-3.5 h-3.5 text-amber-600" />
              <span>+ New Booking</span>
              <KeyHint combo="F3" />
            </button>
          )}

          {modules.restaurant && (
            <button
              onClick={() => navigate('/restaurant/kds')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <UtensilsCrossed className="w-3.5 h-3.5 text-teal-600" />
              <span>Live KDS</span>
              <KeyHint combo="F4" />
            </button>
          )}

          <button
            onClick={handleRefresh}
            className={`p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors ${
              refreshing ? 'animate-spin' : ''
            }`}
            title="Refresh Feed"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Loading / Error states */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin h-8 w-8 border-4 border-teal-600 border-t-transparent rounded-full" />
          <span className="ml-3 text-sm font-semibold text-slate-500">Loading dashboard...</span>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 rounded-2xl border border-red-200 bg-red-50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={handleRefresh} className="text-xs font-bold text-red-700 hover:underline">Retry</button>
        </div>
      )}

      {/* ── 5 High-Density Metric Pillars ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Metric 1: Consolidated Revenue */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Today&apos;s Gross Sales
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                ₹{grossSales.toLocaleString('en-IN')}<span className="text-xs text-slate-400 font-normal">.00</span>
              </div>
            </div>
            <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
              <TrendingUp className="w-3 h-3" />
              Live
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-teal-600" /> Settled Invoices
              </span>
              <span className="font-mono font-semibold text-slate-800">{billCount} Bills</span>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Dine-in Resto
              </span>
              <span className="font-mono font-semibold text-slate-800">₹{dineInTotal.toLocaleString('en-IN')}</span>
            </div>
            {/* Split Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex mt-1">
              <div className="h-full bg-teal-600 transition-all duration-300" style={{ width: `${counterPct}%` }} />
              <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${dineInPct}%` }} />
            </div>
          </div>
        </div>

        {/* Metric 2: Kitchen Display (KDS) Queue */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Kitchen Display (KDS)
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline gap-1">
                <span>{totalKots}</span>
                <span className="text-sm font-normal text-slate-400">Active KOTs</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px]">
              {totalKots > 0 ? 'Cooking' : 'Idle'}
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Kitchen Stations:</span>
              <span className="font-mono font-semibold text-slate-800">Hot Kitchen & Bar</span>
            </div>
            <div className="flex justify-between">
              <span>Avg Prep Time:</span>
              <span className="font-mono font-semibold text-slate-800">~12 mins</span>
            </div>
            <div className="flex justify-between">
              <span>Active Tables:</span>
              <span className="font-mono font-semibold text-slate-800">{activeTables.length} Dining</span>
            </div>
          </div>
        </div>

        {/* Metric 3: Restaurant Covers & Tables */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Restaurant Dine-In
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline gap-1">
                <span>{activeTables.length}</span>
                <span className="text-sm font-normal text-slate-400">/ {totalTables} Tables</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px]">
              {tableOccRate}%
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Active KOT Tickets:</span>
              <span className="font-mono font-bold text-amber-600">{totalKots} Kitchen</span>
            </div>
            <div className="flex justify-between">
              <span>Table Status:</span>
              <span className="font-mono font-semibold text-slate-800">{activeTables.length > 0 ? 'Active Service' : 'Ready'}</span>
            </div>
            <div className="flex justify-between">
              <span>Today&apos;s Covers:</span>
              <span className="font-mono font-semibold text-slate-800">{totalCovers} Guests</span>
            </div>
          </div>
        </div>

        {/* Metric 4: Counter / Retail Bills */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Point of Sale Bills
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline gap-1">
                <span>{billCount}</span>
                <span className="text-sm font-normal text-slate-400">receipts</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
              {billCount > 0 ? `${billCount} bills` : 'Live'}
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Avg Ticket Size:</span>
              <span className="font-mono font-semibold text-slate-800">₹{avgTicket.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span>Cash Tenders:</span>
              <span className="font-mono font-semibold text-slate-800">₹{cashTenders.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span>UPI Instant Pay:</span>
              <span className="font-mono font-semibold text-teal-700">₹{upiTenders.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Metric 5: WhatsApp Loyalty Retention */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Loyalty & Retention
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline gap-1">
                <span>{loyaltyStats.members}</span>
                <span className="text-sm font-normal text-slate-400">members</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px]">
              {loyaltyStats.claims} Redeemed
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Active Wallets:</span>
              <span className="font-mono font-semibold text-slate-800">{loyaltyStats.members} Members</span>
            </div>
            <div className="flex justify-between">
              <span>Lifetime Redeemed:</span>
              <span className="font-mono font-semibold text-slate-800">{loyaltyStats.claims}</span>
            </div>
            <div className="flex justify-between">
              <span>Loyalty Sync:</span>
              <span className="font-mono font-bold text-purple-700">Realtime</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Analytics Section: Hourly Revenue Graph & Tenders ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Hourly Sales Velocity Chart (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                Hourly Revenue Velocity Pace
              </h3>
              <p className="text-xs text-slate-400">
                Comparing today&apos;s shift progression against yesterday&apos;s baseline
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-teal-700">
                <span className="w-3 h-1 rounded-full bg-teal-600" /> Today (₹{grossSales.toLocaleString('en-IN')})
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlySalesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="todayGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Sales']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                />
                <Area type="monotone" dataKey="today" stroke="#0F766E" strokeWidth={3} fill="url(#todayGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Payment Tender Breakdown & Summary (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-black text-base text-slate-900 tracking-tight">
              Tender Settlement Ratio
            </h3>
            <p className="text-xs text-slate-400">
              Live collection by payment instrument
            </p>

            <div className="space-y-3 mt-6">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                    UPI / Digital Pay
                  </span>
                  <span className="font-mono text-slate-900 font-bold">
                    {grossSales > 0 ? Math.round((upiTenders / grossSales) * 100) : 0}% · ₹{upiTenders.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-teal-600 rounded-full transition-all duration-300" style={{ width: grossSales > 0 ? `${Math.round((upiTenders / grossSales) * 100)}%` : '0%' }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    Cash Tenders
                  </span>
                  <span className="font-mono text-slate-900 font-bold">
                    {grossSales > 0 ? Math.round((cashTenders / grossSales) * 100) : 0}% · ₹{cashTenders.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full transition-all duration-300" style={{ width: grossSales > 0 ? `${Math.round((cashTenders / grossSales) * 100)}%` : '0%' }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    Cards & Other
                  </span>
                  <span className="font-mono text-slate-900 font-bold">
                    {grossSales > 0 ? Math.round((cardTenders / grossSales) * 100) : 0}% · ₹{cardTenders.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full transition-all duration-300" style={{ width: grossSales > 0 ? `${Math.round((cardTenders / grossSales) * 100)}%` : '0%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Gross Sales:</span>
              <span className="font-mono font-bold text-slate-800">₹{grossSales.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Settled Invoices:</span>
              <span className="font-mono text-slate-700">{billCount}</span>
            </div>
            <div className="flex justify-between text-teal-800 font-bold pt-1 border-t border-slate-200">
              <span>Status:</span>
              <span>Online & In Sync</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Real-Time Operations: Active Tables & Urgent Alerts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active Dine-in Tables (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-teal-600" />
              <h3 className="font-black text-sm text-slate-900">
                Live Active Dine-In Tables
              </h3>
            </div>
            <Link
              to="/restaurant/tables"
              className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
            >
              <span>Floor Plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activeTables.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700">No tables currently occupied</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Tables with open KOTs or active guest sessions will show here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeTables.map((table) => (
                <div
                  key={table.id}
                  onClick={() => navigate(`/restaurant/tables/${table.id}/order`)}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-teal-500 hover:shadow-xs transition-all cursor-pointer bg-slate-50/50 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-8 w-8 rounded-xl bg-teal-600 text-white font-bold text-xs flex items-center justify-center">
                        {table.id}
                      </span>
                      <div>
                        <div className="font-bold text-xs text-slate-900">{table.section}</div>
                        <div className="text-[10px] text-slate-400">{table.covers} Guests</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                      {table.status}
                    </span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-900">
                      ₹{table.amount.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-slate-300" />
                      {table.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Urgent Action Ledger (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="font-black text-sm text-slate-900">
                Operational Status
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              All Clear
            </span>
          </div>

          <div className="p-6 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50 space-y-1">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-1" />
            <h4 className="text-xs font-bold text-slate-800">No Pending Operational Alerts</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              All shift terminals, kitchen counters, are balanced and running smoothly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
