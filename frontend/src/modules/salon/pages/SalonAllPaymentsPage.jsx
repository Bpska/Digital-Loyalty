import { StaffLink as Link } from '@/shared/components/navigation/StaffLink';
import React, { useState, useEffect, useMemo } from 'react';

import {
  ReceiptIndianRupee as Receipt,
  IndianRupee,
  Calendar,
  Clock,
  User,
  Phone,
  Scissors,
  CheckCircle2,
  Search,
  Filter,
  Download,
  Printer,
  QrCode,
  Banknote,
  CreditCard,
  Sparkles,
  ArrowRight,
  TrendingUp,
  X,
  Building2,
  FileText
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { salonBookingService } from '../services/salonBookingService';

export default function SalonAllPaymentsPage() {
  const user = useAuthStore((s) => s.user);
  const salonName = user?.business?.name || user?.memberships?.[0]?.business?.name || 'Salon';
  const [payments, setPayments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL'); // ALL | CASH | UPI_QR | CARD
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadPayments = async () => {
    setPayments(salonBookingService.getPayments());
    const live = await salonBookingService.fetchLivePayments();
    if (live && Array.isArray(live)) {
      setPayments(live);
    }
  };

  useEffect(() => {
    loadPayments();
    const handleStorageChange = () => loadPayments();
    window.addEventListener('salon_payments_changed', handleStorageChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('salon_payments_changed', handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // ── FILTERED PAYMENTS ──
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        p.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.customerPhone.includes(searchQuery) ||
        p.serviceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.bookingNumber || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchMethod = methodFilter === 'ALL' || p.paymentMethod === methodFilter;

      return matchSearch && matchMethod;
    });
  }, [payments, searchQuery, methodFilter]);

  // ── REVENUE SUMMARY ──
  const summary = useMemo(() => {
    return salonBookingService.getPaymentsSummary();
  }, [payments]);

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="w-full space-y-5 pb-12 font-sans">
      {/* ── Top Header ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-4 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#C25216] border border-[#F5D8BC] text-xs font-extrabold mb-1">
            <Receipt className="w-3.5 h-3.5" />
            <span>4. Payments Subsection</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            All Salon Payments Ledger
          </h1>
          <p className="text-xs text-slate-500">
            Complete transaction history of all completed services, online QR payments, and counter collections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/salon/bookings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
          >
            <Calendar className="w-4 h-4 text-rose-500" />
            <span>Go to All Bookings</span>
          </Link>
          <button
            type="button"
            onClick={handlePrintReceipt}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-md transition-all active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Print Payments Sheet</span>
          </button>
        </div>
      </div>

      {/* ── KPI Revenue Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Metric 1: Total Revenue */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Collections</span>
            <p className="text-2xl font-black text-slate-900 mt-0.5 font-mono">
              ₹{summary.totalRevenue.toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] text-slate-500 font-semibold">{summary.totalTransactions} transactions</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2: UPI / QR Online */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">UPI / QR Payments</span>
            <p className="text-2xl font-black text-emerald-600 mt-0.5 font-mono">
              ₹{summary.upiRevenue.toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] text-emerald-600 font-semibold">Online Verified</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <QrCode className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3: Cash Collections */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Cash on Counter</span>
            <p className="text-2xl font-black text-amber-600 mt-0.5 font-mono">
              ₹{summary.cashRevenue.toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] text-amber-600 font-semibold">In Hand Register</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Banknote className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4: Today's Intake */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Today's Intake</span>
            <p className="text-2xl font-black text-rose-600 mt-0.5 font-mono">
              ₹{summary.todayRevenue.toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] text-rose-600 font-semibold">Today's Settlements</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone, receipt #, service..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold">
          {['ALL', 'UPI_QR', 'CASH', 'CARD'].map((mKey) => {
            const isSelected = methodFilter === mKey;
            const labels = {
              ALL: 'All Methods',
              UPI_QR: 'UPI / QR',
              CASH: 'Cash',
              CARD: 'POS Card'
            };
            return (
              <button
                key={mKey}
                onClick={() => setMethodFilter(mKey)}
                className={`px-3 py-1.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {labels[mKey]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── PAYMENTS TABLE ── */}
      {filteredPayments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Receipt className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900">No payment records found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Payments collected upon completing service appointments will automatically register in this master ledger.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-extrabold">
                  <th className="py-3.5 px-4">Receipt / Ref #</th>
                  <th className="py-3.5 px-4">Customer & Phone</th>
                  <th className="py-3.5 px-4">Service & Category</th>
                  <th className="py-3.5 px-4">Stylist</th>
                  <th className="py-3.5 px-4">Payment Method</th>
                  <th className="py-3.5 px-4 text-right">Amount (₹)</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((p) => {
                  const isUPI = p.paymentMethod === 'UPI_QR' || p.paymentMethod === 'UPI';
                  const isCash = p.paymentMethod === 'CASH';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Receipt & Booking Ref */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-black text-slate-900 block">
                          {p.receiptNumber}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {p.bookingNumber}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-4">
                        <span className="font-extrabold text-slate-800 block">
                          {p.customerName}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          +91 {p.customerPhone}
                        </span>
                      </td>

                      {/* Service */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">
                          {p.serviceName}
                        </span>
                        <span className="text-[10px] text-rose-600 font-semibold">
                          {p.serviceCategory}
                        </span>
                      </td>

                      {/* Stylist */}
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {p.staffName}
                      </td>

                      {/* Method Badge */}
                      <td className="py-3.5 px-4">
                        {isUPI && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <QrCode className="w-3 h-3 text-emerald-600" />
                            <span>UPI / QR</span>
                          </span>
                        )}
                        {isCash && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                            <Banknote className="w-3 h-3 text-amber-600" />
                            <span>Cash</span>
                          </span>
                        )}
                        {!isUPI && !isCash && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                            <CreditCard className="w-3 h-3 text-blue-600" />
                            <span>Card</span>
                          </span>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono font-black text-sm text-slate-900">
                          ₹{Number(p.amount).toLocaleString('en-IN')}
                        </span>
                        <span className="block text-[10px] text-emerald-600 font-bold uppercase">
                          ✓ Paid
                        </span>
                      </td>

                      {/* Date & Time */}
                      <td className="py-3.5 px-4 text-slate-600 text-xs">
                        <span className="block font-medium">{p.paymentDate}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{p.paymentTime}</span>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(p)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-xs font-bold transition-colors flex items-center gap-1 mx-auto"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-500" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── PRINTABLE BILL RECEIPT MODAL ── */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Official Salon Payment Voucher</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Receipt Card */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-4 text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <h4 className="font-black text-base text-slate-900 uppercase">{salonName}</h4>
                <p className="text-[11px] text-slate-500">Official Customer Payment Invoice</p>
                <p className="font-mono text-xs font-black text-rose-600 mt-1">{selectedReceipt.receiptNumber}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span className="font-mono text-slate-800">+91 {selectedReceipt.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Booking Ref:</span>
                  <span className="font-mono text-slate-800">{selectedReceipt.bookingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-bold text-slate-900">{selectedReceipt.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Attending Specialist:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.staffName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date & Time:</span>
                  <span className="text-slate-800">{selectedReceipt.paymentDate} at {selectedReceipt.paymentTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Mode:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.paymentMethod}</span>
                </div>
                {selectedReceipt.transactionRef && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reference:</span>
                    <span className="font-mono text-slate-600">{selectedReceipt.transactionRef}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="font-black text-sm text-slate-900">Net Amount Paid:</span>
                <span className="font-mono font-black text-lg text-emerald-600">
                  ₹{Number(selectedReceipt.amount).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

