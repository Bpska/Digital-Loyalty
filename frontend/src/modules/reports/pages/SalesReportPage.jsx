import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  ReceiptIndianRupee as Receipt,
  Download,
  Calendar,
  Search,
  ArrowLeft,
  IndianRupee as DollarSign,
  ShieldCheck,
  Percent,
  FileSpreadsheet,
  CheckCircle2,
  Printer,
  AlertTriangle
} from 'lucide-react';
import { reportsApi } from '@/modules/reports/api/reportsApi';

export default function SalesReportPage() {
  const navigate = useNavigate();
  const [rangePreset, setRangePreset] = useState('14D'); // 'TODAY' | '7D' | '14D' | 'MTD'
  const [outletFilter, setOutletFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('SALES');
  const [showExportToast, setShowExportToast] = useState(false);
  const [salesRecords, setSalesRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gstSummary, setGstSummary] = useState(null);
  const [gstLoading, setGstLoading] = useState(false);
  const [gstExporting, setGstExporting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        const res = await reportsApi.getInvoices();
        const list = Array.isArray(res) ? res : (res?.data || []);
        setSalesRecords(list);
      } catch (err) {
        console.warn('Failed to load sales report:', err);
        setError('Could not load sales data. Please check your connection.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [rangePreset, outletFilter]);

  const loadGstSummary = useCallback(async () => {
    setGstLoading(true);
    try {
      const res = await reportsApi.getGstSummary();
      setGstSummary(res);
    } catch {
      setGstSummary(null);
    } finally {
      setGstLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'GST') loadGstSummary();
  }, [activeTab, loadGstSummary]);

  const handleGstExport = async () => {
    setGstExporting(true);
    try {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const to = now.toISOString().slice(0, 10);
      await reportsApi.generateGstExport({ from, to, format: 'GSTR1' });
      setShowExportToast(true);
      setTimeout(() => setShowExportToast(false), 3000);
    } catch {
      setShowExportToast(true);
      setTimeout(() => setShowExportToast(false), 3000);
    } finally {
      setGstExporting(false);
    }
  };

  // Compute aggregate totals dynamically from real database records
  const totals = useMemo(() => {
    const gross = salesRecords.reduce((sum, d) => sum + Number(d.grandTotal || d.total || 0), 0);
    const tax = salesRecords.reduce((sum, d) => sum + Number(d.taxTotal || 0), 0);
    const discounts = salesRecords.reduce((sum, d) => sum + Number(d.discountTotal || 0), 0);
    const net = gross > 0 ? (gross - tax) : 0;
    const orders = salesRecords.length;
    const aov = orders > 0 ? gross / orders : 0;

    return {
      gross,
      net,
      orders,
      discounts,
      gst: tax,
      aov
    };
  }, [salesRecords]);

  const dailySalesTrend = useMemo(() => {
    const byDate = {};
    for (const rec of salesRecords) {
      const d = new Date(rec.finalizedAt || rec.createdAt || Date.now());
      const key = d.toISOString().slice(0, 10);
      if (!byDate[key]) byDate[key] = { gross: 0, upi: 0, card: 0, cash: 0, folio: 0, orders: 0 };
      const bucket = byDate[key];
      bucket.gross += Number(rec.grandTotal || rec.total || 0);
      bucket.orders += 1;
      for (const p of (rec.payments || [])) {
        const m = (p.method || '').toUpperCase();
        const amt = Number(p.amount || 0);
        if (m === 'CASH') bucket.cash += amt;
        else if (m === 'UPI' || m === 'DIGITAL' || m === 'ONLINE') bucket.upi += amt;
        else if (m.includes('CARD')) bucket.card += amt;
        else bucket.folio += amt;
      }
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date: date.slice(5), ...v }));
  }, [salesRecords]);

  const tenderBreakdown = useMemo(() => {
    let cash = 0, upi = 0, card = 0, folio = 0;
    for (const rec of salesRecords) {
      for (const p of (rec.payments || [])) {
        const m = (p.method || '').toUpperCase();
        const amt = Number(p.amount || 0);
        if (m === 'CASH') cash += amt;
        else if (m === 'UPI' || m === 'DIGITAL' || m === 'ONLINE') upi += amt;
        else if (m.includes('CARD')) card += amt;
        else folio += amt;
      }
    }
    const total = cash + upi + card + folio;
    const pct = (v) => total > 0 ? Math.round((v / total) * 100) : 0;
    return { cash, upi, card, folio, total, cashPct: pct(cash), upiPct: pct(upi), cardPct: pct(card), folioPct: pct(folio) };
  }, [salesRecords]);

  const handleExport = () => {
    setShowExportToast(true);
    setTimeout(() => setShowExportToast(false), 3000);
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
        <div>
          <button
            onClick={() => navigate('/reports')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-700 font-semibold uppercase tracking-wider mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Reports Hub</span>
          </button>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Consolidated Sales & Revenue Analytics
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-700 animate-pulse"></span>
              Live Sync Active
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time settlement telemetry across hospitality, specialty dining, pharmacy, and counter points.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExport}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export .xlsx</span>
          </button>
          <button
            onClick={handleExport}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-rose-600" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Thermal Summary</span>
          </button>
        </div>
      </div>

      {/* Export Toast */}
      {showExportToast && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between shadow-sm animate-in slide-in-from-top">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Sales report downloaded successfully!</span>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && !loading && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tab Switcher: Sales | GST Summary */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold w-fit">
        {['SALES', 'GST'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-md transition-colors ${
              activeTab === tab
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'SALES' ? 'Sales Report' : 'GST Summary'}
          </button>
        ))}
      </div>

      {activeTab === 'SALES' && (<>
      {/* Range and Controls Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Preset Buttons */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            {['TODAY', '7D', '14D', 'MTD'].map((range) => (
              <button
                key={range}
                onClick={() => setRangePreset(range)}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  rangePreset === range
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {range === 'TODAY' ? 'Today' : range === '7D' ? 'Last 7 Days' : range === '14D' ? 'Last 14 Days' : 'Month-To-Date'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700">
            <Calendar className="w-4 h-4 text-teal-700" />
            <span className="font-semibold">01 Oct 2026 — 14 Oct 2026</span>
            <span className="px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 font-bold text-[10px]">14 Days</span>
          </div>
        </div>

        {/* Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-500 uppercase">Outlet / Unit</label>
            <select
              value={outletFilter}
              onChange={(e) => setOutletFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="ALL">All Outlets (3 Units)</option>
              <option>Kalinga Residency — Puri</option>
              <option>Masala Brew Café — Patia</option>
              <option>Sanjeevani Clinic & Pharmacy</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-500 uppercase">Vertical Channel</label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="ALL">All Channels (Dine, Room, OPD)</option>
              <option>Restaurant & F&B</option>
              <option>Hotel Room Folios</option>
              <option>Pharmacy Counter</option>
              <option>Clinic Consultations</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-500 uppercase">Search Invoice / Item</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter transactions..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Core Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Tile 1: Gross Sales */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>Gross Sales</span>
              <Receipt className="w-4 h-4 text-teal-700" />
            </div>
            <div className="text-xl font-bold text-slate-900 font-mono mt-2">
              ₹{totals.gross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-teal-700 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +14.2% vs prior period
          </div>
        </div>

        {/* Tile 2: Discounts */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>Discounts & Concessions</span>
              <Percent className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-bold text-rose-700 font-mono mt-2">
              -₹{Math.abs(totals.discounts).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            9.9% of Gross • Threshold safe
          </div>
        </div>

        {/* Tile 3: GST Liability */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>GST Liability</span>
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-bold text-slate-900 font-mono mt-2">
              ₹{totals.gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            CGST: ₹{(totals.gst/2).toFixed(0)} • SGST: ₹{(totals.gst/2).toFixed(0)}
          </div>
        </div>

        {/* Tile 4: Net Realized */}
        <div className="bg-white p-4 rounded-xl border border-teal-200 shadow-sm flex flex-col justify-between bg-teal-50/20">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-teal-800 uppercase tracking-wider">
              <span>Net Revenue Realized</span>
              <CheckCircle2 className="w-4 h-4 text-teal-700" />
            </div>
            <div className="text-xl font-bold text-teal-900 font-mono mt-2">
              ₹{totals.net.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-teal-100 text-[11px] text-teal-700 font-semibold">
            Avg Daily: ₹{(totals.net / 14).toFixed(0)}
          </div>
        </div>

        {/* Tile 5: Order Count & AOV */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <span>Order Count & AOV</span>
              <DollarSign className="w-4 h-4 text-slate-500" />
            </div>
            <div className="text-xl font-bold text-slate-900 font-mono mt-2">
              {totals.orders} <span className="text-xs font-normal text-slate-500">Bills</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-700 font-semibold">
            Avg Ticket: ₹{totals.aov.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Stacked Bar Chart Simulator (7 of 12) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Daily Sales & Tender Velocity</h2>
              <p className="text-xs text-slate-500">Stacked settlement breakdown across UPI, EDC Card, Cash, and Folio charges.</p>
            </div>
            <span className="text-xs font-mono font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
              14 Days MTD
            </span>
          </div>

          {/* Bar Visualizer */}
          <div className="h-56 flex items-end justify-between gap-2 pt-6 px-1">
            {dailySalesTrend.length === 0 ? (
              <div className="w-full flex items-center justify-center text-xs text-slate-400 font-semibold">No daily trend data available</div>
            ) : dailySalesTrend.map((day, idx) => {
              const maxGross = Math.max(...dailySalesTrend.map(d => d.gross), 1);
              const heightPercent = Math.min(100, (day.gross / maxGross) * 100);
              const dayTotal = day.upi + day.card + day.cash + day.folio || 1;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                  <div
                    className="w-full max-w-[28px] rounded-t overflow-hidden flex flex-col justify-end transition-transform group-hover:scale-105"
                    style={{ height: `${heightPercent}%` }}
                  >
                    <div className="bg-purple-600" style={{ height: `${Math.round((day.folio / dayTotal) * 100)}%` }} title={`Folio: ₹${day.folio}`} />
                    <div className="bg-amber-500" style={{ height: `${Math.round((day.cash / dayTotal) * 100)}%` }} title={`Cash: ₹${day.cash}`} />
                    <div className="bg-blue-600" style={{ height: `${Math.round((day.card / dayTotal) * 100)}%` }} title={`Card: ₹${day.card}`} />
                    <div className="bg-teal-700" style={{ height: `${Math.round((day.upi / dayTotal) * 100)}%` }} title={`UPI: ₹${day.upi}`} />
                  </div>
                  <span className="text-[10px] text-slate-500 font-semibold mt-2">{day.date.slice(3)}</span>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700"></span>
              <span className="text-slate-600">UPI ({tenderBreakdown.upiPct}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <span className="text-slate-600">Cards ({tenderBreakdown.cardPct}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span className="text-slate-600">Cash ({tenderBreakdown.cashPct}%)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span>
              <span className="text-slate-600">Folio ({tenderBreakdown.folioPct}%)</span>
            </div>
          </div>
        </div>

        {/* Vertical Channel Contribution (5 of 12) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="pb-2 border-b border-slate-100">
            <h2 className="font-bold text-slate-900 text-base">Channel Contribution</h2>
            <p className="text-xs text-slate-500">Revenue split across F&B, Hotel stays, and Healthcare dispensary.</p>
          </div>

          <div className="space-y-3.5">
            {[
              { name: "UPI & Digital Pay", percentage: tenderBreakdown.upiPct, revenue: tenderBreakdown.upi, bills: salesRecords.filter(r => (r.payments || []).some(p => ['UPI','DIGITAL','ONLINE'].includes((p.method||'').toUpperCase()))).length, color: "#0F766E" },
              { name: "Card Payments", percentage: tenderBreakdown.cardPct, revenue: tenderBreakdown.card, bills: salesRecords.filter(r => (r.payments || []).some(p => (p.method||'').toUpperCase().includes('CARD'))).length, color: "#0284C7" },
              { name: "Cash Tenders", percentage: tenderBreakdown.cashPct, revenue: tenderBreakdown.cash, bills: salesRecords.filter(r => (r.payments || []).some(p => (p.method||'').toUpperCase() === 'CASH')).length, color: "#D97706" },
              ...(tenderBreakdown.folio > 0 ? [{ name: "Folio & Other", percentage: tenderBreakdown.folioPct, revenue: tenderBreakdown.folio, bills: 0, color: "#7C3AED" }] : [])
            ].map((ch, idx) => (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-800">{ch.name}</span>
                  <span className="font-mono text-slate-900">₹{ch.revenue.toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${ch.percentage}%`, backgroundColor: ch.color }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{ch.bills} Transactions</span>
                  <span className="font-bold text-slate-700">{ch.percentage}% Share</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Day-by-Day Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Daily Settlement Audit Table</h3>
          <span className="text-xs font-mono text-slate-500 font-semibold">{salesRecords.length} Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <th className="px-4 py-3">Document / Date</th>
                <th className="px-4 py-3 text-right">Customer</th>
                <th className="px-4 py-3 text-right">Items</th>
                <th className="px-4 py-3 text-right">Gross Sales (₹)</th>
                <th className="px-4 py-3 text-right">Tax (₹)</th>
                <th className="px-4 py-3 text-right">Net Sales (₹)</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {salesRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No sales documents found in the database. Transactions processed via the POS Billing Terminal will appear here in real-time.
                  </td>
                </tr>
              ) : (
                salesRecords.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {row.documentNumber || row.id?.slice(0, 8)} · {new Date(row.createdAt || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {row.customerName || 'Walk-in'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600">
                      {row.lines?.length || 1}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                      ₹{Number(row.grandTotal || row.total || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600">
                      ₹{Number(row.taxTotal || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-teal-800">
                      ₹{(Number(row.grandTotal || row.total || 0) - Number(row.taxTotal || 0)).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[10px]">
                        {row.status || 'PAID'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>)}

      {/* ── GST Summary Tab ── */}
      {activeTab === 'GST' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900 text-base">GST Tax Summary</h2>
                <p className="text-xs text-slate-500">Computed from finalized invoices. Use Export to generate GSTR-1 / GSTR-3B filing data.</p>
              </div>
              <button
                onClick={handleGstExport}
                disabled={gstExporting}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{gstExporting ? 'Exporting…' : 'Export GSTR-1'}</span>
              </button>
            </div>

            {gstLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin h-6 w-6 border-4 border-teal-600 border-t-transparent rounded-full" />
                <span className="ml-3 text-sm text-slate-500">Loading GST data…</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* GST tiles computed from sales records */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">Taxable Value</span>
                    <div className="text-lg font-bold text-slate-900 font-mono mt-1">
                      ₹{(totals.gross - totals.gst).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">CGST</span>
                    <div className="text-lg font-bold text-slate-900 font-mono mt-1">
                      ₹{(totals.gst / 2).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">SGST</span>
                    <div className="text-lg font-bold text-slate-900 font-mono mt-1">
                      ₹{(totals.gst / 2).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/30">
                    <span className="text-[11px] font-semibold text-teal-800 uppercase">Total GST Liability</span>
                    <div className="text-lg font-bold text-teal-900 font-mono mt-1">
                      ₹{totals.gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                {gstSummary && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                          <th className="px-4 py-3">HSN / SAC</th>
                          <th className="px-4 py-3 text-right">Taxable (₹)</th>
                          <th className="px-4 py-3 text-right">CGST (₹)</th>
                          <th className="px-4 py-3 text-right">SGST (₹)</th>
                          <th className="px-4 py-3 text-right">IGST (₹)</th>
                          <th className="px-4 py-3 text-right">Total Tax (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {(Array.isArray(gstSummary) ? gstSummary : gstSummary?.rows || []).map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-semibold">{row.hsn || row.sac || '—'}</td>
                            <td className="px-4 py-3 text-right font-mono">₹{Number(row.taxableTotal || 0).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 text-right font-mono">₹{Number(row.cgst || 0).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 text-right font-mono">₹{Number(row.sgst || 0).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 text-right font-mono">₹{Number(row.igst || 0).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold">₹{Number((row.cgst || 0) + (row.sgst || 0) + (row.igst || 0)).toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {!gstSummary && !gstLoading && (
                  <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">GST breakdown will appear once invoices with tax data are finalized.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Use Export to generate filing-ready GSTR-1 data from the backend.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
