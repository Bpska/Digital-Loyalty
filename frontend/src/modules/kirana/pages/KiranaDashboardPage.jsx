import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShoppingBag,
  Store,
  LayoutDashboard,
  CreditCard,
  Receipt,
  FileText,
  Boxes,
  Layers,
  PlusCircle,
  Truck,
  BarChart3,
  TrendingUp,
  Award,
  Users,
  Ticket,
  Send,
  Sliders,
  DollarSign,
  AlertTriangle,
  ScanLine,
  ArrowRight,
  ChevronRight,
  QrCode,
  Plus,
  MinusCircle,
  X,
  CheckCircle2,
  Wallet,
  Tag,
  PackagePlus,
  IndianRupee,
  Clock,
  Sparkles,
  Trash2,
  ExternalLink,
  Check,
  Search,
  Filter,
  ToggleLeft,
  ToggleRight,
  PackageMinus,
  PackageCheck,
  FileSpreadsheet,
  PackageX,
  ShoppingCart,
  Bell,
  AlertCircle,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { getStoreSnapshot, LOW_STOCK_THRESHOLD } from '@/modules/dashboard/api/dashboardApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { kiranaInventoryService } from '../services/kiranaInventoryService';
import { kiranaSupplierService } from '../services/kiranaSupplierService';
import { kiranaOrderService } from '../services/kiranaOrderService';
import { KiranaOrderReceiptModal } from '../components/KiranaOrderReceiptModal';

// Default 10 Kirana Categories requested by user with example products
export const DEFAULT_KIRANA_CATEGORIES = [
  { id: 'cat-1', name: 'Grocery & Staples', code: 'CAT-GROC', status: 'ACTIVE', exampleProducts: 'Atta, Basmati Rice, Toor Dal, Sugar, Salt', icon: '🌾' },
  { id: 'cat-2', name: 'Biscuits & Snacks', code: 'CAT-SNACK', status: 'ACTIVE', exampleProducts: 'Parle-G, Good Day, Kurkure, Lays, Rusk', icon: '🍪' },
  { id: 'cat-3', name: 'Dairy Products', code: 'CAT-DAIRY', status: 'ACTIVE', exampleProducts: 'Amul Milk, Butter 500g, Paneer, Curd, Cheese', icon: '🥛' },
  { id: 'cat-4', name: 'Oil & Ghee', code: 'CAT-OILS', status: 'ACTIVE', exampleProducts: 'Fortune Sunflower Oil 1L, Mustard Oil, Amul Ghee', icon: '🛢️' },
  { id: 'cat-5', name: 'Personal Care', code: 'CAT-PCARE', status: 'ACTIVE', exampleProducts: 'Dettol Soap 125g, Colgate, Head & Shoulders', icon: '🧴' },
  { id: 'cat-6', name: 'Household Items', code: 'CAT-HOUSE', status: 'ACTIVE', exampleProducts: 'Surf Excel Powder, Vim Bar, Harpic, Colin', icon: '🧹' },
  { id: 'cat-7', name: 'Beverages', code: 'CAT-BEV', status: 'ACTIVE', exampleProducts: 'Tata Tea, Bru Coffee, Real Juice, Coca-Cola', icon: '☕' },
  { id: 'cat-8', name: 'Spices & Masala', code: 'CAT-SPICE', status: 'ACTIVE', exampleProducts: 'MDH Haldi, Everest Garam Masala, Jeera', icon: '🌶️' },
  { id: 'cat-9', name: 'Stationery', code: 'CAT-STAT', status: 'ACTIVE', exampleProducts: 'Classmate Notebooks, Pens, Tape, Scissors', icon: '✏️' },
  { id: 'cat-10', name: 'Frozen Foods', code: 'CAT-FROZEN', status: 'ACTIVE', exampleProducts: 'McCain French Fries, Green Peas, Ice Cream', icon: '🧊' }
];

