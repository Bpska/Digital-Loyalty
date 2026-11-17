import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PackageMinus,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RotateCcw,
  Coffee,
  Trash2,
  Boxes,
  Layers,
  PackagePlus,
  PackageX,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
  DollarSign,
  TrendingDown,
  X,
  AlertCircle,
  Truck,
  ArrowRight,
  ShieldCheck,
  Check,
  FileText,
  PackageSearch,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';
import { kiranaInventoryService, STOCK_OUT_REASONS } from '../services/kiranaInventoryService';

export default function KiranaStockOutPage() {
  const navigate = useNavigate();

  // ── 1. STATE INITIALIZATION ──
  const [products, setProducts] = useState(() => kiranaInventoryService.getProducts());
  const [transactions, setTransactions] = useState(() => kiranaInventoryService.getStockOutTransactions());
  const [categories, setCategories] = useState(() => kiranaInventoryService.getCategories());

  // Date Range Filter: 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH'
  const [dateRange, setDateRange] = useState('ALL');

  // Search & Table Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [reasonFilter, setReasonFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest'); // newest | oldest | qty_desc | loss_desc

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Active View Tab: 'history' | 'reasons' | 'supplier_returns'
  const [activeTab, setActiveTab] = useState('history');

  // Modals & Drawers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewTransaction, setViewTransaction] = useState(null);
  const [confirmationData, setConfirmationData] = useState(null); // Step 2 confirmation preview

  // Notifications
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // ── 2. ADD STOCK OUT FORM STATE ──
  const [selectedProductId, setSelectedProductId] = useState('');
  const [stockOutReason, setStockOutReason] = useState('DAMAGED');
  const [removeQuantity, setRemoveQuantity] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [invoiceReference, setInvoiceReference] = useState('');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [stockOutDate, setStockOutDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Missing Stock audit helper fields
  const [physicalCount, setPhysicalCount] = useState('');

  // ── 3. DATA RE-SYNC LISTENERS ──
  const reloadData = () => {
    setProducts(kiranaInventoryService.getProducts());
    setTransactions(kiranaInventoryService.getStockOutTransactions());
    setCategories(kiranaInventoryService.getCategories());
  };

  useEffect(() => {
    window.addEventListener('kirana_items_changed', reloadData);
    window.addEventListener('kirana_stock_changed', reloadData);
    window.addEventListener('kirana_movements_changed', reloadData);
    window.addEventListener('kirana_stock_out_changed', reloadData);
    window.addEventListener('storage', reloadData);
    return () => {
      window.removeEventListener('kirana_items_changed', reloadData);
      window.removeEventListener('kirana_stock_changed', reloadData);
      window.removeEventListener('kirana_movements_changed', reloadData);
      window.removeEventListener('kirana_stock_out_changed', reloadData);
      window.removeEventListener('storage', reloadData);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const showError = (msg) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 5000);
  };

  // ── 4. SUMMARY METRICS ──
  const summary = useMemo(() => {
    return kiranaInventoryService.getStockOutSummary(dateRange);
  }, [transactions, dateRange]);

  // Currently selected product in Add Form
  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return products.find((p) => p.id === selectedProductId || String(p.id) === String(selectedProductId)) || null;
  }, [selectedProductId, products]);

  // When selected product changes in modal, auto-fill supplier & expiry
  useEffect(() => {
    if (selectedProduct) {
      if (selectedProduct.supplier && !supplierName) setSupplierName(selectedProduct.supplier);
      if (selectedProduct.expiryDate && !expiryDate) setExpiryDate(selectedProduct.expiryDate);
    }
  }, [selectedProduct]);

  // When Missing Stock physical count changes, calculate missing quantity
  useEffect(() => {
    if (stockOutReason === 'MISSING' && selectedProduct && physicalCount !== '') {
      const current = Number(selectedProduct.stock) || 0;
      const physical = Number(physicalCount) || 0;
      const diff = current - physical;
      if (diff > 0) {
        setRemoveQuantity(String(diff));
        setDescription(`Shelf audit found ${physical} ${selectedProduct.unitType} (System: ${current} ${selectedProduct.unitType})`);
      } else {
        setRemoveQuantity('0');
      }
    }
  }, [physicalCount, stockOutReason, selectedProduct]);

  // ── 5. FILTERING & SORTING ──
  const filteredTransactions = useMemo(() => {
    return kiranaInventoryService.getStockOutTransactions({
      dateRange,
      reason: reasonFilter,
      category: categoryFilter,
      search: searchQuery
    }).sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.timestamp || a.stockOutDate) - new Date(b.timestamp || b.stockOutDate);
        case 'qty_desc':
          return Number(b.quantity) - Number(a.quantity);
        case 'loss_desc':
          return (Number(b.lossAmount) || 0) - (Number(a.lossAmount) || 0);
        case 'newest':
        default:
          return new Date(b.timestamp || b.stockOutDate) - new Date(a.timestamp || a.stockOutDate);
      }
    });
  }, [transactions, dateRange, reasonFilter, categoryFilter, searchQuery, sortBy]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setReasonFilter('ALL');
    setCategoryFilter('ALL');
    setDateRange('ALL');
    setSortBy('newest');
    setCurrentPage(1);
    showToast('Filters reset.');
  };

  const hasActiveFilters = searchQuery || reasonFilter !== 'ALL' || categoryFilter !== 'ALL' || dateRange !== 'ALL';

  // ── 6. FORM VALIDATION & SUBMISSION ──
  const handlePrepareConfirmation = (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      showError('Please select a product.');
      return;
    }

    const qty = Number(removeQuantity);
    if (isNaN(qty) || qty <= 0) {
      showError('Quantity to remove must be greater than zero.');
      return;
    }

    const available = Number(selectedProduct.stock) || 0;
    if (qty > available) {
      showError(`Cannot remove ${qty} ${selectedProduct.unitType}. Available stock is only ${available} ${selectedProduct.unitType}.`);
      return;
    }

    if (stockOutReason === 'SUPPLIER_RETURN' && !supplierName.trim()) {
      showError('Distributor / Supplier name is required for Supplier Returns.');
      return;
    }

    if (stockOutReason === 'OTHER' && !description.trim()) {
      showError('Please enter a description for Other Stock Removal.');
      return;
    }

    const unitCost = Number(selectedProduct.purchasePrice) || 0;
    const isReturn = stockOutReason === 'SUPPLIER_RETURN';
    const costImpact = qty * unitCost;

    setConfirmationData({
      product: selectedProduct,
      reason: stockOutReason,
      reasonMeta: STOCK_OUT_REASONS[stockOutReason],
      quantity: qty,
      availableStock: available,
      remainingStock: available - qty,
      unitCost,
      costImpact,
      isReturn,
      batchNumber,
      expiryDate,
      supplier: supplierName.trim(),
      invoiceReference: invoiceReference.trim(),
      description: description.trim() || STOCK_OUT_REASONS[stockOutReason].description,
      remarks: remarks.trim(),
      stockOutDate
    });
  };

  const handleConfirmStockOut = () => {
    if (!confirmationData) return;
    try {
      const res = kiranaInventoryService.recordStockOutTransaction({
        productId: confirmationData.product.id,
        reason: confirmationData.reason,
        quantity: confirmationData.quantity,
        batchNumber: confirmationData.batchNumber,
        expiryDate: confirmationData.expiryDate,
        supplier: confirmationData.supplier,
        invoiceReference: confirmationData.invoiceReference,
        description: confirmationData.description,
        remarks: confirmationData.remarks,
        stockOutDate: confirmationData.stockOutDate,
        recordedBy: 'Store Owner'
      });

      showToast(
        `Stock Out recorded! Deducted ${confirmationData.quantity} ${confirmationData.product.unitType} from "${res.product.name}". Remaining stock: ${res.product.stock} ${res.product.unitType}.`
      );

      // Reset modal state
      setConfirmationData(null);
      setIsAddModalOpen(false);
      setSelectedProductId('');
      setRemoveQuantity('');
      setDescription('');
      setRemarks('');
      setBatchNumber('');
      setPhysicalCount('');
      setTransactions(kiranaInventoryService.getStockOutTransactions());
      setProducts(kiranaInventoryService.getProducts());
    } catch (err) {
      showError(err.message);
      setConfirmationData(null);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Transaction ID',
      'Date',
      'Product Name',
      'SKU',
      'Category',
      'Reason',
      'Quantity Removed',
      'Unit',
      'Unit Cost (₹)',
      'Loss Amount (₹)',
      'Return Credit (₹)',
      'Previous Stock',
      'Remaining Stock',
      'Supplier',
      'Batch',
      'Recorded By',
      'Description'
    ];

    const rows = filteredTransactions.map((t) => [
      `"${t.id}"`,
      `"${t.stockOutDate || ''}"`,
      `"${(t.productName || '').replace(/"/g, '""')}"`,
      `"${t.sku || ''}"`,
      `"${t.category || ''}"`,
      `"${t.reasonLabel || t.reason}"`,
      t.quantity,
      `"${t.unitType || ''}"`,
      t.unitCost || 0,
      t.lossAmount || 0,
      t.returnAmount || 0,
      t.previousStock,
      t.remainingStock,
      `"${t.supplier || ''}"`,
      `"${t.batchNumber || ''}"`,
      `"${t.recordedBy || ''}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Stock_Out_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filteredTransactions.length} stock-out records.`);
  };

  // Helper for Reason Badges
  const getReasonBadge = (reasonCode, reasonLabel) => {
    const meta = STOCK_OUT_REASONS[reasonCode] || STOCK_OUT_REASONS.OTHER;
    switch (reasonCode) {
      case 'DAMAGED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-50 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            {reasonLabel || meta.label}
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            {reasonLabel || meta.label}
          </span>
        );
      case 'MISSING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-orange-50 text-orange-800 border border-orange-200">
            <PackageSearch className="w-3 h-3 text-orange-600" />
            {reasonLabel || meta.label}
          </span>
        );
      case 'INTERNAL_CONSUMPTION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-50 text-blue-800 border border-blue-200">
            <Coffee className="w-3 h-3 text-blue-600" />
            {reasonLabel || meta.label}
          </span>
        );
      case 'SUPPLIER_RETURN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-indigo-50 text-indigo-800 border border-indigo-200">
            <RotateCcw className="w-3 h-3 text-indigo-600" />
            {reasonLabel || meta.label}
          </span>
        );
      case 'OTHER':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-700 border border-slate-300">
            <Trash2 className="w-3 h-3 text-slate-500" />
            {reasonLabel || meta.label}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-24 font-sans text-slate-800">
      {/* ── TOAST NOTIFICATIONS ── */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-emerald-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-rose-950 px-4 py-3 text-sm font-semibold text-rose-100 shadow-2xl border border-rose-500/50 animate-in fade-in slide-in-from-top-4">
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage('')} className="ml-2 text-rose-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── TOP HEADER & SUBSECTIONS NAVIGATION STRIP ── */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-52 h-52 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-white/15 text-white border border-white/20">
                Kirana Products & Stock
              </span>
              <span className="text-emerald-100/90 text-xs font-medium">Subsection 5: Stock Out Management</span>
              <span className="text-emerald-200/80 text-xs">• Centralized Inventory Deductions</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
              <PackageMinus className="h-7 w-7 text-emerald-200 shrink-0" />
              <span>Stock Out & Inventory Write-Offs</span>
            </h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm max-w-3xl font-normal leading-relaxed">
              Record damaged items, expired batches, missing stock audits, store internal consumption, and distributor returns.
              Automatically updates available inventory, recalculates low stock alerts, and logs complete audit trail.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(true);
                setConfirmationData(null);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] px-4 py-2 text-xs font-medium text-white transition-all shadow-sm border border-emerald-400/40"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>+ Record Stock Out</span>
            </button>
          </div>
        </div>

        {/* ── Subsections Navigation Strip ── */}
        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-emerald-200 font-semibold mr-1">Subsections:</span>
          <Link
            to="/kirana/categories"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-200" />
            1. Add Category
          </Link>
          <Link
            to="/kirana/items/new"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <PackagePlus className="w-3.5 h-3.5 text-emerald-200" />
            2. Add Product
          </Link>
          <Link
            to="/kirana/products"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <Boxes className="w-3.5 h-3.5 text-emerald-200" />
            3. All Products
          </Link>
          <Link
            to="/kirana/stock-in"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <Truck className="w-3.5 h-3.5 text-blue-300" />
            4. Stock In (Purchase)
          </Link>
          <span className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-black shadow-xs flex items-center gap-1.5">
            <PackageMinus className="w-3.5 h-3.5" />
            5. Stock Out (Active)
          </span>
          <Link
            to="/kirana/available-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
            6. Available Stock
          </Link>
          <Link
            to="/kirana/low-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            7. Low Stock Alerts
          </Link>
        </div>
      </div>

      {/* ── 3. DATE RANGE TOGGLE & SUMMARY DASHBOARD CARDS ── */}
      <div className="space-y-4">
        {/* Date Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-700">Reporting Timeframe:</span>
            <div className="flex items-center gap-1.5 ml-1">
              {[
                { id: 'ALL', label: 'All Time' },
                { id: 'TODAY', label: "Today's Summary" },
                { id: 'THIS_WEEK', label: "This Week" },
                { id: 'THIS_MONTH', label: "This Month" }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setDateRange(pill.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                    dateRange === pill.id
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            Valuation basis: <span className="font-bold text-slate-800">Unit Purchase Cost (FIFO / Actual)</span>
          </div>
        </div>

        {/* 6 Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* 1. Total Stock Out */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Stock Out</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <PackageMinus className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-slate-900">{summary.totalStockOutUnits}</div>
            <div className="mt-1 text-[11px] font-semibold text-slate-500">
              {summary.totalTransactions} transactions
            </div>
          </div>

          {/* 2. Damaged Items */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Damaged Items</span>
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-rose-600">{summary.damagedUnits}</div>
            <div className="mt-1 text-[11px] font-bold text-rose-700">
              ₹{summary.damagedLoss.toFixed(2)} cost loss
            </div>
          </div>

          {/* 3. Expired Items */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Expired Items</span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-amber-600">{summary.expiredUnits}</div>
            <div className="mt-1 text-[11px] font-bold text-amber-700">
              ₹{summary.expiredLoss.toFixed(2)} cost loss
            </div>
          </div>

          {/* 4. Missing / Lost Stock */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-orange-700 uppercase tracking-wider">Missing Stock</span>
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
                <PackageSearch className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-orange-600">{summary.missingUnits}</div>
            <div className="mt-1 text-[11px] font-bold text-orange-700">
              ₹{summary.missingLoss.toFixed(2)} audit loss
            </div>
          </div>

          {/* 5. Supplier Returns (Reported separately from losses!) */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider">Supplier Returns</span>
              <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                <RotateCcw className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-indigo-800">{summary.supplierReturnUnits}</div>
            <div className="mt-1 text-[11px] font-bold text-indigo-700">
              ₹{summary.totalSupplierReturnValue.toFixed(2)} return credit
            </div>
          </div>

          {/* 6. Total Stock Loss Value */}
          <div className="rounded-2xl border border-rose-300 bg-rose-50/80 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-900 uppercase tracking-wider">Total Loss Value</span>
              <div className="p-2 rounded-xl bg-rose-200/80 text-rose-800">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-2xl font-black text-rose-700">₹{summary.totalStockLossValue.toFixed(2)}</div>
            <div className="mt-1 text-[10px] font-bold text-rose-600">
              Excludes supplier returns
            </div>
          </div>
        </div>
      </div>

      {/* ── 8. SEARCH, FILTERS & CONTROLS ── */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Product Name, SKU, Transaction ID, or Reason..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Buttons: Export, Print, Reset */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print</span>
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold border border-rose-200 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          {/* Reason Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Stock Out Reason
            </label>
            <select
              value={reasonFilter}
              onChange={(e) => {
                setReasonFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value="ALL">All Reasons</option>
              <option value="DAMAGED">Damaged Items</option>
              <option value="EXPIRED">Expired Items</option>
              <option value="MISSING">Missing / Lost Stock</option>
              <option value="INTERNAL_CONSUMPTION">Internal Consumption</option>
              <option value="SUPPLIER_RETURN">Supplier Returns</option>
              <option value="OTHER">Other Removals</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Sort Order</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="qty_desc">Highest Quantity</option>
              <option value="loss_desc">Highest Financial Loss</option>
            </select>
          </div>

          {/* Page Size */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Rows per Page</label>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value={10}>10 records</option>
              <option value={25}>25 records</option>
              <option value={50}>50 records</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 8. STOCK OUT HISTORY TABLE ── */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-black text-slate-900">
              Stock Out Transactions ({filteredTransactions.length} records)
            </span>
            {hasActiveFilters && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                Filtered
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-black uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Transaction ID</th>
                <th className="py-3.5 px-4 w-12 text-center">Image</th>
                <th className="py-3.5 px-4 min-w-[180px]">Product & SKU</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Reason</th>
                <th className="py-3.5 px-4 text-center">Qty Removed</th>
                <th className="py-3.5 px-4 text-right">Unit Cost</th>
                <th className="py-3.5 px-4 text-right">Loss / Credit</th>
                <th className="py-3.5 px-4 text-center">Stock Change</th>
                <th className="py-3.5 px-4 text-center">Date</th>
                <th className="py-3.5 px-4">Recorded By</th>
                <th className="py-3.5 px-4 text-center sticky right-0 bg-slate-50 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <PackageMinus className="w-7 h-7 stroke-[1.5]" />
                      </div>
                      <p className="text-sm font-black text-slate-800">No stock-out records found</p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-1 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-rose-50/30 transition-colors group">
                    {/* 1. Transaction ID */}
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{tx.id}</td>

                    {/* 2. Image */}
                    <td className="py-3 px-4 text-center">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden mx-auto shrink-0 flex items-center justify-center">
                        {tx.image ? (
                          <img src={tx.image} alt={tx.productName} className="w-full h-full object-cover" />
                        ) : (
                          <Boxes className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </td>

                    {/* 3. Product & SKU */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 line-clamp-1">{tx.productName}</div>
                      <div className="text-[10px] font-mono text-slate-500">{tx.sku}</div>
                    </td>

                    {/* 4. Category */}
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                        {tx.category}
                      </span>
                    </td>

                    {/* 5. Reason */}
                    <td className="py-3 px-4">{getReasonBadge(tx.reason, tx.reasonLabel)}</td>

                    {/* 6. Quantity Removed */}
                    <td className="py-3 px-4 text-center font-mono font-black text-rose-700">
                      -{tx.quantity} {tx.unitType}
                    </td>

                    {/* 7. Unit Cost */}
                    <td className="py-3 px-4 text-right font-mono text-slate-600 font-bold">
                      ₹{Number(tx.unitCost || 0).toFixed(2)}
                    </td>

                    {/* 8. Loss / Credit */}
                    <td className="py-3 px-4 text-right">
                      {tx.reason === 'SUPPLIER_RETURN' ? (
                        <span className="font-mono font-bold text-indigo-700">
                          ₹{Number(tx.returnAmount || 0).toFixed(2)} <span className="text-[10px]">credit</span>
                        </span>
                      ) : (
                        <span className="font-mono font-black text-rose-700">
                          ₹{Number(tx.lossAmount || 0).toFixed(2)} <span className="text-[10px]">loss</span>
                        </span>
                      )}
                    </td>

                    {/* 9. Stock Change */}
                    <td className="py-3 px-4 text-center font-mono text-slate-600">
                      <span>{tx.previousStock}</span> &rarr;{' '}
                      <span className="font-black text-slate-900">{tx.remainingStock}</span>
                    </td>

                    {/* 10. Date */}
                    <td className="py-3 px-4 text-center text-[11px] font-mono text-slate-600">
                      {tx.stockOutDate}
                    </td>

                    {/* 11. Recorded By */}
                    <td className="py-3 px-4 font-semibold text-slate-700">{tx.recordedBy}</td>

                    {/* 12. Actions */}
                    <td className="py-3 px-4 text-center sticky right-0 bg-white group-hover:bg-rose-50/50 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                      <button
                        type="button"
                        onClick={() => setViewTransaction(tx)}
                        title="View Detailed Record"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-100 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/40">
          <div className="text-slate-500 font-medium">
            Showing{' '}
            <span className="font-bold text-slate-800">
              {filteredTransactions.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-bold text-slate-800">
              {Math.min(currentPage * pageSize, filteredTransactions.length)}
            </span>{' '}
            of <span className="font-bold text-slate-800">{filteredTransactions.length}</span> records
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-bold text-slate-800">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. ADD STOCK OUT MODAL (WITH DYNAMIC FORM & CONFIRMATION) ── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <PackageMinus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Record Stock Out (Deduction)</h3>
                  <p className="text-xs text-slate-500">Deduct inventory for damages, expiry, shrinkage, or supplier returns.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setConfirmationData(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Entry Form */}
            {!confirmationData ? (
              <form onSubmit={handlePrepareConfirmation} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Product Selection */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Select Product *</label>
                  <select
                    required
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- Choose Product from Registered Inventory --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (SKU: {p.sku} | Stock: {p.stock} {p.unitType})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Product Live Info Banner */}
                {selectedProduct && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {selectedProduct.image ? (
                          <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover" />
                        ) : (
                          <Boxes className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <span className="font-black text-slate-900 text-xs block">{selectedProduct.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {selectedProduct.sku} • {selectedProduct.category}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Available Stock</span>
                      <span className="text-sm font-black text-slate-900 font-mono">
                        {selectedProduct.stock} {selectedProduct.unitType}
                      </span>
                    </div>
                  </div>
                )}

                {/* Stock Out Reason Selection (6 Cards) */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Stock Out Reason *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Object.entries(STOCK_OUT_REASONS).map(([key, meta]) => {
                      const isSelected = stockOutReason === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setStockOutReason(key)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'bg-rose-50 border-rose-500 shadow-xs ring-1 ring-rose-500'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`text-xs font-black block ${
                              isSelected ? 'text-rose-900' : 'text-slate-800'
                            }`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{meta.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ── Dynamic Form Fields Based on Reason ── */}

                {/* A. Missing Stock Discrepancy Calculator */}
                {stockOutReason === 'MISSING' && (
                  <div className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-3">
                    <span className="text-xs font-black text-orange-900 block flex items-center gap-1.5">
                      <PackageSearch className="w-4 h-4 text-orange-600" />
                      Physical Shelf Audit Reconciliation
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          Current System Stock (Ledger)
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={selectedProduct ? `${selectedProduct.stock} ${selectedProduct.unitType}` : 'Select product'}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-700"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-orange-800 block mb-1">
                          Actual Physical Count Found *
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={physicalCount}
                          onChange={(e) => setPhysicalCount(e.target.value)}
                          placeholder="e.g. 47"
                          className="w-full rounded-xl border border-orange-300 bg-white px-3 py-1.5 text-xs font-mono font-black text-slate-900 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* B. Expired Items: Batch & Expiry Date */}
                {stockOutReason === 'EXPIRED' && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                    <span className="text-xs font-black text-amber-900 block flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Expired Batch Information
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Batch Number</label>
                        <input
                          type="text"
                          value={batchNumber}
                          onChange={(e) => setBatchNumber(e.target.value)}
                          placeholder="e.g. B-2026-AUG"
                          className="w-full rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">Expiry Date *</label>
                        <input
                          type="date"
                          value={expiryDate}
                          onChange={(e) => setExpiryDate(e.target.value)}
                          className="w-full rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* C. Supplier Returns: Distributor & PO/Invoice reference */}
                {stockOutReason === 'SUPPLIER_RETURN' && (
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                    <span className="text-xs font-black text-indigo-900 block flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4 text-indigo-600" />
                      Distributor Return & Credit Note Details
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          Distributor / Supplier *
                        </label>
                        <input
                          type="text"
                          required
                          value={supplierName}
                          onChange={(e) => setSupplierName(e.target.value)}
                          placeholder="e.g. ITC Foods Direct / HUL Agency"
                          className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          Purchase Invoice / PO Ref
                        </label>
                        <input
                          type="text"
                          value={invoiceReference}
                          onChange={(e) => setInvoiceReference(e.target.value)}
                          placeholder="e.g. PO-ITC-2026-441"
                          className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Quantity to Remove & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Quantity to Remove ({selectedProduct ? selectedProduct.unitType : 'Units'}) *
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      required
                      value={removeQuantity}
                      onChange={(e) => setRemoveQuantity(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    {selectedProduct && removeQuantity && (
                      <p className="text-[10px] font-bold text-slate-500 mt-1">
                        Remaining stock after deduction:{' '}
                        <span
                          className={`font-black ${
                            Number(selectedProduct.stock) - Number(removeQuantity) <= 0
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {Math.max(0, Number(selectedProduct.stock) - Number(removeQuantity))} {selectedProduct.unitType}
                        </span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Stock Out Date *</label>
                    <input
                      type="date"
                      required
                      value={stockOutDate}
                      onChange={(e) => setStockOutDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>

                {/* Description & Remarks */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Specific Cause / Description {stockOutReason === 'OTHER' ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    required={stockOutReason === 'OTHER'}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Broken glass bottle, packaging crushed during handling, staff tea pantry"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Remarks & Audit Notes</label>
                  <textarea
                    rows={2}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g. Checked and written off during weekly godown audit"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                {/* Buttons */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-colors shadow-md"
                  >
                    Review & Confirm Deduction &rarr;
                  </button>
                </div>
              </form>
            ) : (
              /* Step 2: Confirmation Dialog */
              <div className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>

                <div className="text-center space-y-1">
                  <h3 className="text-base font-black text-slate-900">Confirm Inventory Stock-Out</h3>
                  <p className="text-xs text-slate-500">
                    Please review the stock reduction details before updating centralized inventory.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-slate-500">Product Name:</span>
                    <span className="font-black text-slate-900">{confirmationData.product.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Reason:</span>
                    <span className="font-bold">{confirmationData.reasonMeta.label}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Current Available Stock:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {confirmationData.availableStock} {confirmationData.product.unitType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-rose-700 font-bold">
                    <span>Quantity to Deduct:</span>
                    <span className="font-mono font-black text-sm">
                      -{confirmationData.quantity} {confirmationData.product.unitType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-500">Expected Remaining Stock:</span>
                    <span className="font-mono font-black text-emerald-700">
                      {confirmationData.remainingStock} {confirmationData.product.unitType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      {confirmationData.isReturn ? 'Supplier Credit Value:' : 'Estimated Inventory Loss:'}
                    </span>
                    <span
                      className={`font-mono font-black text-sm ${
                        confirmationData.isReturn ? 'text-indigo-700' : 'text-rose-700'
                      }`}
                    >
                      ₹{confirmationData.costImpact.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleConfirmStockOut}
                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-colors shadow-md"
                  >
                    Confirm & Deduct Inventory
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmationData(null)}
                    className="w-full py-2 rounded-xl text-slate-500 hover:text-slate-800 font-bold text-xs"
                  >
                    &larr; Back to Edit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 9. VIEW TRANSACTION DETAILS DRAWER ── */}
      {viewTransaction && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-black">
                  <PackageMinus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Transaction {viewTransaction.id}</h3>
                  <p className="text-xs text-slate-500 font-mono">Stock Out Write-Off Record</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewTransaction(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Scroll */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Product Card */}
              <div className="flex gap-4 items-start p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {viewTransaction.image ? (
                    <img src={viewTransaction.image} alt={viewTransaction.productName} className="w-full h-full object-cover" />
                  ) : (
                    <Boxes className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-slate-900 text-sm">{viewTransaction.productName}</h4>
                  <div className="flex items-center gap-2 text-slate-500 font-mono">
                    <span>SKU: {viewTransaction.sku}</span>
                    <span>• {viewTransaction.category}</span>
                  </div>
                  <div>{getReasonBadge(viewTransaction.reason, viewTransaction.reasonLabel)}</div>
                </div>
              </div>

              {/* Stock Deduction Flow */}
              <div className="space-y-2">
                <h5 className="font-black uppercase tracking-wider text-slate-400 text-[10px]">Stock Movement Flow</h5>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Before</span>
                    <span className="font-mono font-black text-slate-800 text-sm">
                      {viewTransaction.previousStock} {viewTransaction.unitType}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <span className="text-[10px] text-rose-700 block font-bold uppercase">Removed</span>
                    <span className="font-mono font-black text-rose-800 text-sm">
                      -{viewTransaction.quantity} {viewTransaction.unitType}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] text-emerald-700 block font-bold uppercase">Remaining</span>
                    <span className="font-mono font-black text-emerald-800 text-sm">
                      {viewTransaction.remainingStock} {viewTransaction.unitType}
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Valuation */}
              <div className="space-y-2">
                <h5 className="font-black uppercase tracking-wider text-slate-400 text-[10px]">Financial Impact (Cost Basis)</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Unit Purchase Cost</span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      ₹{Number(viewTransaction.unitCost || 0).toFixed(2)}
                    </span>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${
                      viewTransaction.reason === 'SUPPLIER_RETURN'
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <span className="text-[10px] block font-bold uppercase">
                      {viewTransaction.reason === 'SUPPLIER_RETURN' ? 'Return Credit Due' : 'Total Inventory Loss'}
                    </span>
                    <span className="font-mono font-black text-sm">
                      ₹
                      {(viewTransaction.reason === 'SUPPLIER_RETURN'
                        ? Number(viewTransaction.returnAmount || 0)
                        : Number(viewTransaction.lossAmount || 0)
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Meta Details */}
              <div className="space-y-2">
                <h5 className="font-black uppercase tracking-wider text-slate-400 text-[10px]">Transaction Metadata</h5>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Date & Time:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {viewTransaction.stockOutDate} ({new Date(viewTransaction.timestamp).toLocaleTimeString()})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recorded By:</span>
                    <span className="font-bold text-slate-800">{viewTransaction.recordedBy}</span>
                  </div>
                  {viewTransaction.batchNumber && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Batch Number:</span>
                      <span className="font-mono font-bold text-slate-800">{viewTransaction.batchNumber}</span>
                    </div>
                  )}
                  {viewTransaction.expiryDate && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Expiry Date:</span>
                      <span className="font-mono font-bold text-slate-800">{viewTransaction.expiryDate}</span>
                    </div>
                  )}
                  {viewTransaction.supplier && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Distributor / Supplier:</span>
                      <span className="font-bold text-slate-800">{viewTransaction.supplier}</span>
                    </div>
                  )}
                  {viewTransaction.invoiceReference && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Invoice / PO Reference:</span>
                      <span className="font-mono font-bold text-slate-800">{viewTransaction.invoiceReference}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-500 block mb-0.5">Description:</span>
                    <p className="font-medium text-slate-800">{viewTransaction.description}</p>
                  </div>
                  {viewTransaction.remarks && (
                    <div className="pt-1">
                      <span className="text-slate-500 block mb-0.5">Remarks:</span>
                      <p className="text-slate-600 italic">{viewTransaction.remarks}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <Link
                to="/kirana/products"
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors shadow-2xs flex items-center gap-1.5"
              >
                <Boxes className="w-3.5 h-3.5 text-amber-600" />
                <span>View Product in All Products</span>
              </Link>
              <button
                type="button"
                onClick={() => setViewTransaction(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

