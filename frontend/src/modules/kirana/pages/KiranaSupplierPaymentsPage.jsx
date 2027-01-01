import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  Search,
  Filter,
  Eye,
  Printer,
  Calendar,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Clock,
  Truck,
  FileText,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  X,
  Building2,
  Phone,
  Wallet,
  ReceiptIndianRupee as Receipt,
  AlertTriangle,
  ArrowRight,
  BadgeAlert
} from 'lucide-react';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

export default function KiranaSupplierPaymentsPage() {
  const navigate = useNavigate();

  // ── State ──
  const [payments, setPayments] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [summary, setSummary] = useState({
    totalPayments: 0,
    totalAmountPaid: 0,
    pendingAmount: 0,
    paymentsThisMonth: 0
  });

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL'); // ALL, CASH, UPI, BANK
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState('ALL'); // ALL, TODAY, THIS_WEEK, THIS_MONTH, CUSTOM
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST'); // NEWEST, OLDEST, HIGHEST_AMOUNT, LOWEST_AMOUNT

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [reversalReason, setReversalReason] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  // Toast Helper
  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // ── Load Data ──
  const loadData = () => {
    const payList = kiranaSupplierService.getPayments();
    const supList = kiranaSupplierService.getSuppliersWithFinancials();
    const purList = kiranaSupplierService.getPurchases();
    const sum = kiranaSupplierService.getSupplierPaymentSummary();

    setPayments(payList);
    setSuppliers(supList);
    setPurchases(purList);
    setSummary(sum);
  };

  useEffect(() => {
    loadData();

    const handleDataChange = () => loadData();
    window.addEventListener('kirana_supplier_payments_changed', handleDataChange);
    window.addEventListener('kirana_suppliers_changed', handleDataChange);
    window.addEventListener('kirana_purchases_changed', handleDataChange);
    window.addEventListener('storage', handleDataChange);

    return () => {
      window.removeEventListener('kirana_supplier_payments_changed', handleDataChange);
      window.removeEventListener('kirana_suppliers_changed', handleDataChange);
      window.removeEventListener('kirana_purchases_changed', handleDataChange);
      window.removeEventListener('storage', handleDataChange);
    };
  }, []);

  // ── Filtered & Sorted Payments ──
  const filteredPayments = useMemo(() => {
    return payments
      .filter((py) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesId = py.id?.toLowerCase().includes(q);
          const matchesSup = py.supplierName?.toLowerCase().includes(q);
          const matchesInv = py.invoiceNumber?.toLowerCase().includes(q);
          const matchesRef = py.transactionReference?.toLowerCase().includes(q);
          if (!matchesId && !matchesSup && !matchesInv && !matchesRef) return false;
        }

        // Method Filter
        if (methodFilter !== 'ALL') {
          const m = (py.paymentMethod || '').toUpperCase();
          if (methodFilter === 'CASH' && m !== 'CASH') return false;
          if (methodFilter === 'UPI' && m !== 'UPI') return false;
          if (methodFilter === 'BANK' && m !== 'NEFT' && m !== 'BANK' && m !== 'BANK TRANSFER' && m !== 'IMPS' && m !== 'CHEQUE') return false;
        }

        // Supplier Filter
        if (supplierFilter !== 'ALL' && py.supplierId !== supplierFilter) {
          return false;
        }

        // Date Filter
        if (dateRangeFilter !== 'ALL' && py.paymentDate) {
          const pDate = new Date(py.paymentDate);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (dateRangeFilter === 'TODAY') {
            const isToday = pDate.toISOString().split('T')[0] === today.toISOString().split('T')[0];
            if (!isToday) return false;
          } else if (dateRangeFilter === 'THIS_WEEK') {
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            if (pDate < startOfWeek) return false;
          } else if (dateRangeFilter === 'THIS_MONTH') {
            if (pDate.getMonth() !== today.getMonth() || pDate.getFullYear() !== today.getFullYear()) {
              return false;
            }
          } else if (dateRangeFilter === 'CUSTOM') {
            if (customStartDate && new Date(py.paymentDate) < new Date(customStartDate)) return false;
            if (customEndDate && new Date(py.paymentDate) > new Date(customEndDate)) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') {
          return new Date(b.paymentDate || b.createdAt) - new Date(a.paymentDate || a.createdAt);
        }
        if (sortBy === 'OLDEST') {
          return new Date(a.paymentDate || a.createdAt) - new Date(b.paymentDate || b.createdAt);
        }
        if (sortBy === 'HIGHEST_AMOUNT') {
          return (Number(b.amount) || 0) - (Number(a.amount) || 0);
        }
        if (sortBy === 'LOWEST_AMOUNT') {
          return (Number(a.amount) || 0) - (Number(b.amount) || 0);
        }
        return 0;
      });
  }, [
    payments,
    searchQuery,
    methodFilter,
    supplierFilter,
    dateRangeFilter,
    customStartDate,
    customEndDate,
    sortBy
  ]);

  // Paginated Payments
  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage) || 1;
  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredPayments.slice(start, start + itemsPerPage);
  }, [filteredPayments, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, methodFilter, supplierFilter, dateRangeFilter, sortBy]);

  // ── FORM STATE: ADD PAYMENT ──
  const [addForm, setAddForm] = useState({
    supplierId: '',
    purchaseId: '',
    paymentDate: new Date().toISOString().split('T')[0],
    amount: '',
    paymentMethod: 'UPI',
    transactionReference: '',
    notes: ''
  });
  const [addErrors, setAddErrors] = useState({});

  // Eligible invoices for currently selected supplier
  const eligibleInvoices = useMemo(() => {
    if (!addForm.supplierId) return [];
    return purchases.filter((p) => {
      const matchSup = p.supplierId === addForm.supplierId;
      const hasBalance = (Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0))) > 0;
      return matchSup && hasBalance && p.status !== 'CANCELLED';
    });
  }, [purchases, addForm.supplierId]);

  // Selected supplier details
  const selectedSupplierObj = useMemo(() => {
    return suppliers.find((s) => s.id === addForm.supplierId) || null;
  }, [suppliers, addForm.supplierId]);

  // Selected purchase invoice details
  const selectedPurchaseObj = useMemo(() => {
    return purchases.find((p) => p.id === addForm.purchaseId) || null;
  }, [purchases, addForm.purchaseId]);

  // Reset & Open Add Payment Modal
  const handleOpenAddModal = (presetSupplierId = null, presetPurchaseId = null) => {
    const activeSuppliers = suppliers.filter((s) => s.status === 'ACTIVE');
    const defaultSup = presetSupplierId
      ? activeSuppliers.find((s) => s.id === presetSupplierId) || activeSuppliers[0]
      : activeSuppliers[0];

    const targetSupId = defaultSup ? defaultSup.id : '';
    const invoices = purchases.filter((p) => {
      const matchSup = p.supplierId === targetSupId;
      const hasBalance = (Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0))) > 0;
      return matchSup && hasBalance;
    });

    const defaultInv = presetPurchaseId
      ? invoices.find((p) => p.id === presetPurchaseId) || invoices[0]
      : invoices[0];

    const defaultAmount = defaultInv
      ? String(Number(defaultInv.remainingAmount) || (Number(defaultInv.totalAmount || 0) - Number(defaultInv.paidAmount || 0)))
      : '';

    setAddForm({
      supplierId: targetSupId,
      purchaseId: defaultInv ? defaultInv.id : '',
      paymentDate: new Date().toISOString().split('T')[0],
      amount: defaultAmount,
      paymentMethod: 'UPI',
      transactionReference: `UPI-AXIS-${Date.now().toString().slice(-4)}`,
      notes: ''
    });
    setAddErrors({});
    setIsAddModalOpen(true);
  };

  // Handle supplier selection change in Add Modal
  const handleSupplierChange = (supId) => {
    const invoices = purchases.filter((p) => {
      const matchSup = p.supplierId === supId;
      const hasBalance = (Number(p.remainingAmount) || (Number(p.totalAmount || 0) - Number(p.paidAmount || 0))) > 0;
      return matchSup && hasBalance;
    });

    const firstInv = invoices[0] || null;
    const invRemaining = firstInv
      ? Number(firstInv.remainingAmount) || (Number(firstInv.totalAmount || 0) - Number(firstInv.paidAmount || 0))
      : 0;

    setAddForm((prev) => ({
      ...prev,
      supplierId: supId,
      purchaseId: firstInv ? firstInv.id : '',
      amount: invRemaining > 0 ? String(invRemaining) : ''
    }));
    setAddErrors({});
  };

  // Handle invoice selection change in Add Modal
  const handleInvoiceChange = (invId) => {
    const inv = purchases.find((p) => p.id === invId);
    const rem = inv
      ? Number(inv.remainingAmount) || (Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0))
      : 0;

    setAddForm((prev) => ({
      ...prev,
      purchaseId: invId,
      amount: rem > 0 ? String(rem) : ''
    }));
    setAddErrors({});
  };

  // ── SAVE PAYMENT ──
  const handleSavePayment = (e) => {
    e.preventDefault();
    const errors = {};

    if (!addForm.supplierId) {
      errors.supplierId = 'Please select a registered active supplier.';
    }

    if (!addForm.purchaseId) {
      errors.purchaseId = 'Please select an unpaid purchase invoice.';
    }

    const amt = Number(addForm.amount);
    if (!amt || amt <= 0) {
      errors.amount = 'Payment amount must be greater than zero.';
    }

    if (selectedPurchaseObj) {
      const remainingOnInv = Math.max(
        0,
        Number(selectedPurchaseObj.remainingAmount) ||
          (Number(selectedPurchaseObj.totalAmount || 0) - Number(selectedPurchaseObj.paidAmount || 0))
      );
      if (amt > remainingOnInv) {
        errors.amount = `Payment cannot exceed remaining invoice balance (₹${remainingOnInv.toLocaleString('en-IN')}).`;
      }
    }

    if (addForm.paymentMethod === 'UPI' || addForm.paymentMethod === 'BANK') {
      if (!addForm.transactionReference.trim()) {
        errors.transactionReference = 'Transaction reference / UTR is recommended for digital transfers.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setAddErrors(errors);
      return;
    }

    try {
      const newPayment = kiranaSupplierService.recordPayment({
        supplierId: addForm.supplierId,
        purchaseId: addForm.purchaseId,
        paymentDate: addForm.paymentDate,
        amount: amt,
        paymentMethod: addForm.paymentMethod,
        transactionReference: addForm.transactionReference.trim() || undefined,
        notes: addForm.notes.trim()
      });

      showToast(`Payment of ₹${amt.toLocaleString('en-IN')} recorded successfully (Ref: ${newPayment.id.toUpperCase()})!`);
      setIsAddModalOpen(false);
      loadData();
    } catch (err) {
      setAddErrors({ submit: err.message || 'Failed to record supplier payment.' });
    }
  };

  // ── REVERSE PAYMENT (CONTROLLED WORKFLOW) ──
  const handleOpenReverseModal = (payment) => {
    setSelectedPayment(payment);
    setReversalReason('Incorrect payment allocation or entry mistake');
    setIsReverseModalOpen(true);
  };

  const handleConfirmReversal = (e) => {
    e.preventDefault();
    if (!selectedPayment) return;

    try {
      kiranaSupplierService.reversePayment(selectedPayment.id, reversalReason.trim());
      showToast(`Payment ${selectedPayment.id.toUpperCase()} has been reversed. Invoice and supplier balances restored.`);
      setIsReverseModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to reverse payment.', 'error');
    }
  };

  // ── VIEW PAYMENT RECEIPT ──
  const handleOpenViewModal = (payment) => {
    setSelectedPayment(payment);
    setIsViewModalOpen(true);
  };

  // ── PRINT PAYMENT RECEIPT ──
  const handleOpenPrintModal = (payment) => {
    setSelectedPayment(payment);
    setIsPrintModalOpen(true);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!filteredPayments.length) {
      showToast('No payment records to export.', 'info');
      return;
    }

    const headers = [
      'Payment ID',
      'Supplier Name',
      'Invoice Number',
      'Payment Date',
      'Payment Method',
      'Transaction Reference',
      'Amount (Rs)',
      'Status'
    ];

    const rows = filteredPayments.map((py) => [
      `"${py.id}"`,
      `"${py.supplierName}"`,
      `"${py.invoiceNumber || 'N/A'}"`,
      `"${py.paymentDate}"`,
      `"${py.paymentMethod}"`,
      `"${py.transactionReference || 'N/A'}"`,
      py.amount,
      `"${py.status}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Supplier_Payments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredPayments.length} payment records to CSV.`);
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
              <span className="text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/80 font-bold">
                Subsection 4: Supplier Payments
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <CreditCard className="w-7 h-7 text-emerald-700" />
              <span>Supplier Payments</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Record and manage payments made to your suppliers against purchase invoices.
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
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>Print Sheet</span>
            </button>

            {/* Subsection 5: Due / Outstanding */}
            <Link
              to="/kirana/due"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs shadow-2xs transition-all active:scale-95"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Due Balance</span>
            </Link>

            {/* Primary Action: Add Payment */}
            <button
              type="button"
              onClick={() => handleOpenAddModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shadow-md shadow-emerald-900/20 transition-all hover:scale-105 active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Payment</span>
            </button>
          </div>
        </div>

        {/* ── 2. FOUR SUMMARY CARDS ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Payments */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Payments</span>
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900">{summary.totalPayments}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Valid payment transactions</p>
            </div>
          </div>

          {/* Card 2: Total Amount Paid */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Amount Paid</span>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-emerald-700">
                ₹{Number(summary.totalAmountPaid || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Disbursed to suppliers</p>
            </div>
          </div>

          {/* Card 3: Pending Amount */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending Amount</span>
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-rose-700">
                ₹{Number(summary.pendingAmount || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-rose-600 font-semibold mt-0.5">Total outstanding payables</p>
            </div>
          </div>

          {/* Card 4: Payments This Month */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Payments This Month</span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-blue-700">
                ₹{Number(summary.paymentsThisMonth || 0).toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-blue-600 font-semibold mt-0.5">Current month settlements</p>
            </div>
          </div>
        </div>

        {/* ── 3. SEARCH & FILTERS BAR ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Supplier, Payment ID, Invoice #, Reference..."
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

            {/* Payment Method Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              >
                <option value="ALL">All Payment Methods</option>
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK">Bank Transfer (NEFT/IMPS)</option>
              </select>
            </div>

            {/* Supplier Filter */}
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

            {/* Date Range Filter */}
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="THIS_WEEK">This Week</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="CUSTOM">Custom Date Range</option>
            </select>

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            >
              <option value="NEWEST">Newest First</option>
              <option value="OLDEST">Oldest First</option>
              <option value="HIGHEST_AMOUNT">Highest Payment Amount</option>
              <option value="LOWEST_AMOUNT">Lowest Payment Amount</option>
            </select>
          </div>

          {/* Custom Date Inputs if selected */}
          {dateRangeFilter === 'CUSTOM' && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
              <span className="text-xs font-bold text-slate-500">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
              />
            </div>
          )}
        </div>

        {/* ── 4. PAYMENT HISTORY TABLE (8 COLUMNS) ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <th className="py-3 px-3.5">Payment ID</th>
                  <th className="py-3 px-3.5">Supplier Name</th>
                  <th className="py-3 px-3.5">Purchase Invoice #</th>
                  <th className="py-3 px-3.5">Payment Date</th>
                  <th className="py-3 px-3.5 text-center">Payment Method</th>
                  <th className="py-3 px-3.5">Transaction Ref</th>
                  <th className="py-3 px-3.5 text-right">Payment Amount (₹)</th>
                  <th className="py-3 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="max-w-xs mx-auto space-y-2">
                        <CreditCard className="w-8 h-8 text-slate-300 mx-auto" />
                        <div className="font-bold text-slate-700">No payment records found</div>
                        <p className="text-xs text-slate-400">
                          {searchQuery || methodFilter !== 'ALL'
                            ? 'Try clearing your filters or search keywords.'
                            : 'Click "Add Payment" to record a payment made to your suppliers.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedPayments.map((py) => {
                    const isReversed = py.status === 'REVERSED';
                    const methodUpper = (py.paymentMethod || 'UPI').toUpperCase();

                    return (
                      <tr
                        key={py.id}
                        className={`transition-colors ${
                          isReversed ? 'bg-slate-50/90 opacity-60' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* 1. Payment ID */}
                        <td className="py-3 px-3.5 font-bold font-mono text-emerald-800">
                          <div className="flex items-center gap-1.5">
                            <span>{py.id.toUpperCase()}</span>
                            {isReversed && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded font-sans font-bold bg-rose-100 text-rose-700 border border-rose-200 uppercase">
                                Reversed
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 2. Supplier Name */}
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900">{py.supplierName}</div>
                          {py.supplierBusiness && py.supplierBusiness !== py.supplierName && (
                            <div className="text-[10px] text-slate-400">{py.supplierBusiness}</div>
                          )}
                        </td>

                        {/* 3. Purchase Invoice Number */}
                        <td className="py-3 px-3.5 font-mono text-slate-700 font-medium">
                          {py.invoiceNumber ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50/70 text-emerald-800 border border-emerald-100 text-[11px]">
                              {py.invoiceNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400">Unallocated</span>
                          )}
                        </td>

                        {/* 4. Payment Date */}
                        <td className="py-3 px-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {py.paymentDate}
                        </td>

                        {/* 5. Payment Method */}
                        <td className="py-3 px-3.5 text-center">
                          {methodUpper === 'CASH' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Cash
                            </span>
                          )}
                          {methodUpper === 'UPI' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                              UPI
                            </span>
                          )}
                          {methodUpper !== 'CASH' && methodUpper !== 'UPI' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                              Bank Transfer
                            </span>
                          )}
                        </td>

                        {/* 6. Transaction Reference */}
                        <td className="py-3 px-3.5 font-mono text-slate-600 text-[11px] truncate max-w-[160px]">
                          {py.transactionReference || 'N/A'}
                        </td>

                        {/* 7. Payment Amount */}
                        <td className="py-3 px-3.5 text-right font-black text-slate-900 font-mono">
                          <span className={isReversed ? 'line-through text-slate-400' : 'text-emerald-700'}>
                            ₹{Number(py.amount || 0).toLocaleString('en-IN')}
                          </span>
                        </td>

                        {/* 8. Actions */}
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {/* View Receipt */}
                            <button
                              type="button"
                              onClick={() => handleOpenViewModal(py)}
                              title="View Receipt Details"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 transition-colors shadow-2xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Print Receipt */}
                            <button
                              type="button"
                              onClick={() => handleOpenPrintModal(py)}
                              title="Print Payment Voucher"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 transition-colors shadow-2xs"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {/* Reverse Payment (Controlled Workflow) */}
                            {!isReversed && (
                              <button
                                type="button"
                                onClick={() => handleOpenReverseModal(py)}
                                title="Reverse Payment"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-400 transition-colors shadow-2xs"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500">
            <div>
              Showing {filteredPayments.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{' '}
              {Math.min(currentPage * itemsPerPage, filteredPayments.length)} of {filteredPayments.length} payment
              records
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
      {/* ── MODAL 1: ADD PAYMENT FORM ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-700 text-white rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Record Supplier Payment</h3>
                  <p className="text-xs text-slate-500">Record payment against a supplier purchase invoice</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {addErrors.submit && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addErrors.submit}</span>
                </div>
              )}

              {/* A. Select Supplier */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Select Supplier <span className="text-rose-500">*</span>
                </label>
                <select
                  value={addForm.supplierId}
                  onChange={(e) => handleSupplierChange(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-slate-50/50 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                >
                  <option value="">-- Choose Active Supplier --</option>
                  {suppliers
                    .filter((s) => s.status === 'ACTIVE')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.mobileNumber}) — Due: ₹{Number(s.outstandingBalance || 0).toLocaleString('en-IN')}
                      </option>
                    ))}
                </select>
                {addErrors.supplierId && (
                  <p className="text-[11px] text-rose-600 font-semibold">{addErrors.supplierId}</p>
                )}

                {/* Supplier Outstanding Balance preview */}
                {selectedSupplierObj && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs mt-1.5">
                    <div>
                      <div className="font-bold text-emerald-950">{selectedSupplierObj.name}</div>
                      <div className="text-[11px] text-emerald-800">
                        📱 +91 {selectedSupplierObj.mobileNumber} | {selectedSupplierObj.businessName}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Current Balance Due</div>
                      <div className="text-base font-black text-rose-700 font-mono">
                        ₹{Number(selectedSupplierObj.outstandingBalance || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* B. Select Purchase Invoice */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Select Purchase Invoice <span className="text-rose-500">*</span>
                </label>
                <select
                  value={addForm.purchaseId}
                  onChange={(e) => handleInvoiceChange(e.target.value)}
                  disabled={!addForm.supplierId}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-slate-50/50 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 disabled:opacity-50"
                >
                  <option value="">-- Choose Eligible Unpaid Invoice --</option>
                  {eligibleInvoices.map((inv) => {
                    const rem =
                      Number(inv.remainingAmount) || (Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
                    return (
                      <option key={inv.id} value={inv.id}>
                        Invoice: {inv.invoiceNumber} | Date: {inv.purchaseDate} | Total: ₹{inv.totalAmount} | Remaining Due: ₹
                        {rem}
                      </option>
                    );
                  })}
                </select>
                {addErrors.purchaseId && (
                  <p className="text-[11px] text-rose-600 font-semibold">{addErrors.purchaseId}</p>
                )}

                {/* Invoice Financial Card preview */}
                {selectedPurchaseObj ? (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-bold">
                      <span className="text-slate-800">
                        Invoice: <span className="font-mono text-emerald-800">{selectedPurchaseObj.invoiceNumber}</span>
                      </span>
                      <span className="text-slate-500">Date: {selectedPurchaseObj.purchaseDate}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center pt-1">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Total Bill</div>
                        <div className="font-black text-slate-900 font-mono mt-0.5">
                          ₹{Number(selectedPurchaseObj.totalAmount || 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Previously Paid</div>
                        <div className="font-bold text-emerald-700 font-mono mt-0.5">
                          ₹{Number(selectedPurchaseObj.paidAmount || 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Remaining Due</div>
                        <div className="font-black text-rose-700 font-mono mt-0.5">
                          ₹
                          {(
                            Number(selectedPurchaseObj.remainingAmount) ||
                            Math.max(
                              0,
                              Number(selectedPurchaseObj.totalAmount || 0) - Number(selectedPurchaseObj.paidAmount || 0)
                            )
                          ).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  addForm.supplierId &&
                  eligibleInvoices.length === 0 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>This supplier has no pending purchase invoices with outstanding balance.</span>
                    </div>
                  )
                )}
              </div>

              {/* C. Payment Date & D. Payment Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Payment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={addForm.paymentDate}
                    onChange={(e) => setAddForm({ ...addForm, paymentDate: e.target.value })}
                    className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-slate-50/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Payment Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      value={addForm.amount}
                      onChange={(e) => setAddForm({ ...addForm, amount: e.target.value })}
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-black font-mono text-emerald-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  {addErrors.amount && (
                    <p className="text-[11px] text-rose-600 font-semibold">{addErrors.amount}</p>
                  )}
                </div>
              </div>

              {/* E. Payment Method & F. Transaction Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Payment Method</label>
                  <select
                    value={addForm.paymentMethod}
                    onChange={(e) => setAddForm({ ...addForm, paymentMethod: e.target.value })}
                    className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/50"
                  >
                    <option value="UPI">UPI (QR / App Transfer)</option>
                    <option value="CASH">Cash Payment</option>
                    <option value="BANK">Bank Transfer (NEFT / IMPS)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Transaction Reference{' '}
                    {addForm.paymentMethod === 'CASH' ? (
                      <span className="text-slate-400 font-normal">(Optional)</span>
                    ) : (
                      <span className="text-emerald-700 font-normal">(UTR / ID)</span>
                    )}
                  </label>
                  <input
                    type="text"
                    placeholder={addForm.paymentMethod === 'CASH' ? 'Cash voucher #' : 'e.g. UPI-AXIS-9912048'}
                    value={addForm.transactionReference}
                    onChange={(e) => setAddForm({ ...addForm, transactionReference: e.target.value })}
                    className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 bg-slate-50/50"
                  />
                  {addErrors.transactionReference && (
                    <p className="text-[11px] text-rose-600 font-semibold">{addErrors.transactionReference}</p>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Notes / Payment Remarks <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Paid morning delivery balance via store PhonePe"
                  value={addForm.notes}
                  onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs bg-slate-50/50"
                />
              </div>

              {/* G. Payment Summary Preview */}
              {selectedSupplierObj && selectedPurchaseObj && Number(addForm.amount) > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-100/80 border border-slate-200 space-y-1.5 text-xs">
                  <div className="font-bold uppercase text-[10px] text-slate-500 tracking-wider">
                    Payment Allocation Summary
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Payee Supplier:</span>
                    <span className="font-bold text-slate-900">{selectedSupplierObj.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Invoice Allocated:</span>
                    <span className="font-mono font-bold text-emerald-800">{selectedPurchaseObj.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Remaining Balance After Payment:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹
                      {Math.max(
                        0,
                        (Number(selectedPurchaseObj.remainingAmount) ||
                          Number(selectedPurchaseObj.totalAmount || 0) - Number(selectedPurchaseObj.paidAmount || 0)) -
                          Number(addForm.amount)
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md shadow-emerald-900/20 transition-all hover:scale-105 active:scale-95"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 2: VIEW PAYMENT DETAILS ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isViewModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-600 text-white rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <span>Payment Receipt: {selectedPayment.id.toUpperCase()}</span>
                    {selectedPayment.status === 'REVERSED' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700 border border-rose-200">
                        REVERSED
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">Recorded on {selectedPayment.paymentDate}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Supplier Details Card */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">Supplier Details</div>
                <div className="text-sm font-black text-slate-900">{selectedPayment.supplierName}</div>
                {selectedPayment.supplierBusiness && (
                  <div className="text-slate-600">{selectedPayment.supplierBusiness}</div>
                )}
                {selectedPayment.supplierMobile && (
                  <div className="text-slate-500">📱 +91 {selectedPayment.supplierMobile}</div>
                )}
              </div>

              {/* Purchase Details Card */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">Purchase Invoice Info</div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Invoice Number:</span>
                  <span className="font-mono font-bold text-emerald-800">{selectedPayment.invoiceNumber || 'N/A'}</span>
                </div>
                {selectedPayment.purchaseId && (
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Purchase ID:</span>
                    <span className="font-mono">{selectedPayment.purchaseId.toUpperCase()}</span>
                  </div>
                )}
              </div>

              {/* Payment Details Card */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-[10px] uppercase text-slate-400 tracking-wider">Payment Breakdown</div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Payment Amount:</span>
                  <span className="text-base font-black text-emerald-700 font-mono">
                    ₹{Number(selectedPayment.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Payment Method:</span>
                  <span className="font-bold uppercase">{selectedPayment.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Transaction Reference:</span>
                  <span className="font-mono text-slate-800">{selectedPayment.transactionReference || 'N/A'}</span>
                </div>
                {selectedPayment.notes && (
                  <div className="pt-2 border-t border-slate-200 text-slate-600">
                    <span className="font-bold">Notes: </span>
                    {selectedPayment.notes}
                  </div>
                )}
              </div>

              {selectedPayment.status === 'REVERSED' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Payment Reversal Information</span>
                  </div>
                  <div>Reversed on: {selectedPayment.reversedAt}</div>
                  <div>Reason: {selectedPayment.reversalReason || 'Entry mistake'}</div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsViewModalOpen(false);
                    handleOpenPrintModal(selectedPayment);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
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
      {/* ── MODAL 3: PRINT PAYMENT RECEIPT (A4/SLIP FORMAT) ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isPrintModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-xl w-full my-8 shadow-2xl overflow-hidden animate-in zoom-in-95 print:m-0 print:border-none print:shadow-none">
            {/* Toolbar */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
              <span className="text-xs font-bold text-slate-700">Payment Voucher Slip</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md shadow-emerald-900/20"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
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
            <div className="p-8 space-y-6 text-slate-900 font-sans" id="printable-payment-receipt">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-slate-900">
                    HeyLane Kirana & Supermarket
                  </h2>
                  <p className="text-xs text-slate-600">Main Market Branch, Station Road, Delhi NCR - 110001</p>
                  <p className="text-xs text-slate-600">Phone: +91 98765 43210 | GSTIN: 07AAAAA0000A1Z5</p>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-emerald-700 text-white font-black text-xs uppercase tracking-widest rounded-md">
                    Payment Receipt
                  </div>
                  <div className="text-xs font-bold text-slate-600 mt-1">Receipt #: {selectedPayment.id.toUpperCase()}</div>
                  <div className="text-xs text-slate-500">Date: {selectedPayment.paymentDate}</div>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex justify-between">
                  <div>
                    <div className="font-bold uppercase text-[10px] text-slate-400">Paid To:</div>
                    <div className="font-black text-slate-900 text-sm">{selectedPayment.supplierName}</div>
                    {selectedPayment.supplierBusiness && <div>{selectedPayment.supplierBusiness}</div>}
                    {selectedPayment.supplierMobile && <div>📱 +91 {selectedPayment.supplierMobile}</div>}
                  </div>
                  <div className="text-right">
                    <div className="font-bold uppercase text-[10px] text-slate-400">Invoice Reference:</div>
                    <div className="font-mono font-bold text-emerald-800">{selectedPayment.invoiceNumber || 'General Payment'}</div>
                    <div className="text-slate-500">Mode: {selectedPayment.paymentMethod}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border-2 border-slate-900 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Amount Paid</div>
                    <div className="text-xs text-slate-600">Payment Reference: {selectedPayment.transactionReference || 'N/A'}</div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-mono">
                    ₹{Number(selectedPayment.amount || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                {selectedPayment.notes && (
                  <div className="p-3 rounded-lg border border-slate-200 text-xs text-slate-600">
                    <span className="font-bold">Remarks: </span>
                    {selectedPayment.notes}
                  </div>
                )}
              </div>

              {/* Notice */}
              <p className="text-[10px] text-slate-400 text-center italic">
                This is an official supplier payment receipt generated by HeyLane Kirana Shop Management System.
              </p>

              {/* Signatures */}
              <div className="pt-10 grid grid-cols-2 gap-8 text-xs text-center border-t border-dashed border-slate-300">
                <div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-700">
                    Supplier / Payee Signature
                  </div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-700">
                    Cashier / Store Owner Signature
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* ── MODAL 4: PAYMENT REVERSAL CONFIRMATION ── */}
      {/* ────────────────────────────────────────────────────────── */}
      {isReverseModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-200 bg-rose-50/80 flex items-center gap-3">
              <div className="p-2 bg-rose-600 text-white rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-rose-950">Reverse Supplier Payment</h3>
                <p className="text-xs text-rose-700">Receipt ID: {selectedPayment.id.toUpperCase()}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmReversal} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Supplier:</span>
                  <span className="font-bold text-slate-900">{selectedPayment.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice:</span>
                  <span className="font-mono font-bold text-emerald-800">{selectedPayment.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount to Reverse:</span>
                  <span className="font-mono font-black text-rose-700">
                    ₹{Number(selectedPayment.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <p className="font-bold">Warning:</p>
                <p className="mt-0.5">
                  Reversing this payment will restore the outstanding due on invoice{' '}
                  <span className="font-mono font-bold">{selectedPayment.invoiceNumber}</span> and increase the
                  supplier&apos;s pending balance by ₹{Number(selectedPayment.amount || 0).toLocaleString('en-IN')}.
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Reason for Reversal *</label>
                <input
                  type="text"
                  required
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="e.g. Paid from wrong account / entry mistake"
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsReverseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black shadow-md shadow-rose-600/20"
                >
                  Confirm Reversal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

