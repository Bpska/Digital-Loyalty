import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Eye,
  RefreshCw,
  PackageCheck,
  PackageX,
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
  DollarSign,
  Calendar,
  Truck,
  History,
  AlertCircle,
  AlertTriangle,
  X,
  Save,
  Check,
  PackagePlus,
  PackageMinus,
  ArrowRight,
  FileText,
  Clock,
  ShoppingBag,
  Store,
  Sliders,
  CheckCircle2,
  XCircle,
  HelpCircle,
  IndianRupee,
  ShieldAlert,
  Archive,
  Info
} from 'lucide-react';
import { kiranaInventoryService } from '../services/kiranaInventoryService';

// Subcategory suggestions mapped to FMCG Categories
const SUBCATEGORY_MAP = {
  'Grocery & Staples': ['Wheat & Atta', 'Basmati Rice', 'Pulses & Dals', 'Sugar & Jaggery', 'Salt & Seasoning', 'Poha & Suji'],
  'Biscuits & Snacks': ['Cream Biscuits', 'Digestive & Marie', 'Namkeen & Mixtures', 'Potato Chips', 'Rusk & Khari'],
  'Dairy Products': ['Pouch Milk', 'Paneer & Tofu', 'Butter & Cheese', 'Curd & Yogurt', 'Ghee & Dairy Fats'],
  'Oil & Ghee': ['Sunflower Oil', 'Mustard Oil', 'Groundnut Oil', 'Refined Soyabean Oil', 'Pure Desi Ghee'],
  'Personal Care': ['Bath Soaps', 'Hair Shampoos', 'Toothpastes & Brushes', 'Skin Lotions', 'Deodorants'],
  'Household Items': ['Detergent Powders & Liquids', 'Dishwash Bars & Gels', 'Floor & Toilet Cleaners', 'Mosquito Repellents', 'Garbage Bags'],
  'Beverages': ['Tea Leaves & Bags', 'Instant Coffee', 'Packaged Fruit Juices', 'Carbonated Soft Drinks', 'Energy & Malt Drinks'],
  'Spices & Masala': ['Whole Spices', 'Ground Spices (Haldi, Mirch)', 'Blended Masalas (Garam, Chole)', 'Cooking Pastes (Ginger-Garlic)'],
  'Stationery': ['School Notebooks', 'Ball & Gel Pens', 'Adhesive Tapes & Glue', 'Scissors & Cutters', 'Exam Boards'],
  'Frozen Foods': ['French Fries & Nuggets', 'Frozen Green Peas', 'Ice Creams & Kulfis', 'Ready to Cook Parathas']
};

const UNIT_TYPES = [
  'Bag', 'Bottle', 'Box', 'Can', 'Dozen', 'Gram (g)', 'Kilogram (kg)', 'Litre (L)', 'Millilitre (ml)', 'Packet', 'Piece', 'Sachet'
];

