import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Edit,
  Eye,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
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
  X,
  Save,
  Check,
  PackagePlus,
  PackageMinus,
  ShieldAlert,
  ArrowRight,
  FileText,
  Clock,
  User,
  ShoppingBag,
  Store
} from 'lucide-react';
import { kiranaInventoryService } from '../services/kiranaInventoryService';
import { kiranaOrderService } from '../services/kiranaOrderService';
import { useAuthStore } from '@/shared/store/authStore';

// Subcategory suggestions mapped to FMCG Categories
const SUBCATEGORY_MAP = {
  'Grocery & Staples': ['Wheat & Atta', 'Basmati Rice', 'Pulses & Dals', 'Sugar & Jaggery', 'Salt & Seasoning', 'Poha & Suji'],
  'Biscuits & Snacks': ['Cream Biscuits', 'Glucose & Marie', 'Potato Chips', 'Namkeen & Bhujia', 'Rusk & Khari', 'Instant Noodles'],
  'Dairy Products': ['Fresh Milk', 'Butter & Spreads', 'Fresh Paneer', 'Curd & Yogurt', 'Cheese Slices', 'Ghee & Dairy Cream'],
  'Oil & Ghee': ['Sunflower Oil', 'Mustard Oil', 'Desi Cow Ghee', 'Refined Soyabean Oil', 'Groundnut Oil', 'Olive Oil'],
  'Personal Care': ['Bathing Soaps', 'Dental Care & Toothpaste', 'Shampoos & Hair Oil', 'Skin Creams & Lotions', 'Deodorants'],
  'Household Items': ['Detergent Powder & Bars', 'Dishwash Liquids & Gels', 'Floor & Toilet Cleaners', 'Mosquito Repellents', 'Garbage Bags'],
  'Beverages': ['Tea & Green Tea', 'Instant Coffee', 'Fruit Juices & Syrups', 'Soft Drinks & Sodas', 'Health Drink Powders'],
  'Spices & Masala': ['Pure Powdered Spices', 'Garam Masala & Blends', 'Whole Khada Masala', 'Hing & Tadka Seeds', 'Ginger Garlic Paste'],
  'Stationery': ['School Notebooks', 'Ball & Gel Pens', 'Pencils & Erasers', 'Tape & Adhesives', 'Glue Sticks & Scissors'],
  'Frozen Foods': ['Frozen Green Peas', 'French Fries & Wedges', 'Veg Patties & Nuggets', 'Ice Creams & Tubs', 'Frozen Parathas']
};