export default function KiranaDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const businessName = user?.business?.name || 'Your Business';
  const branchName = activeBranch?.name || 'Main Branch';

  const [snap, setSnap] = useState(null);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);

  // Incoming Customer Orders for Bill Creation
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrderReceipt, setSelectedOrderReceipt] = useState(null);
  const [creatingBillId, setCreatingBillId] = useState(null);
  const [ordersFilter, setOrdersFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'BILLED'

  // Category filter / search state
  const [categoryFilter, setCategoryFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [categorySearch, setCategorySearch] = useState('');

  // Category Form State (Exact 3 Fields: 1- Category Name, 2- Category Code, 3- Status Active/Inactive)
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    status: 'ACTIVE',
    exampleProducts: ''
  });

  // Categories list with persistence
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_categories');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_KIRANA_CATEGORIES;
  });

  // New Expense form state
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'Utilities',
    amount: '',
    mode: 'Cash',
    notes: ''
  });

  // New Product form state
  const [productForm, setProductForm] = useState({
    name: '',
    code: '',
    category: 'Grocery & Staples',
    price: '',
    mrp: '',
    stock: '',
    unit: 'PKT'
  });

  // Daily Expenses list with persistence
  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_daily_expenses');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(e => !['exp-1', 'exp-2', 'exp-3', 'exp-4'].includes(e.id));
        }
      }
    } catch {}
    return [];
  });

  // Custom added products with persistence
  const [customProducts, setCustomProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_custom_products');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Low Stock Alerts & Reorder Cart State (Centralized Kirana Inventory)
  const [lowStockAlerts, setLowStockAlerts] = useState(() => kiranaInventoryService.getLowStockAlerts());
  const [lowStockSummary, setLowStockSummary] = useState(() => kiranaInventoryService.getLowStockSummary());
  const [lowStockCategoryFilter, setLowStockCategoryFilter] = useState('ALL'); // 'ALL' | 'CRITICAL' | 'LOW' | specific category name
  const [lowStockSearch, setLowStockSearch] = useState('');
  const [addedReorderIds, setAddedReorderIds] = useState(() => {
    try {
      const list = kiranaInventoryService.getReorderList();
      return new Set(list.map((r) => r.productId));
    } catch {
      return new Set();
    }
  });

  // Supplier Management State (Centralized Kirana Supplier Service)
  const [supplierSummary, setSupplierSummary] = useState(() => kiranaSupplierService.getSupplierSummary());
  const [dashboardSuppliers, setDashboardSuppliers] = useState(() => kiranaSupplierService.getSuppliersWithFinancials());

  // Category Icon helper
  const getCategoryIcon = (catName) => {
    const match = DEFAULT_KIRANA_CATEGORIES.find((c) => c.name.toLowerCase() === (catName || '').toLowerCase());
    return match?.icon || '📦';
  };

  // Sync low stock alerts and suppliers across tabs and events
  useEffect(() => {
    const refreshAlerts = () => {
      const alerts = kiranaInventoryService.getLowStockAlerts();
      const summary = kiranaInventoryService.getLowStockSummary();
      setLowStockAlerts(alerts);
      setLowStockSummary(summary);
      try {
        const reorderList = kiranaInventoryService.getReorderList();
        setAddedReorderIds(new Set(reorderList.map((r) => r.productId)));
      } catch {}
    };

    const refreshSuppliers = () => {
      setSupplierSummary(kiranaSupplierService.getSupplierSummary());
      setDashboardSuppliers(kiranaSupplierService.getSuppliersWithFinancials());
    };

    refreshAlerts();
    refreshSuppliers();

    window.addEventListener('storage', refreshAlerts);
    window.addEventListener('storage', refreshSuppliers);
    window.addEventListener('kirana_inventory_changed', refreshAlerts);
    window.addEventListener('kirana_stock_out_added', refreshAlerts);
    window.addEventListener('kirana_stock_updated', refreshAlerts);
    window.addEventListener('kirana_reorder_changed', refreshAlerts);
    window.addEventListener('kirana_suppliers_changed', refreshSuppliers);
    window.addEventListener('kirana_purchases_changed', refreshSuppliers);
    window.addEventListener('kirana_supplier_payments_changed', refreshSuppliers);

    return () => {
      window.removeEventListener('storage', refreshAlerts);
      window.removeEventListener('storage', refreshSuppliers);
      window.removeEventListener('kirana_inventory_changed', refreshAlerts);
      window.removeEventListener('kirana_stock_out_added', refreshAlerts);
      window.removeEventListener('kirana_stock_updated', refreshAlerts);
      window.removeEventListener('kirana_reorder_changed', refreshAlerts);
      window.removeEventListener('kirana_suppliers_changed', refreshSuppliers);
      window.removeEventListener('kirana_purchases_changed', refreshSuppliers);
      window.removeEventListener('kirana_supplier_payments_changed', refreshSuppliers);
    };
  }, []);

  // Quick 1-Click Add to Reorder Cart helper
  const handleQuickAddReorder = (item) => {
    const qty = item.suggestedReorderQty || Math.max(10, (item.minStock || 10) * 2);
    kiranaInventoryService.addToReorderList({
      productId: item.id,
      quantity: qty,
      purchasePrice: item.purchasePrice || 0,
      preferredSupplier: item.preferredSupplier || 'Local Mandi / FMCG Distributor'
    });
    setAddedReorderIds((prev) => new Set(prev).add(item.id));
    showToast(`Added "${item.name}" (+${qty} ${item.unit || 'units'}) to Reorder Cart!`);

    window.dispatchEvent(new Event('kirana_reorder_changed'));
    window.dispatchEvent(new Event('kirana_inventory_changed'));
    window.dispatchEvent(new Event('storage'));

    setLowStockAlerts(kiranaInventoryService.getLowStockAlerts());
    setLowStockSummary(kiranaInventoryService.getLowStockSummary());
  };

  // Depleted Items (Out of Stock + Low Stock)
  const criticalAndLowAlerts = useMemo(() => {
    return lowStockAlerts.filter(
      (a) => a.alertStatus === 'OUT_OF_STOCK' || a.alertStatus === 'LOW_STOCK'
    );
  }, [lowStockAlerts]);

  // Unique categories of depleted items with counts
  const depletedCategories = useMemo(() => {
    const map = {};
    criticalAndLowAlerts.forEach((item) => {
      const cat = item.category || 'Other';
      map[cat] = (map[cat] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({
      name,
      count,
      icon: getCategoryIcon(name)
    }));
  }, [criticalAndLowAlerts]);

  // Filtered alert items for dashboard display
  const displayedAlertItems = useMemo(() => {
    return criticalAndLowAlerts.filter((item) => {
      // Filter by Severity or Category
      if (lowStockCategoryFilter === 'CRITICAL' && item.alertStatus !== 'OUT_OF_STOCK') return false;
      if (lowStockCategoryFilter === 'LOW' && item.alertStatus !== 'LOW_STOCK') return false;
      if (
        lowStockCategoryFilter !== 'ALL' &&
        lowStockCategoryFilter !== 'CRITICAL' &&
        lowStockCategoryFilter !== 'LOW' &&
        item.category !== lowStockCategoryFilter
      ) {
        return false;
      }

      // Filter by Search Query
      if (lowStockSearch.trim()) {
        const q = lowStockSearch.toLowerCase().trim();
        const matchesName = (item.name || '').toLowerCase().includes(q);
        const matchesBrand = (item.brand || '').toLowerCase().includes(q);
        const matchesSku = (item.sku || '').toLowerCase().includes(q);
        const matchesBarcode = (item.barcode || '').toLowerCase().includes(q);
        const matchesCategory = (item.category || '').toLowerCase().includes(q);
        if (!matchesName && !matchesBrand && !matchesSku && !matchesBarcode && !matchesCategory) {
          return false;
        }
      }

      return true;
    });
  }, [criticalAndLowAlerts, lowStockCategoryFilter, lowStockSearch]);

  // Show Toast helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Fetch incoming Kirana orders from mobile app
  const fetchIncomingOrders = async () => {
    try {
      setLoadingOrders(true);
      const bizId = user?.business?.id;
      const orders = await kiranaOrderService.getOrders(bizId);
      if (Array.isArray(orders)) {
        setIncomingOrders(orders);
      }
    } catch (err) {
      console.warn('Failed to fetch incoming kirana orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchIncomingOrders();
    const interval = setInterval(() => {
      fetchIncomingOrders();
    }, 4500);
    return () => clearInterval(interval);
  }, [user?.business?.id]);

  const handleCreateBill = async (order) => {
    try {
      setCreatingBillId(order.id);
      const res = await kiranaOrderService.createBill(order.id, user?.business?.id);
      const billNo = res.billNumber || `INV-KIR-2001`;
      showToast(`✅ Bill #${billNo} created! Customer ${order.customerName} notified.`);
      await fetchIncomingOrders();
      setSelectedOrderReceipt(res.order || { ...order, billNumber: billNo, status: 'BILLED' });
    } catch (err) {
      console.error('Failed to create kirana bill:', err);
      showToast('❌ Failed to create bill. Please try again.');
    } finally {
      setCreatingBillId(null);
    }
  };

  const pendingOrders = useMemo(() => {
    return incomingOrders.filter((o) => (o.status || '').toUpperCase() === 'PENDING');
  }, [incomingOrders]);

  // Keyboard shortcut F2 -> New Bill (Fast POS Terminal)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        navigate('/pos/terminal');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  useEffect(() => {
    let alive = true;
    getStoreSnapshot()
      .then((data) => {
        if (!alive) return;
        setSnap(data);
        if (data?.items && Array.isArray(data.items)) {
          kiranaInventoryService.syncBackendItems(data.items);
        }
      })
      .catch((err) => alive && setError(err?.message || 'Failed to load store data'));
    return () => {
      alive = false;
    };
  }, []);

  // Compute Today's Total Expenses
  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [expenses]);

  // Active / Inactive categories counts
  const activeCategoriesCount = useMemo(() => categories.filter(c => c.status === 'ACTIVE').length, [categories]);
  const inactiveCategoriesCount = useMemo(() => categories.filter(c => c.status === 'INACTIVE').length, [categories]);

  // ── Handle Add Category (1- Category Name, 2- Category Code, 3- Status) ──
  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      alert('Please enter Category Name.');
      return;
    }

    const code = categoryForm.code.trim() || `CAT-${categoryForm.name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '')}`;
    const newCat = {
      id: `cat-${Date.now()}`,
      name: categoryForm.name.trim(),
      code: code.toUpperCase(),
      status: categoryForm.status || 'ACTIVE',
      exampleProducts: categoryForm.exampleProducts.trim() || 'Assorted products',
      icon: '📦'
    };

    const updated = [newCat, ...categories];
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}

    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));

    showToast(`Category "${newCat.name}" (${newCat.code}) added with status ${newCat.status === 'ACTIVE' ? 'Active' : 'Inactive'}!`);
    setCategoryForm({ name: '', code: '', status: 'ACTIVE', exampleProducts: '' });
    setIsAddCategoryOpen(false);
  };

  // Toggle Category Status (Active <-> Inactive)
  const handleToggleCategoryStatus = (id) => {
    const updated = categories.map((c) => {
      if (c.id !== id) return c;
      const next = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      showToast(`Category "${c.name}" status updated to ${next === 'ACTIVE' ? 'Active' : 'Inactive'}.`);
      return { ...c, status: next };
    });
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Delete Category
  const handleDeleteCategory = (id) => {
    const target = categories.find((c) => c.id === id);
    if (!window.confirm(`Are you sure you want to delete category "${target?.name}"?`)) return;
    const updated = categories.filter((c) => c.id !== id);
    setCategories(updated);
    try {
      localStorage.setItem('kirana_categories', JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('kirana_categories_changed'));
    window.dispatchEvent(new Event('storage'));
    showToast(`Category "${target?.name}" deleted.`);
  };

  // Auto-generate Category Code helper
  const handleGenerateCategoryCode = () => {
    if (!categoryForm.name.trim()) {
      setCategoryForm(prev => ({ ...prev, code: `CAT-${Math.floor(100 + Math.random() * 900)}` }));
      return;
    }
    const slug = categoryForm.name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
    setCategoryForm(prev => ({ ...prev, code: `CAT-${slug}` }));
  };

  // Handle Add Expense
  const handleSaveExpense = (e) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) {
      alert('Please enter an expense title and amount.');
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const newExp = {
      id: `exp-${Date.now()}`,
      title: expenseForm.title.trim(),
      category: expenseForm.category,
      amount: Number(expenseForm.amount),
      mode: expenseForm.mode,
      notes: expenseForm.notes.trim(),
      time: timeStr
    };

    const updated = [newExp, ...expenses];
    setExpenses(updated);
    try {
      localStorage.setItem('kirana_daily_expenses', JSON.stringify(updated));
    } catch {}

    showToast(`Recorded expense of ₹${newExp.amount.toLocaleString('en-IN')} for "${newExp.title}"!`);
    setExpenseForm({ title: '', category: 'Utilities', amount: '', mode: 'Cash', notes: '' });
    setIsAddExpenseOpen(false);
  };

  // Delete Expense
  const handleDeleteExpense = (id) => {
    const updated = expenses.filter(e => e.id !== id);
    setExpenses(updated);
    try {
      localStorage.setItem('kirana_daily_expenses', JSON.stringify(updated));
    } catch {}
    showToast('Expense item removed.');
  };

  // Handle Quick Add Product
  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price) {
      alert('Please enter product name and selling price.');
      return;
    }

    const code = productForm.code.trim() || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const newProd = {
      id: `prod-${Date.now()}`,
      name: productForm.name.trim(),
      code,
      category: productForm.category,
      price: Number(productForm.price),
      mrp: Number(productForm.mrp || productForm.price),
      stock: Number(productForm.stock || 20),
      unit: productForm.unit
    };

    const updated = [newProd, ...customProducts];
    setCustomProducts(updated);
    try {
      localStorage.setItem('kirana_custom_products', JSON.stringify(updated));
    } catch {}

    showToast(`Product "${newProd.name}" added to inventory with barcode ${newProd.code}!`);
    setProductForm({ name: '', code: '', category: 'Grocery & Staples', price: '', mrp: '', stock: '', unit: 'PKT' });
    setIsAddProductOpen(false);
  };

  // Auto-generate barcode helper
  const generateBarcode = () => {
    const randomCode = `890${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    setProductForm(prev => ({ ...prev, code: randomCode }));
  };

  // Zero mock/dummy data fallback
  const DEFAULT_FMCG_ITEMS = [];
  const DEFAULT_KHATA_LIST = [];

  // ── Core Kirana Operational Metrics ──
  const stats = {
    todaySales: Number(snap?.todayTotal || 0),
    todayExpenses: totalExpenses,
    cashReceived: Number(snap?.cash || 0),
    upiAmount: Number(snap?.upi || 0),
    customerUdhaar: Number(snap?.creditDue || 0),
    lowStockCount: lowStockSummary.productsNeedingReorder || criticalAndLowAlerts.length,
    outOfStockCount: lowStockSummary.totalOutOfStock || 0,
    lowStockOnlyCount: lowStockSummary.totalLowStock || 0,
    reorderCost: lowStockSummary.totalEstimatedReorderCost || 0,
    billCount: Number(snap?.billCount || 0),
    totalProducts: Number(snap?.itemCount ?? kiranaInventoryService.getProducts().length) + customProducts.length,
    khataCustomersCount: Number(snap?.creditCustomerCount || 0),
    inventoryValue: Number(snap?.inventoryValue || 0),
    loyaltyPointsIssued: Number(snap?.pointsIssued || 0),
    loyaltyMembers: Number(snap?.walletCount || 0),
    categoriesCount: categories.length,
    activeCategoriesCount,
    suppliers: supplierSummary.totalSuppliers,
    activeSuppliers: supplierSummary.activeSuppliers,
    supplierDue: supplierSummary.totalOutstandingBalance,
    supplierPurchases: supplierSummary.totalPurchaseValue,
    openPos: Number(snap?.openPoCount || 0),
    grns: Number(snap?.grnCount || 0)
  };

  const cashPct = stats.todaySales > 0 ? Math.round((stats.cashReceived / stats.todaySales) * 100) : 0;
  const digitalPct = stats.todaySales > 0 ? Math.round(((stats.upiAmount + (snap?.card || 0)) / stats.todaySales) * 100) : 0;

  // Catalogue items for quick billing
  const quickItems = [
    ...customProducts,
    ...((snap?.items && snap.items.length > 0)
      ? snap.items.slice(0, 8).map((it) => {
          const variant = it.variants?.[0];
          const stock = (variant?.balances || []).reduce((sum, bal) => sum + Number(bal.onHand || 0), 20);
          return {
            id: it.id,
            code: variant?.barcode || variant?.sku || it.sku || it.barcode || ('SKU-' + String(it.id).slice(0, 8)),
            name: it.name,
            category: it.category?.name || 'Grocery & Staples',
            price: Number(variant?.prices?.[0]?.price ?? it.mrp ?? 0),
            mrp: Number(it.mrp || 0),
            stock,
            unit: it.baseUnit?.code || 'PCS'
          };
        })
      : (kiranaInventoryService.getProducts() || []).slice(0, 8).map((p) => ({
          id: p.id,
          code: p.barcode || p.sku || '-',
          name: p.name,
          category: p.category || 'Grocery & Staples',
          price: Number(p.sellingPrice || p.price || p.mrp || 0),
          mrp: Number(p.mrp || 0),
          stock: Number(p.stock || 0),
          unit: p.unitType || p.unit || 'PCS'
        })))
  ];

  // Credit (khata) invoices with an outstanding balance
  const khataList = (snap?.creditDocs && snap.creditDocs.length > 0)
    ? snap.creditDocs.slice(0, 4)
    : [];

  // Filtered categories for directory
  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const matchStatus =
        categoryFilter === 'ALL'
          ? true
          : categoryFilter === 'ACTIVE'
          ? cat.status === 'ACTIVE'
          : cat.status === 'INACTIVE';
      const q = categorySearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        cat.code.toLowerCase().includes(q) ||
        (cat.exampleProducts && cat.exampleProducts.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });
  }, [categories, categoryFilter, categorySearch]);

  // ── 6 Main Sections of Kirana Business Panel ──
  const KIRANA_SECTIONS = [
    {
      number: '1',
      id: 'kirana-dashboard',
      title: '1. Dashboard',
      subtitle: 'Kirana Command Center & Daily Counter Pulse',
      icon: LayoutDashboard,
      color: 'blue',
      badge: 'Live Operations',
      description:
        'Live summary of today’s grocery sales, daily store expenses, cash collections, customer udhaar credit ledger, and low-stock inventory alerts with 1-click quick actions.',
      primaryAction: {
        label: 'New Bill (F2)',
        path: '/pos/terminal',
        icon: ScanLine,
        primary: true
      },
      dashboardMetrics: [
        { label: "Today's Total Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald', subtext: `${stats.billCount} Bills Settled` },
        { label: "Today's Total Expenses", value: `₹${stats.todayExpenses.toLocaleString('en-IN')}`, highlight: 'rose', subtext: `${expenses.length} Records` },
        { label: "Cash Received", value: `₹${stats.cashReceived.toLocaleString('en-IN')}`, highlight: 'blue', subtext: `${cashPct}% of Gross Sales` },
        { label: "Total Customer Udhaar", value: `₹${stats.customerUdhaar.toLocaleString('en-IN')}`, highlight: 'amber', subtext: `${stats.khataCustomersCount} Active Khatas` },
        { label: "Low Stock Items", value: `${stats.lowStockCount} Items`, highlight: 'rose', subtext: 'Restock Required' }
      ],
      quickActionsList: [
        { label: 'New Bill', shortcut: 'F2', icon: ScanLine, action: () => navigate('/pos/terminal'), bg: 'bg-blue-600 hover:bg-blue-700 text-white' },
        { label: 'Add Product', icon: PlusCircle, action: () => setIsAddProductOpen(true), bg: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { label: 'Add Expense', icon: MinusCircle, action: () => setIsAddExpenseOpen(true), bg: 'bg-rose-600 hover:bg-rose-700 text-white' }
      ],
      subsections: [
        { label: 'Kirana Store Overview', path: '/kirana/dashboard', icon: LayoutDashboard },
        { label: 'Fast Barcode Terminal (F2)', path: '/pos/terminal', icon: ScanLine },
        { label: 'Low Stock Restock Monitor', path: '/kirana/low-stock', icon: AlertTriangle },
        { label: 'Daily Expense Ledger', path: '/settings/audit', icon: FileText }
      ],
      kpis: [
        { label: "Today's Total Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald' },
        { label: "Today's Total Expenses", value: `₹${stats.todayExpenses.toLocaleString('en-IN')}`, highlight: 'rose' },
        { label: 'Cash Received', value: `₹${stats.cashReceived.toLocaleString('en-IN')}`, highlight: 'blue' },
        { label: 'Total Customer Udhaar', value: `₹${stats.customerUdhaar.toLocaleString('en-IN')}`, highlight: 'amber' },
        { label: 'Low Stock Items', value: `${stats.lowStockCount} Items`, highlight: 'rose' }
      ]
    },
    {
      number: '2',
      id: 'kirana-billing',
      title: '2. Billing',
      subtitle: 'High-Speed Barcode POS, Express Counter & GST Invoices',
      icon: CreditCard,
      color: 'emerald',
      badge: 'F2 Barcode POS',
      description:
        'Rapid 3-second barcode scanning billing, weigh scale integration, cash drawer change calculator, multi-payment split, and thermal receipt printing.',
      primaryAction: {
        label: 'Launch POS Terminal (F2)',
        path: '/pos/terminal',
        icon: CreditCard,
        primary: true
      },
      subsections: [
        { label: 'Fast Barcode POS Terminal (F2)', path: '/pos/terminal', icon: CreditCard },
        { label: 'Express Counter Billing', path: '/pos/counter', icon: Receipt },
        { label: 'GST Invoices & Bill History', path: '/billing/invoices', icon: FileText }
      ],
      kpis: [
        { label: 'Bills Today', value: stats.billCount },
        { label: 'Average Bill Value', value: `₹${Math.round(stats.todaySales / (stats.billCount || 1))}` },
        { label: 'Cash Share', value: `${cashPct}%`, highlight: 'emerald' },
        { label: 'UPI / Card Share', value: `${digitalPct}%`, highlight: 'blue' }
      ]
    },
    {
      number: '3',
      id: 'kirana-products',
      title: '3. Product & Stocks',
      subtitle: 'Category Classification & FMCG Departments',
      icon: Boxes,
      color: 'amber',
      badge: `${activeCategoriesCount} Active Categories`,
      description:
        'Departmental grocery classifications: category codes, active and inactive shelf statuses, and staple groupings.',
      primaryAction: {
        label: '+ Add Category',
        action: () => setIsAddCategoryOpen(true),
        path: '/kirana/categories',
        icon: PlusCircle,
        primary: true
      },
      // 6 Subsections: 1. Category | 2. Add Item | 3. All Products | 4. Stock Out | 5. Available Stock | 6. Low Stock Alerts
      subsections: [
        { label: 'Category', path: '/kirana/categories', icon: Layers, isCategorySubsection: true },
        { label: 'Add Item', path: '/kirana/items/new', icon: PackagePlus, isAddItemSubsection: true },
        { label: 'All Products', path: '/kirana/products', icon: Boxes, isAllProductsSubsection: true },
        { label: 'Stock Out', path: '/kirana/stock-out', icon: PackageMinus, isStockOutSubsection: true },
        { label: 'Available Stock', path: '/kirana/available-stock', icon: PackageCheck, isAvailableStockSubsection: true },
        { label: 'Low Stock Alerts', path: '/kirana/low-stock', icon: AlertTriangle, isLowStockSubsection: true }
      ],
      kpis: [
        { label: 'Total Categories', value: `${categories.length} Categories` },
        { label: 'Active Categories', value: `${activeCategoriesCount} Active`, highlight: 'emerald' },
        { label: 'Inactive Categories', value: `${inactiveCategoriesCount} Inactive`, highlight: 'rose' },
        { label: 'Total Products', value: `${stats.totalProducts} Items` }
      ]
    },
    {
      number: '4',
      id: 'kirana-suppliers',
      title: '4. Suppliers',
      subtitle: 'FMCG Distributors, Mandi Wholesalers, POs & Supplier Ledgers',
      icon: Truck,
      color: 'indigo',
      badge: `${stats.suppliers} Registered Vendors`,
      description:
        'Manage local grain traders, HUL/ITC distributors, Metro wholesale accounts, purchase orders, invoices, and supplier payment ledgers.',
      primaryAction: {
        label: 'All Suppliers',
        path: '/kirana/suppliers',
        icon: Truck,
        primary: true
      },
      // Subsections: 1. All Suppliers, 2. Add New Supplier, 3. Purchase Records
      subsections: [
        { label: 'All Suppliers', path: '/kirana/suppliers', icon: Truck, isAllSuppliersSubsection: true },
        { label: 'Add New Supplier', path: '/kirana/suppliers/new', icon: PlusCircle, isAddSupplierSubsection: true },
        { label: 'Purchase Records', path: '/kirana/purchases', icon: FileSpreadsheet, isPurchaseRecordsSubsection: true }
      ],
      kpis: [
        { label: 'Total Suppliers', value: `${stats.suppliers} Vendors` },
        { label: 'Active Suppliers', value: `${stats.activeSuppliers} Active`, highlight: 'emerald' },
        { label: 'Total Purchases', value: `₹${(stats.supplierPurchases || 0).toLocaleString('en-IN')}`, highlight: 'blue' },
        { label: 'Outstanding Due', value: `₹${(stats.supplierDue || 0).toLocaleString('en-IN')}`, highlight: 'rose' }
      ]
    },
    {
      number: '5',
      id: 'kirana-loyalty',
      title: '5. Loyalty',
      subtitle: 'Customer Khata (Udhar Book), Loyalty Points & WhatsApp Offers',
      icon: Award,
      color: 'purple',
      badge: `${stats.khataCustomersCount} Khata Accounts`,
      description:
        'Maintain local customer Khata book (credit/udhar ledger), send 1-click WhatsApp payment reminders with UPI QR codes, reward points on every ₹100 spent, and broadcast festive specials.',
      primaryAction: {
        label: 'Customer Khata Book',
        path: '/customers',
        icon: Users,
        primary: true
      },
      subsections: [
        { label: 'Customer Khata & Directory', path: '/customers', icon: Users },
        { label: 'Loyalty Tiers & Points', path: '/customers/loyalty', icon: Award },
        { label: 'Discount Coupons & Offers', path: '/loyalty/coupons', icon: Ticket },
        { label: 'Rewards Catalogue', path: '/loyalty/rewards', icon: Award },
        { label: 'Festive WhatsApp Campaigns', path: '/marketing/campaigns', icon: Send }
      ],
      kpis: [
        { label: 'Total Khata Due', value: `₹${stats.customerUdhaar.toLocaleString('en-IN')}`, highlight: 'amber' },
        { label: 'Khata Accounts', value: `${stats.khataCustomersCount} Shoppers` },
        { label: 'Loyalty Members', value: `${stats.loyaltyMembers} Families`, highlight: 'emerald' },
        { label: 'Points Rewarded', value: `${stats.loyaltyPointsIssued} pts` }
      ]
    },
    {
      number: '6',
      id: 'kirana-settings',
      title: '6. Settings & Audit',
      subtitle: 'Shop Details, Day-End Reports & Staff Controls',
      icon: Sliders,
      color: 'slate',
      badge: 'Store Controls',
      description:
        'Manage Kirana shop profile, UPI payment QR codes, cashier access permissions, and daily ledger reports.',
      primaryAction: {
        label: 'Shop Settings',
        path: '/settings/general',
        icon: Sliders,
        primary: true
      },
      subsections: [
        { label: 'Shop Profile & Address', path: '/settings/general', icon: Store },
        { label: 'Staff Roles & Permissions', path: '/settings/staff', icon: Users },
        { label: 'Day-End Audit & Cash Ledger', path: '/settings/audit', icon: FileText }
      ],
      kpis: [
        { label: 'Store Status', value: 'Active', highlight: 'emerald' },
        { label: 'Current Branch', value: branchName },
        { label: 'Day Audit', value: 'Enabled', highlight: 'blue' },
        { label: 'Security', value: 'Protected', highlight: 'emerald' }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Could not load live store data: {error}
        </div>
      )}

      {/* ── Top Executive Banner ── */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-blue-900/40">
        <div className="absolute right-0 top-0 bottom-0 w-96 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-400 via-transparent to-transparent" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                <ShoppingBag className="w-3.5 h-3.5" />
                KIRANA & SUPERMARKET OWNER PANEL
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Counter Open
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <Layers className="w-3.5 h-3.5" />
                {activeCategoriesCount} Active Categories
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-slate-300 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Indian Kirana counter management: instant barcode checkout, grocery category setup, store expenses, cash balance, customer Udhaar Khata, and stock alerts.
            </p>
          </div>

          {/* Quick Actions Launcher on Header */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quick Action 1: New Bill (F2) */}
            <button
              type="button"
              onClick={() => navigate('/pos/terminal')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
            >
              <ScanLine className="w-4 h-4 stroke-[2.5]" />
              <span>New Bill (F2)</span>
            </button>

            {/* Quick Action 2: Add Category */}
            <button
              type="button"
              onClick={() => setIsAddCategoryOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm shadow-md shadow-amber-500/20 transition-all hover:scale-105 active:scale-95"
            >
              <Layers className="w-4 h-4 stroke-[2.5]" />
              <span>+ Add Category</span>
            </button>

            {/* Quick Action 3: Add Product */}
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all hover:scale-105 active:scale-95"
            >
              <PlusCircle className="w-4 h-4 stroke-[2.5]" />
              <span>+ Add Product</span>
            </button>

            {/* Quick Action 4: Add Expense */}
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm shadow-md shadow-rose-600/20 transition-all hover:scale-105 active:scale-95"
            >
              <MinusCircle className="w-4 h-4 stroke-[2.5]" />
              <span>- Add Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 5 Requested Operational Metrics Matrix ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Metric 1: Today's Total Sales */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Today's Total Sales</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            ₹{stats.todaySales.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{stats.billCount} Bills Settled</span>
            <span className="font-semibold text-emerald-700">Gross</span>
          </div>
        </div>

        {/* Metric 2: Today's Total Expenses */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Today's Total Expenses</span>
            <MinusCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">
            ₹{stats.todayExpenses.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{expenses.length} Expense Items</span>
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline"
            >
              + Add
            </button>
          </div>
        </div>

        {/* Metric 3: Cash Received */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Cash Received</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            ₹{stats.cashReceived.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span className="text-blue-700 font-semibold">{cashPct}% of Gross</span>
            <span className="text-slate-400">In Drawer</span>
          </div>
        </div>

        {/* Metric 4: Total Customer Udhaar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Total Customer Udhaar</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">
            ₹{stats.customerUdhaar.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{stats.khataCustomersCount} Active Khatas</span>
            <Link to="/customers" className="text-[11px] font-bold text-amber-700 hover:underline">
              Ledger
            </Link>
          </div>
        </div>

        {/* Metric 5: Low Stock Items */}
        <div className="bg-white rounded-2xl p-4 border border-rose-200/90 shadow-xs hover:border-rose-400 transition-all bg-gradient-to-br from-rose-50/20 to-white">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Low Stock Items</span>
            <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 flex items-baseline gap-1.5">
            <span>{stats.lowStockCount} Items</span>
            {stats.outOfStockCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                {stats.outOfStockCount} OOS
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span className="text-rose-600 font-medium">Restock Required</span>
            <Link to="/kirana/low-stock" className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-0.5">
              <span>View</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Metric 6: Categories Count */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Categories</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">
            {activeCategoriesCount} Active
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{categories.length} Total Groups</span>
            <button
              type="button"
              onClick={() => setIsAddCategoryOpen(true)}
              className="text-[11px] font-bold text-amber-600 hover:underline"
            >
              + Add
            </button>
          </div>
        </div>
      </div>

      {/* ── DEDICATED LOW STOCK ALERTS SECTION (Live FMCG Stockout & Replenishment Monitor) ── */}
      <section
        id="kirana-low-stock-alert-section"
        aria-label="Low Stock Alerts Section"
        className="rounded-2xl border-2 border-rose-300 bg-gradient-to-br from-rose-50/80 via-amber-50/40 to-white p-5 md:p-6 shadow-sm relative overflow-hidden"
      >
        {/* Decorative Alert Accent */}
        <div className="absolute -right-10 -top-10 w-44 h-44 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* 1. Header with Visual Alert Badges & Quick Action Link */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-rose-200/80 relative z-10">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide bg-rose-600 text-white shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                </span>
                CRITICAL INVENTORY ALERT
              </span>

              {stats.outOfStockCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                  <PackageX className="w-3.5 h-3.5 text-rose-600" />
                  {stats.outOfStockCount} Out of Stock
                </span>
              )}

              {stats.lowStockOnlyCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  {stats.lowStockOnlyCount} Low Stock
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                Est. Reorder Cost: <strong className="text-slate-900 font-bold ml-1">₹{stats.reorderCost.toLocaleString('en-IN')}</strong>
              </span>
            </div>

            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-rose-600 stroke-[2.5]" />
              <span>Low Stock Alerts</span>
              <span className="text-xs font-normal text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-md border border-rose-200/60 font-sans">
                {criticalAndLowAlerts.length} Products Need Restock
              </span>
            </h2>
            <p className="text-xs md:text-sm text-slate-600 mt-1 max-w-3xl">
              Real-time monitoring of shelf inventory below minimum safety thresholds. Products listed here require distributor purchase orders to prevent counter stockouts.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <Link
              to="/kirana/low-stock"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-md shadow-rose-600/25 transition-all hover:scale-105 active:scale-95"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Full Low Stock Manager & Reorder List</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/kirana/available-stock"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 transition-colors shadow-2xs"
            >
              <PackageCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Available Stock</span>
            </Link>
          </div>
        </div>

        {/* 2. Category Breakdown & Interactive Filter Tabs */}
        <div className="py-3.5 border-b border-rose-200/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase text-slate-500 tracking-wider mr-1">
              Filter by Category:
            </span>

            {/* All Depleted Items */}
            <button
              type="button"
              onClick={() => setLowStockCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                lowStockCategoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>All Depleted</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                lowStockCategoryFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                {criticalAndLowAlerts.length}
              </span>
            </button>

            {/* Filter: Out of Stock Only */}
            <button
              type="button"
              onClick={() => setLowStockCategoryFilter('CRITICAL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                lowStockCategoryFilter === 'CRITICAL'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white text-rose-700 border border-rose-200 hover:bg-rose-50'
              }`}
            >
              <PackageX className="w-3.5 h-3.5 text-rose-600" />
              <span>Out of Stock</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                lowStockCategoryFilter === 'CRITICAL' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
              }`}>
                {stats.outOfStockCount}
              </span>
            </button>

            {/* Filter: Low Stock Only */}
            <button
              type="button"
              onClick={() => setLowStockCategoryFilter('LOW')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                lowStockCategoryFilter === 'LOW'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Low Stock</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                lowStockCategoryFilter === 'LOW' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
              }`}>
                {stats.lowStockOnlyCount}
              </span>
            </button>

            {/* Specific Categories with Low Stock Items */}
            {depletedCategories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setLowStockCategoryFilter(cat.name)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  lowStockCategoryFilter === cat.name
                    ? 'bg-rose-700 text-white shadow-xs'
                    : 'bg-white text-slate-800 border border-rose-200/90 hover:bg-rose-50/80 hover:border-rose-300'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  lowStockCategoryFilter === cat.name ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
                }`}>
                  {cat.count}
                </span>
              </button>
            ))}
          </div>

          {/* Quick Search in Alert Section */}
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={lowStockSearch}
              onChange={(e) => setLowStockSearch(e.target.value)}
              placeholder="Search low stock item..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white border border-rose-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 transition-all"
            />
            {lowStockSearch && (
              <button
                type="button"
                onClick={() => setLowStockSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3. Product Cards Grid (All Items in Low Stock / Out of Stock) */}
        <div className="pt-4">
          {displayedAlertItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayedAlertItems.map((item) => {
                const isOutOfStock = item.alertStatus === 'OUT_OF_STOCK' || Number(item.availableStock) <= 0;
                const isInCart = addedReorderIds.has(item.id) || item.isMarkedInReorder;
                const catIcon = getCategoryIcon(item.category);
                const percentOfMin = item.minStock > 0 ? Math.min(100, Math.round((item.availableStock / item.minStock) * 100)) : 0;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between transition-all bg-white relative overflow-hidden group hover:shadow-lg ${
                      isOutOfStock
                        ? 'border-rose-300 ring-2 ring-rose-500/10 hover:border-rose-400'
                        : 'border-amber-300 ring-2 ring-amber-500/10 hover:border-amber-400'
                    }`}
                  >
                    {/* Top Status & Category Badges */}
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-2.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-[65%]">
                          <span>{catIcon}</span>
                          <span className="truncate">{item.category}</span>
                        </span>

                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                            OUT OF STOCK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                            LOW STOCK
                          </span>
                        )}
                      </div>

                      {/* Product Image & Title */}
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden text-xl shadow-2xs">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.parentElement.innerText = catIcon;
                              }}
                            />
                          ) : (
                            <span>{catIcon}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors line-clamp-2 leading-snug">
                            {item.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500 flex-wrap">
                            {item.brand && <span className="font-semibold text-slate-700">{item.brand}</span>}
                            <span>•</span>
                            <span className="font-mono">{item.sku || item.code || '-'}</span>
                          </div>
                          {item.packSize && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Pack: {item.packSize}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Stock Level Progress Gauge */}
                      <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 mb-3">
                        <div className="flex items-center justify-between text-[11px] mb-1 font-semibold">
                          <span className="text-slate-500">Available Shelf Stock:</span>
                          <span className={`font-black ${isOutOfStock ? 'text-rose-600' : 'text-amber-600'}`}>
                            {item.availableStock} {item.unit || 'pcs'}
                          </span>
                        </div>

                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOutOfStock ? 'bg-rose-600 w-0' : 'bg-amber-500'
                            }`}
                            style={{ width: `${percentOfMin}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                          <span>Min Safety: {item.minStock} {item.unit || 'pcs'}</span>
                          <span>{percentOfMin}% of safety limit</span>
                        </div>
                      </div>

                      {/* Suggested Reorder Details */}
                      <div className="text-[11px] bg-rose-50/50 rounded-xl p-2.5 border border-rose-100/80 mb-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 font-medium">Suggested Reorder:</span>
                          <span className="font-bold text-slate-900">
                            +{item.suggestedReorderQty || 10} {item.unit || 'pcs'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 font-medium">Estimated Purchase:</span>
                          <span className="font-bold text-emerald-700">
                            ₹{(item.estimatedReorderCost || (item.suggestedReorderQty * item.purchasePrice) || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        {item.preferredSupplier && (
                          <div className="flex items-center justify-between pt-1 border-t border-rose-100 text-[10px]">
                            <span className="text-slate-500">Supplier:</span>
                            <span className="font-semibold text-slate-700 truncate max-w-[130px]">
                              {item.preferredSupplier}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Reorder Action Buttons */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickAddReorder(item)}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-95 ${
                          isInCart
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                            : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
                        }`}
                      >
                        {isInCart ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>In Cart</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>+ Reorder</span>
                          </>
                        )}
                      </button>

                      <Link
                        to="/kirana/low-stock"
                        title="View Full Item Details & Reorder History"
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : criticalAndLowAlerts.length > 0 ? (
            /* No search or category match fallback */
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-600">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="font-bold text-slate-800">No depleted items found for "{lowStockCategoryFilter !== 'ALL' ? lowStockCategoryFilter : lowStockSearch}"</p>
              <p className="text-xs text-slate-500 mt-1">There are {criticalAndLowAlerts.length} total depleted items in other categories.</p>
              <button
                type="button"
                onClick={() => {
                  setLowStockCategoryFilter('ALL');
                  setLowStockSearch('');
                }}
                className="mt-3 px-3.5 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            /* 100% Healthy Stock State */
            <div className="bg-emerald-50 rounded-2xl p-6 text-center border border-emerald-200 flex flex-col items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-2" />
              <h3 className="text-base font-bold text-emerald-950">All Kirana Products Well-Stocked</h3>
              <p className="text-xs text-emerald-700 mt-1 max-w-md">
                Every catalogued FMCG product is currently above minimum safety threshold limits. No immediate restock order required.
              </p>
              <Link
                to="/kirana/available-stock"
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-xs"
              >
                <span>Audit Available Stock</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── 6 Main Sections of Kirana Panel (Section 3 Product & Stocks has ONLY the "Category" subsection) ── */}
      <div>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-blue-600" />
            6 Core Kirana Store Hubs
          </h2>
          <p className="text-sm text-slate-500">
            Dedicated functional sections configured for Indian Kirana stores, FMCG supermarkets, and retail counters.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {KIRANA_SECTIONS.map((sec) => {
            const Icon = sec.icon;

            const colorMap = {
              blue: {
                badge: 'bg-blue-50 text-blue-700 border-blue-200',
                iconBg: 'bg-blue-100 text-blue-700',
                border: 'hover:border-blue-300',
                btn: 'bg-blue-600 hover:bg-blue-700 text-white'
              },
              emerald: {
                badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                iconBg: 'bg-emerald-100 text-emerald-700',
                border: 'hover:border-emerald-300',
                btn: 'bg-emerald-600 hover:bg-emerald-700 text-white'
              },
              amber: {
                badge: 'bg-amber-50 text-amber-700 border-amber-200',
                iconBg: 'bg-amber-100 text-amber-700',
                border: 'hover:border-amber-300',
                btn: 'bg-amber-600 hover:bg-amber-700 text-white'
              },
              indigo: {
                badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                iconBg: 'bg-indigo-100 text-indigo-700',
                border: 'hover:border-indigo-300',
                btn: 'bg-indigo-600 hover:bg-indigo-700 text-white'
              },
              rose: {
                badge: 'bg-rose-50 text-rose-700 border-rose-200',
                iconBg: 'bg-rose-100 text-rose-700',
                border: 'hover:border-rose-300',
                btn: 'bg-rose-600 hover:bg-rose-700 text-white'
              },
              purple: {
                badge: 'bg-purple-50 text-purple-700 border-purple-200',
                iconBg: 'bg-purple-100 text-purple-700',
                border: 'hover:border-purple-300',
                btn: 'bg-purple-600 hover:bg-purple-700 text-white'
              },
              slate: {
                badge: 'bg-slate-100 text-slate-800 border-slate-300',
                iconBg: 'bg-slate-200 text-slate-800',
                border: 'hover:border-slate-400',
                btn: 'bg-slate-800 hover:bg-slate-900 text-white'
              }
            };
            const colorClasses = colorMap[sec.color] || colorMap.slate || colorMap.blue || {};

            const isMainDashboardSection = sec.id === 'kirana-dashboard';
            const isBillingSection = sec.id === 'kirana-billing';
            const isProductSection = sec.id === 'kirana-products';
            const isSupplierSection = sec.id === 'kirana-suppliers';

            return (
              <div
                key={sec.id}
                id={sec.id}
                className={`bg-white rounded-2xl border ${
                  isMainDashboardSection
                    ? 'border-blue-300 ring-2 ring-blue-500/10 shadow-md'
                    : isBillingSection
                    ? 'border-emerald-400 ring-2 ring-emerald-500/15 shadow-md'
                    : isProductSection
                    ? 'border-amber-300 ring-2 ring-amber-500/10 shadow-md'
                    : isSupplierSection
                    ? 'border-indigo-300 ring-2 ring-indigo-500/10 shadow-md'
                    : 'border-slate-200 shadow-xs'
                } hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group ${colorClasses?.border || ''}`}
              >
                <div className="p-5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${colorClasses?.iconBg || 'bg-slate-100 text-slate-800'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {sec.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 font-medium line-clamp-1">{sec.subtitle}</p>
                      </div>
                    </div>

                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${colorClasses?.badge || 'bg-slate-100 text-slate-800 border-slate-300'}`}>
                      {sec.badge}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {sec.description}
                  </p>

                  {/* ── SPECIAL 1: Main Section 1 Dashboard Features ── */}
                  {isMainDashboardSection && (
                    <div className="space-y-3.5 mb-4">
                      {/* The 5 exact metrics requested inside Section 1 */}
                      <div className="grid grid-cols-2 gap-2 bg-gradient-to-br from-blue-50/50 via-slate-50 to-indigo-50/40 rounded-xl p-3 border border-blue-100">
                        {sec.dashboardMetrics.map((dm, idx) => (
                          <div
                            key={idx}
                            className={`p-2 rounded-lg bg-white border border-slate-100 shadow-2xs ${
                              idx === 4 ? 'col-span-2' : ''
                            }`}
                          >
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                              <span>{dm.label}</span>
                            </div>
                            <div
                              className={`text-base font-black mt-0.5 ${
                                dm.highlight === 'emerald'
                                  ? 'text-emerald-600'
                                  : dm.highlight === 'rose'
                                  ? 'text-rose-600'
                                  : dm.highlight === 'amber'
                                  ? 'text-amber-600'
                                  : dm.highlight === 'blue'
                                  ? 'text-blue-600'
                                  : 'text-slate-900'
                              }`}
                            >
                              {dm.value}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{dm.subtext}</div>
                          </div>
                        ))}
                      </div>

                      {/* The 3 Quick Actions inside Section 1: New Bill, Add Product, Add Expense */}
                      <div>
                        <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                          <span>Quick Actions:</span>
                          <span className="text-[10px] font-normal text-slate-400">1-Click Counter</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {sec.quickActionsList.map((qa, qIdx) => {
                            const QAIcon = qa.icon;
                            return (
                              <button
                                key={qIdx}
                                type="button"
                                onClick={qa.action}
                                className={`py-2 px-1.5 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 shadow-xs transition-transform active:scale-95 ${qa.bg}`}
                              >
                                <QAIcon className="w-3.5 h-3.5" />
                                <span className="truncate">{qa.label}</span>
                                {qa.shortcut && (
                                  <span className="text-[9px] opacity-80 font-mono">({qa.shortcut})</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── SPECIAL: Section 2 Billing - Customer App Orders & Create Bill Queue ── */}
                  {isBillingSection && (
                    <div className="space-y-3 mb-4">
                      {/* Section 2 KPIs */}
                      <div className="grid grid-cols-2 gap-2 bg-emerald-50/50 rounded-xl p-2.5 border border-emerald-200/60">
                        {sec.kpis.map((k, idx) => (
                          <div key={idx} className="px-1.5 py-0.5">
                            <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">{k.label}</div>
                            <div
                              className={`text-sm font-black ${
                                k.highlight === 'emerald'
                                  ? 'text-emerald-700'
                                  : k.highlight === 'blue'
                                  ? 'text-blue-700'
                                  : 'text-slate-900'
                              }`}
                            >
                              {k.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Customer Incoming App Orders Queue */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/10 via-emerald-100/30 to-emerald-500/5 border border-emerald-300">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <Receipt className="w-4 h-4 text-emerald-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Customer Orders & Bill Queue
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {pendingOrders.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white animate-pulse shadow-2xs">
                                {pendingOrders.length} PENDING
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={fetchIncomingOrders}
                              title="Refresh orders queue"
                              className="p-1 rounded-md text-emerald-700 hover:bg-emerald-200/60 transition-colors"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                            </button>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2.5">
                          Orders sent from Mobile App customer cart. Review item list and click <strong>Create Bill</strong> to generate invoice and notify customer.
                        </p>

                        {/* List of Incoming Orders */}
                        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                          {incomingOrders.length > 0 ? (
                            incomingOrders.map((ord) => {
                              const isOrdPending = (ord.status || '').toUpperCase() === 'PENDING';
                              const ordItems = Array.isArray(ord.items) ? ord.items : [];
                              const isCreatingThis = creatingBillId === ord.id;

                              return (
                                <div
                                  key={ord.id}
                                  className={`p-3 rounded-xl border bg-white shadow-2xs transition-all ${
                                    isOrdPending
                                      ? 'border-amber-300 ring-1 ring-amber-400/20'
                                      : 'border-slate-200'
                                  }`}
                                >
                                  {/* Order Title & Status Badge */}
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="font-mono font-black text-[11px] text-slate-900 px-1.5 py-0.5 rounded bg-slate-100">
                                        #{ord.orderNumber || 'KRN-ORD'}
                                      </span>
                                      <span className="font-bold text-xs text-slate-900 truncate">
                                        {ord.customerName}
                                      </span>
                                    </div>
                                    <span
                                      className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                                        isOrdPending
                                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                          : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      }`}
                                    >
                                      {isOrdPending ? '⏳ PENDING BILL' : `✅ BILLED (#${ord.billNumber || 'INV'})`}
                                    </span>
                                  </div>

                                  <div className="text-[11px] text-slate-500 mb-2 flex items-center justify-between">
                                    <span>Phone: <strong className="text-slate-700">{ord.customerPhone}</strong></span>
                                    <span className="text-[10px]">
                                      {ord.createdAt ? new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                  </div>

                                  {/* Itemized List Box */}
                                  <div className="bg-slate-50 rounded-lg p-2 border border-slate-200/80 mb-2 text-xs space-y-1">
                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                      Ordered Items ({ordItems.length}):
                                    </div>
                                    {ordItems.map((it, idx) => (
                                      <div key={idx} className="flex items-center justify-between text-[11px]">
                                        <span className="text-slate-800 font-medium truncate max-w-[170px]">
                                          • {it.quantity}x {it.name}
                                        </span>
                                        <span className="font-bold text-slate-900">
                                          ₹{Number(it.lineTotal || (it.price * it.quantity) || 0).toFixed(0)}
                                        </span>
                                      </div>
                                    ))}
                                    {ord.notes && (
                                      <div className="text-[10px] text-amber-700 font-medium italic pt-1 border-t border-slate-200">
                                        Note: &quot;{ord.notes}&quot;
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 font-black text-xs text-slate-900">
                                      <span>Order Total:</span>
                                      <span className="text-emerald-700">₹{Number(ord.totalAmount || 0).toFixed(0)}</span>
                                    </div>
                                  </div>

                                  {/* Bill Action Buttons */}
                                  <div className="flex items-center gap-2 pt-1">
                                    {isOrdPending ? (
                                      <button
                                        type="button"
                                        disabled={isCreatingThis}
                                        onClick={() => handleCreateBill(ord)}
                                        className="flex-1 py-1.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
                                      >
                                        {isCreatingThis ? (
                                          <>
                                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                            <span>Creating Bill...</span>
                                          </>
                                        ) : (
                                          <>
                                            <Receipt className="w-3.5 h-3.5" />
                                            <span>🧾 Create Bill (₹{Number(ord.totalAmount || 0).toFixed(0)})</span>
                                          </>
                                        )}
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedOrderReceipt(ord)}
                                        className="flex-1 py-1.5 px-3 bg-slate-100 hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-black text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
                                      >
                                        <FileText className="w-3.5 h-3.5 text-emerald-700" />
                                        <span>View Bill #{ord.billNumber || 'Receipt'}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="p-3 text-center text-slate-400 bg-white/70 rounded-xl border border-dashed border-slate-200 text-xs font-medium">
                              No customer app orders placed yet. Orders placed by customers from the mobile app will appear here in real-time.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── SPECIAL 3: Section 3 Product & Stocks (Has ONLY the "Category" subsection with "Add Category" button) ── */}
                  {isProductSection && (
                    <div className="space-y-3 mb-4">
                      {/* Section 3 KPIs */}
                      <div className="grid grid-cols-2 gap-2 bg-amber-50/50 rounded-xl p-2.5 border border-amber-200/60">
                        {sec.kpis.map((k, idx) => (
                          <div key={idx} className="px-1.5 py-0.5">
                            <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">{k.label}</div>
                            <div
                              className={`text-sm font-black ${
                                k.highlight === 'emerald'
                                  ? 'text-emerald-700'
                                  : k.highlight === 'rose'
                                  ? 'text-rose-700'
                                  : 'text-slate-900'
                              }`}
                            >
                              {k.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* NEW SUBSECTION: "Category" with "Add Category" button */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/10 via-amber-100/30 to-amber-500/5 border border-amber-300">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-amber-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: Category
                            </span>
                          </div>

                          {/* The "Add Category" Button inside the subsection */}
                          <button
                            type="button"
                            onClick={() => setIsAddCategoryOpen(true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Category</span>
                          </button>
                        </div>

                        <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">
                          Define departmental grocery categories with <strong>Category Name</strong>, <strong>Category Code</strong>, and <strong>Status (Active / Inactive)</strong>.
                        </p>

                        {/* Recent Categories Preview */}
                        <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                          {categories.slice(0, 3).map((cat) => (
                            <div
                              key={cat.id}
                              className="flex items-center justify-between p-1.5 rounded-lg bg-white border border-slate-200 text-xs shadow-2xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-bold text-slate-900 truncate text-[11px]">{cat.name}</span>
                                <span className="text-[9px] font-mono font-semibold px-1 py-0.5 rounded bg-slate-100 text-slate-600">
                                  {cat.code}
                                </span>
                              </div>
                              <span
                                className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                                  cat.status === 'ACTIVE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {cat.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* SUBSECTION 2: "Add Item" */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/10 via-emerald-100/30 to-emerald-500/5 border border-emerald-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <PackagePlus className="w-4 h-4 text-emerald-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: Add Item
                            </span>
                          </div>

                          <Link
                            to="/kirana/items/new"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Item</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                          Select from <strong>{categories.length} categories</strong>, configure name, brand, SKU, barcode, unit packaging, purchase/selling price, and active status.
                        </p>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {categories.slice(0, 4).map((c, i) => (
                            <Link
                              key={i}
                              to={`/kirana/items/new?category=${encodeURIComponent(c.name)}`}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs"
                            >
                              + {c.name}
                            </Link>
                          ))}
                        </div>
                      </div>

                      {/* SUBSECTION 3: "All Products" */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/10 via-indigo-100/30 to-indigo-500/5 border border-indigo-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <Boxes className="w-4 h-4 text-indigo-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: All Products
                            </span>
                          </div>

                          <Link
                            to="/kirana/products"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <Boxes className="w-3.5 h-3.5" />
                            <span>All Products</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                          Centralized FMCG inventory with real-time search, filters, stock reconciliation, and edit controls.
                        </p>

                        <div className="flex items-center gap-2 text-xs">
                          <Link
                            to="/kirana/products"
                            className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <span>Browse & Manage All Products &rarr;</span>
                          </Link>
                        </div>
                      </div>

                      {/* SUBSECTION 4: "Stock Out" */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-rose-500/10 via-rose-100/30 to-rose-500/5 border border-rose-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <PackageMinus className="w-4 h-4 text-rose-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: Stock Out
                            </span>
                          </div>

                          <Link
                            to="/kirana/stock-out"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <PackageMinus className="w-3.5 h-3.5" />
                            <span>Stock Out</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                          Record damaged, expired, missing shrinkage, internal consumption, and supplier returns with cost loss tracking.
                        </p>

                        <div className="flex items-center gap-2 text-xs">
                          <Link
                            to="/kirana/stock-out"
                            className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white border border-rose-200 text-rose-800 hover:bg-rose-100 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <span>Manage Stock Write-Offs &rarr;</span>
                          </Link>
                        </div>
                      </div>

                      {/* SUBSECTION 5: "Available Stock" */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-teal-500/10 via-teal-100/30 to-teal-500/5 border border-teal-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <PackageCheck className="w-4 h-4 text-teal-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: Available Stock
                            </span>
                          </div>

                          <Link
                            to="/kirana/available-stock"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>Available Stock</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                          Real-time monitor of usable stock, physical reconciliation, low-stock threshold triggers, and inventory valuation.
                        </p>

                        <div className="flex items-center gap-2 text-xs">
                          <Link
                            to="/kirana/available-stock"
                            className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white border border-teal-200 text-teal-800 hover:bg-teal-100 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <span>Monitor Inventory Balances &rarr;</span>
                          </Link>
                        </div>
                      </div>

                      {/* SUBSECTION 6: "Low Stock Alerts" */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/10 via-amber-100/30 to-amber-500/5 border border-amber-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: Low Stock Alerts
                            </span>
                          </div>

                          <Link
                            to="/kirana/low-stock"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Low Stock</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                          Automated reorder triggers, threshold alerts, supplier grouping, and Stock In replenishment.
                        </p>

                        <div className="flex items-center gap-2 text-xs">
                          <Link
                            to="/kirana/low-stock"
                            className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-white border border-amber-200 text-amber-800 hover:bg-amber-100 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <span>Manage Reorder Alerts &rarr;</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── SPECIAL 3: Section 4 Suppliers (Has ONLY Subsection 1: "All Suppliers") ── */}
                  {isSupplierSection && (
                    <div className="space-y-3 mb-4">
                      {/* Section 4 KPIs */}
                      <div className="grid grid-cols-2 gap-2 bg-indigo-50/50 rounded-xl p-2.5 border border-indigo-200/60">
                        {sec.kpis.map((k, idx) => (
                          <div key={idx} className="px-1.5 py-0.5">
                            <div className="text-[10px] font-bold text-indigo-900 uppercase tracking-wider">{k.label}</div>
                            <div
                              className={`text-sm font-black ${
                                k.highlight === 'emerald'
                                  ? 'text-emerald-700'
                                  : k.highlight === 'rose'
                                  ? 'text-rose-700'
                                  : k.highlight === 'blue'
                                  ? 'text-blue-700'
                                  : 'text-slate-900'
                              }`}
                            >
                              {k.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* SUBSECTION 1: "All Suppliers" with Add Supplier button and recent preview */}
                      <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/10 via-indigo-100/30 to-indigo-500/5 border border-indigo-300">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-indigo-700" />
                            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                              Subsection: All Suppliers
                            </span>
                          </div>

                          <Link
                            to="/kirana/suppliers"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-xs transition-all active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>All Suppliers</span>
                          </Link>
                        </div>

                        <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">
                          Centralized FMCG vendor master: contact information, GSTIN, purchases, payments, and outstanding due balance.
                        </p>

                        {/* Recent Suppliers Preview */}
                        <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                          {dashboardSuppliers.length > 0 ? (
                            dashboardSuppliers.slice(0, 3).map((sup) => (
                              <div
                                key={sup.id}
                                className="flex items-center justify-between p-1.5 rounded-lg bg-white border border-slate-200 text-xs shadow-2xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-bold text-slate-900 truncate text-[11px]">{sup.name}</span>
                                  <span className="text-[9px] font-mono font-semibold px-1 py-0.5 rounded bg-slate-100 text-slate-600">
                                    {sup.code || sup.id}
                                  </span>
                                </div>
                                <span
                                  className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                                    sup.outstandingBalance > 0
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {sup.outstandingBalance > 0 ? `Due: ₹${sup.outstandingBalance.toLocaleString('en-IN')}` : 'Settled'}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="p-3 text-center text-slate-400 bg-white/70 rounded-xl border border-dashed border-slate-200 text-xs font-medium">
                              No suppliers added yet. Click &quot;Add Supplier&quot; to register your first vendor.
                            </div>
                          )}
                        </div>

                        <div className="mt-2 text-right">
                          <Link
                            to="/kirana/suppliers"
                            className="text-[10px] font-bold text-indigo-700 hover:underline inline-flex items-center gap-1"
                          >
                            <span>Browse & Manage All Suppliers &rarr;</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Default Section KPIs (for other sections) */}
                  {!isMainDashboardSection && !isBillingSection && !isProductSection && !isSupplierSection && (
                    <div className="grid grid-cols-2 gap-2 bg-slate-50/80 rounded-xl p-2.5 mb-4 border border-slate-100">
                      {sec.kpis.map((k, idx) => (
                        <div key={idx} className="px-1.5 py-0.5">
                          <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{k.label}</div>
                          <div
                            className={`text-sm font-bold ${
                              k.highlight === 'emerald'
                                ? 'text-emerald-600'
                                : k.highlight === 'rose'
                                ? 'text-rose-600'
                                : k.highlight === 'blue'
                                ? 'text-blue-600'
                                : k.highlight === 'amber'
                                ? 'text-amber-600'
                                : k.highlight === 'purple'
                                ? 'text-purple-600'
                                : 'text-slate-800'
                            }`}
                          >
                            {k.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Subsections List: Notice Section 3 ONLY shows the new "Category" subsection! */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      {isProductSection ? 'Configured Subsection:' : isSupplierSection ? 'Configured Subsection:' : 'Direct Modules:'}
                    </div>
                    {sec.subsections.map((sub, sIdx) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sIdx}
                          to={sub.path}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-100 hover:text-blue-600 transition-colors bg-slate-50/60 border border-slate-200/50"
                        >
                          <span className="flex items-center gap-2">
                            <SubIcon className="w-3.5 h-3.5 text-amber-600" />
                            {sub.label}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Card Action Footer */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
                  {isProductSection ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full">
                      <button
                        type="button"
                        onClick={() => setIsAddCategoryOpen(true)}
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-xs transition-all active:scale-98 truncate"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Category</span>
                      </button>

                      <Link
                        to="/kirana/items/new"
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-all active:scale-98 truncate"
                      >
                        <PackagePlus className="w-3.5 h-3.5" />
                        <span>Add Item</span>
                      </Link>

                      <Link
                        to="/kirana/products"
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-all active:scale-98 truncate"
                      >
                        <Boxes className="w-3.5 h-3.5" />
                        <span>Products</span>
                      </Link>

                      <Link
                        to="/kirana/stock-out"
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-500 text-white shadow-xs transition-all active:scale-98 truncate"
                      >
                        <PackageMinus className="w-3.5 h-3.5" />
                        <span>Stock Out</span>
                      </Link>

                      <Link
                        to="/kirana/available-stock"
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-teal-600 hover:bg-teal-500 text-white shadow-xs transition-all active:scale-98 truncate"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Available</span>
                      </Link>

                      <Link
                        to="/kirana/low-stock"
                        className="py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-amber-600 hover:bg-amber-500 text-white shadow-xs transition-all active:scale-98 truncate"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Low Stock</span>
                      </Link>
                    </div>
                  ) : isSupplierSection ? (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 w-full">
                      <Link
                        to="/kirana/suppliers"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-indigo-600 hover:bg-indigo-700 text-white truncate"
                      >
                        <Truck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">All Suppliers</span>
                      </Link>
                      <Link
                        to="/kirana/suppliers/new"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white truncate"
                      >
                        <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Add Supplier</span>
                      </Link>
                      <Link
                        to="/kirana/purchases"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-purple-600 hover:bg-purple-700 text-white truncate"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Purchases</span>
                      </Link>
                      <Link
                        to="/kirana/payments"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-blue-600 hover:bg-blue-700 text-white truncate"
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Payments</span>
                      </Link>
                      <Link
                        to="/kirana/due"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-rose-600 hover:bg-rose-700 text-white truncate"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Due Balance</span>
                      </Link>
                    </div>
                  ) : isBillingSection ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 w-full">
                      <Link
                        to="/pos/terminal"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white truncate"
                      >
                        <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">POS (F2)</span>
                      </Link>
                      <Link
                        to="/pos/counter"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-teal-600 hover:bg-teal-700 text-white truncate"
                      >
                        <Receipt className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Counter POS</span>
                      </Link>
                      <Link
                        to="/billing/invoices"
                        className="py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all shadow-xs bg-slate-800 hover:bg-slate-900 text-white truncate col-span-2 sm:col-span-1"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Invoices</span>
                      </Link>
                    </div>
                  ) : (
                    <Link
                      to={sec.primaryAction.path}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs ${colorClasses?.btn || 'bg-slate-900 text-white'}`}
                    >
                      <span>{sec.primaryAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── DEDICATED CATEGORY DIRECTORY & MANAGEMENT HUB (SUBSECTION: CATEGORY) ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-600" />
                Category Directory & FMCG Classification
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200">
                {activeCategoriesCount} Active / {categories.length} Total
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Subsection Category: manage Kirana grocery groups, Category Codes, Status (Active/Inactive), and product examples.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* The "Add Category" Button */}
            <button
              type="button"
              onClick={() => setIsAddCategoryOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Category</span>
            </button>

            <Link
              to="/kirana/categories"
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center gap-1 transition-colors"
            >
              Full Category Page <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Filter and Search Bar for Categories */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 mb-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories ({categories.length})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('ACTIVE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'ACTIVE'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Active ({activeCategoriesCount})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('INACTIVE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === 'INACTIVE'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Inactive ({inactiveCategoriesCount})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search category or code..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-slate-50/50"
            />
          </div>
        </div>

        {/* Categories Table / Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                cat.status === 'ACTIVE'
                  ? 'bg-white border-slate-200/90 hover:border-amber-300 shadow-2xs'
                  : 'bg-slate-50/70 border-slate-200 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{cat.icon || '📦'}</span>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">{cat.name}</h4>
                      <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        {cat.code}
                      </span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                      cat.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                  >
                    {cat.status === 'ACTIVE' ? '● Active' : '○ Inactive'}
                  </span>
                </div>

                {/* Example Products */}
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                    Example Products:
                  </span>
                  <p className="text-slate-700 font-medium line-clamp-2">
                    {cat.exampleProducts || 'Atta, Rice, Dal, Tea, FMCG staples'}
                  </p>
                </div>
              </div>

              {/* Category Footer Actions */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleToggleCategoryStatus(cat.id)}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                    cat.status === 'ACTIVE'
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                  title="Toggle Active / Inactive"
                >
                  {cat.status === 'ACTIVE' ? 'Set Inactive' : 'Activate Category'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Today's Store Expenses Ledger ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MinusCircle className="w-5 h-5 text-rose-600" />
                Today's Store Expenses Ledger
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                ₹{totalExpenses.toLocaleString('en-IN')} Total Spent
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live log of daily shop operational expenses: utilities, tea/snacks, packaging bags, and Mandi freight.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Expense
            </button>
            <Link
              to="/settings/audit"
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-xs flex items-center gap-1 transition-colors"
            >
              Full Audit Ledger <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {expenses.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No expenses recorded yet today. Click "+ Add Expense" to log your first store voucher.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-rose-50/20 hover:border-rose-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                      {exp.category}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {exp.time || 'Today'}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mt-2 line-clamp-1">{exp.title}</h4>
                  {exp.notes && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1 italic">{exp.notes}</p>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-medium">Mode: {exp.mode}</span>
                    <div className="text-base font-black text-rose-600">
                      ₹{Number(exp.amount).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Remove expense voucher"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Fast Barcode / FMCG Essentials Quick Bill Grid ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-blue-600" />
                Fast Counter Bestsellers & Barcode Quick Bill
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                {quickItems.length} Available SKUs
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant 1-click counter dispatch from your product catalogue.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
            <Link
              to="/pos/terminal"
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Open Scanner (F2)
            </Link>
          </div>
        </div>

        {quickItems.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No products yet. Click <button onClick={() => setIsAddProductOpen(true)} className="font-semibold text-blue-600 hover:underline">Add Product</button> to add your first grocery staple.
          </div>
        )}

        {/* Quick Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {quickItems.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-xl border border-slate-200/80 hover:border-blue-300 bg-slate-50/50 hover:bg-blue-50/20 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 bg-slate-200/60 px-1.5 py-0.5 rounded">
                    {item.code}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      item.stock <= LOW_STOCK_THRESHOLD ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    Stock: {item.stock} {item.unit}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-900 mt-1.5 line-clamp-1">{item.name}</h4>
                <div className="text-xs text-slate-500 mt-0.5">{item.category}</div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60">
                <div>
                  <span className="text-sm font-bold text-slate-900">₹{item.price}</span>
                  {item.mrp > item.price && (
                    <span className="text-xs text-slate-400 line-through ml-1.5">₹{item.mrp}</span>
                  )}
                </div>
                <Link
                  to="/pos/terminal"
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1 transition-colors"
                >
                  + Add to Bill
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Customer Khata (Udhar Ledger) Quick View ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                Customer Khata (Udhar & Credit Ledger)
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200">
                ₹{stats.customerUdhaar.toLocaleString('en-IN')} Total Outstanding
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Record credits, collect dues, and send instant WhatsApp payment reminders with UPI QR codes.
            </p>
          </div>

          <Link
            to="/customers"
            className="text-xs font-semibold text-purple-600 hover:text-purple-700 inline-flex items-center gap-1"
          >
            View Full Khata Directory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          {khataList.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 bg-slate-50/50">
            <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No active Customer Udhaar (Khata) records yet</p>
            <p className="text-xs text-slate-500 mt-1">When customers purchase on credit at your counter, their ledger records will appear here.</p>
          </div>
        ) : khataList.map((k) => (
            <div key={k.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{k.docNo || 'Invoice'}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    {k.status === 'PARTIALLY_PAID' ? 'PARTIAL' : 'DUE'}
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-700 mt-1">{k.customerName || `Customer ····${String(k.customerId).slice(-6)}`}</div>
                <div className="text-xs text-slate-400 mt-0.5">Billed: {new Date(k.finalizedAt || k.createdAt || Date.now()).toLocaleDateString('en-IN')}</div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Udhar Due</div>
                  <div className="text-base font-bold text-rose-600">₹{Number(k.balanceDue).toLocaleString('en-IN')}</div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/customers')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-colors"
                >
                  Collect
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODAL 1: ADD CATEGORY (EXACT 3 FIELDS REQUESTED BY USER)
          1. Category Name
          2. Category Code
          3. Status (Active / Inactive)
          + Example Products
      ══════════════════════════════════════════════════════════ */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-amber-600 to-amber-800 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center">
                  <Layers className="w-4 h-4 text-amber-100" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Add Category</h3>
                  <p className="text-xs text-amber-100">Product & Stocks / Subsection: Category</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCategoryOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Suggestions / Presets from User List */}
            <div className="px-6 pt-3.5 pb-1 bg-amber-50/50 border-b border-amber-100">
              <label className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block mb-1.5">
                Quick Category Suggestions:
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pb-2">
                {[
                  { name: 'Grocery & Staples', code: 'CAT-GROC', ex: 'Atta, Basmati Rice, Toor Dal, Sugar, Salt' },
                  { name: 'Biscuits & Snacks', code: 'CAT-SNACK', ex: 'Parle-G, Good Day, Kurkure, Lays, Rusk' },
                  { name: 'Dairy Products', code: 'CAT-DAIRY', ex: 'Amul Milk, Butter 500g, Paneer, Curd, Cheese' },
                  { name: 'Oil & Ghee', code: 'CAT-OILS', ex: 'Fortune Sunflower Oil 1L, Mustard Oil, Amul Ghee' },
                  { name: 'Personal Care', code: 'CAT-PCARE', ex: 'Dettol Soap 125g, Colgate, Head & Shoulders' },
                  { name: 'Household Items', code: 'CAT-HOUSE', ex: 'Surf Excel Powder, Vim Bar, Harpic, Colin' },
                  { name: 'Beverages', code: 'CAT-BEV', ex: 'Tata Tea, Bru Coffee, Real Juice, Coca-Cola' },
                  { name: 'Spices & Masala', code: 'CAT-SPICE', ex: 'MDH Haldi, Everest Garam Masala, Jeera' },
                  { name: 'Stationery', code: 'CAT-STAT', ex: 'Classmate Notebooks, Pens, Tape, Scissors' },
                  { name: 'Frozen Foods', code: 'CAT-FROZEN', ex: 'McCain French Fries, Green Peas, Ice Cream' }
                ].map((sug, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => setCategoryForm({
                      name: sug.name,
                      code: sug.code,
                      status: 'ACTIVE',
                      exampleProducts: sug.ex
                    })}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-slate-800 border border-amber-200 transition-colors shadow-2xs"
                  >
                    + {sug.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body Form: Exact 3 Fields + Examples */}
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              {/* Field 1: Category Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  1. Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spices & Masala, Dairy Products, Oil & Ghee..."
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                />
              </div>

              {/* Field 2: Category Code */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    2. Category Code *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateCategoryCode}
                    className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Auto Generate Code
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. CAT-SPICE, CAT-DAIRY, CAT-GROC..."
                  value={categoryForm.code}
                  onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Field 3: Status (Active / Inactive) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  3. Status (Active / Inactive) *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCategoryForm({ ...categoryForm, status: 'ACTIVE' })}
                    className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      categoryForm.status === 'ACTIVE'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Active</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategoryForm({ ...categoryForm, status: 'INACTIVE' })}
                    className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      categoryForm.status === 'INACTIVE'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-500/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span>Inactive</span>
                  </button>
                </div>
              </div>

              {/* Example Products */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Example Products
                </label>
                <input
                  type="text"
                  placeholder="e.g. Turmeric, Garam Masala, Jeera, Dhaniya Powder"
                  value={categoryForm.exampleProducts}
                  onChange={(e) => setCategoryForm({ ...categoryForm, exampleProducts: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 2: ADD EXPENSE (QUICK ACTION)
      ══════════════════════════════════════════════════════════ */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-900 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center">
                  <MinusCircle className="w-4 h-4 text-rose-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Record Store Expense</h3>
                  <p className="text-xs text-rose-200">Today's shop operational petty expense</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Expense Presets */}
            <div className="px-6 pt-4 pb-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Quick Presets:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { title: 'Morning Staff Chai & Snacks', amount: '150', category: 'Refreshments' },
                  { title: 'Packaging Polythene Carry Bags', amount: '450', category: 'Packaging' },
                  { title: 'Mandi Auto Rickshaw Freight', amount: '400', category: 'Transport' },
                  { title: 'Shop Electricity & Lighting', amount: '850', category: 'Utilities' }
                ].map((pre, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => setExpenseForm(prev => ({ ...prev, title: pre.title, amount: pre.amount, category: pre.category }))}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                  >
                    + ₹{pre.amount} {pre.category}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveExpense} className="p-6 pt-3 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Expense Title / Purpose *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shop Cleaning Mop & Duster"
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Category
                  </label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                  >
                    <option value="Utilities">Utilities & Power</option>
                    <option value="Packaging">Packaging Bags</option>
                    <option value="Refreshments">Tea & Snacks</option>
                    <option value="Transport">Mandi Freight</option>
                    <option value="Maintenance">Shop Maintenance</option>
                    <option value="Staff Wages">Daily Staff Wages</option>
                    <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 250"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-bold text-rose-600 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={expenseForm.mode}
                    onChange={(e) => setExpenseForm({ ...expenseForm, mode: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white font-medium"
                  >
                    <option value="Cash">Cash Drawer</option>
                    <option value="UPI">UPI / QR Payment</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Bill receipt no."
                    value={expenseForm.notes}
                    onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-md transition-all active:scale-95"
                >
                  Confirm & Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL 3: ADD PRODUCT (QUICK ACTION)
      ══════════════════════════════════════════════════════════ */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-emerald-900 to-slate-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                  <PlusCircle className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Quick Add Grocery Product</h3>
                  <p className="text-xs text-emerald-200">Add FMCG staple or barcode item to catalogue</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Product / Item Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fortune Kachi Ghani Mustard Oil 1L"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Barcode / EAN-13
                  </label>
                  <button
                    type="button"
                    onClick={generateBarcode}
                    className="text-[11px] font-bold text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Auto Generate Barcode
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Scan or enter 13-digit EAN code (e.g. 8901030...)"
                  value={productForm.code}
                  onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Category
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 150"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-bold text-slate-900 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 165"
                    value={productForm.mrp}
                    onChange={(e) => setProductForm({ ...productForm, mrp: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Opening Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 30"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Unit
                  </label>
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="PKT">PKT</option>
                    <option value="BAG">BAG</option>
                    <option value="POUCH">POUCH</option>
                    <option value="BOX">BOX</option>
                    <option value="BAR">BAR</option>
                    <option value="KG">KG</option>
                    <option value="PCS">PCS</option>
                  </select>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition-all active:scale-95"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Printable Kirana Bill / Invoice Modal */}
      <KiranaOrderReceiptModal
        isOpen={Boolean(selectedOrderReceipt)}
        onClose={() => setSelectedOrderReceipt(null)}
        order={selectedOrderReceipt}
        business={{ name: businessName, address: branchName }}
      />
    </div>
  );
}
