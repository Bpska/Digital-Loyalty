import React, { useState, useEffect } from 'react';
import {
  WifiOff,
  Wifi,
  Cloud,
  RefreshCw,
  Clock,
  Download,
  ShieldCheck,
  Server
} from 'lucide-react';

const OFFLINE_QUEUE_KEY = 'klyro_offline_sales';

const readQueue = () => {
  try {
    const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function OfflineBillingBannerPage() {
  const [offlineBills] = useState(readQueue);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const up = () => setIsOnline(true);
    const down = () => setIsOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  // Total pending
  const totalPendingAmount = offlineBills
    .filter((b) => b.status !== 'synced')
    .reduce((sum, b) => sum + (Number(b.amount || b.grandTotal || 0)), 0);

  const pendingCount = offlineBills.filter((b) => b.status !== 'synced').length;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(offlineBills, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'offline-bills-backup.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 text-slate-900 overflow-y-auto font-sans">
      {/* Pinned High-Visibility Offline Mode Alert Banner */}
      <div className={`${isOnline ? 'bg-teal-700' : 'bg-amber-600'} text-white p-4 shadow-sm shrink-0 flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-black/20 text-white shrink-0">
            {isOnline ? <Wifi className="w-6 h-6 text-amber-100" /> : <WifiOff className="w-6 h-6 text-amber-100" />}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-black text-white leading-tight">
                {isOnline ? 'Online: connected' : 'Offline: internet disconnected'}
              </h2>
            </div>
            <p className="text-xs text-amber-100 mt-0.5 font-medium">
              Offline billing and sync are not available yet.{' '}
              <strong className="underline decoration-white/60">{pendingCount} bills queued</strong> on this device.
            </p>
          </div>
        </div>

        {/* Banner Quick Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl text-xs">
            <div>
              <span className="text-[10px] text-amber-100 block uppercase font-bold">Queue Pending</span>
              <strong className="text-sm font-mono text-white">
                {pendingCount} bills (₹{totalPendingAmount.toFixed(2)})
              </strong>
            </div>
          </div>

          <button
            disabled
            title="Offline sync is not available yet"
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-900 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync (not available yet)</span>
          </button>
        </div>
      </div>

      {/* Operational Diagnostic Strip */}
      <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-600 shrink-0 shadow-2xs">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5 text-slate-800 font-semibold">
            <Server className="w-3.5 h-3.5 text-teal-600" />
            <span>Queue stored in this browser only</span>
          </span>
          <span className="text-slate-300">&bull;</span>
          <span className="flex items-center gap-1.5 text-amber-700 font-bold">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>No background sync worker</span>
          </span>
        </div>
      </div>

      {/* Main Workspace Content */}
      <div className="owner-page-container p-5 max-w-6xl w-full mx-auto space-y-4">
        {/* Offline Invoices Ledger Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900">Local Offline Bills Register</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bills queued on this device while offline. They cannot be synced to the server yet.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExport}
                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 border border-slate-200 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export JSON Backup</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Offline ID</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Customer / Context</th>
                  <th className="py-2.5 px-3">Items Summary</th>
                  <th className="py-2.5 px-3">Tender</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Sync Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {offlineBills.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 px-3 text-center text-slate-500 font-sans">
                      No offline bills queued.
                    </td>
                  </tr>
                )}
                {offlineBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-900">{bill.id}</td>
                    <td className="py-3 px-3 text-slate-500 font-sans">{bill.time}</td>
                    <td className="py-3 px-3 text-slate-800 font-sans font-medium">{bill.customer}</td>
                    <td className="py-3 px-3 text-slate-600 font-sans truncate max-w-[200px]">{bill.items}</td>
                    <td className="py-3 px-3 text-teal-700 font-sans font-bold">{bill.tender}</td>
                    <td className="py-3 px-3 text-right font-black text-slate-900">₹{Number(bill.amount || bill.grandTotal || 0).toFixed(2)}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-sans font-bold text-[10px]">
                        <Clock className="w-3 h-3 text-amber-600" /> Queued
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className="text-slate-400 font-sans text-[11px]">Sync not available</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Offline status notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-1.5 shadow-2xs">
            <ShieldCheck className="w-5 h-5 text-teal-600 mb-1" />
            <h4 className="text-xs font-black text-slate-900">Invoice numbering</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
              Tax invoice numbers are issued by the server when a sale is finalized online. Offline numbering is not available yet.
            </p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-1.5 shadow-2xs">
            <Cloud className="w-5 h-5 text-teal-600 mb-1" />
            <h4 className="text-xs font-black text-slate-900">Sync to server</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
              Server-side sync needs a registered offline terminal with a device secret, which is not set up in this app yet. Queued bills are kept for reference and export only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
