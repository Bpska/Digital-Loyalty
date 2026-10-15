import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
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
import { KeyHint } from '@/components/ui/KeyHint';
import { posApi, restaurantApi } from '@/lib/api';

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
  const [salesSummary, setSalesSummary] = useState({ grossSales: 0, count: 0, items: [] });
  const [activeTables, setActiveTables] = useState([]);

  const loadData = async () => {
    try {
      const sales = await posApi.getDailySalesSummary();
      setSalesSummary(sales || { grossSales: 0, count: 0, items: [] });

      const floorPlan = await restaurantApi.getFloorPlan();
      if (floorPlan?.tables && Array.isArray(floorPlan.tables)) {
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
        setActiveTables([]);
      }
    } catch (e) {
      console.warn('Error loading executive data:', e);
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
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-teal-600" />
                <span>{b.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Active Shift Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs">
            <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
            <span className="font-bold">Shift Active:</span>
            <span className="text-teal-700">Amit (Cashier #02) · Since 07:30 AM IST</span>
          </div>
        </div>

        {/* Quick Action Launchpad */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/pos/terminal')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm shadow-teal-700/20 transition-all hover:scale-[1.02]"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>+ Quick Bill</span>
            <KeyHint combo="F2" />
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
              <span className="font-mono font-semibold text-slate-800">₹46,300</span>
            </div>
            {/* Split Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex mt-1">
              <div className="h-full bg-teal-600 w-[63%]" />
              <div className="h-full bg-amber-500 w-[37%]" />
            </div>
          </div>
        </div>

        {/* Metric 2: Live Room Occupancy */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Hotel Room Grid
              </span>
              <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline gap-1">
                <span>38</span>
                <span className="text-sm font-normal text-slate-400">/ 42 Rooms</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-bold text-[10px]">
              90.5%
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>RevPAR:</span>
              <span className="font-mono font-semibold text-slate-800">₹2,057</span>
            </div>
            <div className="flex justify-between">
              <span>Average Daily Rate (ADR):</span>
              <span className="font-mono font-semibold text-slate-800">₹2,274</span>
            </div>
            <div className="flex justify-between">
              <span>4 Check-ins Pending</span>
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
                <span>16</span>
                <span className="text-sm font-normal text-slate-400">/ 22 Tables</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px]">
              72.7%
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Active KOT Tickets:</span>
              <span className="font-mono font-bold text-amber-600">6 Kitchen</span>
            </div>
            <div className="flex justify-between">
              <span>Average Table Turn:</span>
              <span className="font-mono font-semibold text-slate-800">44 mins</span>
            </div>
            <div className="flex justify-between">
              <span>Today&apos;s Covers:</span>
              <span className="font-mono font-semibold text-slate-800">142 Guests</span>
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
                <span>142</span>
                <span className="text-sm font-normal text-slate-400">receipts</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
              Peak 48/hr
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>Avg Ticket Size:</span>
              <span className="font-mono font-semibold text-slate-800">₹326</span>
            </div>
            <div className="flex justify-between">
              <span>Cash Tenders:</span>
              <span className="font-mono font-semibold text-slate-800">₹18,400</span>
            </div>
            <div className="flex justify-between">
              <span>UPI Instant Pay:</span>
              <span className="font-mono font-semibold text-teal-700">₹28,150</span>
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
                <span>1,280</span>
                <span className="text-sm font-normal text-slate-400">members</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px]">
              +42 Today
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
            <div className="flex justify-between">
              <span>WhatsApp Receipts:</span>
              <span className="font-mono font-semibold text-slate-800">94.2%</span>
            </div>
            <div className="flex justify-between">
              <span>Redeemed Vouchers:</span>
              <span className="font-mono font-semibold text-slate-800">18 Claims</span>
            </div>
            <div className="flex justify-between">
              <span>Repeat Customer Rate:</span>
              <span className="font-mono font-bold text-purple-700">62.8%</span>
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
                  <span className="font-mono text-slate-900 font-bold">100% · ₹{grossSales.toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-teal-600 rounded-full" style={{ width: grossSales > 0 ? '100%' : '0%' }} />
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
              All shift terminals, kitchen counters, and hotel folios are balanced and running smoothly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
