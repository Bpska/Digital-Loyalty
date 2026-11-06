import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Boxes,
  Plus,
  Search,
  Filter,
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
  Calendar,
  Truck,
  AlertCircle,
  AlertTriangle,
  X,
  PackagePlus,
  PackageMinus,
  Sliders,
  CheckCircle2,
  IndianRupee,
  ShieldCheck,
  Check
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
    <div className="space-y-6 pb-24 font-sans text-slate-800">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-20 right-8 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-sm font-semibold transition-all ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950 text-emerald-100 border-emerald-500/40 shadow-emerald-950/20'
              : 'bg-rose-950 text-rose-100 border-rose-500/40 shadow-rose-950/20'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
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
      <div className="rounded-3xl bg-linear-to-r from-teal-600 via-teal-700 to-slate-900 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-52 h-52 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-teal-300 text-slate-950 px-2.5 py-0.5 text-xs font-black uppercase tracking-wider">
                Kirana Products & Stock
              </span>
              <span className="text-teal-100 text-xs font-semibold">Subsection 6: Available Stock</span>
              <span className="text-teal-200/80 text-xs">• Live Usable Inventory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3">
              <PackageCheck className="h-8 w-8 text-teal-300 shrink-0" />
              <span>Available Stock Management</span>
            </h1>
            <p className="text-teal-100/90 text-xs sm:text-sm max-w-3xl font-medium leading-relaxed">
              Centralized inventory monitoring for real-time stock balances, FMCG pack sizes, reorder triggers, physical audits, and accurate cost valuations.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={loadData}
              title="Refresh inventory"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-teal-200' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={handleExportCSV}
              title="Download CSV"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-teal-200" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrintStockSheet}
              title="Print Stock Take Sheet"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition backdrop-blur-xs"
            >
              <Printer className="w-3.5 h-3.5 text-teal-200" />
              <span>Print Sheet</span>
            </button>

            <Link
              to="/kirana/stock-out"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-300/40 text-rose-100 text-xs font-bold transition backdrop-blur-xs"
            >
              <PackageMinus className="w-3.5 h-3.5 text-rose-300" />
              <span>Stock Out</span>
            </Link>

            <Link
              to="/kirana/items/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-300 hover:bg-teal-200 text-slate-950 text-xs font-black shadow-md hover:scale-105 active:scale-95 transition"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Add Item</span>
            </Link>
          </div>
        </div>

        {/* ── Subsections Navigation Strip ── */}
        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-teal-200 font-bold mr-1">Subsections:</span>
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
          <span className="px-3 py-1.5 rounded-lg bg-teal-300 text-slate-950 font-black shadow-xs flex items-center gap-1.5">
            <PackageCheck className="w-3.5 h-3.5" />
            6. Available Stock (Active)
          </span>
          <Link
            to="/kirana/low-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            7. Low Stock Alerts
          </Link>
        </div>
      </div>

      {/* ── REPORTING TIMEFRAME BAR (Light Card) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-bold text-slate-700">Reporting Timeframe:</span>
          <div className="flex items-center gap-1.5 ml-1">
            {[
              { id: 'ALL', label: 'All Time / Live' },
              { id: 'TODAY', label: "Today's Summary" },
              { id: 'THIS_WEEK', label: 'This Week' },
              { id: 'THIS_MONTH', label: 'This Month' }
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                  timeframe === tf.id
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 font-semibold">
          Valuation basis: <span className="font-bold text-slate-800">Unit Purchase Cost (FIFO / Actual)</span>
        </div>
      </div>

      {/* ── 7 SUMMARY KPI CARDS (Light Theme) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3.5">
        {/* Card 1: Total Products */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Products</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{summary.totalProducts}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">Catalogued SKUs</div>
        </div>

        {/* Card 2: Total Units */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-teal-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Available Units</span>
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-teal-700">{summary.totalAvailableUnits}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">Total stock units</div>
        </div>

        {/* Card 3: In Stock */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">In Stock</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{summary.inStockProducts}</div>
          <div className="mt-1 text-[11px] font-semibold text-emerald-600">Healthy items</div>
        </div>

        {/* Card 4: Low Stock */}
        <div
          onClick={() => setSelectedStockStatus('LOW_STOCK')}
          className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs hover:border-amber-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Low Stock</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">{summary.lowStockProducts}</div>
          <div className="mt-1 text-[11px] font-semibold text-amber-700">Below threshold</div>
        </div>

        {/* Card 5: Out of Stock */}
        <div
          onClick={() => setSelectedStockStatus('OUT_OF_STOCK')}
          className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs hover:border-rose-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Out of Stock</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 group-hover:scale-110 transition-transform">
              <PackageX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">{summary.outOfStockProducts}</div>
          <div className="mt-1 text-[11px] font-semibold text-rose-700">0 units left</div>
        </div>

        {/* Card 6: Inventory Cost Value */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Cost Value</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-slate-900">
            ₹{summary.totalInventoryCostValue.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">At purchase cost</div>
        </div>

        {/* Card 7: Est. Selling Value & Margin */}
        <div className="rounded-2xl border border-teal-200 bg-white p-4 shadow-xs hover:border-teal-400 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">Est. Selling Value</span>
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-black text-teal-700">
            ₹{summary.totalSellingValue.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] font-bold text-emerald-600">
            +₹{summary.totalPotentialMargin.toLocaleString('en-IN')} ({summary.overallMarginPercent}% Margin)
          </div>
        </div>
      </div>

      {/* ── FILTER & SEARCH BAR (Light Theme) ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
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
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white transition"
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

          {/* Stock Status Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'ALL', label: 'All Products' },
              { id: 'IN_STOCK', label: 'In Stock', count: summary.inStockProducts, color: 'text-emerald-700 bg-emerald-50' },
              { id: 'LOW_STOCK', label: 'Low Stock', count: summary.lowStockProducts, color: 'text-amber-700 bg-amber-50' },
              { id: 'OUT_OF_STOCK', label: 'Out of Stock', count: summary.outOfStockProducts, color: 'text-rose-700 bg-rose-50' },
              { id: 'INACTIVE', label: 'Inactive', count: summary.inactiveProducts, color: 'text-slate-600 bg-slate-100' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedStockStatus(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedStockStatus === tab.id
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${selectedStockStatus === tab.id ? 'bg-white/20 text-white' : tab.color}`}>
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
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                showFiltersDrawer || activeFiltersCount > 0
                  ? 'bg-teal-50 border-teal-300 text-teal-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-teal-600" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white font-black text-[10px] flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Clear Filters */}
            {activeFiltersCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline underline-offset-2 transition"
              >
                Reset All
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Filters Drawer */}
        {showFiltersDrawer && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* Category Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedSubcategory('ALL');
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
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
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Subcategory</label>
              <select
                value={selectedSubcategory}
                onChange={(e) => {
                  setSelectedSubcategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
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
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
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
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit Type</label>
              <select
                value={selectedUnit}
                onChange={(e) => {
                  setSelectedUnit(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">All Units</option>
                {UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            {/* Expiry Health */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Expiry Health</label>
              <select
                value={selectedExpiry}
                onChange={(e) => {
                  setSelectedExpiry(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">All Expiry States</option>
                <option value="VALID">Valid / Fresh</option>
                <option value="EXPIRING_SOON">Expiring Soon (≤30 Days)</option>
                <option value="EXPIRED">Expired Items</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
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

      {/* ── AUTHORITATIVE 19-COLUMN AVAILABLE STOCK TABLE (Light Theme) ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse min-w-[1700px]">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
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
                <th className="py-3 px-3 text-right min-w-[90px] text-emerald-700">Total In</th>
                <th className="py-3 px-3 text-right min-w-[90px] text-amber-700">Total Out</th>
                <th className="py-3 px-3 text-right min-w-[90px] text-blue-700">Sold Qty</th>
                <th className="py-3 px-3 text-right min-w-[110px] font-extrabold bg-slate-50 text-slate-900">Available Qty</th>
                <th className="py-3 px-3 text-center min-w-[70px]">Unit</th>
                <th className="py-3 px-3 text-right min-w-[90px]">Min Limit</th>
                <th className="py-3 px-3 text-center min-w-[120px]">Stock Status</th>
                <th className="py-3 px-3 text-center min-w-[130px] sticky right-0 bg-slate-50 shadow-l">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan="20" className="py-12 text-center text-slate-400">
                    <Boxes className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-600">No matching products found in available stock</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting filters or adding new items.</p>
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
                      className={`hover:bg-slate-50/80 transition ${
                        isOut ? 'bg-rose-50/40' : isLow ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      {/* 1. Index */}
                      <td className="py-3 px-3 text-center text-slate-400 font-mono text-[11px]">{globalIdx}</td>

                      {/* 2. Product Image */}
                      <td className="py-3 px-3 text-center">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto text-base">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{item.category?.includes('Dairy') ? '🥛' : item.category?.includes('Oil') ? '🛢️' : item.category?.includes('Snack') ? '🍪' : '📦'}</span>
                          )}
                        </div>
                      </td>

                      {/* 3. Product Name & Pack Size */}
                      <td className="py-3 px-4">
                        <div
                          className="font-bold text-slate-900 text-xs hover:text-teal-600 cursor-pointer"
                          onClick={() => setDetailsDrawerItem(item)}
                        >
                          {item.name}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          {item.packSize && <span>Pack: {item.packSize}</span>}
                          {item.expiryDate && (
                            <span
                              className={
                                item.expiryStatus === 'EXPIRED'
                                  ? 'text-rose-600 font-bold'
                                  : item.expiryStatus === 'EXPIRING_SOON'
                                  ? 'text-amber-600 font-bold'
                                  : 'text-slate-400'
                              }
                            >
                              • Exp: {item.expiryDate}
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

                      {/* 7. Subcategory */}
                      <td className="py-3 px-3 text-slate-600 text-[11px] whitespace-nowrap">{item.subcategory || '—'}</td>

                      {/* 8. Brand */}
                      <td className="py-3 px-3 font-bold text-slate-800 text-[11px] whitespace-nowrap">{item.brand || '—'}</td>

                      {/* 9. Purchase Cost */}
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-600">
                        ₹{(item.purchaseCost || 0).toFixed(2)}
                      </td>

                      {/* 10. Selling Price */}
                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900">
                        ₹{(item.sellingPrice || 0).toFixed(2)}
                      </td>

                      {/* 11. MRP */}
                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        ₹{(item.mrp || item.sellingPrice || 0).toFixed(2)}
                      </td>

                      {/* 12. Opening Stock */}
                      <td className="py-3 px-3 text-right font-mono text-slate-600">
                        {item.openingStock || 0}
                      </td>

                      {/* 13. Total Stock In */}
                      <td className="py-3 px-3 text-right font-mono text-emerald-700 font-bold">
                        +{item.totalStockIn || 0}
                      </td>

                      {/* 14. Total Stock Out */}
                      <td className="py-3 px-3 text-right font-mono text-amber-700 font-bold">
                        -{item.totalStockOut || 0}
                      </td>

                      {/* 15. Sold Quantity */}
                      <td className="py-3 px-3 text-right font-mono text-blue-700 font-bold">
                        {item.totalSold || 0}
                      </td>

                      {/* 16. Available Quantity (Authoritative) */}
                      <td className="py-3 px-3 text-right font-mono font-black text-sm bg-slate-50">
                        <span
                          className={
                            isOut
                              ? 'text-rose-600'
                              : isLow
                              ? 'text-amber-600'
                              : 'text-teal-700'
                          }
                        >
                          {item.availableQuantity}
                        </span>
                      </td>

                      {/* 17. Unit */}
                      <td className="py-3 px-3 text-center text-slate-600 text-[11px] font-medium">{item.unit || 'pcs'}</td>

                      {/* 18. Minimum Limit */}
                      <td className="py-3 px-3 text-right font-mono text-slate-600">{item.minStock || 10}</td>

                      {/* 19. Stock Status Badge */}
                      <td className="py-3 px-3 text-center">
                        {isInactive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Inactive
                          </span>
                        ) : isOut ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                            <PackageX className="w-3 h-3 text-rose-600" /> Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" /> Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> In Stock
                          </span>
                        )}
                      </td>

                      {/* 20. Actions (Sticky) */}
                      <td className="py-3 px-3 text-center sticky right-0 bg-white/95 shadow-l">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetailsDrawerItem(item)}
                            title="View Stock Details Drawer"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenReconcile(item)}
                            title="Quick Stock Reconciliation"
                            className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-700 transition"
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
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Showing <span className="font-bold text-slate-900">{sortedItems.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to{' '}
            <span className="font-bold text-slate-900">{Math.min(currentPage * itemsPerPage, sortedItems.length)}</span> of{' '}
            <span className="font-bold text-slate-900">{sortedItems.length}</span> filtered products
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
                className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none"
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

      {/* ── PRODUCT STOCK DETAILS DRAWER (Light Theme) ────────────────── */}
      {detailsDrawerItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-xl bg-white border-l border-slate-200 h-full overflow-y-auto p-6 space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-black uppercase">
                      Stock Details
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

              {/* Stock Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  detailsDrawerItem.stockStatus === 'OUT_OF_STOCK'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : detailsDrawerItem.stockStatus === 'LOW_STOCK'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-teal-50 border-teal-200 text-teal-900'
                }`}
              >
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">Current Available Stock</div>
                  <div className="text-3xl font-black mt-1">
                    {detailsDrawerItem.availableQuantity} <span className="text-sm font-semibold">{detailsDrawerItem.unit}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">Threshold Limit</div>
                  <div className="text-sm font-bold mt-1 text-slate-800">Min: {detailsDrawerItem.minStock} {detailsDrawerItem.unit}</div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    {detailsDrawerItem.availableQuantity <= detailsDrawerItem.minStock ? '⚠️ Reorder required' : '✓ Stock is healthy'}
                  </div>
                </div>
              </div>

              {/* Inventory Valuation Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-teal-600" />
                  <span>Financial Valuation</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Purchase Cost</div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">₹{(detailsDrawerItem.purchaseCost || 0).toFixed(2)}</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Selling Price</div>
                    <div className="text-sm font-black text-teal-700 mt-0.5">₹{(detailsDrawerItem.sellingPrice || 0).toFixed(2)}</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Stock Valuation</div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">₹{(detailsDrawerItem.inventoryCostValue || 0).toLocaleString('en-IN')}</div>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="text-slate-500 text-[10px] font-semibold">Potential Profit</div>
                    <div className="text-sm font-black text-emerald-600 mt-0.5">₹{(detailsDrawerItem.potentialGrossMargin || 0).toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>

              {/* Stock Movement Flow Formula */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                  <span>Stock Flow Formula</span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-semibold">Opening</div>
                    <div className="font-black text-slate-800 mt-0.5">{detailsDrawerItem.openingStock || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-emerald-700 font-bold">+ In</div>
                    <div className="font-black text-emerald-700 mt-0.5">+{detailsDrawerItem.totalStockIn || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-blue-700 font-bold">- Sold</div>
                    <div className="font-black text-blue-700 mt-0.5">-{detailsDrawerItem.totalSold || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[10px] text-amber-700 font-bold">- Out</div>
                    <div className="font-black text-amber-700 mt-0.5">-{detailsDrawerItem.totalStockOut || 0}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-teal-50 border border-teal-300">
                    <div className="text-[10px] text-teal-800 font-black">= Available</div>
                    <div className="font-black text-teal-800 mt-0.5">{detailsDrawerItem.availableQuantity}</div>
                  </div>
                </div>
              </div>

              {/* Packaging, Tax & Batch Info */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-2">Specifications & Traceability</div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Pack Size / Net Qty</span>
                  <span className="font-bold text-slate-900">{detailsDrawerItem.packSize || '1 unit'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Barcode</span>
                  <span className="font-mono font-bold text-slate-900">{detailsDrawerItem.barcode || 'Not assigned'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">HSN Code</span>
                  <span className="font-mono text-slate-700">{detailsDrawerItem.hsn || '—'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">GST Tax Rate</span>
                  <span className="font-bold text-slate-900">{detailsDrawerItem.taxRate || 0}%</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Expiry Date</span>
                  <span className="font-bold text-slate-900">{detailsDrawerItem.expiryDate || 'No Expiry Set'}</span>
                </div>
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
              <button
                onClick={() => {
                  handleOpenReconcile(detailsDrawerItem);
                  setDetailsDrawerItem(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition"
              >
                <Sliders className="w-4 h-4" />
                <span>Reconcile / Adjust Stock</span>
              </button>
              <button
                onClick={() => setDetailsDrawerItem(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PHYSICAL STOCK RECONCILIATION MODAL (Light Theme) ───────── */}
      {reconcileModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-600">Stock Audit</span>
                <h3 className="text-lg font-bold text-slate-900">Reconcile Physical Stock</h3>
                <p className="text-xs text-slate-500 mt-0.5">{reconcileModalItem.name} ({reconcileModalItem.unit})</p>
              </div>
              <button
                onClick={() => setReconcileModalItem(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current System vs Physical Count Comparison */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-semibold">System Stock</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{reconcileModalItem.availableQuantity}</div>
                <div className="text-[9px] text-slate-400">{reconcileModalItem.unit}</div>
              </div>

              <div className="p-3 rounded-xl bg-teal-50 border border-teal-300">
                <div className="text-[10px] text-teal-800 font-black">Physical Count</div>
                <input
                  type="number"
                  min="0"
                  value={reconcileCount}
                  onChange={(e) => setReconcileCount(Math.max(0, Number(e.target.value)))}
                  className="w-full text-center text-xl font-black text-slate-900 bg-white border border-teal-400 rounded-lg py-1 mt-0.5 focus:outline-none focus:border-teal-600 shadow-2xs"
                />
                <div className="text-[9px] text-teal-700 font-semibold">{reconcileModalItem.unit}</div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-semibold">Discrepancy</div>
                <div
                  className={`text-xl font-black mt-0.5 ${
                    reconcileCount - reconcileModalItem.availableQuantity > 0
                      ? 'text-teal-700'
                      : reconcileCount - reconcileModalItem.availableQuantity < 0
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  }`}
                >
                  {reconcileCount - reconcileModalItem.availableQuantity > 0 ? '+' : ''}
                  {reconcileCount - reconcileModalItem.availableQuantity}
                </div>
                <div className="text-[9px] text-slate-400">{reconcileModalItem.unit} diff</div>
              </div>
            </div>

            {/* Reason Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Adjustment Reason *</label>
              <select
                value={reconcileReason}
                onChange={(e) => setReconcileReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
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
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Audit Notes (Optional)</label>
              <textarea
                rows="2"
                value={reconcileNotes}
                onChange={(e) => setReconcileNotes(e.target.value)}
                placeholder="e.g. Counted during weekly Sunday inventory audit..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReconcileModalItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingReconciliation}
                onClick={handleSaveReconciliation}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-md transition disabled:opacity-50"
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
