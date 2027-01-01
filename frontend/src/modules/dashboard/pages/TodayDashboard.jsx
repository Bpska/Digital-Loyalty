import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  BarChart3,
  TrendingUp,
  ReceiptIndianRupee as Receipt,
  Users,
  AlertCircle,
  Percent,
  RefreshCw,
  Download,
  Calendar,
  Store,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  IndianRupee as DollarSign
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { dashboardApi } from '@/modules/dashboard/api/dashboardApi';

export default function TodayDashboard() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();
  const [syncing, setSyncing] = useState(false);
  const [salesSummary, setSalesSummary] = useState({ grossSales: 0, count: 0, items: [] });

  const loadData = async () => {
    try {
      const data = await dashboardApi.getDailySalesSummary();
      setSalesSummary(data || { grossSales: 0, count: 0, items: [] });
    } catch (err) {
      console.warn('Error loading daily sales:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    await loadData();
    setSyncing(false);
  };

  const grossSales = salesSummary.grossSales || 0;
  const billCount = salesSummary.count || 0;
  const avgTicket = billCount > 0 ? Math.round(grossSales / billCount) : 0;
  const recentBills = salesSummary.items && Array.isArray(salesSummary.items)
    ? salesSummary.items.slice(0, 10)
    : [];
  const hourlyData = salesSummary.hourlyData && Array.isArray(salesSummary.hourlyData) && salesSummary.hourlyData.length > 0
    ? salesSummary.hourlyData
    : [
        { hour: '09 AM', bills: 0, sales: 0 },
        { hour: '11 AM', bills: 0, sales: 0 },
        { hour: '01 PM', bills: 0, sales: 0 },
        { hour: '03 PM', bills: 0, sales: 0 },
        { hour: '05 PM', bills: 0, sales: 0 },
        { hour: '07 PM', bills: 0, sales: 0 },
        { hour: '09 PM', bills: 0, sales: 0 },
      ];

  return (
    <div className="space-y-6 font-sans text-slate-800 pb-12 animate-in fade-in duration-200">
      {/* ── Top Command & Filter Row ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            <span>HeyLane</span>
            <span>/</span>
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-teal-700">Today&apos;s Shift Performance</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">
              Real-Time Shift Performance
            </h1>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
              <span>Live Database</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-teal-600" />
            <span>Today&apos;s Shift (07:00 AM – Now)</span>
          </div>

          <button
            onClick={handleSync}
            className={`p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors ${
              syncing ? 'animate-spin' : ''
            }`}
            title="Force Sync"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => navigate('/billing/invoices')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition-all shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>View Invoices</span>
          </button>
        </div>
      </div>

      {/* ── 6 Dense KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Gross Sales</span>
            <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold">Live</span>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">₹{grossSales.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-slate-400 truncate">
            Shift gross revenue
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Total Bills</span>
            <Receipt className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">{billCount} <span className="text-xs font-normal text-slate-400">bills</span></div>
          <div className="text-[10px] text-slate-400 truncate">Recorded transactions</div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Avg Ticket</span>
            <DollarSign className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">₹{avgTicket.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-slate-400 truncate">Average order value</div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Branch</span>
            <Users className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight truncate">{activeBranch?.name || 'Active Branch'}</div>
          <div className="text-[10px] text-slate-400 truncate">{activeBranch?.city || 'Selected'}</div>
        </div>

        {/* KPI 5 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Void Bills</span>
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">0 <span className="text-xs font-normal text-slate-400">(₹0)</span></div>
          <div className="text-[10px] text-slate-400 truncate">No cancellations</div>
        </div>

        {/* KPI 6 */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex justify-between items-start text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            <span>Discounts</span>
            <Percent className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">₹0</div>
          <div className="text-[10px] text-slate-400 truncate">Discounts logged</div>
        </div>
      </div>

      {/* ── Hourly Bill Volume Bar Chart & Register Breakdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Hourly Velocity Chart (8 cols) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm text-slate-900">
                Hourly Bill Generation Velocity
              </h3>
              <p className="text-xs text-slate-400">
                Hourly throughput across counters & kitchen orders
              </p>
            </div>
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
              Peak: 12 PM - 02 PM
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="hour" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(val, name) => [name === 'bills' ? `${val} bills` : `₹${val.toLocaleString('en-IN')}`, name === 'bills' ? 'Volume' : 'Sales']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0' }}
                />
                <Bar dataKey="bills" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Register Shift Summary (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-black text-sm text-slate-900">
              Active Cashier Registers
            </h3>
            <p className="text-xs text-slate-400">
              Shift collection balance per terminal
            </p>

            <div className="space-y-3 mt-4">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-900">
                  <span>Main Terminal · Counter</span>
                  <span className="font-mono text-teal-700">₹{grossSales.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Terminal Status: Active & Ready
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/pos/terminal')}
            className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5"
          >
            <span>Open Cashier Terminal (F2)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Live Invoices & Bills Stream ── */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-black text-sm text-slate-900">
              Live Invoices & Tenders Stream
            </h3>
            <p className="text-xs text-slate-400">
              Most recent transactions settled at active billing counters
            </p>
          </div>
          <button
            onClick={() => navigate('/billing/invoices')}
            className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
          >
            <span>All Invoices Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {recentBills.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">No invoices recorded today</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Bills created at the POS or counter will appear here in real-time.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3">Invoice No</th>
                  <th className="pb-3">Time</th>
                  <th className="pb-3">Customer / Guest</th>
                  <th className="pb-3">Items Summary</th>
                  <th className="pb-3">Tender</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pb-3 text-right">Cashier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBills.map((b) => (
                  <tr key={b.id || b.invoiceNumber} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 font-mono font-bold text-teal-700">{b.invoiceNumber || b.id}</td>
                    <td className="py-3 text-slate-400 font-mono">{b.time || 'Today'}</td>
                    <td className="py-3 font-medium text-slate-800">{b.customerName || b.customer || 'Walk-in Guest'}</td>
                    <td className="py-3 text-slate-500 max-w-xs truncate">{b.itemsSummary || b.items || 'Standard Bill'}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[10px] text-slate-700">
                        {b.paymentMethod || b.tender || 'Cash'}
                      </span>
                    </td>
                    <td className="py-3 font-mono font-bold text-slate-900 text-right">
                      ₹{Number(b.totalAmount || b.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-right text-slate-500">{b.cashier || 'Admin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