export default function KiranaAllProductsPage() {
  const navigate = useNavigate();

  // ── 1. STATE & DATA INITIALIZATION ──
  const [products, setProducts] = useState(() => kiranaInventoryService.getProducts());
  const [categories, setCategories] = useState(() => kiranaInventoryService.getCategories());
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [subcategoryFilter, setSubcategoryFilter] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState('ALL'); // ALL | IN_STOCK | LOW_STOCK | OUT_OF_STOCK
  const [productStatusFilter, setProductStatusFilter] = useState('ALL'); // ALL | Active | Inactive
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [expiryFilter, setExpiryFilter] = useState('ALL'); // ALL | EXPIRED | EXPIRING_SOON | VALID
  const [sortBy, setSortBy] = useState('recently_updated'); // name_asc | name_desc | purchase_asc | selling_asc | stock_asc | stock_desc | recently_added | recently_updated

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals / Drawers State
  const [viewProduct, setViewProduct] = useState(null); // Product to view in details drawer
  const [editProduct, setEditProduct] = useState(null); // Product to edit in modal
  const [stockReconciliationProduct, setStockReconciliationProduct] = useState(null); // Product to reconcile stock
  const [deleteProductCandidate, setDeleteProductCandidate] = useState(null); // Product to safely delete / archive
  const [activeHistoryTab, setActiveHistoryTab] = useState('ALL'); // History filter tab inside Drawer

  // Reconciliation Form State
  const [reconcileQty, setReconcileQty] = useState('');
  const [reconcileReason, setReconcileReason] = useState('Physical Stock Correction');
  const [reconcileRemarks, setReconcileRemarks] = useState('');

  const { user } = useAuthStore();
  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';

  // ── 2. EVENT SYNCHRONIZATION ──
  const reloadData = () => {
    setProducts(kiranaInventoryService.getProducts());
    setCategories(kiranaInventoryService.getCategories());
  };

  useEffect(() => {
    // Initial sync with backend PostgreSQL products
    kiranaOrderService.getProducts(activeBusinessId).then((backendProducts) => {
      if (Array.isArray(backendProducts) && backendProducts.length > 0) {
        kiranaInventoryService.syncBackendItems(backendProducts);
        reloadData();
      }
    }).catch((err) => console.warn('Could not sync backend products in All Products:', err));

    window.addEventListener('kirana_items_changed', reloadData);
    window.addEventListener('kirana_stock_changed', reloadData);
    window.addEventListener('kirana_movements_changed', reloadData);
    window.addEventListener('kirana_categories_changed', reloadData);
    window.addEventListener('storage', reloadData);
    return () => {
      window.removeEventListener('kirana_items_changed', reloadData);
      window.removeEventListener('kirana_stock_changed', reloadData);
      window.removeEventListener('kirana_movements_changed', reloadData);
      window.removeEventListener('kirana_categories_changed', reloadData);
      window.removeEventListener('storage', reloadData);
    };
  }, [activeBusinessId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const showError = (msg) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 5000);
  };

  // ── 3. SUMMARY CARDS DYNAMIC METRICS ──
  const summary = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.status === 'Active').length;
    const inactive = products.filter((p) => p.status !== 'Active').length;
    const outOfStock = products.filter((p) => Number(p.stock) <= 0).length;
    const lowStock = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= (Number(p.minStock) || 10)).length;
    const inStock = products.filter((p) => Number(p.stock) > (Number(p.minStock) || 10)).length;
    const totalValuation = products.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.purchasePrice) || 0), 0);
    const retailValuation = products.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.sellingPrice) || 0), 0);

    return { total, active, inactive, outOfStock, lowStock, inStock, totalValuation, retailValuation };
  }, [products]);

  // Distinct Brands
  const availableBrands = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.brand && p.brand.trim()) set.add(p.brand.trim());
    });
    return Array.from(set).sort();
  }, [products]);

  // Available Subcategories based on Category filter
  const availableSubcategories = useMemo(() => {
    if (categoryFilter === 'ALL') {
      const allSub = new Set();
      products.forEach((p) => p.subcategory && allSub.add(p.subcategory));
      return Array.from(allSub);
    }
    const standard = SUBCATEGORY_MAP[categoryFilter] || [];
    const fromProducts = products.filter((p) => p.category === categoryFilter && p.subcategory).map((p) => p.subcategory);
    return Array.from(new Set([...standard, ...fromProducts]));
  }, [categoryFilter, products]);

  // ── 4. FILTERING & SORTING PIPELINE ──
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const today = new Date().toISOString().split('T')[0];
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    return products.filter((p) => {
      // 1. Search Query (Name, SKU, Barcode, Brand)
      if (q) {
        const matchName = (p.name || '').toLowerCase().includes(q);
        const matchSku = (p.sku || '').toLowerCase().includes(q);
        const matchBarcode = (p.barcode || '').toLowerCase().includes(q);
        const matchBrand = (p.brand || '').toLowerCase().includes(q);
        if (!matchName && !matchSku && !matchBarcode && !matchBrand) return false;
      }

      // 2. Category Filter
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;

      // 3. Subcategory Filter
      if (subcategoryFilter !== 'ALL' && p.subcategory !== subcategoryFilter) return false;

      // 4. Stock Status Filter
      const qty = Number(p.stock) || 0;
      const minS = Number(p.minStock) || 10;
      if (stockStatusFilter === 'OUT_OF_STOCK' && qty > 0) return false;
      if (stockStatusFilter === 'LOW_STOCK' && (qty <= 0 || qty > minS)) return false;
      if (stockStatusFilter === 'IN_STOCK' && qty <= minS) return false;

      // 5. Product Status Filter
      if (productStatusFilter !== 'ALL' && p.status !== productStatusFilter) return false;

      // 6. Brand Filter
      if (brandFilter !== 'ALL' && p.brand !== brandFilter) return false;

      // 7. Price Range Filter
      const sellPrice = Number(p.sellingPrice) || 0;
      if (minPrice !== '' && sellPrice < Number(minPrice)) return false;
      if (maxPrice !== '' && sellPrice > Number(maxPrice)) return false;

      // 8. Expiry Filter
      if (expiryFilter !== 'ALL' && p.expiryDate) {
        if (expiryFilter === 'EXPIRED' && p.expiryDate >= today) return false;
        if (expiryFilter === 'EXPIRING_SOON' && (p.expiryDate < today || p.expiryDate > in30Days)) return false;
        if (expiryFilter === 'VALID' && p.expiryDate <= in30Days) return false;
      }

      return true;
    }).sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return (a.name || '').localeCompare(b.name || '');
        case 'name_desc':
          return (b.name || '').localeCompare(a.name || '');
        case 'purchase_asc':
          return (Number(a.purchasePrice) || 0) - (Number(b.purchasePrice) || 0);
        case 'purchase_desc':
          return (Number(b.purchasePrice) || 0) - (Number(a.purchasePrice) || 0);
        case 'selling_asc':
          return (Number(a.sellingPrice) || 0) - (Number(b.sellingPrice) || 0);
        case 'selling_desc':
          return (Number(b.sellingPrice) || 0) - (Number(a.sellingPrice) || 0);
        case 'stock_asc':
          return (Number(a.stock) || 0) - (Number(b.stock) || 0);
        case 'stock_desc':
          return (Number(b.stock) || 0) - (Number(a.stock) || 0);
        case 'recently_added':
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        case 'recently_updated':
        default:
          return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
      }
    });
  }, [products, searchQuery, categoryFilter, subcategoryFilter, stockStatusFilter, productStatusFilter, brandFilter, minPrice, maxPrice, expiryFilter, sortBy]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setSubcategoryFilter('ALL');
    setStockStatusFilter('ALL');
    setProductStatusFilter('ALL');
    setBrandFilter('ALL');
    setMinPrice('');
    setMaxPrice('');
    setExpiryFilter('ALL');
    setSortBy('recently_updated');
    setCurrentPage(1);
    showToast('All filters reset to default.');
  };

  const hasActiveFilters =
    searchQuery ||
    categoryFilter !== 'ALL' ||
    subcategoryFilter !== 'ALL' ||
    stockStatusFilter !== 'ALL' ||
    productStatusFilter !== 'ALL' ||
    brandFilter !== 'ALL' ||
    minPrice !== '' ||
    maxPrice !== '' ||
    expiryFilter !== 'ALL';

  // ── 5. PRODUCT ACTIONS ──

  // Toggle Active / Inactive
  const handleToggleStatus = (p) => {
    try {
      const updated = kiranaInventoryService.toggleProductStatus(p.id);
      showToast(`Product "${p.name}" is now ${updated.status}.`);
      setProducts(kiranaInventoryService.getProducts());
    } catch (err) {
      showError(err.message);
    }
  };

  // Open Update Stock modal
  const handleOpenStockReconciliation = (p) => {
    setStockReconciliationProduct(p);
    setReconcileQty(String(p.stock));
    setReconcileReason('Physical Stock Correction');
    setReconcileRemarks('');
  };

  // Submit Update Stock
  const handleSaveStockReconciliation = (e) => {
    e.preventDefault();
    if (!stockReconciliationProduct) return;
    try {
      const physicalQty = Number(reconcileQty);
      if (isNaN(physicalQty) || physicalQty < 0) {
        showError('Please enter a valid non-negative physical stock count.');
        return;
      }

      const res = kiranaInventoryService.recordStockAdjustment({
        productId: stockReconciliationProduct.id,
        physicalQty,
        reason: reconcileReason,
        remarks: reconcileRemarks,
        user: 'Store Owner'
      });

      showToast(
        `Stock updated for "${res.product.name}": ${res.difference >= 0 ? '+' : ''}${res.difference} ${res.product.unitType} (Now ${res.product.stock} ${res.product.unitType})`
      );
      setStockReconciliationProduct(null);
      setProducts(kiranaInventoryService.getProducts());
      if (viewProduct && viewProduct.id === res.product.id) {
        setViewProduct(res.product);
      }
    } catch (err) {
      showError(err.message);
    }
  };

  // Save Edit Product
  const handleSaveEditProduct = (e) => {
    e.preventDefault();
    if (!editProduct) return;
    try {
      const updated = kiranaInventoryService.updateProduct(editProduct.id, {
        name: editProduct.name.trim(),
        category: editProduct.category,
        subcategory: editProduct.subcategory,
        brand: editProduct.brand ? editProduct.brand.trim() : 'Generic / Local',
        sku: editProduct.sku.trim(),
        barcode: editProduct.barcode ? editProduct.barcode.trim() : '',
        unitType: editProduct.unitType,
        packSize: editProduct.packSize.trim(),
        purchasePrice: Number(editProduct.purchasePrice) || 0,
        sellingPrice: Number(editProduct.sellingPrice) || 0,
        mrp: Number(editProduct.mrp) || Number(editProduct.sellingPrice) || 0,
        minStock: Number(editProduct.minStock) || 10,
        expiryDate: editProduct.expiryDate || '',
        supplier: editProduct.supplier ? editProduct.supplier.trim() : '',
        status: editProduct.status,
        description: editProduct.description ? editProduct.description.trim() : '',
        image: editProduct.image
      });

      showToast(`Product "${updated.name}" updated successfully.`);
      setEditProduct(null);
      setProducts(kiranaInventoryService.getProducts());
      if (viewProduct && viewProduct.id === updated.id) {
        setViewProduct(updated);
      }
    } catch (err) {
      showError(err.message);
    }
  };

  // Safe Delete / Archive handler
  const handleConfirmDelete = () => {
    if (!deleteProductCandidate) return;
    try {
      kiranaInventoryService.deleteProduct(deleteProductCandidate.id);
      showToast(`Product "${deleteProductCandidate.name}" permanently deleted.`);
      setDeleteProductCandidate(null);
      setProducts(kiranaInventoryService.getProducts());
      if (viewProduct && viewProduct.id === deleteProductCandidate.id) {
        setViewProduct(null);
      }
    } catch (err) {
      showError(err.message);
    }
  };

  const handleArchiveInstead = () => {
    if (!deleteProductCandidate) return;
    try {
      kiranaInventoryService.archiveProduct(deleteProductCandidate.id);
      showToast(`Product "${deleteProductCandidate.name}" archived / deactivated.`);
      setDeleteProductCandidate(null);
      setProducts(kiranaInventoryService.getProducts());
    } catch (err) {
      showError(err.message);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Name',
      'SKU',
      'Barcode',
      'Category',
      'Subcategory',
      'Brand',
      'Purchase Price',
      'Selling Price',
      'MRP',
      'Stock',
      'Unit',
      'Min Stock Limit',
      'Status',
      'Expiry Date',
      'Supplier'
    ];
    const rows = filteredProducts.map((p) => [
      `"${p.id}"`,
      `"${p.name?.replace(/"/g, '""')}"`,
      `"${p.sku}"`,
      `"${p.barcode || ''}"`,
      `"${p.category}"`,
      `"${p.subcategory || ''}"`,
      `"${p.brand || ''}"`,
      p.purchasePrice,
      p.sellingPrice,
      p.mrp,
      p.stock,
      `"${p.unitType}"`,
      p.minStock || 10,
      `"${p.status}"`,
      `"${p.expiryDate || ''}"`,
      `"${p.supplier || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kirana_All_Products_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filteredProducts.length} products to CSV.`);
  };

  // Helper for Product Stock Status Badge
  const getStockBadge = (p) => {
    const qty = Number(p.stock) || 0;
    const minS = Number(p.minStock) || 10;
    if (qty <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-red-50 text-[#DC2626] border border-red-200">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
          Out of Stock
        </span>
      );
    }
    if (qty <= minS) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-amber-50 text-[#F59E0B] border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-[#F59E0B]" />
          Low Stock ({qty})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-green-50 text-[#16A34A] border border-green-200">
        <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
        In Stock
      </span>
    );
  };

  // Movements for the selected view product
  const viewProductMovements = useMemo(() => {
    if (!viewProduct) return [];
    const list = kiranaInventoryService.getStockMovements(viewProduct.id);
    if (activeHistoryTab === 'ALL') return list;
    return list.filter((m) => m.movementType === activeHistoryTab);
  }, [viewProduct, activeHistoryTab]);

  return (
    <div className="space-y-6 pb-24 font-sans text-slate-800">
      {/* ── TOAST & ALERTS ── */}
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

      {/* ── TOP HEADER & BREADCRUMB ── */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-52 h-52 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-white/15 text-white border border-white/20">
                Kirana Products & Stock
              </span>
              <span className="text-emerald-100/90 text-xs font-medium">Subsection 3: All Products</span>
              <span className="text-emerald-200/80 text-xs">• Live Central Inventory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
              <Boxes className="h-7 w-7 text-emerald-200 shrink-0" />
              <span>All Products & Central Stock Inventory</span>
            </h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm max-w-3xl font-normal leading-relaxed">
              Search, filter, inspect, edit, adjust physical quantities, and manage active FMCG items. Synchronized with Fast Barcode POS,
              Counter Billing, and Low Stock Alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/kirana/categories"
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-medium text-white border border-white/20 transition-all"
            >
              <Layers className="h-4 w-4 text-emerald-200" />
              <span>Category List</span>
            </Link>
            <Link
              to="/kirana/items/new"
              className="inline-flex items-center gap-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] px-4 py-2 text-xs font-medium text-white transition-all shadow-sm border border-emerald-400/40"
            >
              <Plus className="h-4 w-4" />
              <span>+ Add Product</span>
            </Link>
          </div>
        </div>

        {/* ── 9 Subsections Navigation Strip ── */}
        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-emerald-200 font-semibold mr-1">Modules:</span>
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
          <span className="px-3 py-1.5 rounded-lg bg-white text-[#004D39] font-semibold shadow-xs flex items-center gap-1.5">
            <Boxes className="w-3.5 h-3.5" />
            3. All Products (Active)
          </span>
          <Link
            to="/kirana/stock-out"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <PackageMinus className="w-3.5 h-3.5 text-emerald-200" />
            5. Stock Out
          </Link>
          <Link
            to="/kirana/available-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5 text-emerald-200" />
            6. Available Stock
          </Link>
          <Link
            to="/kirana/low-stock"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-emerald-200" />
            7. Low Stock Alerts
          </Link>
        </div>
      </div>

      {/* ── 3. SUMMARY DASHBOARD CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {/* Total Products */}
        <div
          onClick={() => {
            setProductStatusFilter('ALL');
            setStockStatusFilter('ALL');
          }}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-400 transition-all hover:shadow-md group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Products</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{summary.total}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span>{categories.length} FMCG Categories</span>
          </div>
        </div>

        {/* Active Products */}
        <div
          onClick={() => setProductStatusFilter('Active')}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-emerald-400 transition-all hover:shadow-md group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Products</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{summary.active}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
            <span>Live for POS & Customer App</span>
          </div>
        </div>

        {/* Low Stock Products */}
        <div
          onClick={() => setStockStatusFilter('LOW_STOCK')}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-amber-500 transition-all hover:shadow-md group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Low Stock</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">{summary.lowStock}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
            <span>At or below min threshold</span>
          </div>
        </div>

        {/* Out of Stock Products */}
        <div
          onClick={() => setStockStatusFilter('OUT_OF_STOCK')}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-rose-400 transition-all hover:shadow-md group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Out of Stock</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 group-hover:scale-110 transition-transform">
              <PackageX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">{summary.outOfStock}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600">
            <span>Critical restocking needed</span>
          </div>
        </div>

        {/* Inactive Products */}
        <div
          onClick={() => setProductStatusFilter('Inactive')}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-400 transition-all hover:shadow-md group col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inactive Products</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-600 group-hover:scale-110 transition-transform">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-700">{summary.inactive}</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <span>Disabled / Archived items</span>
          </div>
        </div>
      </div>

      {/* ── 5. SEARCH & ADVANCED FILTER CONTROL BAR ── */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Main Search Bar (Name, SKU, Barcode, Brand) */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Product Name, SKU, Barcode, or Brand... (Scan laser barcode here)"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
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

          {/* Quick Actions (CSV, Print, Reset) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export CSV</span>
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
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Dropdowns Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
          {/* Category Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setSubcategoryFilter('ALL');
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Subcategory Filter (Cascade) */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Subcategory</label>
            <select
              value={subcategoryFilter}
              onChange={(e) => {
                setSubcategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="ALL">All Subcategories</option>
              {availableSubcategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Status Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Stock Status</label>
            <select
              value={stockStatusFilter}
              onChange={(e) => {
                setStockStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="ALL">All Stock Levels</option>
              <option value="IN_STOCK">In Stock (&gt; min)</option>
              <option value="LOW_STOCK">Low Stock (≤ min)</option>
              <option value="OUT_OF_STOCK">Out of Stock (0)</option>
            </select>
          </div>

          {/* Product Status Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Status</label>
            <select
              value={productStatusFilter}
              onChange={(e) => {
                setProductStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active (Billing)</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* Brand Filter */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Brand</label>
            <select
              value={brandFilter}
              onChange={(e) => {
                setBrandFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="ALL">All Brands ({availableBrands.length})</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="recently_updated">Recently Updated</option>
              <option value="recently_added">Recently Added</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
              <option value="selling_asc">Price: Low to High</option>
              <option value="selling_desc">Price: High to Low</option>
              <option value="stock_asc">Stock: Low to High</option>
              <option value="stock_desc">Stock: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 4. PRODUCT LIST TABLE ── */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Table Top Controls & Counter */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <span className="text-sm font-black text-slate-900">
              Products Catalogue ({filteredProducts.length} items)
            </span>
            {hasActiveFilters && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                Filtered view
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        {/* Responsive Table Container (Fits in one screen without horizontal scroll) */}
        <div className="overflow-x-auto xl:overflow-x-visible w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F7F8FA] border-b border-[#E5E7EB] text-[#4B5563] font-medium uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-2 w-12 text-center whitespace-nowrap">Image</th>
                <th className="py-2.5 px-3 min-w-[180px] whitespace-nowrap">Product Name & SKU</th>
                <th className="py-2.5 px-2 whitespace-nowrap">Barcode</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Category & Subcategory</th>
                <th className="py-2.5 px-2 whitespace-nowrap">Brand</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Purchase (₹)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Selling (₹)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">MRP (₹)</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">Stock</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">Status</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-[#F7F8FA] border border-[#E5E7EB] flex items-center justify-center text-[#4B5563]">
                        <Boxes className="w-6 h-6 stroke-[1.5]" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#1F2937]">No products matched your filters</p>
                        <p className="text-xs text-[#4B5563] max-w-sm">
                          Try clearing your search query or reset category and status filters.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-2 px-4 py-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-medium text-xs transition-all shadow-sm"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const qty = Number(p.stock) || 0;
                  const purchase = Number(p.purchasePrice) || 0;
                  const selling = Number(p.sellingPrice) || 0;
                  const mrp = Number(p.mrp) || selling;
                  const marginPct = selling > 0 ? Math.round(((selling - purchase) / selling) * 100) : 0;
                  const isStockLow = qty <= (p.minStock || 10);
                  const isOutOfStock = qty <= 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* 1. Image */}
                      <td className="py-2.5 px-2 text-center">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden mx-auto shrink-0 flex items-center justify-center">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Boxes className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </td>

                      {/* 2. Product Name & SKU */}
                      <td className="py-2.5 px-3 min-w-[180px]">
                        <div className="space-y-0.5 max-w-[220px]">
                          <button
                            type="button"
                            onClick={() => setViewProduct(p)}
                            title={p.name}
                            className="font-bold text-[#1F2937] hover:text-[#007F5F] text-left truncate block w-full text-xs transition-colors"
                          >
                            {p.name}
                          </button>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              {p.sku || `SKU-${p.id?.slice(0, 6)}`}
                            </span>
                            {p.packSize && (
                              <span className="text-[10px] text-slate-400 font-medium">{p.packSize}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. Barcode */}
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        {p.barcode ? (
                          <div className="flex items-center gap-1 text-[11px] font-mono font-medium text-slate-600">
                            <Barcode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{p.barcode}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">None</span>
                        )}
                      </td>

                      {/* 4. Category & Subcategory */}
                      <td className="py-2.5 px-2.5">
                        <div className="space-y-0.5">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                            {p.category}
                          </span>
                          <p className="text-[10px] text-slate-500 truncate">{p.subcategory || 'General FMCG'}</p>
                        </div>
                      </td>

                      {/* 5. Brand */}
                      <td className="py-2.5 px-2 font-semibold text-slate-800 text-xs whitespace-nowrap">
                        {p.brand || 'Store Brand'}
                      </td>

                      {/* 6. Purchase (₹) */}
                      <td className="py-2.5 px-2 text-right font-mono font-medium text-slate-600 text-xs whitespace-nowrap">
                        ₹{purchase.toFixed(2)}
                      </td>

                      {/* 7. Selling (₹) */}
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900 text-xs">₹{selling.toFixed(2)}</div>
                        {marginPct > 0 && (
                          <span className="text-[10px] font-bold text-emerald-600 block">+{marginPct}%</span>
                        )}
                      </td>

                      {/* 8. MRP (₹) */}
                      <td className="py-2.5 px-2 text-right font-mono text-slate-500 font-medium text-xs whitespace-nowrap">
                        ₹{mrp.toFixed(2)}
                      </td>

                      {/* 9. Stock (Qty & Unit) */}
                      <td className="py-2.5 px-2 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenStockReconciliation(p)}
                          title="Click to reconcile stock"
                          className={`font-mono text-xs px-2.5 py-1 rounded-lg transition-transform hover:scale-105 inline-flex flex-col items-center justify-center min-w-[50px] ${
                            isOutOfStock
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : isStockLow
                              ? 'bg-amber-100 text-amber-900 border border-amber-200'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          <span className="font-bold leading-tight">{qty}</span>
                          <span className="text-[9.5px] uppercase text-slate-500 font-semibold leading-tight">{p.unitType || 'PCS'}</span>
                        </button>
                      </td>

                      {/* 10. Status Toggle */}
                      <td className="py-2.5 px-2 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(p)}
                          title={`Product is ${p.status || 'Active'}. Click to toggle.`}
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-all ${
                            p.status === 'Active'
                              ? 'bg-[#E8F5E9] text-[#007F5F] border border-[#007F5F]/30 hover:bg-[#007F5F] hover:text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          <span className="text-xs font-black">
                            {p.status === 'Active' ? '✓' : '—'}
                          </span>
                        </button>
                      </td>

                      {/* 11. Actions */}
                      <td className="py-2.5 px-2 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => setViewProduct(p)}
                            title="View Product Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#007F5F] hover:bg-[#E8F5E9] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => setEditProduct({ ...p })}
                            title="Edit Product"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#007F5F] hover:bg-[#E8F5E9] transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Stock Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenStockReconciliation(p)}
                            title="Update Stock"
                            className="px-2 py-1 rounded-lg border border-[#007F5F] text-[#007F5F] hover:bg-[#E8F5E9] font-semibold text-[11px] inline-flex items-center gap-1 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Stock</span>
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => setDeleteProductCandidate(p)}
                            title="Delete Product"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* ── PAGINATION CONTROLS ── */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/40">
          <div className="text-slate-500 font-medium">
            Showing{' '}
            <span className="font-bold text-slate-800">
              {filteredProducts.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-bold text-slate-800">
              {Math.min(currentPage * pageSize, filteredProducts.length)}
            </span>{' '}
            of <span className="font-bold text-slate-800">{filteredProducts.length}</span> products
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((page) => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
              .map((page, idx, arr) => {
                const prev = arr[idx - 1];
                return (
                  <React.Fragment key={page}>
                    {prev && page - prev > 1 && <span className="px-1 text-slate-400">...</span>}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                        currentPage === page
                          ? 'bg-amber-500 text-slate-950 font-black shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 7. VIEW PRODUCT DETAILS DRAWER ── */}
      {viewProduct && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{viewProduct.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                    <span>{viewProduct.sku}</span>
                    {viewProduct.barcode && <span>• {viewProduct.barcode}</span>}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewProduct(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Scroll */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Product Visual & Status Strip */}
              <div className="flex flex-col sm:flex-row gap-5 items-start p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
                  {viewProduct.image ? (
                    <img src={viewProduct.image} alt={viewProduct.name} className="w-full h-full object-cover" />
                  ) : (
                    <Boxes className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-amber-100 text-amber-900">
                      {viewProduct.category}
                    </span>
                    <span className="text-xs font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {viewProduct.subcategory || 'General'}
                    </span>
                    {getStockBadge(viewProduct)}
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        viewProduct.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {viewProduct.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {viewProduct.description || 'No detailed product description provided.'}
                  </p>
                </div>
              </div>

              {/* A & B. Pricing & Profit Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-amber-500" />
                  Pricing & Margins
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Purchase Price</span>
                    <p className="text-sm font-black font-mono text-slate-800 mt-1">₹{Number(viewProduct.purchasePrice || 0).toFixed(2)}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Selling Price</span>
                    <p className="text-sm font-black font-mono text-slate-900 mt-1">₹{Number(viewProduct.sellingPrice || 0).toFixed(2)}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">MRP</span>
                    <p className="text-sm font-black font-mono text-slate-500 mt-1">₹{Number(viewProduct.mrp || 0).toFixed(2)}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Gross Profit / Unit</span>
                    <p className="text-sm font-black font-mono text-emerald-800 mt-1">
                      ₹{(Number(viewProduct.sellingPrice || 0) - Number(viewProduct.purchasePrice || 0)).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {/* C. Stock & Inventory Health */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    Stock Balances & Valuation
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleOpenStockReconciliation(viewProduct)}
                    className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reconcile Stock
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200">
                    <span className="text-[10px] font-bold text-amber-800 uppercase">Available Quantity</span>
                    <p className="text-base font-black font-mono text-slate-900 mt-1">
                      {viewProduct.stock} {viewProduct.unitType}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Low Stock Threshold</span>
                    <p className="text-sm font-black font-mono text-slate-700 mt-1">
                      {viewProduct.minStock || 10} {viewProduct.unitType}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Total Stock Value</span>
                    <p className="text-sm font-black font-mono text-slate-900 mt-1">
                      ₹{((Number(viewProduct.stock) || 0) * (Number(viewProduct.purchasePrice) || 0)).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {/* D. Additional Meta */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-blue-500" />
                  Supply & Expiry Details
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Supplier / Distributor</span>
                    <span className="font-bold text-slate-800">{viewProduct.supplier || 'Direct Store Intake'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Expiry Date</span>
                    <span className="font-bold text-slate-800 font-mono">{viewProduct.expiryDate || 'Not Applicable'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Created Date</span>
                    <span className="font-bold text-slate-800">
                      {viewProduct.createdAt ? new Date(viewProduct.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Last Updated</span>
                    <span className="font-bold text-slate-800">
                      {viewProduct.updatedAt ? new Date(viewProduct.updatedAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* E. Related History (Stock Movement History) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-purple-500" />
                    Stock Movement History ({viewProductMovements.length})
                  </h4>
                  <div className="flex items-center gap-1">
                    {['ALL', 'CUSTOMER_SALE', 'PURCHASE', 'MANUAL_ADJUSTMENT'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setActiveHistoryTab(t)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          activeHistoryTab === t
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {t === 'ALL' ? 'All' : t === 'CUSTOMER_SALE' ? 'Sales' : t === 'PURCHASE' ? 'Stock In' : 'Adj'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                  {viewProductMovements.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 italic">
                      No stock movement records for this product yet.
                    </div>
                  ) : (
                    viewProductMovements.map((m) => (
                      <div key={m.id} className="p-3 text-xs hover:bg-slate-50 transition-colors flex items-center justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                m.movementType === 'OPENING_STOCK'
                                  ? 'bg-blue-100 text-blue-800'
                                  : m.movementType === 'CUSTOMER_SALE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : m.movementType === 'PURCHASE'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : m.movementType === 'DAMAGED_STOCK'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {m.movementType}
                            </span>
                            <span className="font-mono text-slate-500 font-semibold">{m.reference}</span>
                          </div>
                          <p className="text-[11px] text-slate-600">{m.reason}</p>
                          {m.remarks && <p className="text-[10px] text-slate-400 italic">{m.remarks}</p>}
                        </div>

                        <div className="text-right space-y-0.5">
                          <div className="font-mono font-bold text-slate-800">
                            {m.previousQty} → <span className="font-black text-slate-950">{m.newQty}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {m.timestamp ? new Date(m.timestamp).toLocaleDateString() : ''} by {m.user}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeleteProductCandidate(viewProduct);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
              >
                Delete / Archive
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditProduct({ ...viewProduct });
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors shadow-2xs"
                >
                  Edit Product
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenStockReconciliation(viewProduct)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#007F5F] bg-white border border-[#007F5F] hover:bg-[#E8F5E9] transition-colors shadow-sm"
                >
                  Update Stock
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 8. EDIT PRODUCT MODAL ── */}
      {editProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Edit Product</h3>
                  <p className="text-xs text-slate-500">Update product details. Stock balances are preserved.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditProduct(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProduct} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Product Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editProduct.name}
                  onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Category & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Category *</label>
                  <select
                    required
                    value={editProduct.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const subs = SUBCATEGORY_MAP[newCat] || ['General'];
                      setEditProduct({
                        ...editProduct,
                        category: newCat,
                        subcategory: subs[0] || 'General'
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={editProduct.subcategory || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, subcategory: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Brand & SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={editProduct.brand || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, brand: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">SKU / Product Code *</label>
                  <input
                    type="text"
                    required
                    value={editProduct.sku}
                    onChange={(e) => setEditProduct({ ...editProduct, sku: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Barcode & Pack Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Barcode (Optional)</label>
                  <input
                    type="text"
                    value={editProduct.barcode || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, barcode: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Pack Size / Net Quantity</label>
                  <input
                    type="text"
                    value={editProduct.packSize || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, packSize: e.target.value })}
                    placeholder="e.g. 5 kg, 500 ml"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Unit Type & Low Stock Limit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Unit Type *</label>
                  <select
                    value={editProduct.unitType || 'Pkt'}
                    onChange={(e) => setEditProduct({ ...editProduct, unitType: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {['Bag', 'Pkt', 'Pouch', 'Bottle', 'Box', 'Bar', 'Kg', 'Gm', 'Ltr', 'Ml', 'Piece', 'Tin'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Low Stock Alert Limit</label>
                  <input
                    type="number"
                    min="0"
                    value={editProduct.minStock || 10}
                    onChange={(e) => setEditProduct({ ...editProduct, minStock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Pricing (Purchase, Selling, MRP) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Purchase Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editProduct.purchasePrice}
                    onChange={(e) => setEditProduct({ ...editProduct, purchasePrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editProduct.sellingPrice}
                    onChange={(e) => setEditProduct({ ...editProduct, sellingPrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editProduct.mrp || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, mrp: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Status & Expiry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Product Status</label>
                  <select
                    value={editProduct.status || 'Active'}
                    onChange={(e) => setEditProduct({ ...editProduct, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Active">Active (Available for Billing & App)</option>
                    <option value="Inactive">Inactive (Disabled)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={editProduct.expiryDate || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, expiryDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Supplier & Description */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Supplier / Distributor</label>
                <input
                  type="text"
                  value={editProduct.supplier || ''}
                  onChange={(e) => setEditProduct({ ...editProduct, supplier: e.target.value })}
                  placeholder="e.g. ITC Direct Agency"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Product Description</label>
                <textarea
                  rows={2}
                  value={editProduct.description || ''}
                  onChange={(e) => setEditProduct({ ...editProduct, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditProduct(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#4B5563] hover:bg-[#F7F8FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-semibold text-xs transition-colors shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 9. UPDATE STOCK RECONCILIATION MODAL ── */}
      {stockReconciliationProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Update Stock (Reconciliation)</h3>
                  <p className="text-xs text-slate-500">Record physical stock audit and write adjustment transaction.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockReconciliationProduct(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStockReconciliation} className="p-6 space-y-4">
              {/* Product Info Banner */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-black text-slate-900 block">{stockReconciliationProduct.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    SKU: {stockReconciliationProduct.sku} • {stockReconciliationProduct.category}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">System Stock</span>
                  <span className="text-sm font-black text-slate-800 font-mono">
                    {stockReconciliationProduct.stock} {stockReconciliationProduct.unitType}
                  </span>
                </div>
              </div>

              {/* Physical Count & Calculated Difference */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Actual Physical Count ({stockReconciliationProduct.unitType}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={reconcileQty}
                    onChange={(e) => setReconcileQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Calculated Difference</label>
                  <div
                    className={`h-[38px] px-3 rounded-xl border flex items-center font-black font-mono text-sm ${
                      Number(reconcileQty) - Number(stockReconciliationProduct.stock) === 0
                        ? 'bg-slate-50 border-slate-200 text-slate-600'
                        : Number(reconcileQty) - Number(stockReconciliationProduct.stock) > 0
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-rose-50 border-rose-300 text-rose-800'
                    }`}
                  >
                    {Number(reconcileQty) - Number(stockReconciliationProduct.stock) >= 0 ? '+' : ''}
                    {Number(reconcileQty) - Number(stockReconciliationProduct.stock)}{' '}
                    {stockReconciliationProduct.unitType}
                  </div>
                </div>
              </div>

              {/* Reason for Adjustment */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Reason for Adjustment *</label>
                <select
                  value={reconcileReason}
                  onChange={(e) => setReconcileReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Physical Stock Correction">Physical Stock Correction (Audited shelf count)</option>
                  <option value="Missing Stock">Missing Stock (Unaccounted shrinkage)</option>
                  <option value="Damaged Stock">Damaged Stock (Broken/leaked in store)</option>
                  <option value="Expired Stock">Expired Stock (Removed from shelf)</option>
                  <option value="Supplier Return">Supplier Return (Handed back to distributor)</option>
                  <option value="Other">Other (Specify in remarks)</option>
                </select>
              </div>

              {/* Remarks */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Remarks & Audit Notes</label>
                <input
                  type="text"
                  value={reconcileRemarks}
                  onChange={(e) => setReconcileRemarks(e.target.value)}
                  placeholder="e.g. Month-end shelf audit by store supervisor"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setStockReconciliationProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-colors shadow-md"
                >
                  Confirm & Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 11. SAFE DELETE / ARCHIVE CONFIRMATION MODAL ── */}
      {deleteProductCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-slate-900">Manage Product Removal</h3>
              <p className="text-xs font-bold text-slate-700">{deleteProductCandidate.name}</p>
              <p className="text-xs text-slate-500">
                Current Stock: <span className="font-bold">{deleteProductCandidate.stock} {deleteProductCandidate.unitType}</span>
              </p>
            </div>

            {/* Explanation of Rules */}
            {deleteProductCandidate.stock > 0 ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Active stock remaining: {deleteProductCandidate.stock} {deleteProductCandidate.unitType}
                </p>
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  Tax and inventory compliance rules prevent permanent deletion while items are on hand. You can
                  deactivate/archive this product instead to hide it from billing.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="text-[11px] leading-relaxed">
                  If this product has historical invoices or purchases, accounting integrity recommends archiving rather
                  than deleting.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleArchiveInstead}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors shadow-sm"
              >
                Deactivate / Archive Product (Recommended)
              </button>

              {deleteProductCandidate.stock === 0 && (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
                >
                  Permanently Delete Product
                </button>
              )}

              <button
                type="button"
                onClick={() => setDeleteProductCandidate(null)}
                className="w-full py-2 rounded-xl text-slate-500 hover:text-slate-800 font-bold text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