export default function KiranaAvailableStockPage() {
  const navigate = useNavigate();

  // Primary Data State
  const [stockItems, setStockItems] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    totalAvailableUnits: 0,
    inStockProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    inactiveProducts: 0,
    totalInventoryCostValue: 0,
    totalSellingValue: 0,
    totalPotentialMargin: 0,
    overallMarginPercent: 0
  });
  const [timeframe, setTimeframe] = useState('ALL'); // ALL, TODAY, THIS_WEEK, THIS_MONTH
  const [isLoading, setIsLoading] = useState(true);

  // Search, Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSubcategory, setSelectedSubcategory] = useState('ALL');
  const [selectedStockStatus, setSelectedStockStatus] = useState('ALL'); // ALL, IN_STOCK, LOW_STOCK, OUT_OF_STOCK, INACTIVE
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedUnit, setSelectedUnit] = useState('ALL');
  const [selectedExpiry, setSelectedExpiry] = useState('ALL'); // ALL, VALID, EXPIRING_SOON, EXPIRED
  const [minStockFilter, setMinStockFilter] = useState('');
  const [maxStockFilter, setMaxStockFilter] = useState('');
  const [sortBy, setSortBy] = useState('NAME_ASC'); // NAME_ASC, NAME_DESC, STOCK_ASC, STOCK_DESC, VALUE_DESC, VALUE_ASC
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Drawer & Modal State
  const [detailsDrawerItem, setDetailsDrawerItem] = useState(null);
  const [reconcileModalItem, setReconcileModalItem] = useState(null);
  const [reconcileCount, setReconcileCount] = useState(0);
  const [reconcileReason, setReconcileReason] = useState('PHYSICAL_COUNT_CORRECTION');
  const [reconcileNotes, setReconcileNotes] = useState('');
  const [isSubmittingReconciliation, setIsSubmittingReconciliation] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Load Data
  const loadData = () => {
    setIsLoading(true);
    try {
      const analytics = kiranaInventoryService.getProductStockAnalytics(null, timeframe);
      const summ = kiranaInventoryService.getAvailableStockSummary(timeframe);
      setStockItems(analytics);
      setSummary(summ);
    } catch (err) {
      console.error('Error loading available stock:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [timeframe]);

  // Toast auto-clear
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Categories & Brands derivation
  const availableCategories = useMemo(() => {
    const set = new Set();
    stockItems.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [stockItems]);

  const availableBrands = useMemo(() => {
    const set = new Set();
    stockItems.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [stockItems]);

  const subcategoryOptions = useMemo(() => {
    if (selectedCategory && selectedCategory !== 'ALL' && SUBCATEGORY_MAP[selectedCategory]) {
      return SUBCATEGORY_MAP[selectedCategory];
    }
    const set = new Set();
    stockItems.forEach((p) => {
      if (p.subcategory) set.add(p.subcategory);
    });
    return Array.from(set).sort();
  }, [selectedCategory, stockItems]);

  // Multi-Filter & Search Processing
  const filteredItems = useMemo(() => {
    return stockItems.filter((item) => {
      // 1. Text Search: Name, SKU, Barcode, Brand
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = (item.name || '').toLowerCase().includes(q);
        const skuMatch = (item.sku || '').toLowerCase().includes(q);
        const barcodeMatch = (item.barcode || '').toLowerCase().includes(q);
        const brandMatch = (item.brand || '').toLowerCase().includes(q);
        const catMatch = (item.category || '').toLowerCase().includes(q);
        if (!nameMatch && !skuMatch && !barcodeMatch && !brandMatch && !catMatch) return false;
      }

      // 2. Category
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;

      // 3. Subcategory
      if (selectedSubcategory !== 'ALL' && item.subcategory !== selectedSubcategory) return false;

      // 4. Stock Status
      if (selectedStockStatus !== 'ALL' && item.stockStatus !== selectedStockStatus) return false;

      // 5. Brand
      if (selectedBrand !== 'ALL' && item.brand !== selectedBrand) return false;

      // 6. Unit
      if (selectedUnit !== 'ALL' && item.unit !== selectedUnit) return false;

      // 7. Expiry Status
      if (selectedExpiry !== 'ALL' && item.expiryStatus !== selectedExpiry) return false;

      // 8. Stock Range
      if (minStockFilter !== '' && item.availableQuantity < Number(minStockFilter)) return false;
      if (maxStockFilter !== '' && item.availableQuantity > Number(maxStockFilter)) return false;

      return true;
    });
  }, [
    stockItems,
    searchQuery,
    selectedCategory,
    selectedSubcategory,
    selectedStockStatus,
    selectedBrand,
    selectedUnit,
    selectedExpiry,
    minStockFilter,
    maxStockFilter
  ]);

  // Sorting
  const sortedItems = useMemo(() => {
    const list = [...filteredItems];
    switch (sortBy) {
      case 'NAME_ASC':
        return list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      case 'NAME_DESC':
        return list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      case 'STOCK_ASC':
        return list.sort((a, b) => (a.availableQuantity || 0) - (b.availableQuantity || 0));
      case 'STOCK_DESC':
        return list.sort((a, b) => (b.availableQuantity || 0) - (a.availableQuantity || 0));
      case 'VALUE_DESC':
        return list.sort((a, b) => (b.inventoryCostValue || 0) - (a.inventoryCostValue || 0));
      case 'VALUE_ASC':
        return list.sort((a, b) => (a.inventoryCostValue || 0) - (b.inventoryCostValue || 0));
      default:
        return list;
    }
  }, [filteredItems, sortBy]);

  // Pagination Slice
  const totalPages = Math.ceil(sortedItems.length / itemsPerPage) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedItems.slice(start, start + itemsPerPage);
  }, [sortedItems, currentPage, itemsPerPage]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'ALL') count++;
    if (selectedSubcategory !== 'ALL') count++;
    if (selectedStockStatus !== 'ALL') count++;
    if (selectedBrand !== 'ALL') count++;
    if (selectedUnit !== 'ALL') count++;
    if (selectedExpiry !== 'ALL') count++;
    if (minStockFilter !== '' || maxStockFilter !== '') count++;
    return count;
  }, [selectedCategory, selectedSubcategory, selectedStockStatus, selectedBrand, selectedUnit, selectedExpiry, minStockFilter, maxStockFilter]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedSubcategory('ALL');
    setSelectedStockStatus('ALL');
    setSelectedBrand('ALL');
    setSelectedUnit('ALL');
    setSelectedExpiry('ALL');
    setMinStockFilter('');
    setMaxStockFilter('');
    setSortBy('NAME_ASC');
    setCurrentPage(1);
  };

  // Reconcile Handler
  const handleOpenReconcile = (product) => {
    setReconcileModalItem(product);
    setReconcileCount(product.availableQuantity || 0);
    setReconcileReason('PHYSICAL_COUNT_CORRECTION');
    setReconcileNotes('');
  };

  const handleSaveReconciliation = () => {
    if (!reconcileModalItem) return;
    setIsSubmittingReconciliation(true);
    try {
      const current = Number(reconcileModalItem.availableQuantity) || 0;
      const counted = Number(reconcileCount);
      const diff = counted - current;

      kiranaInventoryService.reconcilePhysicalStock(
        reconcileModalItem.id,
        counted,
        reconcileReason,
        reconcileNotes || `Physical audit adjustment: ${diff > 0 ? '+' : ''}${diff} ${reconcileModalItem.unit || 'units'}`
      );

      setToastMessage({
        type: 'success',
        text: `Stock for "${reconcileModalItem.name}" reconciled successfully to ${counted} ${reconcileModalItem.unit || 'units'}.`
      });

      setReconcileModalItem(null);
      loadData();
    } catch (err) {
      console.error('Reconciliation error:', err);
      setToastMessage({
        type: 'error',
        text: 'Failed to record stock reconciliation.'
      });
    } finally {
      setIsSubmittingReconciliation(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!sortedItems.length) return;
    const headers = [
      'Product Name',
      'SKU',
      'Barcode',
      'Category',
      'Subcategory',
      'Brand',
      'Purchase Cost (Rs)',
      'Selling Price (Rs)',
      'MRP (Rs)',
      'Opening Stock',
      'Total In',
      'Total Out',
      'Sold Qty',
      'Available Qty',
      'Unit',
      'Min Stock Limit',
      'Stock Status',
      'Total Cost Value (Rs)',
      'Est Selling Value (Rs)'
    ];

    const rows = sortedItems.map((p) => [
      `"${(p.name || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.barcode || ''}"`,
      `"${p.category || ''}"`,
      `"${p.subcategory || ''}"`,
      `"${p.brand || ''}"`,
      p.purchaseCost || 0,
      p.sellingPrice || 0,
      p.mrp || 0,
      p.openingStock || 0,
      p.totalStockIn || 0,
      p.totalStockOut || 0,
      p.totalSold || 0,
      p.availableQuantity || 0,
      `"${p.unit || ''}"`,
      p.minStock || 0,
      p.stockStatus || 'IN_STOCK',
      p.inventoryCostValue || 0,
      p.estimatedSellingValue || 0
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_Available_Stock_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Stock Sheet
  const handlePrintStockSheet = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm font-semibold transition-all ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200 shadow-emerald-950/50'
              : 'bg-red-950/90 border-red-500/40 text-red-200 shadow-red-950/50'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-400" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Breadcrumb */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
            <Boxes className="w-4 h-4" />
            <span>Products & Stock</span>
            <span>/</span>
            <span className="text-slate-400">Subsection 6</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Available Stock Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Centralized inventory monitoring for real-time stock balances, FMCG pack sizes, reorder triggers, and accurate cost valuations.
          </p>
        </div>

        {/* Quick Actions Header Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            title="Refresh inventory"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleExportCSV}
            title="Download CSV"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrintStockSheet}
            title="Print Stock Take Sheet"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            <span>Print Sheet</span>
          </button>

          <Link
            to="/kirana/stock-out"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-300 text-xs font-semibold transition"
          >
            <PackageMinus className="w-3.5 h-3.5 text-amber-400" />
            <span>Stock Out</span>
          </Link>

          <Link
            to="/kirana/items/new"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/40 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Item</span>
          </Link>
        </div>
      </div>

      {/* Timeframe Filter Bar & Summary Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">Reporting Timeframe:</span>
          </div>

          <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-xl">
            {[
              { id: 'ALL', label: 'All Time / Live' },
              { id: 'TODAY', label: 'Today' },
              { id: 'THIS_WEEK', label: 'This Week' },
              { id: 'THIS_MONTH', label: 'This Month' }
            ].map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  timeframe === tf.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7 Summary KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {/* Card 1: Total Products */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Total Products</span>
              <Boxes className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl font-extrabold text-white">{summary.totalProducts}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Catalogued SKUs</div>
          </div>

          {/* Card 2: Total Units */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Available Units</span>
              <PackageCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-extrabold text-emerald-400">{summary.totalAvailableUnits}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Total stock pieces/kgs</div>
          </div>

          {/* Card 3: In Stock */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-400">In Stock</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-extrabold text-white">{summary.inStockProducts}</div>
            <div className="text-[10px] text-emerald-400/80 mt-0.5">Healthy inventory</div>
          </div>

          {/* Card 4: Low Stock */}
          <div
            onClick={() => setSelectedStockStatus('LOW_STOCK')}
            className="p-3.5 rounded-2xl bg-slate-950/70 border border-amber-500/20 hover:border-amber-500/40 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-amber-300">Low Stock</span>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-extrabold text-amber-400 group-hover:scale-105 transition transform">
              {summary.lowStockProducts}
            </div>
            <div className="text-[10px] text-amber-400/80 mt-0.5">Below reorder limit</div>
          </div>

          {/* Card 5: Out of Stock */}
          <div
            onClick={() => setSelectedStockStatus('OUT_OF_STOCK')}
            className="p-3.5 rounded-2xl bg-slate-950/70 border border-red-500/20 hover:border-red-500/40 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-red-300">Out of Stock</span>
              <PackageX className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-xl font-extrabold text-red-400 group-hover:scale-105 transition transform">
              {summary.outOfStockProducts}
            </div>
            <div className="text-[10px] text-red-400/80 mt-0.5">0 units available</div>
          </div>

          {/* Card 6: Inventory Cost Value */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-emerald-500/20 hover:border-emerald-500/40 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-emerald-300">Total Cost Value</span>
              <IndianRupee className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-white">
              ₹{summary.totalInventoryCostValue.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">At purchase cost</div>
          </div>

          {/* Card 7: Est. Selling Value & Potential Margin */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-blue-500/20 hover:border-blue-500/40 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-blue-300">Est. Selling Value</span>
              <TrendingUp className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-blue-300">
              ₹{summary.totalSellingValue.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">
              +₹{summary.totalPotentialMargin.toLocaleString('en-IN')} ({summary.overallMarginPercent}% Margin)
            </div>
          </div>
        </div>
      </div>

      {/* Main Filter & Search Control Bar */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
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
              placeholder="Search by Product Name, SKU, Barcode, Brand..."
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Stock Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'IN_STOCK', label: 'In Stock', count: summary.inStockProducts, color: 'text-emerald-400' },
              { id: 'LOW_STOCK', label: 'Low Stock', count: summary.lowStockProducts, color: 'text-amber-400' },
              { id: 'OUT_OF_STOCK', label: 'Out of Stock', count: summary.outOfStockProducts, color: 'text-red-400' },
              { id: 'INACTIVE', label: 'Inactive', count: summary.inactiveProducts, color: 'text-slate-400' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedStockStatus(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedStockStatus === tab.id
                    ? 'bg-slate-800 text-white border border-slate-600 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900 font-bold ${tab.color || 'text-slate-300'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* More Filters Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFiltersDrawer(!showFiltersDrawer)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                showFiltersDrawer || activeFiltersCount > 0
                  ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-bold text-[10px] flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Clear Filters */}
            {activeFiltersCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-slate-400 hover:text-white underline underline-offset-2 transition"
              >
                Reset All
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Filters Drawer */}
        {showFiltersDrawer && (
          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* Category Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedSubcategory('ALL');
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Subcategory Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Subcategory</label>
              <select
                value={selectedSubcategory}
                onChange={(e) => {
                  setSelectedSubcategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Subcategories</option>
                {subcategoryOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Brands</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Unit Type Filter */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Unit Type</label>
              <select
                value={selectedUnit}
                onChange={(e) => {
                  setSelectedUnit(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Units</option>
                {UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            {/* Expiry Status */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Expiry Health</label>
              <select
                value={selectedExpiry}
                onChange={(e) => {
                  setSelectedExpiry(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Expiry States</option>
                <option value="VALID">Valid / Fresh</option>
                <option value="EXPIRING_SOON">Expiring Soon (≤30 Days)</option>
                <option value="EXPIRED">Expired Items</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="NAME_ASC">Name (A-Z)</option>
                <option value="NAME_DESC">Name (Z-A)</option>
                <option value="STOCK_ASC">Available Qty (Low → High)</option>
                <option value="STOCK_DESC">Available Qty (High → Low)</option>
                <option value="VALUE_DESC">Inventory Value (High → Low)</option>
                <option value="VALUE_ASC">Inventory Value (Low → High)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Authoritative 19-Column Available Stock Table */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse min-w-[1700px]">
            <thead>
              <tr className="bg-slate-900/90 border-b border-slate-800 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-3 text-center w-12">#</th>
                <th className="py-3 px-3 w-14 text-center">Image</th>
                <th className="py-3 px-4 min-w-[220px]">Product Name & Pack</th>
                <th className="py-3 px-3 min-w-[110px]">SKU / Code</th>
                <th className="py-3 px-3 min-w-[120px]">Barcode</th>
                <th className="py-3 px-3 min-w-[140px]">Category</th>
                <th className="py-3 px-3 min-w-[130px]">Subcategory</th>
                <th className="py-3 px-3 min-w-[110px]">Brand</th>
                <th className="py-3 px-3 text-right min-w-[100px]">Purchase Cost</th>
                <th className="py-3 px-3 text-right min-w-[100px]">Selling Price</th>
                <th className="py-3 px-3 text-right min-w-[90px]">MRP</th>
                <th className="py-3 px-3 text-right min-w-[90px]">Opening Stock</th>
                <th className="py-3 px-3 text-right min-w-[90px] text-emerald-400">Total In</th>
                <th className="py-3 px-3 text-right min-w-[90px] text-amber-400">Total Out</th>
                <th className="py-3 px-3 text-right min-w-[90px] text-blue-400">Sold Qty</th>
                <th className="py-3 px-3 text-right min-w-[110px] font-extrabold bg-slate-900/60">Available Qty</th>
                <th className="py-3 px-3 text-center min-w-[70px]">Unit</th>
                <th className="py-3 px-3 text-right min-w-[90px]">Min Limit</th>
                <th className="py-3 px-3 text-center min-w-[120px]">Stock Status</th>
                <th className="py-3 px-3 text-center min-w-[130px] sticky right-0 bg-slate-900 shadow-l">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan="20" className="py-12 text-center text-slate-500">
                    <Boxes className="w-10 h-10 text-slate-600 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-semibold text-slate-400">No matching products found in available stock</p>
                    <p className="text-xs text-slate-600 mt-1">Try resetting filters or adding new items.</p>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const globalIdx = (currentPage - 1) * itemsPerPage + idx + 1;
                  const isLow = item.stockStatus === 'LOW_STOCK';
                  const isOut = item.stockStatus === 'OUT_OF_STOCK';
                  const isInactive = item.stockStatus === 'INACTIVE';

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-900/60 transition ${
                        isOut ? 'bg-red-950/10' : isLow ? 'bg-amber-950/10' : ''
                      }`}
                    >
                      {/* 1. Index */}
                      <td className="py-3 px-3 text-center text-slate-500 font-mono text-[11px]">{globalIdx}</td>

                      {/* 2. Product Image */}
                      <td className="py-3 px-3 text-center">
                        <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center mx-auto text-base">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{item.category?.includes('Dairy') ? '🥛' : item.category?.includes('Oil') ? '🛢️' : item.category?.includes('Snack') ? '🍪' : '📦'}</span>
                          )}
                        </div>
                      </td>

                      {/* 3. Product Name & Pack Size */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-white text-xs hover:text-emerald-300 cursor-pointer" onClick={() => setDetailsDrawerItem(item)}>
                          {item.name}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                          {item.packSize && <span>Pack: {item.packSize}</span>}
                          {item.expiryDate && (
                            <span
                              className={
                                item.expiryStatus === 'EXPIRED'
                                  ? 'text-red-400 font-semibold'
                                  : item.expiryStatus === 'EXPIRING_SOON'
                                  ? 'text-amber-400 font-semibold'
                                  : 'text-slate-500'
                              }
                            >
                              • Exp: {item.expiryDate}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 4. SKU */}
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-400 font-semibold">{item.sku || '—'}</td>

                      {/* 5. Barcode */}
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-400">
                        {item.barcode ? (
                          <span className="flex items-center gap-1 text-slate-300">
                            <Barcode className="w-3.5 h-3.5 text-slate-500" />
                            {item.barcode}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>

                      {/* 6. Category */}
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-300 whitespace-nowrap">
                          {item.category || 'Uncategorized'}
                        </span>
                      </td>

                      {/* 7. Subcategory */}
                      <td className="py-3 px-3 text-slate-400 text-[11px] whitespace-nowrap">{item.subcategory || '—'}</td>

                      {/* 8. Brand */}
                      <td className="py-3 px-3 font-medium text-slate-200 text-[11px] whitespace-nowrap">{item.brand || '—'}</td>

                      {/* 9. Purchase Cost */}
                      <td className="py-3 px-3 text-right font-mono font-medium text-slate-300">
                        ₹{(item.purchaseCost || 0).toFixed(2)}
                      </td>

                      {/* 10. Selling Price */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-white">
                        ₹{(item.sellingPrice || 0).toFixed(2)}
                      </td>

                      {/* 11. MRP */}
                      <td className="py-3 px-3 text-right font-mono text-slate-400">
                        ₹{(item.mrp || item.sellingPrice || 0).toFixed(2)}
                      </td>

                      {/* 12. Opening Stock */}
                      <td className="py-3 px-3 text-right font-mono text-slate-400">
                        {item.openingStock || 0}
                      </td>

                      {/* 13. Total Stock In */}
                      <td className="py-3 px-3 text-right font-mono text-emerald-400 font-semibold">
                        +{item.totalStockIn || 0}
                      </td>

                      {/* 14. Total Stock Out */}
                      <td className="py-3 px-3 text-right font-mono text-amber-400 font-semibold">
                        -{item.totalStockOut || 0}
                      </td>

                      {/* 15. Sold Quantity */}
                      <td className="py-3 px-3 text-right font-mono text-blue-400 font-semibold">
                        {item.totalSold || 0}
                      </td>

                      {/* 16. Available Quantity (Authoritative) */}
                      <td className="py-3 px-3 text-right font-mono font-black text-sm bg-slate-900/60">
                        <span
                          className={
                            isOut
                              ? 'text-red-400'
                              : isLow
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }
                        >
                          {item.availableQuantity}
                        </span>
                      </td>

                      {/* 17. Unit */}
                      <td className="py-3 px-3 text-center text-slate-400 text-[11px]">{item.unit || 'pcs'}</td>

                      {/* 18. Minimum Limit */}
                      <td className="py-3 px-3 text-right font-mono text-slate-400">{item.minStock || 10}</td>

                      {/* 19. Stock Status Badge */}
                      <td className="py-3 px-3 text-center">
                        {isInactive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                            Inactive
                          </span>
                        ) : isOut ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950/70 text-red-300 border border-red-500/30">
                            <PackageX className="w-3 h-3" /> Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/70 text-amber-300 border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3" /> Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" /> In Stock
                          </span>
                        )}
                      </td>

                      {/* 20. Actions (Sticky) */}
                      <td className="py-3 px-3 text-center sticky right-0 bg-slate-900/95 shadow-l">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetailsDrawerItem(item)}
                            title="View Stock Details Drawer"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenReconcile(item)}
                            title="Quick Stock Reconciliation"
                            className="p-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/30 text-emerald-300 hover:text-emerald-200 transition"
                          >
                            <Sliders className="w-3.5 h-3.5" />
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

        {/* Table Footer & Pagination */}
        <div className="bg-slate-900/90 border-t border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
          <div>
            Showing <span className="font-bold text-white">{sortedItems.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to{' '}
            <span className="font-bold text-white">{Math.min(currentPage * itemsPerPage, sortedItems.length)}</span> of{' '}
            <span className="font-bold text-white">{sortedItems.length}</span> filtered products
          </div>

          <div className="flex items-center gap-3 self-center sm:self-auto">
            {/* Items Per Page */}
            <div className="flex items-center gap-1.5">
              <span>Per page:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>

            {/* Page Buttons */}
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 py-0.5 text-xs font-semibold text-white">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── PRODUCT STOCK DETAILS DRAWER ──────────────────────────────── */}
      {detailsDrawerItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-6 space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase">
                      Stock Details
                    </span>
                    <span className="text-xs text-slate-400 font-mono">{detailsDrawerItem.sku}</span>
                  </div>
                  <h2 className="text-xl font-bold text-white">{detailsDrawerItem.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {detailsDrawerItem.brand} • {detailsDrawerItem.category} / {detailsDrawerItem.subcategory}
                  </p>
                </div>
                <button
                  onClick={() => setDetailsDrawerItem(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Stock Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  detailsDrawerItem.stockStatus === 'OUT_OF_STOCK'
                    ? 'bg-red-950/40 border-red-500/30 text-red-200'
                    : detailsDrawerItem.stockStatus === 'LOW_STOCK'
                    ? 'bg-amber-950/40 border-amber-500/30 text-amber-200'
                    : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider">Current Available Stock</div>
                  <div className="text-3xl font-extrabold mt-1">
                    {detailsDrawerItem.availableQuantity} <span className="text-sm font-normal">{detailsDrawerItem.unit}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-wider">Threshold Limit</div>
                  <div className="text-sm font-bold mt-1 text-slate-300">Min: {detailsDrawerItem.minStock} {detailsDrawerItem.unit}</div>
                  <div className="text-[10px] text-slate-400">
                    {detailsDrawerItem.availableQuantity <= detailsDrawerItem.minStock ? '⚠️ Reorder required' : '✓ Stock is healthy'}
                  </div>
                </div>
              </div>

              {/* Inventory Valuation Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wide flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-emerald-400" />
                  <span>Financial Valuation</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Purchase Cost</div>
                    <div className="text-sm font-bold text-white mt-0.5">₹{(detailsDrawerItem.purchaseCost || 0).toFixed(2)}</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Selling Price</div>
                    <div className="text-sm font-bold text-emerald-400 mt-0.5">₹{(detailsDrawerItem.sellingPrice || 0).toFixed(2)}</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Stock Valuation</div>
                    <div className="text-sm font-bold text-white mt-0.5">₹{(detailsDrawerItem.inventoryCostValue || 0).toLocaleString('en-IN')}</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[10px]">Potential Profit</div>
                    <div className="text-sm font-bold text-blue-400 mt-0.5">₹{(detailsDrawerItem.potentialGrossMargin || 0).toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>

              {/* Stock Movement Equation */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wide flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                  <span>Stock Flow Formula</span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Opening</div>
                    <div className="font-bold text-white mt-0.5">{detailsDrawerItem.openingStock || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-emerald-400">+ In</div>
                    <div className="font-bold text-emerald-300 mt-0.5">+{detailsDrawerItem.totalStockIn || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-blue-400">- Sold</div>
                    <div className="font-bold text-blue-300 mt-0.5">-{detailsDrawerItem.totalSold || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-amber-400">- Out</div>
                    <div className="font-bold text-amber-300 mt-0.5">-{detailsDrawerItem.totalStockOut || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-950/80 border border-emerald-500/40">
                    <div className="text-[10px] text-emerald-300 font-bold">= Available</div>
                    <div className="font-black text-emerald-200 mt-0.5">{detailsDrawerItem.availableQuantity}</div>
                  </div>
                </div>
              </div>

              {/* Packaging, Tax & Batch Info */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-2">Specifications & Traceability</div>
                <div className="flex justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">Pack Size / Net Qty</span>
                  <span className="font-semibold text-white">{detailsDrawerItem.packSize || '1 unit'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">Barcode</span>
                  <span className="font-mono text-white">{detailsDrawerItem.barcode || 'Not assigned'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">HSN Code</span>
                  <span className="font-mono text-white">{detailsDrawerItem.hsn || '—'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">GST Tax Rate</span>
                  <span className="font-semibold text-white">{detailsDrawerItem.taxRate || 0}%</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Expiry Date</span>
                  <span className="font-semibold text-white">{detailsDrawerItem.expiryDate || 'No Expiry Set'}</span>
                </div>
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-slate-800 flex items-center gap-3">
              <button
                onClick={() => {
                  handleOpenReconcile(detailsDrawerItem);
                  setDetailsDrawerItem(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Sliders className="w-4 h-4" />
                <span>Reconcile / Adjust Stock</span>
              </button>
              <button
                onClick={() => setDetailsDrawerItem(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PHYSICAL STOCK RECONCILIATION MODAL ───────────────────────── */}
      {reconcileModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Stock Audit</span>
                <h3 className="text-lg font-bold text-white">Reconcile Physical Stock</h3>
                <p className="text-xs text-slate-400 mt-0.5">{reconcileModalItem.name} ({reconcileModalItem.unit})</p>
              </div>
              <button
                onClick={() => setReconcileModalItem(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current System vs Physical Count Comparison */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">System Stock</div>
                <div className="text-xl font-extrabold text-white mt-0.5">{reconcileModalItem.availableQuantity}</div>
                <div className="text-[9px] text-slate-500">{reconcileModalItem.unit}</div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
                <div className="text-[10px] text-emerald-300 font-semibold">Physical Count</div>
                <input
                  type="number"
                  min="0"
                  value={reconcileCount}
                  onChange={(e) => setReconcileCount(Math.max(0, Number(e.target.value)))}
                  className="w-full text-center text-xl font-black text-white bg-slate-900 border border-emerald-500/50 rounded-lg py-1 mt-0.5 focus:outline-none focus:border-emerald-400"
                />
                <div className="text-[9px] text-emerald-400">{reconcileModalItem.unit}</div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">Discrepancy</div>
                <div
                  className={`text-xl font-extrabold mt-0.5 ${
                    reconcileCount - reconcileModalItem.availableQuantity > 0
                      ? 'text-emerald-400'
                      : reconcileCount - reconcileModalItem.availableQuantity < 0
                      ? 'text-red-400'
                      : 'text-slate-400'
                  }`}
                >
                  {reconcileCount - reconcileModalItem.availableQuantity > 0 ? '+' : ''}
                  {reconcileCount - reconcileModalItem.availableQuantity}
                </div>
                <div className="text-[9px] text-slate-500">{reconcileModalItem.unit} diff</div>
              </div>
            </div>

            {/* Reason Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Adjustment Reason *</label>
              <select
                value={reconcileReason}
                onChange={(e) => setReconcileReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="PHYSICAL_COUNT_CORRECTION">Physical Count Correction / Shelf Audit</option>
                <option value="DAMAGED_IN_STORE">Damaged / Leaked on Shelf</option>
                <option value="EXPIRED_REMOVED">Expired Stock Removed</option>
                <option value="UNACCOUNTED_SHORTAGE">Unaccounted Shortage / Pilferage</option>
                <option value="FOUND_STOCK">Found Extra Unregistered Stock</option>
                <option value="SUPPLIER_SAMPLE">Vendor Sample / Demo Item</option>
              </select>
            </div>

            {/* Audit Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Audit Notes (Optional)</label>
              <textarea
                rows="2"
                value={reconcileNotes}
                onChange={(e) => setReconcileNotes(e.target.value)}
                placeholder="e.g. Counted during weekly Sunday inventory audit..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setReconcileModalItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingReconciliation}
                onClick={handleSaveReconciliation}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition disabled:opacity-50"
              >
                {isSubmittingReconciliation ? 'Reconciling...' : 'Confirm Stock Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

