import React, { useState, useEffect } from 'react';
import {
  Wallet,
  CreditCard,
  FileText,
  Download,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Filter
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';

export default function PayoutsLedgerPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ ledgers: [], batches: [], walletSummary: {} });
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function loadPayouts() {
      setLoading(true);
      try {
        const res = await hotelApi.getPayoutLedger();
        if (res) setData(res);
      } catch (e) {
        console.warn('Payouts load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadPayouts();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleDownloadCsv = () => {
    const headers = 'Booking,Guest,Date,Payment Mode,Gross (Rs),Discount,Commission %,Commission GST 18%,Tax Deduction,Net Payable (Rs),Status\n';
    const rows = (data.ledgers || []).map(l =>
      `"${l.bookingNumber}","${l.guestName}","${l.date}","${l.paymentMode}",${l.grossAmount},${l.discountAmount},${l.commissionRate}%,${l.commissionGst},${l.taxDeduction},${l.netPayable},"${l.status}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotel-commission-statement-${new Date().toISOString().slice(0, 7)}.csv`;
    a.click();
    showToast('Monthly Commission & Payout Statement exported (CSV)!');
  };

  const filteredLedgers = (data.ledgers || []).filter(l =>
    (l.guestName || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.bookingNumber || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <HotelNavHeader />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 12: Finance & Payouts
              </span>
              <span className="text-xs font-semibold text-slate-400">• Double-Entry Commission Ledger</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">OTA App Payouts & Commission Ledger</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Transparent per-booking settlement ledger, 18% GST on platform commission, running wallet, and bank UTR receipts.
            </p>
          </div>

          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Statement (CSV/PDF)</span>
          </button>
        </div>

        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Financial KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Payout Balance</span>
            <div className="text-2xl font-black text-teal-700 mt-1">
              ₹{Number(data.walletSummary?.pendingSettlement || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Platform owes hotel (Batch closing Friday)</span>
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settled This Month</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              ₹{Number(data.walletSummary?.settledThisMonth || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-emerald-600 mt-1 font-semibold">Processed via NEFT / IMPS</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platform Commission (15%)</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              ₹{Number(data.walletSummary?.commissionRetained || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Waived for all verified No-Shows</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">GST on Commission (18%)</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              ₹{Number(data.walletSummary?.platformGstPaid || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">ITC Claimable under GSTR-2B</p>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search booking # or guest name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-teal-600"
              />
            </div>

            <div className="text-xs text-slate-500 font-semibold">
              Showing {filteredLedgers.length} financial ledger entries
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Booking / Guest</th>
                  <th className="py-3 px-3">Mode</th>
                  <th className="py-3 px-3 text-right">Gross</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Comm (15%)</th>
                  <th className="py-3 px-3 text-right">GST (18%)</th>
                  <th className="py-3 px-3 text-right">TDS (1%)</th>
                  <th className="py-3 px-4 text-right">Net Payable</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLedgers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="font-semibold text-slate-600">No payout ledger transactions found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Ledger entries are created automatically as customer bookings are processed.</p>
                    </td>
                  </tr>
                ) : (
                  filteredLedgers.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{l.guestName}</p>
                        <span className="text-[10px] font-mono text-slate-400">#{l.bookingNumber} • {l.date}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          l.paymentMode === 'APP_PREPAID'
                            ? 'bg-blue-50 text-blue-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}>
                          {l.paymentMode === 'APP_PREPAID' ? '💳 Prepaid' : '🏨 Pay at Hotel'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">₹{l.grossAmount}</td>
                      <td className="py-3 px-3 text-right text-rose-600 font-semibold">-₹{l.discountAmount}</td>
                      <td className="py-3 px-3 text-right text-slate-600">₹{Math.round(l.grossAmount * 0.15)}</td>
                      <td className="py-3 px-3 text-right text-slate-500">₹{l.commissionGst}</td>
                      <td className="py-3 px-3 text-right text-slate-500">₹{l.taxDeduction || 0}</td>
                      <td className="py-3 px-4 text-right font-black text-sm text-teal-800">
                        {l.netPayable < 0 ? (
                          <span className="text-amber-700">₹{Math.abs(l.netPayable)} (Due)</span>
                        ) : (
                          <span>₹{l.netPayable}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'SETTLED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Settlement Batches */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Bank Settlement Batches (Direct Account Payouts)</h3>
          {(!data.batches || data.batches.length === 0) ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center text-slate-400">
              <CreditCard className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
              <p className="font-semibold text-slate-600 text-xs">No bank settlement batches closed yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Automated settlement batches close on scheduled disbursement dates.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {data.batches.map((b) => (
                <div key={b.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{b.batchCode}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        b.status === 'SETTLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {b.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      UTR: <span className="font-mono font-semibold text-slate-700">{b.utrNumber}</span> • {b.bookingCount} bookings
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-base text-teal-900">₹{Number(b.totalAmount).toLocaleString('en-IN')}</span>
                    <p className="text-[10px] text-slate-400">{b.settledAt || 'Processing'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

