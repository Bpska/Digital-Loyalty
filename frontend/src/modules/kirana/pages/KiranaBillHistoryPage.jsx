import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  History,
  FileText,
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
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Zap,
  Smartphone,
  ReceiptIndianRupee as Receipt,
  Tag,
  X,
  Percent,
  Check
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuthStore } from '@/shared/store/authStore';
import { kiranaOrderService } from '../services/kiranaOrderService';

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export default function KiranaBillHistoryPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';
  const businessName = user?.business?.name || 'Shree Ganesh Kirana & Supermarket';

  // Real Database Bills State
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL'); // 'ALL' | 'INSTANT' | 'MOBILE'
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'CASH' | 'UPI' | 'CARD'
  const [dateRange, setDateRange] = useState('ALL'); // 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH'

  // Selected Bill for Modal Receipt View
  const [selectedBill, setSelectedBill] = useState(null);

  // Ref for receipt printing
  const printableReceiptRef = useRef(null);

  // ── 1. Fetch Real Confirmed Bills from Database ───────────────────────────
  const fetchBills = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const orders = await kiranaOrderService.getOrders(activeBusinessId);
      const ordersArray = Array.isArray(orders) ? orders : (orders?.orders || []);

      // Filter ONLY confirmed bills (status === 'BILLED' or 'COMPLETED' or has billNumber)
      const confirmedList = ordersArray.filter(
        (o) => o.status === 'BILLED' || o.status === 'COMPLETED' || o.billNumber
      );

      setBills(confirmedList);
    } catch (err) {
      console.error('Failed to load bill history:', err);
      setError('Could not load bill history from database.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, [activeBusinessId]);

  // Determine Source (Instant Bill vs Mobile Bill)
  const getBillSource = (bill) => {
    const notes = (bill.notes || '').toLowerCase();
    const orderNum = (bill.orderNumber || '').toLowerCase();
    if (notes.includes('instant') || notes.includes('counter') || !orderNum) {
      return 'INSTANT';
    }
    return 'MOBILE';
  };

  // Filtered Bills
  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    return bills.filter((b) => {
      // Source filter
      const source = getBillSource(b);
      if (sourceFilter === 'INSTANT' && source !== 'INSTANT') return false;
      if (sourceFilter === 'MOBILE' && source !== 'MOBILE') return false;

      // Payment filter
      if (paymentFilter !== 'ALL' && (b.paymentMethod || 'CASH').toUpperCase() !== paymentFilter) {
        return false;
      }

      // Date range filter
      if (dateRange !== 'ALL') {
        const billDateStr = (b.billedAt || b.createdAt || '').split('T')[0];
        if (dateRange === 'TODAY' && billDateStr !== todayStr) return false;
        if (dateRange === 'THIS_WEEK') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          if (billDateStr < weekAgo) return false;
        }
        if (dateRange === 'THIS_MONTH') {
          const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          if (!billDateStr.startsWith(monthPrefix)) return false;
        }
      }

      // Search query
      if (!q) return true;
      const matchBillNo = (b.billNumber || '').toLowerCase().includes(q);
      const matchOrderNo = (b.orderNumber || '').toLowerCase().includes(q);
      const matchCustomer = (b.customerName || '').toLowerCase().includes(q);
      const matchPhone = (b.customerPhone || '').toLowerCase().includes(q);
      return matchBillNo || matchOrderNo || matchCustomer || matchPhone;
    });
  }, [bills, searchQuery, sourceFilter, paymentFilter, dateRange]);

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const totalCount = filteredBills.length;
    const totalSales = filteredBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const totalTax = filteredBills.reduce((acc, b) => acc + (Number(b.taxAmount) || 0), 0);
    const cashSales = filteredBills
      .filter((b) => (b.paymentMethod || 'CASH').toUpperCase() === 'CASH')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const digitalSales = totalSales - cashSales;
    const avgBill = totalCount > 0 ? Math.round(totalSales / totalCount) : 0;

    return {
      totalCount,
      totalSales,
      totalTax,
      cashSales,
      digitalSales,
      avgBill
    };
  }, [filteredBills]);

  // ── Print Single Bill ────────────────────────────────────────────────────
  const handlePrintBill = (bill) => {
    setSelectedBill(bill);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // ── Download Bill PDF (jsPDF) ────────────────────────────────────────────
  const handleDownloadPDF = (bill) => {
    if (!bill) return;

    try {
      let itemsList = [];
      if (Array.isArray(bill.items)) {
        itemsList = bill.items;
      } else if (typeof bill.items === 'string') {
        try {
          itemsList = JSON.parse(bill.items) || [];
        } catch (e) {
          itemsList = [];
        }
      }

      const totalHeight = Math.max(160, 115 + itemsList.length * 6.5);
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, totalHeight]
      });

      const pageWidth = 80;
      let y = 0;

      // ── Dashboard Brand Header Banner (#004D39 Deep Forest Green with #007F5F Emerald Accent) ──
      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 15, 'F');
      doc.setFillColor(0, 127, 95);
      doc.rect(0, 15, pageWidth, 1.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(255, 255, 255);
      doc.text(businessName.toUpperCase(), pageWidth / 2, 7, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(232, 245, 233);
      doc.text('KIRANA & RETAIL SUPERMARKET COUNTER', pageWidth / 2, 11.5, { align: 'center' });

      y = 19;

      // GST Badge Pill (#E8F5E9 Mint with #A7F3D0 Border & #007F5F Text)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 5.5, 1.5, 1.5, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 5.5, 1.5, 1.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(0, 127, 95);
      doc.text('OFFICIAL GST / TAX INVOICE', pageWidth / 2, y + 3.8, { align: 'center' });
      y += 8.5;

      // Invoice info
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Invoice No: ${bill.billNumber || 'INV-KIR-2001'}`, 5, y);
      y += 3.8;
      if (bill.orderNumber) {
        doc.text(`Order Ref: ${bill.orderNumber}`, 5, y);
        y += 3.8;
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const dateStr = new Date(bill.billedAt || bill.createdAt || Date.now()).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      doc.text(`Date & Time: ${dateStr}`, 5, y);
      y += 3.8;

      if (bill.customerPhone && bill.customerPhone !== '+919999999999') {
        doc.text('Customer: ', 5, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 77, 57);
        const safeCustName = doc.splitTextToSize(String(bill.customerName || 'Customer'), 52)[0];
        doc.text(safeCustName, 20, y);
        y += 3.8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(`Phone: ${bill.customerPhone}`, 5, y);
        y += 3.8;
      }
      doc.text(`Payment: ${bill.paymentMethod || 'CASH'} (PAID)`, 5, y);
      y += 5;

      // Items Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(5, y, pageWidth - 10, 5.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(255, 255, 255);
      doc.text('ITEM', 7, y + 3.8);
      doc.text('QTY', 42, y + 3.8, { align: 'right' });
      doc.text('RATE', 56, y + 3.8, { align: 'right' });
      doc.text('TOTAL', pageWidth - 7, y + 3.8, { align: 'right' });
      y += 5.5;

      // Items Rows
      itemsList.forEach((it, idx) => {
        const itemLinePrice = (Number(it.price) || 0) * (Number(it.quantity || it.qty) || 1);
        const itemName = doc.splitTextToSize(String(it.name || it.title || 'Item'), 28)[0];

        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(5, y, pageWidth - 10, 4.5, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(15, 23, 42);
        doc.text(itemName, 7, y + 3.2);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(`${it.quantity || it.qty || 1}`, 42, y + 3.2, { align: 'right' });
        doc.text(`Rs.${it.price}`, 56, y + 3.2, { align: 'right' });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 77, 57);
        doc.text(`Rs.${itemLinePrice.toFixed(2)}`, pageWidth - 7, y + 3.2, { align: 'right' });
        y += 4.5;
      });

      // Divider
      y += 1.5;
      doc.setDrawColor(209, 231, 221);
      doc.line(5, y, pageWidth - 5, y);
      y += 4;

      // Financial Summary
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Subtotal:', 42, y, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      doc.text(`Rs.${Number(bill.subtotal || bill.totalAmount || 0).toFixed(2)}`, pageWidth - 7, y, { align: 'right' });
      y += 3.8;

      if (bill.gstRate) {
        doc.setTextColor(100, 116, 139);
        doc.text(`GST (${bill.gstRate}%):`, 42, y, { align: 'right' });
        doc.setTextColor(15, 23, 42);
        doc.text(`+ Rs.${Number(bill.taxAmount || 0).toFixed(2)}`, pageWidth - 7, y, { align: 'right' });
        y += 4.2;
      }

      // Grand Total Highlight Box (#E8F5E9 Mint with #007F5F Border)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(5, y, pageWidth - 10, 8.5, 1.5, 1.5, 'F');
      doc.setDrawColor(0, 127, 95);
      doc.roundedRect(5, y, pageWidth - 10, 8.5, 1.5, 1.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(0, 77, 57);
      doc.text('GRAND TOTAL:', 8, y + 5.5);

      doc.setFontSize(10.5);
      doc.setTextColor(0, 127, 95);
      doc.text(`Rs.${Number(bill.totalAmount || 0).toFixed(2)}`, pageWidth - 7, y + 5.5, { align: 'right' });
      y += 12.5;

      // Footer
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(0, 127, 95);
      doc.text('THANK YOU FOR SHOPPING WITH US!', pageWidth / 2, y, { align: 'center' });
      y += 3.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Visit Again! Digital Loyalty App Powered', pageWidth / 2, y, { align: 'center' });

      // Save PDF
      const fileName = `Bill_${bill.billNumber || 'Invoice'}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error('PDF error:', err);
      alert('Error downloading PDF bill. You can print bill directly.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16 text-slate-800">
      {/* ── TOP NAV HEADER ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/kirana/dashboard"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              title="Back to Kirana Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                  <span>Bill History</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                    Confirmed Invoices
                  </span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {businessName} &bull; Section 2 Instant & Mobile Bill Records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kirana/instant-bill"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100 transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              <span>Instant Bill</span>
            </Link>

            <Link
              to="/kirana/mobile-bill"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-300 bg-blue-50 text-blue-800 font-bold text-xs hover:bg-blue-100 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
              <span>Mobile Bill</span>
            </Link>

            <Link
              to="/kirana/dashboard"
              className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {/* ── KPI METRICS CARDS ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Confirmed Bills</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {summaryMetrics.totalCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Recorded in database</div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/30 p-4 shadow-2xs">
            <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Total Sales</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
              {formatINR(summaryMetrics.totalSales)}
            </div>
            <div className="text-[11px] text-emerald-600 mt-0.5">Avg: {formatINR(summaryMetrics.avgBill)} / bill</div>
          </div>

          <div className="bg-white rounded-2xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/30 p-4 shadow-2xs">
            <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Cash vs Digital</div>
            <div className="text-sm sm:text-base font-black text-slate-900 mt-1">
              Cash: <span className="text-blue-700">{formatINR(summaryMetrics.cashSales)}</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              UPI/Card: {formatINR(summaryMetrics.digitalSales)}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-purple-200 bg-gradient-to-br from-white to-purple-50/30 p-4 shadow-2xs">
            <div className="text-[10px] font-bold text-purple-700 uppercase tracking-wider">GST Collected</div>
            <div className="text-xl sm:text-2xl font-black text-purple-700 mt-1">
              {formatINR(summaryMetrics.totalTax)}
            </div>
            <div className="text-[11px] text-purple-600 mt-0.5">Tax on sales</div>
          </div>
        </div>

        {/* ── SEARCH & FILTER CONTROLS ── */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Bill No (INV-...), Order No, Customer, Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm font-medium outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchBills(true)}
                disabled={refreshing}
                className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
                <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Filter Chips Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
            {/* Source: All / Instant / Mobile */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl font-bold">
              <button
                type="button"
                onClick={() => setSourceFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  sourceFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Sources
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter('INSTANT')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
                  sourceFilter === 'INSTANT' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-3 h-3 text-emerald-600" />
                <span>Instant Bills</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter('MOBILE')}
                className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 ${
                  sourceFilter === 'MOBILE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-3 h-3 text-blue-600" />
                <span>Mobile App Bills</span>
              </button>
            </div>

            {/* Date Range Select */}
            <div className="flex items-center gap-1 text-slate-500 font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-slate-100 hover:bg-slate-200 border-none rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="ALL">All Time</option>
                <option value="TODAY">Today Only</option>
                <option value="THIS_WEEK">This Week</option>
                <option value="THIS_MONTH">This Month</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── BILLS TABLE / CARDS ── */}
        {loading ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-xs font-bold text-slate-600">Loading bill history from Kirana database...</p>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-dashed border-slate-300">
            <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-black text-slate-900">No confirmed bills found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Bills created and confirmed through Instant Bill or Mobile Bill will appear here with full invoice records.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Link
                to="/kirana/instant-bill"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Create Instant Bill</span>
              </Link>
              <Link
                to="/kirana/mobile-bill"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>View Mobile Orders</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBills.map((bill) => {
              const source = getBillSource(bill);
              let itemsList = [];
              if (Array.isArray(bill.items)) {
                itemsList = bill.items;
              } else if (typeof bill.items === 'string') {
                try {
                  itemsList = JSON.parse(bill.items) || [];
                } catch (e) {
                  itemsList = [];
                }
              }

              return (
                <div
                  key={bill.id}
                  className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs hover:border-indigo-300 hover:shadow-xs transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                          source === 'INSTANT' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {source === 'INSTANT' ? <Zap className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-slate-900 text-sm">
                            {bill.billNumber || `INV-${bill.id?.slice(0, 8)}`}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              source === 'INSTANT'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-blue-50 text-blue-800 border-blue-200'
                            }`}
                          >
                            {source === 'INSTANT' ? 'Instant Bill' : 'Mobile App Order'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Confirmed</span>
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(bill.billedAt || bill.createdAt || Date.now()).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          {bill.orderNumber && (
                            <span className="text-slate-400">&bull; Order #{bill.orderNumber}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Customer Info */}
                    <div className="flex items-center gap-3 text-xs bg-slate-50 px-3 py-2 rounded-2xl border border-slate-100">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <div>
                        <div className="font-bold text-slate-900">{bill.customerName || 'Walk-in Customer'}</div>
                        <div className="text-[11px] text-slate-500">{bill.customerPhone || 'Counter'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Items Summary Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">
                      Items ({itemsList.length}):
                    </span>
                    {itemsList.slice(0, 4).map((it, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-700 font-medium"
                      >
                        {it.name || it.title} &times; {it.quantity || it.qty || 1}
                      </span>
                    ))}
                    {itemsList.length > 4 && (
                      <CountBadge count={itemsList.length - 4} className="px-2 py-1 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                        +{itemsList.length - 4} more
                      </CountBadge>
                    )}
                  </div>

                  {/* Pricing Breakdown & Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
                      <span>
                        Subtotal: <strong>{formatINR(bill.subtotal || bill.totalAmount)}</strong>
                      </span>
                      {bill.gstRate ? (
                        <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 text-[11px]">
                          GST {bill.gstRate}% (+{formatINR(bill.taxAmount)})
                        </span>
                      ) : null}
                      <span className="text-sm font-black text-slate-900">
                        Total: <span className="text-emerald-700 text-base">{formatINR(bill.totalAmount)}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                        {bill.paymentMethod || 'CASH'}
                      </span>
                    </div>

                    {/* View, Print, Download Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBill(bill)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintBill(bill)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(bill)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── MODAL: VIEW FULL INVOICE RECEIPT ── */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95 max-h-[92vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Invoice #{selectedBill.billNumber || selectedBill.id?.slice(0, 8)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="w-7 h-7 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Receipt Card Body */}
            <div
              ref={printableReceiptRef}
              id="printable-bill"
              className="p-5 overflow-y-auto font-mono text-xs space-y-4 text-slate-800"
            >
              <div className="text-center pb-3 border-b border-dashed border-slate-300 space-y-1">
                <h3 className="font-sans font-black text-base text-slate-900 uppercase">
                  {businessName}
                </h3>
                <p className="text-[10px] text-slate-500 font-sans">
                  Official Retail Counter GST Tax Invoice
                </p>
                <div className="text-[10px] text-slate-600 pt-1">
                  <span>Bill: <strong>{selectedBill.billNumber}</strong></span> &bull;{' '}
                  <span>
                    {new Date(selectedBill.billedAt || selectedBill.createdAt || Date.now()).toLocaleDateString(
                      'en-IN',
                      {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      }
                    )}
                  </span>
                </div>
              </div>

              {/* Customer */}
              {selectedBill.customerPhone && (
                <div className="py-2 border-b border-dashed border-slate-300 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer:</span>
                    <span className="font-bold">{selectedBill.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mobile:</span>
                    <span className="font-bold">{selectedBill.customerPhone}</span>
                  </div>
                </div>
              )}

              {/* Items Table */}
              <div className="py-2 border-b border-dashed border-slate-300 space-y-2">
                <div className="grid grid-cols-12 text-[10px] font-black text-slate-500 pb-1 border-b border-slate-200">
                  <span className="col-span-6">ITEM</span>
                  <span className="col-span-2 text-right">QTY</span>
                  <span className="col-span-4 text-right">TOTAL</span>
                </div>
                {(Array.isArray(selectedBill.items)
                  ? selectedBill.items
                  : JSON.parse(selectedBill.items || '[]')
                ).map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 text-[11px] py-0.5">
                    <span className="col-span-6 truncate font-medium">{it.name || it.title}</span>
                    <span className="col-span-2 text-right font-bold">{it.quantity || it.qty || 1}</span>
                    <span className="col-span-4 text-right font-bold">
                      {formatINR(Number(it.lineTotal || ((it.price || 0) * (it.quantity || it.qty || 1))))}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals Summary */}
              <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-bold">
                    {formatINR(selectedBill.subtotal || selectedBill.totalAmount)}
                  </span>
                </div>
                {selectedBill.gstRate ? (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>GST Rate:</span>
                      <span className="font-bold">{selectedBill.gstRate}%</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST Tax:</span>
                      <span className="font-bold">+ {formatINR(selectedBill.taxAmount)}</span>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>TOTAL AMOUNT:</span>
                  <span className="text-emerald-700">{formatINR(selectedBill.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>Payment Mode:</span>
                  <span className="font-bold text-slate-700">{selectedBill.paymentMethod || 'CASH'} (PAID)</span>
                </div>
              </div>

              <div className="text-center pt-1 text-[10px] text-slate-400 font-sans">
                Thank you for shopping with us! &bull; Visit Again
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handlePrintBill(selectedBill)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Bill</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPDF(selectedBill)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

