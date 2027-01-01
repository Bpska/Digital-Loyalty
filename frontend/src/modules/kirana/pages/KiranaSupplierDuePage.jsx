import CountBadge from '@/shared/components/ui/CountBadge';
import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  Truck,
  FileSpreadsheet,
  CreditCard,
  Search,
  Filter,
  Eye,
  Calendar,
  Printer,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  X,
  Building2,
  Phone,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
  ArrowRight,
  ExternalLink,
  Edit,
  ReceiptIndianRupee as Receipt,
  RotateCcw
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

export default function KiranaSupplierDuePage() {
  const navigate = useNavigate();

  // ── State ──
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalOutstanding: 0,
    pendingInvoicesCount: 0,
    overdueAmount: 0,
    suppliersWithOutstandingCount: 0,
    overdueInvoicesCount: 0
  });

  // Active Tab: 'SUPPLIERS' | 'INVOICES' | 'OVERDUE' | 'HISTORY'
  const [activeTab, setActiveTab] = useState('SUPPLIERS');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, OVERDUE, DUE_SOON, PARTIAL, UNPAID
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('HIGHEST_DUE'); // HIGHEST_DUE, LOWEST_DUE, OLDEST_DUE, RECENT

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isDueDateModalOpen, setIsDueDateModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [newDueDate, setNewDueDate] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  // Toast Helper
  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // ── Load Real Data ──
  const loadData = () => {
    const sList = kiranaSupplierService.getSuppliersWithFinancials();
    const pList = kiranaSupplierService.getPurchases();
    const payList = kiranaSupplierService.getPayments();
    const sum = kiranaSupplierService.getOutstandingSummary();

    setSuppliers(sList);
    setPurchases(pList);
    setPayments(payList);
    setSummary(sum);
  };

  useEffect(() => {
    loadData();

    const handleDataChange = () => loadData();
    window.addEventListener('kirana_suppliers_changed', handleDataChange);
    window.addEventListener('kirana_purchases_changed', handleDataChange);
    window.addEventListener('kirana_supplier_payments_changed', handleDataChange);
    window.addEventListener('storage', handleDataChange);

    return () => {
      window.removeEventListener('kirana_suppliers_changed', handleDataChange);
      window.removeEventListener('kirana_purchases_changed', handleDataChange);
      window.removeEventListener('kirana_supplier_payments_changed', handleDataChange);
      window.removeEventListener('storage', handleDataChange);
    };
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  // ── 1. SUPPLIER-WISE OUTSTANDING DATA ──
  const supplierOutstandingRows = useMemo(() => {
    return suppliers
      .map((sup) => {
        const supPurchases = purchases.filter(
          (p) => p.supplierId === sup.id || p.supplierName?.toLowerCase() === sup.name.toLowerCase()
        );
        const pendingInvs = supPurchases.filter(
          (p) =>
            (Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0))) > 0 &&
            p.status !== 'CANCELLED'
        );

        // Find oldest due date among pending invoices
        const pendingWithDue = pendingInvs.filter((p) => p.dueDate);
        const oldestDue = pendingWithDue.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0];

        // Check if any invoice is overdue
        const hasOverdue = pendingInvs.some((p) => p.dueDate && p.dueDate < todayStr);

        return {
          ...sup,
          pendingInvoicesCount: pendingInvs.length,
          oldestDueDate: oldestDue ? oldestDue.dueDate : null,
          hasOverdue,
          pendingInvoices: pendingInvs
        };
      })
      .filter((s) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesName = s.name?.toLowerCase().includes(q);
          const matchesBiz = s.businessName?.toLowerCase().includes(q);
          const matchesPhone = s.mobileNumber?.includes(q);
          if (!matchesName && !matchesBiz && !matchesPhone) return false;
        }

        // Status Filter
        if (statusFilter === 'OVERDUE' && !s.hasOverdue) return false;
        if (statusFilter === 'PARTIAL' && s.outstandingBalance <= 0) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'HIGHEST_DUE') return (b.outstandingBalance || 0) - (a.outstandingBalance || 0);
        if (sortBy === 'LOWEST_DUE') return (a.outstandingBalance || 0) - (b.outstandingBalance || 0);
        if (sortBy === 'OLDEST_DUE') {
          if (!a.oldestDueDate) return 1;
          if (!b.oldestDueDate) return -1;
          return new Date(a.oldestDueDate) - new Date(b.oldestDueDate);
        }
        return 0;
      });
  }, [suppliers, purchases, searchQuery, statusFilter, sortBy, todayStr]);

  // ── 2. PENDING PURCHASE INVOICES DATA ──
  const pendingInvoicesRows = useMemo(() => {
    return purchases
      .filter((p) => {
        const remaining = Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0));
        return remaining > 0 && p.status !== 'CANCELLED';
      })
      .map((p) => {
        const remaining = Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0));
        const isOverdue = p.dueDate ? p.dueDate < todayStr : false;

        // Days overdue calculation
        let daysOverdue = 0;
        if (isOverdue && p.dueDate) {
          const diffMs = new Date(todayStr).getTime() - new Date(p.dueDate).getTime();
          daysOverdue = Math.max(1, Math.floor(diffMs / 86400000));
        }

        return {
          ...p,
          remaining,
          isOverdue,
          daysOverdue
        };
      })
      .filter((p) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesInv = p.invoiceNumber?.toLowerCase().includes(q);
          const matchesSup = p.supplierName?.toLowerCase().includes(q);
          const matchesId = p.id?.toLowerCase().includes(q);
          if (!matchesInv && !matchesSup && !matchesId) return false;
        }

        // Supplier filter
        if (supplierFilter !== 'ALL' && p.supplierId !== supplierFilter) return false;

        // Status Filter
        if (statusFilter === 'OVERDUE' && !p.isOverdue) return false;
        if (statusFilter === 'UNPAID' && p.paymentStatus !== 'UNPAID') return false;
        if (statusFilter === 'PARTIAL' && p.paymentStatus !== 'PARTIAL') return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'HIGHEST_DUE') return b.remaining - a.remaining;
        if (sortBy === 'LOWEST_DUE') return a.remaining - b.remaining;
        if (sortBy === 'OLDEST_DUE') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        }
        return new Date(b.purchaseDate || b.createdAt) - new Date(a.purchaseDate || a.createdAt);
      });
  }, [purchases, searchQuery, supplierFilter, statusFilter, sortBy, todayStr]);

  // ── 3. OVERDUE INVOICES LIST ──
  const overdueInvoicesRows = useMemo(() => {
    return pendingInvoicesRows.filter((p) => p.isOverdue);
  }, [pendingInvoicesRows]);

  // ── 4. OUTSTANDING PAYMENT AUDIT LEDGER ──
  const paymentLedgerRows = useMemo(() => {
    return payments
      .filter((py) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          return (
            py.supplierName?.toLowerCase().includes(q) ||
            py.invoiceNumber?.toLowerCase().includes(q) ||
            py.transactionReference?.toLowerCase().includes(q)
          );
        }
        if (supplierFilter !== 'ALL' && py.supplierId !== supplierFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(b.paymentDate || b.createdAt) - new Date(a.paymentDate || a.createdAt));
  }, [payments, searchQuery, supplierFilter]);

  // Active dataset for pagination
  const activeDataset = useMemo(() => {
    if (activeTab === 'SUPPLIERS') return supplierOutstandingRows;
    if (activeTab === 'INVOICES') return pendingInvoicesRows;
    if (activeTab === 'OVERDUE') return overdueInvoicesRows;
    return paymentLedgerRows;
  }, [activeTab, supplierOutstandingRows, pendingInvoicesRows, overdueInvoicesRows, paymentLedgerRows]);

  const totalPages = Math.ceil(activeDataset.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return activeDataset.slice(start, start + itemsPerPage);
  }, [activeDataset, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, statusFilter, supplierFilter, sortBy]);

  // ── EDIT DUE DATE ──
  const handleOpenDueDateModal = (invoice) => {
    setSelectedInvoice(invoice);
    setNewDueDate(invoice.dueDate || todayStr);
    setIsDueDateModalOpen(true);
  };

  const handleSaveDueDate = (e) => {
    e.preventDefault();
    if (!selectedInvoice || !newDueDate) return;

    try {
      kiranaSupplierService.updatePurchaseDueDate(selectedInvoice.id, newDueDate);
      showToast(`Due date for invoice ${selectedInvoice.invoiceNumber} updated to ${newDueDate}.`);
      setIsDueDateModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update due date.', 'error');
    }
  };

  // ── SUPPLIER OUTSTANDING DETAILS MODAL ──
  const handleOpenSupplierDetails = (supplier) => {
    setSelectedSupplier(supplier);
    setIsSupplierModalOpen(true);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!activeDataset.length) {
      showToast('No outstanding records to export.', 'info');
      return;
    }

    let headers = [];
    let rows = [];

    if (activeTab === 'SUPPLIERS') {
      headers = [
        'Supplier Name',
        'Mobile Number',
        'Total Purchases (Rs)',
        'Total Paid (Rs)',
        'Outstanding Balance (Rs)',
        'Pending Invoices Count',
        'Oldest Due Date'
      ];
      rows = activeDataset.map((s) => [
        `"${s.name}"`,
        `"${s.mobileNumber}"`,
        s.totalPurchases,
        s.totalPaid,
        s.outstandingBalance,
        s.pendingInvoicesCount,
        `"${s.oldestDueDate || 'N/A'}"`
      ]);
    } else {
      headers = [
        'Invoice Number',
        'Supplier Name',
        'Purchase Date',
        'Due Date',
        'Total Amount (Rs)',
        'Paid Amount (Rs)',
        'Remaining Due (Rs)',
        'Overdue Status'
      ];
      rows = activeDataset.map((p) => [
        `"${p.invoiceNumber}"`,
        `"${p.supplierName}"`,
        `"${p.purchaseDate}"`,
        `"${p.dueDate || 'N/A'}"`,
        p.totalAmount,
        p.paidAmount,
        p.remaining,
        p.isOverdue ? `Overdue by ${p.daysOverdue} days` : 'Within Due Period'
      ]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Supplier_Outstanding_${activeTab}_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${activeDataset.length} records to CSV.`);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 text-slate-800 pb-20 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border animate-in fade-in slide-in-from-bottom-3 ${
            toastMessage.type === 'error'
              ? 'bg-rose-950 border-rose-800 text-rose-100'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* ── 1. PAGE HEADER ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              <Link to="/kirana/suppliers" className="hover:text-emerald-700 transition-colors">
                Supplier Management
              </Link>
              <span>/</span>
              <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                Subsection 5: Supplier Due / Outstanding
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <AlertTriangle className="w-7 h-7 text-rose-600" />
              <span>Supplier Due / Outstanding</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Track pending supplier payments, outstanding invoices, and overdue balances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>Print Statement</span>
            </button>

            {/* Quick Link to Record Payment */}
            <Link
              to="/kirana/payments"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shadow-md shadow-emerald-900/20 transition-all hover:scale-105 active:scale-95"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Payment</span>
            </Link>
          </div>
        </div>

        {/* ── 2. FOUR SUMMARY CARDS ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Outstanding */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Outstanding</span>
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-rose-700">
                ₹{Number(summary.totalOutstanding || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-rose-600 font-semibold mt-0.5">Total payable across suppliers</p>
            </div>
          </div>

          {/* Card 2: Pending Invoices */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending Invoices</span>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-amber-800">{summary.pendingInvoicesCount}</div>
              <p className="text-[11px] text-amber-700 font-semibold mt-0.5">Unpaid & partially paid bills</p>
            </div>
          </div>

          {/* Card 3: Overdue Amount */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overdue Amount</span>
              <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-red-600">
                ₹{Number(summary.overdueAmount || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-red-600 font-semibold mt-0.5">
                {summary.overdueInvoicesCount} invoices past due date
              </p>
            </div>
          </div>

          {/* Card 4: Suppliers with Outstanding */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Suppliers with Due</span>
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-emerald-800">{summary.suppliersWithOutstandingCount}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Vendors with payable balances</p>
            </div>
          </div>
        </div>

        {/* ── 3. TABS BAR ── */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('SUPPLIERS')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'SUPPLIERS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Supplier-Wise Due {countSuffix(supplierOutstandingRows.length)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('INVOICES')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'INVOICES'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Pending Invoices {countSuffix(pendingInvoicesRows.length)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('OVERDUE')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'OVERDUE'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-rose-700 border border-rose-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Overdue Payments {countSuffix(overdueInvoicesRows.length)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'HISTORY'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Partial Payments History {countSuffix(paymentLedgerRows.length)}</span>
          </button>
        </div>

        {/* ── 4. SEARCH & FILTERS BAR ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Supplier, Mobile, Invoice #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-slate-50/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter by Status */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              >
                <option value="ALL">All Outstanding</option>
                <option value="OVERDUE">Overdue Only</option>
                <option value="PARTIAL">Partially Paid</option>
                <option value="UNPAID">Fully Unpaid</option>
              </select>
            </div>

            {/* Supplier Filter (for Invoices/History tabs) */}
            {activeTab !== 'SUPPLIERS' && (
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 max-w-[200px]"
              >
                <option value="ALL">All Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="HIGHEST_DUE">Highest Due Balance</option>
              <option value="LOWEST_DUE">Lowest Due Balance</option>
              <option value="OLDEST_DUE">Oldest Due Date First</option>
            </select>
          </div>
        </div>

        {/* ── 5. MAIN DATA TABLES ACCORDING TO ACTIVE TAB ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {/* TAB 1: SUPPLIER-WISE OUTSTANDING TABLE */}
          {activeTab === 'SUPPLIERS' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <th className="py-3 px-3.5">Supplier Name</th>
                    <th className="py-3 px-3.5">Mobile Number</th>
                    <th className="py-3 px-3.5 text-right">Total Purchases</th>
                    <th className="py-3 px-3.5 text-right">Total Paid</th>
                    <th className="py-3 px-3.5 text-right">Outstanding Balance</th>
                    <th className="py-3 px-3.5 text-center">Pending Invoices</th>
                    <th className="py-3 px-3.5 text-center">Oldest Due Date</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                    <th className="py-3 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No outstanding supplier records match your criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* 1. Supplier Name */}
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900">{s.name}</div>
                          {s.businessName && s.businessName !== s.name && (
                            <div className="text-[10px] text-slate-400">{s.businessName}</div>
                          )}
                        </td>

                        {/* 2. Mobile Number */}
                        <td className="py-3 px-3.5 font-mono text-slate-600">
                          +91 {s.mobileNumber}
                        </td>

                        {/* 3. Total Purchases */}
                        <td className="py-3 px-3.5 text-right font-mono font-medium text-slate-700">
                          ₹{Number(s.totalPurchases || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 4. Total Paid */}
                        <td className="py-3 px-3.5 text-right font-mono font-medium text-emerald-700">
                          ₹{Number(s.totalPaid || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 5. Outstanding Balance */}
                        <td className="py-3 px-3.5 text-right font-black font-mono">
                          {s.outstandingBalance > 0 ? (
                            <span className="text-rose-700 font-bold">
                              ₹{Number(s.outstandingBalance).toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium">₹0 (Clear)</span>
                          )}
                        </td>

                        {/* 6. Pending Invoices */}
                        <td className="py-3 px-3.5 text-center font-bold">
                          <CountBadge count={s.pendingInvoicesCount} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                            {s.pendingInvoicesCount} bills
                          </CountBadge>
                        </td>

                        {/* 7. Oldest Due Date */}
                        <td className="py-3 px-3.5 text-center font-mono">
                          {s.oldestDueDate ? (
                            <span className={s.oldestDueDate < todayStr ? 'text-red-600 font-bold' : 'text-slate-600'}>
                              {s.oldestDueDate}
                            </span>
                          ) : (
                            <span className="text-slate-300">--</span>
                          )}
                        </td>

                        {/* 8. Status */}
                        <td className="py-3 px-3.5 text-center">
                          {s.hasOverdue ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200 uppercase">
                              Overdue
                            </span>
                          ) : s.outstandingBalance > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                              Due
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                              Settled
                            </span>
                          )}
                        </td>

                        {/* 9. Actions */}
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenSupplierDetails(s)}
                              title="View Outstanding Details"
                              className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 font-bold text-[11px] shadow-2xs"
                            >
                              View Details
                            </button>

                            {s.outstandingBalance > 0 && (
                              <Link
                                to="/kirana/payments"
                                title="Record Payment"
                                className="p-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2 & TAB 3: PENDING PURCHASE INVOICES / OVERDUE TABLE */}
          {(activeTab === 'INVOICES' || activeTab === 'OVERDUE') && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <th className="py-3 px-3.5">Invoice #</th>
                    <th className="py-3 px-3.5">Supplier Name</th>
                    <th className="py-3 px-3.5">Purchase Date</th>
                    <th className="py-3 px-3.5">Payment Due Date</th>
                    <th className="py-3 px-3.5 text-right">Bill Total (₹)</th>
                    <th className="py-3 px-3.5 text-right">Paid (₹)</th>
                    <th className="py-3 px-3.5 text-right">Remaining Due (₹)</th>
                    <th className="py-3 px-3.5 text-center">Payment Status</th>
                    <th className="py-3 px-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        {activeTab === 'OVERDUE'
                          ? 'No overdue invoices found! All payment due dates are current.'
                          : 'No pending invoices with balance found.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((inv) => (
                      <tr
                        key={inv.id}
                        className={`transition-colors ${
                          inv.isOverdue ? 'bg-red-50/30 hover:bg-red-50/60' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* 1. Invoice Number */}
                        <td className="py-3 px-3.5 font-bold font-mono text-emerald-800">
                          {inv.invoiceNumber}
                        </td>

                        {/* 2. Supplier Name */}
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900">{inv.supplierName}</div>
                        </td>

                        {/* 3. Purchase Date */}
                        <td className="py-3 px-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {inv.purchaseDate}
                        </td>

                        {/* 4. Due Date */}
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono font-bold ${
                                inv.isOverdue ? 'text-red-600' : 'text-slate-700'
                              }`}
                            >
                              {inv.dueDate || 'No Due Date'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenDueDateModal(inv)}
                              title="Edit Due Date"
                              className="text-slate-400 hover:text-emerald-700"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                          </div>
                          {inv.isOverdue && (
                            <div className="text-[10px] text-red-600 font-bold">
                              Overdue by {inv.daysOverdue} days
                            </div>
                          )}
                        </td>

                        {/* 5. Purchase Amount */}
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-800">
                          ₹{Number(inv.totalAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 6. Paid Amount */}
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-700">
                          ₹{Number(inv.paidAmount || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 7. Remaining Amount */}
                        <td className="py-3 px-3.5 text-right font-mono font-black text-rose-700">
                          ₹{Number(inv.remaining || 0).toLocaleString('en-IN')}
                        </td>

                        {/* 8. Status */}
                        <td className="py-3 px-3.5 text-center">
                          {inv.isOverdue ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-800 border border-red-200">
                              Overdue
                            </span>
                          ) : inv.paymentStatus === 'PARTIAL' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                              Partial
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800 border border-rose-200">
                              Unpaid
                            </span>
                          )}
                        </td>

                        {/* 9. Actions */}
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenDueDateModal(inv)}
                              title="Set or Extend Due Date"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                            >
                              <CalendarClock className="w-3.5 h-3.5" />
                            </button>

                            <Link
                              to="/kirana/payments"
                              title="Record Payment for this invoice"
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs flex items-center gap-1"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Pay</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: PARTIAL PAYMENTS & LEDGER */}
          {activeTab === 'HISTORY' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                    <th className="py-3 px-3.5">Payment Date</th>
                    <th className="py-3 px-3.5">Payment ID</th>
                    <th className="py-3 px-3.5">Supplier Name</th>
                    <th className="py-3 px-3.5">Invoice #</th>
                    <th className="py-3 px-3.5 text-center">Mode</th>
                    <th className="py-3 px-3.5">Reference</th>
                    <th className="py-3 px-3.5 text-right">Payment Amount (₹)</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No payment records found.
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((py) => (
                      <tr key={py.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {py.paymentDate}
                        </td>
                        <td className="py-3 px-3.5 font-bold font-mono text-emerald-800">
                          {py.id.toUpperCase()}
                        </td>
                        <td className="py-3 px-3.5 font-bold text-slate-900">
                          {py.supplierName}
                        </td>
                        <td className="py-3 px-3.5 font-mono text-emerald-800">
                          {py.invoiceNumber || 'General'}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-800 border border-slate-200">
                            {py.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 font-mono text-slate-600 text-[11px]">
                          {py.transactionReference || 'N/A'}
                        </td>
                        <td className="py-3 px-3.5 text-right font-black font-mono text-emerald-700">
                          ₹{Number(py.amount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          {py.status === 'REVERSED' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              Reversed
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Completed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
            <div>
              Showing {activeDataset.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{' '}
              {Math.min(currentPage * itemsPerPage, activeDataset.length)} of {activeDataset.length} records
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-3 py-1 font-bold text-slate-800">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-slate-700 shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 1: EDIT DUE DATE ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isDueDateModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-700 text-white rounded-xl">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Manage Payment Due Date</h3>
                  <p className="text-xs text-slate-500">Invoice: {selectedInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDueDateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDueDate} className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Supplier:</span>
                  <span className="font-bold text-slate-900">{selectedInvoice.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Purchase Date:</span>
                  <span className="font-medium text-slate-700">{selectedInvoice.purchaseDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining Balance:</span>
                  <span className="font-mono font-black text-rose-700">
                    ₹{Number(selectedInvoice.remaining || selectedInvoice.remainingAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Payment Due Date *</label>
                <input
                  type="date"
                  required
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
                <p className="text-[10px] text-slate-400">
                  Setting this date updates the invoice schedule and automatically identifies overdue balances.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDueDateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black shadow-md shadow-emerald-900/20"
                >
                  Save Due Date
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 2: SUPPLIER OUTSTANDING DETAILS ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isSupplierModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-600 text-white rounded-xl">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{selectedSupplier.name} — Outstanding Summary</h3>
                  <p className="text-xs text-slate-500">Detailed financial obligations and pending invoices</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
              {/* Financial Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Purchases</div>
                  <div className="text-base font-black text-slate-900 mt-0.5">
                    ₹{Number(selectedSupplier.totalPurchases || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Paid</div>
                  <div className="text-base font-black text-emerald-700 mt-0.5">
                    ₹{Number(selectedSupplier.totalPaid || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-[10px] uppercase font-bold text-rose-600">Outstanding Due</div>
                  <div className="text-base font-black text-rose-700 mt-0.5">
                    ₹{Number(selectedSupplier.outstandingBalance || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Opening Balance</div>
                  <div className="text-sm font-bold text-slate-700 mt-1">
                    ₹{Number(selectedSupplier.openingBalance || 0).toLocaleString('en-IN')}{' '}
                    <span className="text-[10px] text-slate-400 font-normal">
                      ({selectedSupplier.openingBalanceType || 'PAYABLE'})
                    </span>
                  </div>
                </div>
              </div>

              {/* Pending Invoices Table */}
              <div>
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">
                  Pending Invoices {countSuffix(selectedSupplier.pendingInvoices?.length || 0)}
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-bold uppercase text-[10px] text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Invoice #</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Due Date</th>
                        <th className="py-2 px-3 text-right">Bill Total</th>
                        <th className="py-2 px-3 text-right">Paid</th>
                        <th className="py-2 px-3 text-right">Remaining Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedSupplier.pendingInvoices && selectedSupplier.pendingInvoices.length > 0 ? (
                        selectedSupplier.pendingInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-2 px-3 font-mono font-bold text-emerald-800">{inv.invoiceNumber}</td>
                            <td className="py-2 px-3 text-slate-600">{inv.purchaseDate}</td>
                            <td className="py-2 px-3 font-mono">
                              <span className={inv.dueDate && inv.dueDate < todayStr ? 'text-red-600 font-bold' : ''}>
                                {inv.dueDate || 'N/A'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono">
                              ₹{Number(inv.totalAmount || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-emerald-700">
                              ₹{Number(inv.paidAmount || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-black text-rose-700">
                              ₹{Number(inv.remainingAmount || (inv.totalAmount - inv.paidAmount)).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-3 px-3 text-center text-slate-400">
                            No pending purchase invoices for this supplier.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <Link
                  to="/kirana/payments"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Record Payment for this Supplier</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 3: PRINT OUTSTANDING STATEMENT (A4) ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95 print:m-0 print:border-none print:shadow-none">
            {/* Toolbar */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
              <span className="text-xs font-bold text-slate-700">Supplier Outstanding Aged Statement</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md shadow-emerald-900/20"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print A4 Statement</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Content */}
            <div className="p-8 space-y-6 text-slate-900 font-sans" id="printable-outstanding-statement">
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    HeyLane Kirana & Supermarket
                  </h2>
                  <p className="text-xs text-slate-600">Main Market Branch, Station Road, Delhi NCR - 110001</p>
                  <p className="text-xs text-slate-600">Phone: +91 98765 43210 | GSTIN: 07AAAAA0000A1Z5</p>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-rose-700 text-white font-black text-xs uppercase tracking-widest rounded-md">
                    Outstanding Payables Statement
                  </div>
                  <div className="text-xs font-bold text-slate-600 mt-1">Generated: {todayStr}</div>
                </div>
              </div>

              {/* Summary KPIs */}
              <div className="grid grid-cols-4 gap-3 text-center text-xs">
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Total Payables</div>
                  <div className="text-base font-black text-rose-700 font-mono mt-0.5">
                    ₹{Number(summary.totalOutstanding || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Pending Invoices</div>
                  <div className="text-base font-black text-slate-900 font-mono mt-0.5">
                    {summary.pendingInvoicesCount}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Overdue Amount</div>
                  <div className="text-base font-black text-red-600 font-mono mt-0.5">
                    ₹{Number(summary.overdueAmount || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Vendors with Due</div>
                  <div className="text-base font-black text-slate-900 font-mono mt-0.5">
                    {summary.suppliersWithOutstandingCount}
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <table className="w-full text-left text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Supplier Name</th>
                    <th className="py-2 px-3">Contact</th>
                    <th className="py-2 px-3 text-right">Total Purchases</th>
                    <th className="py-2 px-3 text-right">Total Paid</th>
                    <th className="py-2 px-3 text-right">Outstanding Balance</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {supplierOutstandingRows.map((s, idx) => (
                    <tr key={s.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold">{s.name}</td>
                      <td className="py-2 px-3 font-mono">{s.mobileNumber}</td>
                      <td className="py-2 px-3 text-right font-mono">₹{Number(s.totalPurchases || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-700">₹{Number(s.totalPaid || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-3 text-right font-mono font-black text-rose-700">
                        ₹{Number(s.outstandingBalance || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {s.hasOverdue ? 'Overdue' : s.outstandingBalance > 0 ? 'Pending' : 'Settled'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-8 text-center text-xs text-slate-400 italic">
                Report generated from centralized Kirana Supplier Management ledger.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

