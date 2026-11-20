import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Receipt,
  Search,
  Filter,
  Printer,
  Download,
  Eye,
  Calendar,
  Clock,
  User,
  Phone,
  CreditCard,
  Banknote,
  QrCode,
  ArrowLeft,
  UtensilsCrossed,
  ShoppingBag,
  CheckCircle2,
  RefreshCw,
  X,
  FileText,
  DollarSign,
  TrendingUp,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function PosBillHistoryPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'CASH' | 'UPI' | 'CARD'
  const [dateFilter, setDateFilter] = useState('ALL'); // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH'

  // Fetch Bills from backend API and sync with local storage
  const fetchBills = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    let apiBills = [];
    try {
      if (activeBranch?.id) {
        const res = await restaurantApi.getBills({ branchId: activeBranch.id });
        const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        apiBills = list;
      }
    } catch (err) {
      console.warn('Could not fetch bills from backend API:', err);
    }

    // Merge with local storage invoices
    let localBills = [];
    try {
      const stored = localStorage.getItem(tenantStorageKey('heylane_invoices'));
      if (stored) {
        localBills = JSON.parse(stored);
      }
    } catch {}

    // Combine & deduplicate by invoiceNo or id
    const combinedMap = new Map();

    localBills.forEach((b) => {
      const key = b.invoiceNo || b.id;
      if (key) combinedMap.set(key, b);
    });

    apiBills.forEach((b) => {
      const key = b.invoiceNo || b.id;
      if (key) {
        // If already exists from local, prefer local details if more complete, or merge
        const existing = combinedMap.get(key);
        combinedMap.set(key, { ...b, ...existing });
      }
    });

    const combinedList = Array.from(combinedMap.values()).sort((a, b) => {
      const tA = new Date(a.createdAt || a.date || 0).getTime();
      const tB = new Date(b.createdAt || b.date || 0).getTime();
      return tB - tA;
    });

    setBills(combinedList);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchBills();

    // Auto-poll new bills every 5 seconds
    const interval = setInterval(fetchBills, 5000);

    const handleStorage = (e) => {
      if (e.key === tenantStorageKey('heylane_invoices')) {
        fetchBills();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('heylane_table_updated', fetchBills);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('heylane_table_updated', fetchBills);
    };
  }, [activeBranch?.id]);

  // Filtered Bills
  const filteredBills = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();

    return bills.filter((b) => {
      // Payment Filter
      if (paymentFilter !== 'ALL') {
        const pMode = (b.paymentMode || '').toUpperCase();
        if (paymentFilter === 'CASH' && !pMode.includes('CASH')) return false;
        if (paymentFilter === 'UPI' && !pMode.includes('UPI')) return false;
        if (paymentFilter === 'CARD' && !pMode.includes('CARD')) return false;
      }

      // Date Filter
      if (dateFilter !== 'ALL') {
        const billDate = new Date(b.createdAt || b.date);
        if (dateFilter === 'TODAY') {
          if (billDate.toDateString() !== todayStr) return false;
        } else if (dateFilter === 'WEEK') {
          const diffDays = (now.getTime() - billDate.getTime()) / (1000 * 3600 * 24);
          if (diffDays > 7) return false;
        } else if (dateFilter === 'MONTH') {
          if (billDate.getMonth() !== now.getMonth() || billDate.getFullYear() !== now.getFullYear()) return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const invoiceNo = (b.invoiceNo || '').toLowerCase();
        const tableName = (b.tableName || '').toLowerCase();
        const customerPhone = (b.customerPhone || '').toLowerCase();
        const customerName = (b.customerName || '').toLowerCase();
        const itemsText = (b.items || []).map((i) => i.name || '').join(' ').toLowerCase();

        return (
          invoiceNo.includes(q) ||
          tableName.includes(q) ||
          customerPhone.includes(q) ||
          customerName.includes(q) ||
          itemsText.includes(q)
        );
      }

      return true;
    });
  }, [bills, paymentFilter, dateFilter, searchQuery]);

  // KPIs
  const totalRevenue = useMemo(() => {
    return bills.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [bills]);

  const todayRevenue = useMemo(() => {
    const todayStr = new Date().toDateString();
    return bills
      .filter((b) => new Date(b.createdAt || b.date).toDateString() === todayStr)
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [bills]);

  const cashRevenue = useMemo(() => {
    return bills
      .filter((b) => (b.paymentMode || '').toUpperCase().includes('CASH'))
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [bills]);

  const upiRevenue = useMemo(() => {
    return bills
      .filter((b) => (b.paymentMode || '').toUpperCase().includes('UPI'))
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [bills]);

  // Download Bill PDF
  const handleDownloadPdf = (bill) => {
    if (!bill) return;
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200]
      });
      const pageWidth = 80;
      let y = 10;

      // Header: Store Name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text((bill.branchName || activeBranch?.name || 'CAFE & LOUNGE').toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('OFFICIAL GST / TAX INVOICE', pageWidth / 2, y, { align: 'center' });
      y += 4;
      if (bill.address || activeBranch?.addressLine1) {
        const addr = bill.address || activeBranch?.addressLine1;
        doc.text(addr.slice(0, 42), pageWidth / 2, y, { align: 'center' });
        y += 4;
      }
      if (bill.gstin) {
        doc.setFont('helvetica', 'bold');
        doc.text(`GSTIN: ${bill.gstin}`, pageWidth / 2, y, { align: 'center' });
        y += 5;
      }

      // Divider
      doc.setDrawColor(180, 180, 180);
      doc.setLineDashPattern([1, 1], 0);
      doc.line(5, y, pageWidth - 5, y);
      y += 5;

      // Invoice info
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`Invoice No: ${bill.invoiceNo}`, 5, y);
      y += 4;
      doc.text(`Table: ${bill.tableName || 'Counter'} (${bill.area || 'Dine-In'})`, 5, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.text(`Date & Time: ${bill.date || ''} • ${bill.time || ''}`, 5, y);
      y += 4;

      if (bill.customerName && bill.customerName !== 'Valued Guest' && bill.customerName !== 'Walk-in') {
        doc.text(`Customer Name: ${bill.customerName}`, 5, y);
        y += 4;
      }
      if (bill.customerPhone && bill.customerPhone !== 'Walk-in Guest') {
        doc.text(`Customer Phone: ${bill.customerPhone}`, 5, y);
        y += 4;
      }
      doc.text(`Payment Mode: ${bill.paymentMode || 'PAID'} (PAID)`, 5, y);
      y += 5;

      // Items Table Header
      doc.line(5, y, pageWidth - 5, y);
      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.text('ITEM', 5, y);
      doc.text('QTY', 42, y, { align: 'right' });
      doc.text('RATE', 58, y, { align: 'right' });
      doc.text('TOTAL', pageWidth - 5, y, { align: 'right' });
      y += 2;
      doc.line(5, y, pageWidth - 5, y);
      y += 4;

      // Items Rows
      doc.setFont('helvetica', 'normal');
      const itemsList = bill.items || [];
      itemsList.forEach((it) => {
        const qty = Number(it.quantity || it.qty || 1);
        const price = Number(it.price || 0);
        const itemLinePrice = price * qty;
        const itemName = doc.splitTextToSize(String(it.name || it.title || 'Item'), 28)[0];
        doc.text(itemName, 5, y);
        doc.text(`${qty}`, 42, y, { align: 'right' });
        doc.text(`${price.toFixed(0)}`, 58, y, { align: 'right' });
        doc.text(`${itemLinePrice.toFixed(0)}`, pageWidth - 5, y, { align: 'right' });
        y += 4.5;
      });

      // Divider
      doc.line(5, y, pageWidth - 5, y);
      y += 5;

      // Financials
      doc.setFont('helvetica', 'normal');
      doc.text('Subtotal:', 5, y);
      doc.text(`Rs. ${Number(bill.subtotal || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
      y += 4;

      if (bill.discountAmount > 0) {
        doc.text(`Discount:`, 5, y);
        doc.text(`-Rs. ${Number(bill.discountAmount || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
      }

      if (bill.gstAmount > 0) {
        doc.text(`CGST (${((bill.gstRate || 0) / 2).toFixed(1)}%):`, 5, y);
        doc.text(`Rs. ${bill.cgstAmount || (bill.gstAmount / 2).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
        doc.text(`SGST (${((bill.gstRate || 0) / 2).toFixed(1)}%):`, 5, y);
        doc.text(`Rs. ${bill.sgstAmount || (bill.gstAmount / 2).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
        y += 4;
      }

      // Grand Total
      doc.line(5, y, pageWidth - 5, y);
      y += 5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('GRAND TOTAL:', 5, y);
      doc.text(`Rs. ${Number(bill.grandTotal || 0).toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
      y += 7;

      // Footer
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Thank you for dining with us!', pageWidth / 2, y, { align: 'center' });
      y += 3.5;
      doc.text('Please visit again • Have a great day!', pageWidth / 2, y, { align: 'center' });

      doc.save(`Bill_${bill.invoiceNo || 'Receipt'}.pdf`);
    } catch (e) {
      console.error('Failed to generate PDF:', e);
      window.print();
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>2. POS & Billing System</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Bill History</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Café POS Bill History
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-[11px] font-extrabold uppercase">
              <History className="w-3.5 h-3.5 text-purple-600" />
              Sales & Invoices Ledger
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete transaction history for all customer dining table orders & counter bills with instant PDF downloads and printing.
          </p>
        </div>

        {/* Action Buttons: Quick Navigation */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/pos/tables')}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-extrabold rounded-xl shadow-2xs transition-colors"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
            <span>Tables Billing</span>
          </button>

          <button
            onClick={() => navigate('/pos/bill')}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl shadow-sm transition-all"
          >
            <Receipt className="w-4 h-4" />
            <span>+ New Bill Checkout</span>
          </button>

          <button
            onClick={() => fetchBills(true)}
            disabled={refreshing}
            className="p-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl shadow-2xs transition-colors"
            title="Refresh bills"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-purple-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── KPI STATS CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Total Bills</span>
          <div className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-purple-600" />
            <span>{bills.length}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Recorded in database</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Total Sales</span>
          <div className="text-2xl font-black text-emerald-700 mt-1 flex items-center gap-1.5">
            <span>{formatINR(totalRevenue)}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Lifetime paid bills</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Today's Sales</span>
          <div className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-1.5">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span>{formatINR(todayRevenue)}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Cleared today</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">UPI vs Cash</span>
          <div className="text-base font-black text-slate-900 mt-1 flex items-center justify-between">
            <span className="text-indigo-600 text-xs font-bold">UPI: {formatINR(upiRevenue)}</span>
            <span className="text-emerald-700 text-xs font-bold">Cash: {formatINR(cashRevenue)}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Tender breakdown</p>
        </div>
      </div>

      {/* ── FILTER & SEARCH BAR ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice number, table name, customer phone, or item..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Payment Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            {['ALL', 'CASH', 'UPI', 'CARD'].map((mode) => (
              <button
                key={mode}
                onClick={() => setPaymentFilter(mode)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  paymentFilter === mode ? 'bg-white text-purple-700 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                {mode === 'ALL' ? 'All Modes' : mode}
              </button>
            ))}
          </div>

          {/* Date Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
            {[
              { id: 'ALL', label: 'All Dates' },
              { id: 'TODAY', label: 'Today' },
              { id: 'WEEK', label: '7 Days' },
              { id: 'MONTH', label: 'This Month' }
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setDateFilter(d.id)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  dateFilter === d.id ? 'bg-white text-purple-700 shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── BILLS LIST TABLE ── */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 text-sm">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-600" />
          <span>Loading bill history...</span>
        </div>
      ) : filteredBills.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
            <Receipt className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-extrabold text-slate-800">No Bills Recorded Yet</h4>
            <p className="text-xs text-slate-500 max-w-sm">
              Bills created and paid at the counter or tables will automatically appear here with full itemized details.
            </p>
          </div>
          <button
            onClick={() => navigate('/pos/bill')}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors"
          >
            <span>Create First Bill</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-black uppercase text-slate-500 tracking-wider">
                  <th className="py-3.5 px-4">Invoice / Time</th>
                  <th className="py-3.5 px-4">Table / Area</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items Summary</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4 text-right">Grand Total</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredBills.map((bill) => {
                  const itemsCount = (bill.items || []).reduce(
                    (sum, i) => sum + (Number(i.quantity || i.qty) || 1),
                    0
                  );
                  const itemsPreview = (bill.items || [])
                    .map((i) => `${i.name} × ${i.quantity || i.qty || 1}`)
                    .slice(0, 2)
                    .join(', ');

                  return (
                    <tr
                      key={bill.invoiceNo || bill.id}
                      className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                      onClick={() => setSelectedBill(bill)}
                    >
                      <td className="py-3.5 px-4 font-mono">
                        <div className="font-extrabold text-slate-900 group-hover:text-purple-600 transition-colors">
                          {bill.invoiceNo}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {bill.date} • {bill.time}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{bill.tableName || 'Counter'}</span>
                        <span className="text-[10px] text-slate-400">{bill.area || 'Dine-In'}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">
                          {bill.customerName || 'Walk-in'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {bill.customerPhone && bill.customerPhone !== 'Walk-in Guest'
                            ? bill.customerPhone
                            : 'Counter Guest'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="truncate block font-medium text-slate-600">
                          {itemsPreview || 'Order Items'}
                        </span>
                        <span className="text-[10px] text-purple-600 font-bold">
                          {itemsCount} total item{itemsCount === 1 ? '' : 's'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            (bill.paymentMode || '').toUpperCase().includes('UPI')
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : (bill.paymentMode || '').toUpperCase().includes('CARD')
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {bill.paymentMode || 'CASH'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono font-black text-sm text-slate-900 block">
                          ₹{Number(bill.grandTotal || 0).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-extrabold uppercase">Paid</span>
                      </td>

                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedBill(bill)}
                            className="p-1.5 bg-slate-100 hover:bg-purple-100 hover:text-purple-700 text-slate-600 rounded-lg transition-colors"
                            title="View Receipt"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBill(bill);
                              setTimeout(() => window.print(), 100);
                            }}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors"
                            title="Print Bill"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(bill)}
                            className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition-colors"
                            title="Download PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── DETAIL RECEIPT MODAL WITH PRINT & DOWNLOAD BUTTONS ── */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl relative text-slate-900 max-h-[92vh] flex flex-col overflow-hidden">
            <button
              onClick={() => setSelectedBill(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Printable Area */}
            <div id="printable-pos-bill" className="overflow-y-auto pr-1">
              <div className="text-center pb-3 border-b border-dashed border-slate-300 font-mono text-xs">
                <h4 className="font-black text-sm text-slate-900">
                  {selectedBill.branchName || activeBranch?.name || 'CAFE & LOUNGE'}
                </h4>
                <p className="text-[10px] text-slate-500">Official GST / Tax Invoice</p>
                <p className="text-[10px] text-slate-500">Invoice: {selectedBill.invoiceNo}</p>
                <p className="text-[10px] text-slate-500">
                  {selectedBill.date} • {selectedBill.time}
                </p>
              </div>

              <div className="py-2.5 font-mono text-xs space-y-1 border-b border-dashed border-slate-300">
                <div className="flex justify-between font-bold">
                  <span>Table / Location:</span>
                  <span>{selectedBill.tableName} ({selectedBill.area || 'Dine-In'})</span>
                </div>
                {selectedBill.customerName && selectedBill.customerName !== 'Walk-in' && selectedBill.customerName !== 'Valued Guest' && (
                  <div className="flex justify-between text-[11px] text-slate-900 font-extrabold">
                    <span>Customer Name:</span>
                    <span className="text-purple-700">{selectedBill.customerName}</span>
                  </div>
                )}
                {selectedBill.customerPhone && selectedBill.customerPhone !== 'Walk-in Guest' && (
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Customer Phone:</span>
                    <span>{selectedBill.customerPhone}</span>
                  </div>
                )}
                <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                  <span>Payment Status:</span>
                  <span className="uppercase">{selectedBill.paymentMode || 'PAID'} (SUCCESS)</span>
                </div>
              </div>

              {/* Items List */}
              <div className="py-3 font-mono text-xs space-y-1.5 border-b border-dashed border-slate-300">
                <div className="flex justify-between font-bold text-[11px] text-slate-400 pb-1 border-b border-slate-100">
                  <span>ITEM</span>
                  <span>QTY × RATE</span>
                  <span>AMOUNT</span>
                </div>
                {(selectedBill.items || []).map((it, i) => {
                  const qty = Number(it.quantity || it.qty || 1);
                  const price = Number(it.price || 0);
                  return (
                    <div key={i} className="flex justify-between text-[11px] text-slate-700">
                      <span className="font-medium max-w-[140px] truncate">{it.name}</span>
                      <span className="text-slate-400">{qty} × ₹{price}</span>
                      <span className="font-bold">₹{qty * price}</span>
                    </div>
                  );
                })}
              </div>

              {/* Financials */}
              <div className="py-2.5 font-mono text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>₹{Number(selectedBill.subtotal || 0).toFixed(2)}</span>
                </div>
                {selectedBill.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount:</span>
                    <span>-₹{Number(selectedBill.discountAmount || 0).toFixed(2)}</span>
                  </div>
                )}
                {selectedBill.gstAmount > 0 && (
                  <div className="flex justify-between text-slate-500 text-[10px]">
                    <span>GST (CGST + SGST):</span>
                    <span>₹{Number(selectedBill.gstAmount || 0).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-base text-slate-900 pt-1.5 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span>₹{Number(selectedBill.grandTotal || 0).toFixed(2)}</span>
                </div>
              </div>

              <div className="text-center pt-2 text-[10px] text-slate-400 border-t border-dashed border-slate-200">
                <p>Thank you for dining with us!</p>
                <p>Please visit again</p>
              </div>
            </div>

            {/* ── 2 ACTION BUTTONS: PRINT BILL & DOWNLOAD BILL (PDF) ── */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all hover:scale-[1.02]"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-400" />
                <span>Print Bill</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedBill)}
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all hover:scale-[1.02]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Stylesheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-pos-bill, #printable-pos-bill * {
            visibility: visible;
          }
          #printable-pos-bill {
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%) scale(1.1);
            box-shadow: none;
            border: none;
          }
        }
      `}</style>
    </div>
  );
}
