import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  PackageX,
  PackageCheck,
  PackagePlus,
  PackageMinus,
  Boxes,
  Plus,
  Search,
  Filter,
  Eye,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Layers,
  Sparkles,
  Barcode,
  TrendingUp,
  Tag,
  Calendar,
  Truck,
  AlertCircle,
  X,
  Sliders,
  CheckCircle2,
  IndianRupee,
  Check,
  ShoppingCart,
  Clock,
  ArrowRight,
  FileText,
  User,
  ShoppingBag,
  Store,
  Info,
  ShieldCheck,
  Edit,
  History,
  TrendingDown
} from 'lucide-react';
import { kiranaInventoryService } from '../services/kiranaInventoryService';

export default function KiranaLowStockAlertsPage() {
  const navigate = useNavigate();

  // Primary Data State
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({
    totalLowStock: 0,
    totalOutOfStock: 0,
    productsNeedingReorder: 0,
    totalEstimatedReorderCost: 0,
    criticalCount: 0,
    highCount: 0,
    totalCatalogued: 0
  });
  const [alertHistory, setAlertHistory] = useState([]);
  const [reorderList, setReorderList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active Tab: 'ALERTS' | 'SUPPLIERS' | 'HISTORY'
  const [activeTab, setActiveTab] = useState('ALERTS');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('NEEDS_REORDER'); // ALL, NEEDS_REORDER, OUT_OF_STOCK, LOW_STOCK, IN_STOCK
  const [priorityFilter, setPriorityFilter] = useState('ALL'); // ALL, CRITICAL, HIGH, MEDIUM, LOW
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRIORITY_DESC'); // PRIORITY_DESC, STOCK_ASC, STOCK_DESC, REORDER_QTY_DESC, COST_DESC, NAME_ASC
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);

  // Bulk Selection State
  const [selectedProductIds, setSelectedProductIds] = useState(new Set());

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Modals & Drawers
  const [detailsDrawerItem, setDetailsDrawerItem] = useState(null);
  const [editSettingsItem, setEditSettingsItem] = useState(null);
  const [settingsForm, setSettingsForm] = useState({ minStock: 10, targetStock: 30, alertsEnabled: true, preferredSupplier: '' });
  const [stockInModalItem, setStockInModalItem] = useState(null); // single item or bulk items
  const [stockInForm, setStockInForm] = useState({ receivedQty: 10, purchasePrice: 0, supplier: '', invoiceRef: '', receivedBy: 'Store Owner' });
  const [isReorderCartOpen, setIsReorderCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Load Data
  const loadData = () => {
    setIsLoading(true);
    try {
      const items = kiranaInventoryService.getLowStockAlerts();
      const summ = kiranaInventoryService.getLowStockSummary();
      const hist = kiranaInventoryService.getAlertHistory();
      const reorders = kiranaInventoryService.getReorderList();

      setAlerts(items);
      setSummary(summ);
      setAlertHistory(hist);
      setReorderList(reorders);
    } catch (err) {
      console.error('Error loading low stock alerts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Toast Auto-Clear
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Derived filter options
  const availableCategories = useMemo(() => {
    const set = new Set();
    alerts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [alerts]);

  const availableBrands = useMemo(() => {
    const set = new Set();
    alerts.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [alerts]);

  const availableSuppliers = useMemo(() => {
    const set = new Set();
    alerts.forEach((p) => {
      if (p.preferredSupplier) set.add(p.preferredSupplier);
    });
    return Array.from(set).sort();
  }, [alerts]);

  // Filtered Alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((item) => {
      // 1. Search Query (Name, SKU, Barcode, Brand, Category)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const skuMatch = (item.sku || '').toLowerCase().includes(q);
        const barcodeMatch = (item.barcode || '').toLowerCase().includes(q);
        const brandMatch = (item.brand || '').toLowerCase().includes(q);
        const catMatch = (item.category || '').toLowerCase().includes(q);
        const supMatch = (item.preferredSupplier || '').toLowerCase().includes(q);
        if (!nameMatch && !skuMatch && !barcodeMatch && !brandMatch && !catMatch && !supMatch) return false;
      }

      // 2. Status Filter
      if (statusFilter === 'NEEDS_REORDER') {
        if (item.alertStatus !== 'OUT_OF_STOCK' && item.alertStatus !== 'LOW_STOCK') return false;
      } else if (statusFilter === 'OUT_OF_STOCK') {
        if (item.alertStatus !== 'OUT_OF_STOCK') return false;
      } else if (statusFilter === 'LOW_STOCK') {
        if (item.alertStatus !== 'LOW_STOCK') return false;
      } else if (statusFilter === 'IN_STOCK') {
        if (item.alertStatus !== 'IN_STOCK' && item.alertStatus !== 'NEARING_LOW') return false;
      }

      // 3. Priority Filter
      if (priorityFilter !== 'ALL' && item.priority !== priorityFilter) return false;

      // 4. Category
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;

      // 5. Brand
      if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;

      // 6. Supplier
      if (supplierFilter !== 'ALL' && item.preferredSupplier !== supplierFilter) return false;

      return true;
    });
  }, [alerts, searchQuery, statusFilter, priorityFilter, categoryFilter, brandFilter, supplierFilter]);

  // Sorting
  const sortedAlerts = useMemo(() => {
    const list = [...filteredAlerts];
    switch (sortBy) {
      case 'PRIORITY_DESC':
        const order = { CRITICAL: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };
        return list.sort((a, b) => (order[a.priority] || 99) - (order[b.priority] || 99));
      case 'STOCK_ASC':
        return list.sort((a, b) => (a.availableStock || 0) - (b.availableStock || 0));
      case 'STOCK_DESC':
        return list.sort((a, b) => (b.availableStock || 0) - (a.availableStock || 0));
      case 'REORDER_QTY_DESC':
        return list.sort((a, b) => (b.suggestedReorderQty || 0) - (a.suggestedReorderQty || 0));
      case 'COST_DESC':
        return list.sort((a, b) => (b.estimatedReorderCost || 0) - (a.estimatedReorderCost || 0));
      case 'NAME_ASC':
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      default:
        return list;
    }
  }, [filteredAlerts, sortBy]);

  // Pagination Slice
  const totalPages = Math.ceil(sortedAlerts.length / itemsPerPage) || 1;
  const paginatedAlerts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedAlerts.slice(start, start + itemsPerPage);
  }, [sortedAlerts, currentPage, itemsPerPage]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (statusFilter !== 'NEEDS_REORDER') count++;
    if (priorityFilter !== 'ALL') count++;
    if (categoryFilter !== 'ALL') count++;
    if (brandFilter !== 'ALL') count++;
    if (supplierFilter !== 'ALL') count++;
    return count;
  }, [statusFilter, priorityFilter, categoryFilter, brandFilter, supplierFilter]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('NEEDS_REORDER');
    setPriorityFilter('ALL');
    setCategoryFilter('ALL');
    setBrandFilter('ALL');
    setSupplierFilter('ALL');
    setSortBy('PRIORITY_DESC');
    setCurrentPage(1);
  };

  // Bulk Selection Handlers
  const toggleSelectAllPage = () => {
    const newSet = new Set(selectedProductIds);
    const allSelected = paginatedAlerts.every((item) => newSet.has(item.id));
    if (allSelected) {
      paginatedAlerts.forEach((item) => newSet.delete(item.id));
    } else {
      paginatedAlerts.forEach((item) => newSet.add(item.id));
    }
    setSelectedProductIds(newSet);
  };

  const toggleSelectProduct = (id) => {
    const newSet = new Set(selectedProductIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedProductIds(newSet);
  };

  // Add Selected to Reorder List
  const handleAddSelectedToReorder = () => {
    if (selectedProductIds.size === 0) return;
    const selectedItems = alerts.filter((a) => selectedProductIds.has(a.id));
    kiranaInventoryService.addToReorderList(
      selectedItems.map((item) => ({
        productId: item.id,
        quantity: item.suggestedReorderQty || 10,
        supplier: item.preferredSupplier,
        purchasePrice: item.purchasePrice
      }))
    );
    setSelectedProductIds(new Set());
    loadData();
    setToastMessage({
      type: 'success',
      text: `Added ${selectedItems.length} products to Reorder List.`
    });
    setIsReorderCartOpen(true);
  };

  // Quick Toggle single item to Reorder List
  const handleToggleReorderItem = (product) => {
    if (product.isMarkedInReorder) {
      kiranaInventoryService.removeFromReorderList(product.id);
      setToastMessage({
        type: 'info',
        text: `Removed "${product.name}" from Reorder List.`
      });
    } else {
      kiranaInventoryService.addToReorderList({
        productId: product.id,
        quantity: product.suggestedReorderQty || 10,
        supplier: product.preferredSupplier,
        purchasePrice: product.purchasePrice
      });
      setToastMessage({
        type: 'success',
        text: `Added "${product.name}" to Reorder List.`
      });
    }
    loadData();
  };

  // Open Edit Settings Modal
  const handleOpenEditSettings = (product) => {
    setEditSettingsItem(product);
    setSettingsForm({
      minStock: product.minStock,
      targetStock: product.targetStock,
      alertsEnabled: product.alertsEnabled !== false,
      preferredSupplier: product.preferredSupplier || product.supplier || ''
    });
  };

  // Save Settings Modal
  const handleSaveSettings = () => {
    if (!editSettingsItem) return;
    try {
      kiranaInventoryService.updateProductReorderSettings(editSettingsItem.id, settingsForm);
      setToastMessage({
        type: 'success',
        text: `Reorder thresholds updated for "${editSettingsItem.name}".`
      });
      setEditSettingsItem(null);
      loadData();
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: err.message || 'Failed to update reorder settings.'
      });
    }
  };

  // Open Stock In / Purchase Receipt Modal
  const handleOpenStockIn = (product) => {
    setStockInModalItem(product);
    setStockInForm({
      receivedQty: product.suggestedReorderQty || 10,
      purchasePrice: product.purchasePrice || 0,
      supplier: product.preferredSupplier || 'FMCG Wholesaler',
      invoiceRef: `INV-${Date.now().toString().slice(-5)}`,
      receivedBy: 'Store Owner'
    });
  };

  // Confirm Stock In / Receipt
  const handleConfirmStockIn = () => {
    if (!stockInModalItem) return;
    setIsSubmitting(true);
    try {
      const result = kiranaInventoryService.replenishStockFromReorder(
        [
          {
            productId: stockInModalItem.id,
            quantity: Number(stockInForm.receivedQty) || 1,
            purchasePrice: Number(stockInForm.purchasePrice) || 0
          }
        ],
        {
          invoiceNumber: stockInForm.invoiceRef,
          supplier: stockInForm.supplier,
          receivedBy: stockInForm.receivedBy
        }
      );

      setToastMessage({
        type: 'success',
        text: `Stock In recorded! "${stockInModalItem.name}" replenished with +${stockInForm.receivedQty} ${stockInModalItem.unitType || 'units'}.`
      });

      setStockInModalItem(null);
      loadData();
    } catch (err) {
      console.error('Stock in error:', err);
      setToastMessage({
        type: 'error',
        text: 'Failed to complete Stock In entry.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Complete Stock In for entire Reorder List
  const handleCompleteAllReorderStockIn = () => {
    if (reorderList.length === 0) return;
    setIsSubmitting(true);
    try {
      const result = kiranaInventoryService.replenishStockFromReorder(reorderList, {
        invoiceNumber: `BATCH-PO-${Date.now().toString().slice(-6)}`,
        supplier: 'Consolidated Distributors',
        receivedBy: 'Store Owner'
      });

      setToastMessage({
        type: 'success',
        text: `Completed replenishment for all ${result.replenishedProducts.length} items! Alerts resolved.`
      });

      setIsReorderCartOpen(false);
      loadData();
    } catch (err) {
      console.error('Batch stock in error:', err);
      setToastMessage({
        type: 'error',
        text: 'Failed to process batch Stock In.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Supplier grouped view data
  const supplierGroups = useMemo(() => {
    return kiranaInventoryService.getSupplierGroupedReorderList();
  }, [reorderList]);

  // Export CSV of Low Stock alerts
  const handleExportCSV = () => {
    if (!sortedAlerts.length) return;
    const headers = [
      'Product Name',
      'SKU',
      'Barcode',
      'Category',
      'Brand',
      'Available Stock',
      'Min Stock Level',
      'Target Stock Level',
      'Suggested Reorder Qty',
      'Purchase Price (Rs)',
      'Est Reorder Cost (Rs)',
      'Preferred Supplier',
      'Alert Status',
      'Priority',
      'Days Remaining'
    ];

    const rows = sortedAlerts.map((p) => [
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.barcode || ''}"`,
      `"${p.category || ''}"`,
      `"${p.brand || ''}"`,
      p.availableStock || 0,
      p.minStock || 0,
      p.targetStock || 0,
      p.suggestedReorderQty || 0,
      p.purchasePrice || 0,
      p.estimatedReorderCost || 0,
      `"${p.preferredSupplier || ''}"`,
      p.alertStatus,
      p.priority,
      p.daysRemaining !== null ? p.daysRemaining : 'N/A'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Low_Stock_Alerts_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-24 font-sans text-slate-800">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-20 right-8 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-sm font-semibold transition-all ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950 text-emerald-100 border-emerald-500/40 shadow-emerald-950/20'
              : toastMessage.type === 'info'
              ? 'bg-slate-900 text-slate-100 border-slate-700 shadow-slate-950/20'
              : 'bg-rose-950 text-rose-100 border-rose-500/40 shadow-rose-950/20'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : toastMessage.type === 'info' ? (
            <Info className="w-5 h-5 text-blue-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── TOP HEADER BANNER (Consistent with Section 3 styling) ── */}
      <div className="rounded-3xl bg-linear-to-r from-amber-600 via-amber-700 to-indigo-950 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-52 h-52 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-amber-400 text-slate-950 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider">
                Kirana Products & Stock
              </span>
              <span className="text-amber-200 text-xs font-semibold">Subsection 7: Low Stock Alerts</span>
              <span className="text-amber-300/80 text-xs">• Real-Time Restock Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-amber-300 shrink-0" />
              <span>Low Stock Alerts & Reorder Management</span>
            </h1>
            <p className="text-amber-100/90 text-xs sm:text-sm max-w-3xl font-medium leading-relaxed">
              Automated threshold detection, suggested reorder calculations, supplier grouping, and Stock In replenishment to prevent retail stockouts.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={loadData}
              title="Refresh inventory"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-300' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={handleExportCSV}
              title="Download CSV"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => window.print()}
              title="Print Stock Sheet"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <Printer className="w-3.5 h-3.5 text-amber-300" />
              <span>Print Sheet</span>
            </button>

            {/* Reorder Cart Button with Badge */}
            <button
              onClick={() => setIsReorderCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-md hover:scale-105 active:scale-95 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Reorder List</span>
              {reorderList.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-slate-950 text-white font-extrabold text-[11px] flex items-center justify-center">
                  {reorderList.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Subsections Navigation Strip ── */}
        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-amber-200 font-bold mr-1">Subsections:</span>
          <Link
            to="/kirana/categories"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-amber-300" />
            1. Add Category
          </Link>
          <Link
            to="/kirana/items/new"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <PackagePlus className="w-3.5 h-3.5 text-emerald-300" />
            2. Add Product
          </Link>
          <Link
            to="/kirana/products"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <Boxes className="w-3.5 h-3.5 text-indigo-300" />
            3. All Products
          </Link>
          <Link
            to="/kirana/stock-in"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <Truck className="w-3.5 h-3.5 text-blue-300" />
            4. Stock In (Purchase)
          </Link>
          <Link
            to="/kirana/stock-out"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <PackageMinus className="w-3.5 h-3.5 text-rose-300" />
            5. Stock Out
          </Link>
          <Link
            to="/kirana/available-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5 text-teal-300" />
            6. Available Stock
          </Link>
          <span className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black shadow-xs flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            7. Low Stock Alerts (Active)
          </span>
        </div>
      </div>

      {/* ── 4 SUMMARY DASHBOARD CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Low Stock Products */}
        <div
          onClick={() => {
            setActiveTab('ALERTS');
            setStatusFilter('LOW_STOCK');
          }}
          className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs hover:border-amber-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Total Low Stock Products</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600">{summary.totalLowStock}</div>
          <div className="mt-1 text-xs font-semibold text-amber-800">Available stock ≤ minimum threshold</div>
        </div>

        {/* Card 2: Total Out of Stock Products */}
        <div
          onClick={() => {
            setActiveTab('ALERTS');
            setStatusFilter('OUT_OF_STOCK');
          }}
          className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs hover:border-rose-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Total Out of Stock Products</span>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 group-hover:scale-110 transition-transform">
              <PackageX className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-rose-600">{summary.totalOutOfStock}</div>
          <div className="mt-1 text-xs font-semibold text-rose-800">Critical: 0 units on shelf</div>
        </div>

        {/* Card 3: Products Needing Reorder */}
        <div
          onClick={() => {
            setActiveTab('ALERTS');
            setStatusFilter('NEEDS_REORDER');
          }}
          className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Products Needing Reorder</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-700">{summary.productsNeedingReorder}</div>
          <div className="mt-1 text-xs font-semibold text-slate-500">Requires PO / stock inward</div>
        </div>

        {/* Card 4: Estimated Reorder Cost */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Estimated Reorder Cost</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-slate-900">
            ₹{summary.totalEstimatedReorderCost.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-xs font-semibold text-emerald-700">
            Formula: Suggested Qty × Purchase Price
          </div>
        </div>
      </div>

      {/* ── MAIN TABS NAVIGATION (Alerts, Supplier Reorder, Alert History) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('ALERTS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'ALERTS'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Low Stock Products</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-bold">
              {summary.productsNeedingReorder}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('SUPPLIERS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'SUPPLIERS'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Truck className="w-4 h-4 text-indigo-400" />
            <span>Supplier-Wise Reorder</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-bold">
              {supplierGroups.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'HISTORY'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4 text-emerald-400" />
            <span>Alert History & Audit</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-bold">
              {alertHistory.length}
            </span>
          </button>
        </div>

        {/* Selected Items Bulk Action Bar */}
        {selectedProductIds.size > 0 && activeTab === 'ALERTS' && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-xl text-xs text-amber-900 font-bold animate-in fade-in">
            <span>{selectedProductIds.size} products selected</span>
            <button
              onClick={handleAddSelectedToReorder}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black transition shadow-xs"
            >
              Add to Reorder List
            </button>
            <button
              onClick={() => setSelectedProductIds(new Set())}
              className="text-slate-500 hover:text-slate-800 ml-1"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* ── TAB 1: LOW STOCK PRODUCTS TABLE ───────────────────────────── */}
      {activeTab === 'ALERTS' && (
        <div className="space-y-4">
          {/* Filter & Search Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by Product Name, SKU, Barcode, Brand, Supplier..."
                  className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {[
                  { id: 'NEEDS_REORDER', label: 'Needs Reorder', count: summary.productsNeedingReorder, color: 'text-amber-700 bg-amber-50' },
                  { id: 'OUT_OF_STOCK', label: 'Out of Stock', count: summary.totalOutOfStock, color: 'text-rose-700 bg-rose-50' },
                  { id: 'LOW_STOCK', label: 'Low Stock', count: summary.totalLowStock, color: 'text-amber-700 bg-amber-50' },
                  { id: 'ALL', label: 'All Catalogued', count: alerts.length, color: 'text-slate-700 bg-slate-100' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setStatusFilter(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                      statusFilter === tab.id
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${statusFilter === tab.id ? 'bg-white/20 text-white' : tab.color}`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Filters Toggle */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowFiltersDrawer(!showFiltersDrawer)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                    showFiltersDrawer || activeFiltersCount > 0
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5 text-amber-600" />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-amber-600 text-white font-black text-[10px] flex items-center justify-center">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline underline-offset-2 transition"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Advanced Filters Expandable Drawer */}
            {showFiltersDrawer && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Priority */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Priority</label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => {
                      setPriorityFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="CRITICAL">Critical (Out of Stock)</option>
                    <option value="HIGH">High (Below Min Stock)</option>
                    <option value="MEDIUM">Medium (Approaching)</option>
                    <option value="LOW">Low (Healthy)</option>
                  </select>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Categories</option>
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Brand</label>
                  <select
                    value={brandFilter}
                    onChange={(e) => {
                      setBrandFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Brands</option>
                    {availableBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Preferred Supplier */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Preferred Supplier</label>
                  <select
                    value={supplierFilter}
                    onChange={(e) => {
                      setSupplierFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Suppliers</option>
                    {availableSuppliers.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sort Order */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Sort By</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="PRIORITY_DESC">Priority (Critical First)</option>
                    <option value="STOCK_ASC">Available Stock (Low → High)</option>
                    <option value="REORDER_QTY_DESC">Suggested Reorder Qty (High → Low)</option>
                    <option value="COST_DESC">Estimated Reorder Cost (High → Low)</option>
                    <option value="NAME_ASC">Product Name (A-Z)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Table Container */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto max-w-full">
              <table className="w-full text-left border-collapse min-w-[1650px]">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    <th className="py-3 px-3 text-center w-10">
                      <input
                        type="checkbox"
                        checked={paginatedAlerts.length > 0 && paginatedAlerts.every((i) => selectedProductIds.has(i.id))}
                        onChange={toggleSelectAllPage}
                        className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                      />
                    </th>
                    <th className="py-3 px-3 w-14 text-center">Image</th>
                    <th className="py-3 px-4 min-w-[220px]">Product Name & Pack</th>
                    <th className="py-3 px-3 min-w-[110px]">SKU / Code</th>
                    <th className="py-3 px-3 min-w-[120px]">Barcode</th>
                    <th className="py-3 px-3 min-w-[130px]">Category</th>
                    <th className="py-3 px-3 min-w-[110px]">Brand</th>
                    <th className="py-3 px-3 text-right min-w-[110px] font-extrabold bg-slate-50">Current Stock</th>
                    <th className="py-3 px-3 text-right min-w-[90px]">Min Limit</th>
                    <th className="py-3 px-3 text-right min-w-[90px]">Target Level</th>
                    <th className="py-3 px-3 text-right min-w-[110px] text-amber-700 font-extrabold">Suggested Reorder</th>
                    <th className="py-3 px-3 text-right min-w-[90px]">Purchase Cost</th>
                    <th className="py-3 px-3 text-right min-w-[110px] text-emerald-700 font-extrabold">Est Reorder Cost</th>
                    <th className="py-3 px-3 min-w-[140px]">Preferred Supplier</th>
                    <th className="py-3 px-3 text-center min-w-[120px]">Alert Status</th>
                    <th className="py-3 px-3 text-center min-w-[100px]">Priority</th>
                    <th className="py-3 px-3 text-center min-w-[160px] sticky right-0 bg-slate-50 shadow-l">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {paginatedAlerts.length === 0 ? (
                    <tr>
                      <td colSpan="17" className="py-12 text-center text-slate-400">
                        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                        <p className="text-sm font-bold text-slate-700">No low stock items matching criteria</p>
                        <p className="text-xs text-slate-400 mt-1">All catalogued items are currently above minimum threshold.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedAlerts.map((item) => {
                      const isOut = item.alertStatus === 'OUT_OF_STOCK';
                      const isLow = item.alertStatus === 'LOW_STOCK';
                      const isSelected = selectedProductIds.has(item.id);

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/80 transition ${
                            isOut ? 'bg-rose-50/30' : isLow ? 'bg-amber-50/30' : ''
                          }`}
                        >
                          {/* 1. Checkbox */}
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectProduct(item.id)}
                              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                            />
                          </td>

                          {/* 2. Image */}
                          <td className="py-3 px-3 text-center">
                            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto text-base">
                              {item.image ? (
                                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                              ) : (
                                <span>📦</span>
                              )}
                            </div>
                          </td>

                          {/* 3. Product Name & Pack */}
                          <td className="py-3 px-4">
                            <div
                              onClick={() => setDetailsDrawerItem(item)}
                              className="font-bold text-slate-900 text-xs hover:text-amber-600 cursor-pointer"
                            >
                              {item.name}
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              {item.packSize && <span>Pack: {item.packSize}</span>}
                              {item.daysRemaining !== null && (
                                <span className={item.daysRemaining <= 2 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                                  • ~{item.daysRemaining} days left
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 4. SKU */}
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-600 font-bold">{item.sku || '—'}</td>

                          {/* 5. Barcode */}
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                            {item.barcode ? (
                              <span className="flex items-center gap-1">
                                <Barcode className="w-3.5 h-3.5 text-slate-400" />
                                {item.barcode}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>

                          {/* 6. Category */}
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700 whitespace-nowrap">
                              {item.category || 'Uncategorized'}
                            </span>
                          </td>

                          {/* 7. Brand */}
                          <td className="py-3 px-3 font-bold text-slate-800 text-[11px] whitespace-nowrap">{item.brand || '—'}</td>

                          {/* 8. Available Stock */}
                          <td className="py-3 px-3 text-right font-mono font-black text-sm bg-slate-50">
                            <span className={isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-700'}>
                              {item.availableStock} {item.unitType || 'pcs'}
                            </span>
                          </td>

                          {/* 9. Min Limit */}
                          <td className="py-3 px-3 text-right font-mono text-slate-600 font-semibold">{item.minStock}</td>

                          {/* 10. Target Level */}
                          <td className="py-3 px-3 text-right font-mono text-slate-600 font-semibold">{item.targetStock}</td>

                          {/* 11. Suggested Reorder Qty */}
                          <td className="py-3 px-3 text-right font-mono font-black text-amber-700 text-sm">
                            {item.suggestedReorderQty > 0 ? `+${item.suggestedReorderQty}` : 0}
                          </td>

                          {/* 12. Purchase Cost */}
                          <td className="py-3 px-3 text-right font-mono text-slate-600 font-semibold">
                            ₹{(item.purchasePrice || 0).toFixed(2)}
                          </td>

                          {/* 13. Estimated Reorder Cost */}
                          <td className="py-3 px-3 text-right font-mono font-black text-emerald-700 text-xs">
                            ₹{item.estimatedReorderCost.toLocaleString('en-IN')}
                          </td>

                          {/* 14. Preferred Supplier */}
                          <td className="py-3 px-3 text-slate-700 text-[11px] font-semibold whitespace-nowrap">
                            {item.preferredSupplier || '—'}
                          </td>

                          {/* 15. Alert Status Badge */}
                          <td className="py-3 px-3 text-center">
                            {isOut ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                                <PackageX className="w-3 h-3 text-rose-600" /> Out of Stock
                              </span>
                            ) : isLow ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3 text-amber-600" /> Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> In Stock
                              </span>
                            )}
                          </td>

                          {/* 16. Priority Badge */}
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                                item.priority === 'CRITICAL'
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : item.priority === 'HIGH'
                                  ? 'bg-amber-500 text-slate-950 font-black'
                                  : item.priority === 'MEDIUM'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.priority}
                            </span>
                          </td>

                          {/* 17. Actions (Sticky) */}
                          <td className="py-3 px-3 text-center sticky right-0 bg-white/95 shadow-l">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* View Details */}
                              <button
                                onClick={() => setDetailsDrawerItem(item)}
                                title="View Details"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Reorder Settings */}
                              <button
                                onClick={() => handleOpenEditSettings(item)}
                                title="Edit Reorder Thresholds"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </button>

                              {/* Quick Stock In / Replenish */}
                              <button
                                onClick={() => handleOpenStockIn(item)}
                                title="Create Purchase / Stock In Entry"
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 transition"
                              >
                                <PackagePlus className="w-3.5 h-3.5" />
                              </button>

                              {/* Mark for Reorder / Cart Toggle */}
                              <button
                                onClick={() => handleToggleReorderItem(item)}
                                title={item.isMarkedInReorder ? 'Remove from Reorder List' : 'Mark for Reordering'}
                                className={`p-1.5 rounded-lg border transition ${
                                  item.isMarkedInReorder
                                    ? 'bg-amber-500 text-slate-950 border-amber-600'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                }`}
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <div>
                Showing <span className="font-bold text-slate-900">{sortedAlerts.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to{' '}
                <span className="font-bold text-slate-900">{Math.min(currentPage * itemsPerPage, sortedAlerts.length)}</span> of{' '}
                <span className="font-bold text-slate-900">{sortedAlerts.length}</span> products
              </div>

              <div className="flex items-center gap-3 self-center sm:self-auto">
                <div className="flex items-center gap-1.5">
                  <span>Per page:</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={30}>30</option>
                    <option value={50}>50</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 py-0.5 text-xs font-bold text-slate-800">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: SUPPLIER-WISE REORDER CONSOLIDATION ─────────────────── */}
      {activeTab === 'SUPPLIERS' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-600" />
                <span>Supplier-Wise Reorder Consolidation</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consolidate products marked for restocking by their preferred wholesale distributor or mandi vendor.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={reorderList.length === 0}
                onClick={handleCompleteAllReorderStockIn}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md disabled:opacity-50 transition"
              >
                Inward All Reorder Items ({reorderList.length})
              </button>
            </div>
          </div>

          {supplierGroups.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
              <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">Reorder List is currently empty</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Mark products in the Low Stock table or click "Add Selected to Reorder List" to group items by distributor.
              </p>
              <button
                onClick={() => setActiveTab('ALERTS')}
                className="mt-4 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
              >
                Go to Low Stock Products &rarr;
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {supplierGroups.map((group, gIdx) => (
                <div key={gIdx} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold">
                        <Truck className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-black text-slate-900">{group.supplierName}</h4>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{group.productsCount} products</span>
                          <span>•</span>
                          <span>{group.totalSuggestedUnits} units suggested</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Est. Order Cost</div>
                        <div className="text-lg font-black text-emerald-700">₹{group.totalEstimatedCost.toLocaleString('en-IN')}</div>
                      </div>

                      <button
                        onClick={() => {
                          kiranaInventoryService.replenishStockFromReorder(group.items, {
                            invoiceNumber: `PO-${group.supplierName.replace(/\s+/g, '-').slice(0, 8)}-${Date.now().toString().slice(-4)}`,
                            supplier: group.supplierName,
                            receivedBy: 'Store Owner'
                          });
                          setToastMessage({
                            type: 'success',
                            text: `Stock Inward completed for all items from ${group.supplierName}!`
                          });
                          loadData();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition"
                      >
                        Inward for This Supplier
                      </button>
                    </div>
                  </div>

                  {/* Supplier Items List */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          <th className="py-2 px-2">Product Name</th>
                          <th className="py-2 px-2">SKU</th>
                          <th className="py-2 px-2 text-right">Quantity</th>
                          <th className="py-2 px-2 text-center">Unit</th>
                          <th className="py-2 px-2 text-right">Unit Price</th>
                          <th className="py-2 px-2 text-right">Estimated Cost</th>
                          <th className="py-2 px-2 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {group.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-2 font-bold text-slate-900">{item.productName}</td>
                            <td className="py-2.5 px-2 font-mono text-slate-500">{item.sku}</td>
                            <td className="py-2.5 px-2 text-right font-mono font-bold text-amber-700">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => {
                                  kiranaInventoryService.updateReorderListItem(item.productId, { quantity: Number(e.target.value) });
                                  loadData();
                                }}
                                className="w-16 px-1.5 py-0.5 text-right font-mono font-bold border border-slate-200 rounded bg-slate-50 focus:bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-500">{item.unit}</td>
                            <td className="py-2.5 px-2 text-right font-mono">₹{item.purchasePrice}</td>
                            <td className="py-2.5 px-2 text-right font-mono font-bold text-emerald-700">₹{item.estimatedCost}</td>
                            <td className="py-2.5 px-2 text-center">
                              <button
                                onClick={() => {
                                  kiranaInventoryService.removeFromReorderList(item.productId);
                                  loadData();
                                }}
                                className="text-slate-400 hover:text-rose-600 text-[11px] font-semibold"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: ALERT HISTORY & AUDIT TRAIL ─────────────────────────── */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-600" />
              <span>Low Stock & Stockout Alert Lifecycle Audit</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Persistent chronological log of stock alert trigger events, threshold violations, and replenishment resolutions.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    <th className="py-3 px-3">Date Triggered</th>
                    <th className="py-3 px-3">Product Name</th>
                    <th className="py-3 px-3 text-center">Alert Type</th>
                    <th className="py-3 px-3 text-right">Previous Stock</th>
                    <th className="py-3 px-3 text-right">Triggered Stock</th>
                    <th className="py-3 px-3 text-right">Min Threshold</th>
                    <th className="py-3 px-3">Triggered By / Related Transaction</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3">Resolution Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {alertHistory.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="py-8 text-center text-slate-400">
                        No alert history recorded yet.
                      </td>
                    </tr>
                  ) : (
                    alertHistory.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {item.triggeredAt ? new Date(item.triggeredAt).toLocaleString('en-IN') : '—'}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-900">{item.productName}</td>
                        <td className="py-3 px-3 text-center">
                          {item.alertType === 'OUT_OF_STOCK' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Out of Stock
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Low Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500">{item.previousStock}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-rose-600">{item.newStock}</td>
                        <td className="py-3 px-3 text-right font-mono text-slate-600">{item.minStock}</td>
                        <td className="py-3 px-3 text-slate-600">{item.relatedTransaction || 'Inventory event'}</td>
                        <td className="py-3 px-3 text-center">
                          {item.status === 'RESOLVED' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Resolved
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
                              Active Alert
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                          {item.resolvedAt ? new Date(item.resolvedAt).toLocaleString('en-IN') : 'Pending Replenishment'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── PRODUCT DETAILS DRAWER ────────────────────────────────────── */}
      {detailsDrawerItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-xl bg-white border-l border-slate-200 h-full overflow-y-auto p-6 space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black uppercase">
                      Alert Breakdown
                    </span>
                    <span className="text-xs text-slate-500 font-mono font-bold">{detailsDrawerItem.sku}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{detailsDrawerItem.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {detailsDrawerItem.brand} • {detailsDrawerItem.category} / {detailsDrawerItem.subcategory}
                  </p>
                </div>
                <button
                  onClick={() => setDetailsDrawerItem(null)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status & Priority Card */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  detailsDrawerItem.alertStatus === 'OUT_OF_STOCK'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Current Stock vs Min Limit</div>
                  <div className="text-2xl font-black mt-1">
                    {detailsDrawerItem.availableStock} / {detailsDrawerItem.minStock} <span className="text-xs font-semibold">{detailsDrawerItem.unitType}</span>
                  </div>
                  <div className="text-[10px] font-bold text-rose-600 mt-0.5">
                    Deficit: {Math.max(0, detailsDrawerItem.minStock - detailsDrawerItem.availableStock)} {detailsDrawerItem.unitType} below minimum
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-lg text-xs font-black uppercase ${
                      detailsDrawerItem.priority === 'CRITICAL'
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-500 text-slate-950 font-black'
                    }`}
                  >
                    {detailsDrawerItem.priority} Priority
                  </span>
                </div>
              </div>

              {/* Stock Forecast Velocity Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-amber-600" />
                    <span>Sales Velocity & Stock Forecast</span>
                  </div>
                  {detailsDrawerItem.daysRemaining !== null && (
                    <span className="text-[11px] font-black text-rose-600">
                      Estimated ~{detailsDrawerItem.daysRemaining} Days Left
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Available Units</div>
                    <div className="text-base font-black text-slate-900 mt-0.5">{detailsDrawerItem.availableStock}</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Avg Daily Sales</div>
                    <div className="text-base font-black text-amber-700 mt-0.5">
                      {detailsDrawerItem.avgDailySales > 0 ? `${detailsDrawerItem.avgDailySales} / day` : 'N/A'}
                    </div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Stock Remaining</div>
                    <div className="text-base font-black text-rose-600 mt-0.5">
                      {detailsDrawerItem.daysRemaining !== null ? `${detailsDrawerItem.daysRemaining} days` : 'Not Enough Data'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Suggested Reorder Calculation Formula */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                  <span>Suggested Reorder Calculation</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-semibold">Target Level</div>
                    <div className="font-black text-slate-800 mt-0.5">{detailsDrawerItem.targetStock}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-rose-600 font-bold">- Available</div>
                    <div className="font-black text-rose-600 mt-0.5">-{detailsDrawerItem.availableStock}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-300">
                    <div className="text-[10px] text-amber-800 font-black">= Suggested</div>
                    <div className="font-black text-amber-800 mt-0.5">+{detailsDrawerItem.suggestedReorderQty}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-300">
                    <div className="text-[10px] text-emerald-800 font-black">Est. Cost</div>
                    <div className="font-black text-emerald-800 mt-0.5">₹{detailsDrawerItem.estimatedReorderCost}</div>
                  </div>
                </div>
              </div>

              {/* Specifications & Supplier Info */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-2">Replenishment Info</div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Preferred Supplier</span>
                  <span className="font-bold text-slate-900">{detailsDrawerItem.preferredSupplier}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Purchase Price / Unit</span>
                  <span className="font-mono font-bold text-slate-900">₹{detailsDrawerItem.purchasePrice}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Selling Price / Unit</span>
                  <span className="font-mono font-bold text-slate-900">₹{detailsDrawerItem.sellingPrice}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Last Stock In Date</span>
                  <span className="text-slate-700">
                    {detailsDrawerItem.lastStockInDate ? new Date(detailsDrawerItem.lastStockInDate).toLocaleDateString('en-IN') : 'No recent purchase'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Last Stock Out / Sale Date</span>
                  <span className="text-slate-700">
                    {detailsDrawerItem.lastStockOutDate ? new Date(detailsDrawerItem.lastStockOutDate).toLocaleDateString('en-IN') : 'No recent movement'}
                  </span>
                </div>
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
              <button
                onClick={() => {
                  handleOpenStockIn(detailsDrawerItem);
                  setDetailsDrawerItem(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md flex items-center justify-center gap-1.5 transition"
              >
                <PackagePlus className="w-4 h-4" />
                <span>Create Stock In</span>
              </button>

              <button
                onClick={() => {
                  handleOpenEditSettings(detailsDrawerItem);
                  setDetailsDrawerItem(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>

              <button
                onClick={() => setDetailsDrawerItem(null)}
                className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT REORDER SETTINGS MODAL ───────────────────────────────── */}
      {editSettingsItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-600">Threshold Config</span>
                <h3 className="text-lg font-bold text-slate-900">Edit Reorder Settings</h3>
                <p className="text-xs text-slate-500 mt-0.5">{editSettingsItem.name}</p>
              </div>
              <button
                onClick={() => setEditSettingsItem(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Minimum Stock Level */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Minimum Stock Level * <span className="text-[10px] font-normal text-slate-500">(Triggers Low Stock Alert)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={settingsForm.minStock}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minStock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-amber-500 font-bold"
                />
              </div>

              {/* Target Stock Level */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Stock Level * <span className="text-[10px] font-normal text-slate-500">(Desired optimal shelf capacity)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={settingsForm.targetStock}
                  onChange={(e) => setSettingsForm({ ...settingsForm, targetStock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-amber-500 font-bold"
                />
              </div>

              {/* Preferred Supplier */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Supplier / Distributor</label>
                <input
                  type="text"
                  value={settingsForm.preferredSupplier}
                  onChange={(e) => setSettingsForm({ ...settingsForm, preferredSupplier: e.target.value })}
                  placeholder="e.g. ITC Direct Wholesalers..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Alert Enable Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-xs font-bold text-slate-900">Enable Low Stock Alerts</div>
                  <div className="text-[10px] text-slate-500">Generate alerts and highlight in reorder list</div>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.alertsEnabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, alertsEnabled: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditSettingsItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-md transition"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── STOCK IN / PURCHASE ENTRY MODAL ───────────────────────────── */}
      {stockInModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Stock Replenishment</span>
                <h3 className="text-lg font-bold text-slate-900">Record Stock In (Purchase)</h3>
                <p className="text-xs text-slate-500 mt-0.5">{stockInModalItem.name} ({stockInModalItem.unitType || 'pcs'})</p>
              </div>
              <button
                onClick={() => setStockInModalItem(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-semibold">Current Stock</div>
                <div className="text-xl font-black text-rose-600 mt-0.5">{stockInModalItem.availableStock}</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] text-emerald-800 font-semibold">After Receiving</div>
                <div className="text-xl font-black text-emerald-700 mt-0.5">
                  {(Number(stockInModalItem.availableStock) || 0) + (Number(stockInForm.receivedQty) || 0)}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Received Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={stockInForm.receivedQty}
                    onChange={(e) => setStockInForm({ ...stockInForm, receivedQty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Purchase Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={stockInForm.purchasePrice}
                    onChange={(e) => setStockInForm({ ...stockInForm, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Distributor / Supplier</label>
                <input
                  type="text"
                  value={stockInForm.supplier}
                  onChange={(e) => setStockInForm({ ...stockInForm, supplier: e.target.value })}
                  placeholder="Distributor Name..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Invoice / PO Reference</label>
                  <input
                    type="text"
                    value={stockInForm.invoiceRef}
                    onChange={(e) => setStockInForm({ ...stockInForm, invoiceRef: e.target.value })}
                    placeholder="e.g. INV-90412"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Received By</label>
                  <input
                    type="text"
                    value={stockInForm.receivedBy}
                    onChange={(e) => setStockInForm({ ...stockInForm, receivedBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Total Cost Calculation */}
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800">Total Purchase Value:</span>
              <span className="text-base font-black text-emerald-800">
                ₹{((Number(stockInForm.receivedQty) || 0) * (Number(stockInForm.purchasePrice) || 0)).toLocaleString('en-IN')}
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStockInModalItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmStockIn}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition disabled:opacity-50"
              >
                {isSubmitting ? 'Inwarding...' : 'Confirm Stock In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REORDER CART DRAWER (Cart) ─────────────────────────────────── */}
      {isReorderCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-xl bg-white border-l border-slate-200 h-full overflow-y-auto p-6 space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-black uppercase">
                      PO Draft
                    </span>
                    <span className="text-xs text-slate-500 font-bold">{reorderList.length} items</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Reorder List / Purchase Plan</h2>
                </div>
                <button
                  onClick={() => setIsReorderCartOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {reorderList.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-600">Your Reorder List is currently empty</p>
                  <p className="text-xs text-slate-400 mt-1">Click the cart icon on any low stock product to add.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reorderList.map((item, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-xs text-slate-900">{item.productName}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {item.supplier} • {item.sku}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => {
                              kiranaInventoryService.updateReorderListItem(item.productId, { quantity: Number(e.target.value) });
                              loadData();
                            }}
                            className="w-14 px-1.5 py-1 text-center font-bold text-xs border border-slate-200 rounded bg-white"
                          />
                          <span className="text-[10px] text-slate-500">{item.unit}</span>
                        </div>

                        <div className="text-right min-w-[70px]">
                          <div className="font-black text-xs text-emerald-700">₹{item.estimatedCost}</div>
                          <div className="text-[9px] text-slate-400">₹{item.purchasePrice}/unit</div>
                        </div>

                        <button
                          onClick={() => {
                            kiranaInventoryService.removeFromReorderList(item.productId);
                            loadData();
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reorder Cart Footer */}
            {reorderList.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="text-slate-600">Total Estimated Cost:</span>
                  <span className="text-lg font-black text-emerald-700">
                    ₹{reorderList.reduce((acc, curr) => acc + (Number(curr.estimatedCost) || 0), 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={isSubmitting}
                    onClick={handleCompleteAllReorderStockIn}
                    className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 transition"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Inward All Items to Stock</span>
                  </button>

                  <button
                    onClick={() => {
                      kiranaInventoryService.clearReorderList();
                      loadData();
                    }}
                    className="px-3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

