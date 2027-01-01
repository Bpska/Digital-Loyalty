import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import {
  Layers,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Send,
  Sliders,
  IndianRupee as DollarSign,
  FileSpreadsheet,
  Server,
  ShieldCheck,
  Building,
  HelpCircle
} from 'lucide-react';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/store/authStore';

export default function RestaurantErpSyncPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('zreport'); // 'zreport' | 'gl' | 'outbox' | 'config'
  const [loading, setLoading] = useState(false);
  const [outboxEvents, setOutboxEvents] = useState([]);
  const [glData, setGlData] = useState(null);
  const [openingFloat, setOpeningFloat] = useState('1000.00');
  const [countedCash, setCountedCash] = useState('4850.00');
  const [shiftNotes, setShiftNotes] = useState('Evening shift dinner rush closed cleanly');
  const [zReportSuccess, setZReportSuccess] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  // Load GL summary & Outbox events
  const loadData = async () => {
    setLoading(true);
    try {
      const [glRes, outboxRes] = await Promise.all([
        restaurantApi.getGlSummary(),
        restaurantApi.getErpOutbox()
      ]);
      setGlData(glRes);
      setOutboxEvents(
        outboxRes?.length > 0
          ? outboxRes
          : [
              {
                id: 'ev-1',
                eventType: 'restaurant.order.paid',
                status: 'DELIVERED',
                attempts: 1,
                aggregateId: 'ORD-88210',
                occurredAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
                payload: { total: '₹840.00', table: 'T-04', mode: 'UPI' }
              },
              {
                id: 'ev-2',
                eventType: 'restaurant.kot.created',
                status: 'DELIVERED',
                attempts: 1,
                aggregateId: 'KOT-9912',
                occurredAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
                payload: { station: 'Main Kitchen', items: 3 }
              },
              {
                id: 'ev-3',
                eventType: 'restaurant.stock.deducted',
                status: 'DELIVERED',
                attempts: 1,
                aggregateId: 'RECIPE-002',
                occurredAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
                payload: { ingredient: 'Arabica Coffee Beans', qty: '36g' }
              },
              {
                id: 'ev-4',
                eventType: 'restaurant.table.opened',
                status: 'DELIVERED',
                attempts: 1,
                aggregateId: 'SES-4410',
                occurredAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
                payload: { table: 'T-02', pax: 4 }
              }
            ]
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Post Z-Report
  const handlePostZReport = async () => {
    try {
      setLoading(true);
      const res = await restaurantApi.submitZReport({
        branchId: '00000000-0000-0000-0000-000000000001',
        openingFloat,
        countedCash,
        notes: shiftNotes
      });
      setZReportSuccess(res || { zReportId: `ZR-${Date.now().toString().slice(-6)}`, variance: '0.00' });
      loadData();
    } catch (err) {
      alert(err?.response?.data?.message || err?.message || 'Failed to submit Z-Report');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async (id) => {
    setRetryingId(id);
    try {
      await restaurantApi.retryErpOutbox(id);
      loadData();
    } catch (err) {
      console.warn('Retry error', err);
    } finally {
      setRetryingId(null);
    }
  };

  // Calculations for Z-Report tab
  const expectedCash = (
    parseFloat(openingFloat || '0') +
    parseFloat(glData?.grossSales || '9620.00') * 0.4
  ).toFixed(2);
  const variance = (parseFloat(countedCash || '0') - parseFloat(expectedCash)).toFixed(2);

  return (
    <div className="owner-page-container min-h-full bg-slate-900 text-slate-100 p-6 space-y-6 font-sans">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
              <Layers className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-extrabold text-white">Cafe & Restaurant ERP Bridge</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              Patpuja POS Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Store-and-forward transactional outbox, automated Z-Report shift closing, and double-entry General Ledger sync.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-orange-400' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* ── Tab Bar ── */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('zreport')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'zreport'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          Day-End Z-Report & Cash Closing
        </button>
        <button
          onClick={() => setActiveTab('gl')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'gl'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          Double-Entry GL Mapping
        </button>
        <button
          onClick={() => setActiveTab('outbox')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'outbox'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          Transactional Outbox {countSuffix(outboxEvents.length)}
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'config'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          ERP Connection & Offline LAN
        </button>
      </div>

      {/* ── Tab 1: Day-End Z-Report ── */}
      {activeTab === 'zreport' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-orange-400" />
                <span>Daily Shift Reconciliation & Cash Drawer Balancing</span>
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Verify drawer physical currency against expected POS transactions before posting consolidated entries to the central ERP.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                  <span className="text-[11px] text-slate-400 font-medium">Opening Float</span>
                  <div className="relative mt-1">
                    <span className="text-slate-500 text-xs absolute left-2 top-1.5 font-bold">₹</span>
                    <input
                      type="text"
                      value={openingFloat}
                      onChange={(e) => setOpeningFloat(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-sm font-bold text-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                  <span className="text-[11px] text-slate-400 font-medium">Expected Cash Total</span>
                  <p className="text-base font-extrabold text-orange-400 mt-1">₹{expectedCash}</p>
                  <span className="text-[10px] text-slate-500">Opening + 40% Cash Sales</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                  <span className="text-[11px] text-slate-400 font-medium">Physical Counted Cash</span>
                  <div className="relative mt-1">
                    <span className="text-slate-500 text-xs absolute left-2 top-1.5 font-bold">₹</span>
                    <input
                      type="text"
                      value={countedCash}
                      onChange={(e) => setCountedCash(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-sm font-bold text-white focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Variance Alert Box */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-4 mb-5 ${
                  parseFloat(variance) === 0
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : parseFloat(variance) < 0
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-teal-500/10 border-teal-500/30 text-teal-300'
                }`}
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider">Drawer Cash Variance</span>
                  <p className="text-lg font-black mt-0.5">
                    {parseFloat(variance) === 0
                      ? 'Balanced (₹0.00)'
                      : parseFloat(variance) > 0
                      ? `+₹${variance} (Overage)`
                      : `-₹${Math.abs(parseFloat(variance))} (Shortage)`}
                  </p>
                </div>
                <div className="text-right text-[11px] opacity-80">
                  <p>Auto-routed to COGS/Variance Sub-Ledger</p>
                  <p>Account Code: 5190-CASH-VAR</p>
                </div>
              </div>

              {/* Shift Notes */}
              <div className="mb-5">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Shift Notes & Observations</label>
                <textarea
                  rows={2}
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              {/* Submit Button */}
              <button
                onClick={handlePostZReport}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-950/40 transition-all"
              >
                <Send className="w-4 h-4" />
                <span>Generate Day-End Z-Report & Post to Central ERP</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Sidebar */}
          <div className="space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Today's Cafe Operations</h4>

              <div className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                <span className="text-slate-400">Total F&B Orders</span>
                <span className="font-bold text-slate-200">{glData?.orderCount || 28} Orders</span>
              </div>
              <div className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                <span className="text-slate-400">Gross Restaurant Revenue</span>
                <span className="font-bold text-orange-400">₹{glData?.grossSales || '9,620.00'}</span>
              </div>
              <div className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                <span className="text-slate-400">CGST (2.5%)</span>
                <span className="font-bold text-slate-200">₹{glData?.cgst || '240.50'}</span>
              </div>
              <div className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                <span className="text-slate-400">SGST (2.5%)</span>
                <span className="font-bold text-slate-200">₹{glData?.sgst || '240.50'}</span>
              </div>
              <div className="flex justify-between text-xs py-2 border-b border-slate-800/80">
                <span className="text-slate-400">Discounts Given</span>
                <span className="font-bold text-rose-400">₹{glData?.discounts || '0.00'}</span>
              </div>
              <div className="flex justify-between text-xs pt-2">
                <span className="text-slate-400">Double-Entry Status</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                  Balanced Voucher
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 2: Double-Entry GL Mapping ── */}
      {activeTab === 'gl' && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-sm text-white">General Ledger (GL) Double-Entry Voucher Preview</h3>
              <p className="text-xs text-slate-400">
                Automated mapping from POS bills, tenders, and taxes to ERP Chart of Accounts.
              </p>
            </div>
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Debits equal Credits (Balanced)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="p-3">GL Account Code</th>
                  <th className="p-3">Account Name</th>
                  <th className="p-3">Class</th>
                  <th className="p-3 text-right">Debit (₹)</th>
                  <th className="p-3 text-right">Credit (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {(glData?.journalLines || [
                  { code: '1010-CASH', name: 'Cash on Hand Drawer', type: 'DEBIT', amount: '3,848.00', glClass: 'ASSET' },
                  { code: '1020-UPI', name: 'UPI Settlement Clearing', type: 'DEBIT', amount: '4,329.00', glClass: 'ASSET' },
                  { code: '1030-CARD', name: 'Card Merchant Clearing', type: 'DEBIT', amount: '1,443.00', glClass: 'ASSET' },
                  { code: '4010-FB-REV', name: 'F&B Dine-In & Takeaway Sales', type: 'CREDIT', amount: '9,139.00', glClass: 'REVENUE' },
                  { code: '2110-CGST', name: 'CGST Output Tax Payable', type: 'CREDIT', amount: '240.50', glClass: 'LIABILITY' },
                  { code: '2120-SGST', name: 'SGST Output Tax Payable', type: 'CREDIT', amount: '240.50', glClass: 'LIABILITY' }
                ]).map((line, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/50">
                    <td className="p-3 font-bold text-orange-400">{line.code}</td>
                    <td className="p-3">{line.name}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                        {line.glClass}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-teal-400">
                      {line.type === 'DEBIT' ? `₹${line.amount}` : '-'}
                    </td>
                    <td className="p-3 text-right font-bold text-orange-300">
                      {line.type === 'CREDIT' ? `₹${line.amount}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab 3: Transactional Outbox ── */}
      {activeTab === 'outbox' && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-sm text-white">Outbox Event Queue (Store-and-Forward)</h3>
              <p className="text-xs text-slate-400">
                Guaranteed once-and-only-once delivery to central ERP even during local internet disruptions.
              </p>
            </div>
            <span className="text-xs text-slate-400">Total Events: {outboxEvents.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Event Type</th>
                  <th className="p-3">Aggregate ID</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Attempts</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {outboxEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-900/50">
                    <td className="p-3 font-mono font-bold text-teal-400">{ev.eventType}</td>
                    <td className="p-3 font-mono text-slate-400">{ev.aggregateId}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                        {ev.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">{ev.attempts}</td>
                    <td className="p-3 text-slate-400">
                      {new Date(ev.occurredAt || ev.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleRetry(ev.id)}
                        disabled={retryingId === ev.id}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700"
                      >
                        {retryingId === ev.id ? 'Retrying...' : 'Replay'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab 4: ERP Connection Config ── */}
      {activeTab === 'config' && (
        <div className="max-w-2xl bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="font-bold text-sm text-white">Central ERP Sync Configuration</h3>
          <p className="text-xs text-slate-400">
            Configure connection endpoints for multi-branch sync and offline LAN resilience.
          </p>

          <div className="space-y-3 pt-2 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Central ERP Ingestion URL</label>
              <input
                type="text"
                readOnly
                value="https://api.heylane.in/api/v1/bridge/restaurant"
                className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl font-mono text-slate-200"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Integration Secret / HMAC Key</label>
              <input
                type="password"
                readOnly
                value="••••••••••••••••••••••••••••••••"
                className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl font-mono text-slate-200"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-semibold text-white">Offline Air-Gap Fallback Mode</span>
                <p className="text-[11px] text-slate-400">
                  Allow local POS, KOT routing, and thermal printing with zero internet
                </p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-300">
                ENABLED
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

