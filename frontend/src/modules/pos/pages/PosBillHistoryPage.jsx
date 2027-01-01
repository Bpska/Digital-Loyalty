import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  History,
  ReceiptIndianRupee as Receipt,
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
  IndianRupee as DollarSign,
  TrendingUp,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';
import PosHeaderMenu from '../components/PosHeaderMenu';
import CafeTaxInvoiceReceipt from '../components/CafeTaxInvoiceReceipt';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import RefundBillDialog from '../components/RefundBillDialog';
import { printCreditNote } from '../utils/printCreditNote';

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function PosBillHistoryPage() {
  const navigate = useNavigate();
  const { getActiveBranch, businessCategory } = useMockSessionStore();
  const userCategory = useAuthStore((s) => s.user?.businessCategory || s.user?.business?.category);
  const t = (text) => brandFoodPanelText(text, businessCategory || userCategory || 'CAFE');
  const activeBranch = getActiveBranch();

  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [refundBill, setRefundBill] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'CASH' | 'UPI' | 'CARD'
  const [dateFilter, setDateFilter] = useState('ALL'); // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH'

  // Fetch Bills from backend API and sync with local storage
  // Background refreshes keep the table on screen; only the first load shows the loader.
  const fetchBills = async (isManual = false, quiet = false) => {
    if (isManual) setRefreshing(true);
    else if (!quiet) setLoading(true);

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
    } catch { }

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
        // Refund state only ever comes from the server.
        combinedMap.set(key, { ...b, ...existing, id: b.id, refunded: b.refunded, canRefund: b.canRefund, refundReason: b.refundReason, creditNote: b.creditNote });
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
    const interval = setInterval(() => fetchBills(false, true), 5000);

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

  // KPIs count money kept, so refunded bills are left out.
  const kept = useMemo(() => bills.filter((b) => !b.refunded), [bills]);
  const totalRevenue = useMemo(() => {
    return kept.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [kept]);

  const todayRevenue = useMemo(() => {
    const todayStr = new Date().toDateString();
    return kept
      .filter((b) => new Date(b.createdAt || b.date).toDateString() === todayStr)
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [kept]);

  const cashRevenue = useMemo(() => {
    return kept
      .filter((b) => (b.paymentMode || '').toUpperCase().includes('CASH'))
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [kept]);

  const upiRevenue = useMemo(() => {
    return kept
      .filter((b) => (b.paymentMode || '').toUpperCase().includes('UPI'))
      .reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
  }, [kept]);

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
      if (bill.address || activeBranch?.addressLine1 || activeBranch?.address) {
        const addr = bill.address || [activeBranch?.addressLine1, activeBranch?.addressLine2, activeBranch?.city, activeBranch?.state, activeBranch?.postalCode].filter(Boolean).join(', ') || activeBranch?.address;
        const addrLines = doc.splitTextToSize(String(addr), pageWidth - 10);
        doc.text(addrLines, pageWidth / 2, y, { align: 'center' });
        y += addrLines.length * 3.8;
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
        doc.text(`${price.toFixed(2)}`, 58, y, { align: 'right' });
        doc.text(`${itemLinePrice.toFixed(2)}`, pageWidth - 5, y, { align: 'right' });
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
    <div className="owner-page-container w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-4">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div>
          <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252] mb-1.5">
            <span className="text-[#4A200D] font-bold">{t('☕ Café Operations')}</span>
            <span>/</span>
            <span className="text-[#6F5444]">POS & Billing System</span>
            <span>/</span>
            <span className="text-[#2B1409] font-extrabold">Bill History</span>
          </PageBreadcrumbTrail>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#4A1D0A] tracking-tight">
              {t('Café POS Bill History')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold">
              <History className="w-3.5 h-3.5 text-[#16A34A]" />
              Sales & Invoices Ledger
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
            Complete transaction history for all customer dining table orders & counter bills with instant PDF downloads and printing.
          </p>
        </div>

        {/* Action Menu */}
        <PosHeaderMenu
          extraAction={
            <button
              type="button"
              onClick={() => fetchBills(true)}
              disabled={refreshing}
              className="h-8 w-8 rounded-xl bg-[#FFFDFB] hover:bg-[#FFF3E6] border border-[#E5D2C0] text-[#4A200D] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
              title="Refresh bills"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#8B3E12]' : ''}`} />
            </button>
          }
          items={[
            { label: 'Tables Billing', to: '/pos/tables', icon: UtensilsCrossed },
            { label: 'Counter Items Bill', to: '/pos/items', icon: ShoppingBag },
          ]}
        />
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
                className={`px-2.5 py-1 rounded-lg transition-all ${paymentFilter === mode ? 'bg-white text-purple-700 shadow-2xs' : 'hover:text-slate-900'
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
                className={`px-2.5 py-1 rounded-lg transition-all ${dateFilter === d.id ? 'bg-white text-purple-700 shadow-2xs' : 'hover:text-slate-900'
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
            onClick={() => navigate('/pos/items')}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors"
          >
            <span>Create First Bill</span>
          </button>
        </div>
      ) : (
        <>
        {/* Phones get one card per bill; the wide table needs sideways scrolling there. */}
        <ul className="space-y-2 sm:hidden">
          {filteredBills.map((bill) => (
            <li key={bill.invoiceNo || bill.id} className="rounded-2xl border border-slate-200 bg-white p-3">
              <button type="button" onClick={() => setSelectedBill(bill)} className="flex w-full items-start justify-between gap-3 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-900">{bill.tableName || 'Counter'}</span>
                  <span className="block truncate text-[11px] text-slate-500">{bill.invoiceNo}</span>
                  <span className="block text-[11px] text-slate-500">{bill.date} • {bill.time} • {bill.paymentMode || 'CASH'}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-base font-black text-slate-900">₹{Number(bill.grandTotal || 0).toFixed(2)}</span>
                  <span className={`text-[10px] font-extrabold uppercase ${bill.refunded ? 'text-rose-600' : 'text-emerald-600'}`}>{bill.refunded ? 'Refunded' : 'Paid'}</span>
                </span>
              </button>
              <div className="mt-2 flex gap-2 border-t border-slate-100 pt-2">
                <button type="button" onClick={() => setSelectedBill(bill)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"><Eye className="h-4 w-4" />Receipt</button>
                <button type="button" onClick={() => handleDownloadPdf(bill)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"><Download className="h-4 w-4" />PDF</button>
                {bill.creditNote && <button type="button" onClick={() => printCreditNote(bill.creditNote, bill)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">Credit note</button>}
                {bill.canRefund && <button type="button" onClick={() => setRefundBill(bill)} aria-label={`Cancel and refund ${bill.invoiceNo}`} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 text-xs font-bold text-rose-700"><RotateCcw className="h-4 w-4" />Refund</button>}
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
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
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${(bill.paymentMode || '').toUpperCase().includes('UPI')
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
                        <span className={`text-[10px] font-extrabold uppercase ${bill.refunded ? 'text-rose-600' : 'text-emerald-600'}`} title={bill.refundReason || undefined}>{bill.refunded ? 'Refunded' : 'Paid'}</span>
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

                          {bill.creditNote && (
                            <button type="button" onClick={() => printCreditNote(bill.creditNote, bill)} className="inline-flex items-center gap-1 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold transition-colors" title="Print credit note" aria-label={`Print credit note for ${bill.invoiceNo}`}>
                              <Printer className="w-3.5 h-3.5" />Credit note
                            </button>
                          )}
                          {bill.canRefund && (
                            <button
                              type="button"
                              onClick={() => setRefundBill(bill)}
                              className="inline-flex items-center gap-1 p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold transition-colors"
                              title="Cancel and refund"
                              aria-label={`Cancel and refund ${bill.invoiceNo}`}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {refundBill && <RefundBillDialog bill={refundBill} onClose={() => setRefundBill(null)} onRefunded={() => fetchBills(true)} />}

      {/* ── DETAIL RECEIPT MODAL (MATCHES REFERENCE BILL FORMAT EXACTLY) ── */}
      {selectedBill && (
        <CafeTaxInvoiceReceipt
          receipt={{
            ...selectedBill,
            branchName: selectedBill.branchName || activeBranch?.name || '',
            address: selectedBill.address || [activeBranch?.addressLine1, activeBranch?.addressLine2, activeBranch?.city, activeBranch?.state, activeBranch?.postalCode].filter(Boolean).join(', ') || activeBranch?.address || '',
            phone: selectedBill.phone || activeBranch?.phone || '',
            gstin: selectedBill.gstin || '',
            tableName: selectedBill.tableName || 'Takeaway / Counter Sale',
            area: selectedBill.area || 'Counter Takeaway',
            customerName: selectedBill.customerName || (selectedBill.customerPhone && selectedBill.customerPhone !== 'Walk-in Guest' ? selectedBill.customerPhone : 'Valued Customer'),
            cashier: selectedBill.cashier || 'Staff',
            cgstAmount: selectedBill.cgstAmount !== undefined ? selectedBill.cgstAmount : ((Number(selectedBill.gstAmount || 0)) / 2).toFixed(2),
            sgstAmount: selectedBill.sgstAmount !== undefined ? selectedBill.sgstAmount : ((Number(selectedBill.gstAmount || 0)) / 2).toFixed(2)
          }}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </div>
  );
}
