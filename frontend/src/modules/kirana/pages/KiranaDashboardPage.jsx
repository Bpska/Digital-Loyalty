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
  ExternalLink
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { getStoreSnapshot, LOW_STOCK_THRESHOLD } from '@/modules/dashboard/api/dashboardApi';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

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
    category: 'Flour & Grains',
    price: '',
    mrp: '',
    stock: '',
    unit: 'PKT'
  });

  // Daily Expenses list with persistence
  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_daily_expenses');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'exp-1', title: 'Shop Electricity & Lighting', category: 'Utilities', amount: 850, mode: 'UPI', time: '10:30 AM' },
      { id: 'exp-2', title: 'Packaging Carry Bags (500 pcs)', category: 'Packaging', amount: 450, mode: 'Cash', time: '11:15 AM' },
      { id: 'exp-3', title: 'Morning Staff Tea & Biscuits', category: 'Refreshments', amount: 150, mode: 'Cash', time: '11:45 AM' },
      { id: 'exp-4', title: 'Mandi Rickshaw Auto Freight', category: 'Transport', amount: 400, mode: 'Cash', time: '01:20 PM' }
    ];
  });

  // Custom added products with persistence
  const [customProducts, setCustomProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('kirana_custom_products');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Show Toast helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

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
      .then((data) => alive && setSnap(data))
      .catch((err) => alive && setError(err?.message || 'Failed to load store data'));
    return () => {
      alive = false;
    };
  }, []);

  // Compute Today's Total Expenses
  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [expenses]);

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
    setProductForm({ name: '', code: '', category: 'Flour & Grains', price: '', mrp: '', stock: '', unit: 'PKT' });
    setIsAddProductOpen(false);
  };

  // Auto-generate barcode helper
  const generateBarcode = () => {
    const randomCode = `890${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    setProductForm(prev => ({ ...prev, code: randomCode }));
  };

  // Sample FMCG fallback inventory
  const DEFAULT_FMCG_ITEMS = [
    { id: 'fmcg-1', code: '8901030383421', name: 'Aashirvaad Shudh Chakki Atta 5kg', category: 'Flour & Grains', price: 245, mrp: 270, stock: 45, unit: 'BAG' },
    { id: 'fmcg-2', code: '8906007280014', name: 'Fortune Sunlite Refined Sunflower Oil 1L', category: 'Edible Oils', price: 145, mrp: 165, stock: 28, unit: 'POUCH' },
    { id: 'fmcg-3', code: '8904043901005', name: 'Tata Salt Vacuum Evaporated 1kg', category: 'Spices & Seasoning', price: 28, mrp: 30, stock: 120, unit: 'PKT' },
    { id: 'fmcg-4', code: '8901262010054', name: 'Amul Pasteurised Butter 500g', category: 'Dairy & Eggs', price: 275, mrp: 285, stock: 15, unit: 'BOX' },
    { id: 'fmcg-5', code: '8901058852442', name: 'Maggi 2-Minute Masala Noodles 280g', category: 'Instant Food', price: 56, mrp: 60, stock: 65, unit: 'PKT' },
    { id: 'fmcg-6', code: '8901030004562', name: 'Surf Excel Easy Wash Powder 1kg', category: 'Detergents & Household', price: 140, mrp: 155, stock: 22, unit: 'PKT' },
    { id: 'fmcg-7', code: '8901396112105', name: 'Dettol Original Bathing Soap 125g', category: 'Personal Care', price: 55, mrp: 60, stock: 50, unit: 'BAR' },
    { id: 'fmcg-8', code: '8901725181222', name: 'India Gate Basmati Rice Rozzana 1kg', category: 'Rice & Pulses', price: 95, mrp: 110, stock: 34, unit: 'PKT' }
  ];

  const DEFAULT_KHATA_LIST = [
    { id: 'kh-1', docNo: 'INV-KIR-2041', customerId: 'CUST-009841', customerName: 'Ramesh Sharma', balanceDue: 1450, status: 'DUE', finalizedAt: '2026-11-04' },
    { id: 'kh-2', docNo: 'INV-KIR-2038', customerId: 'CUST-007623', customerName: 'Priya Sundaram', balanceDue: 820, status: 'PARTIALLY_PAID', finalizedAt: '2026-11-03' },
    { id: 'kh-3', docNo: 'INV-KIR-2015', customerId: 'CUST-004512', customerName: 'Rajesh Verma', balanceDue: 2150, status: 'DUE', finalizedAt: '2026-11-02' },
    { id: 'kh-4', docNo: 'INV-KIR-1994', customerId: 'CUST-008190', customerName: 'Sunita Gupta', balanceDue: 560, status: 'DUE', finalizedAt: '2026-11-01' }
  ];

  // ── Core Kirana Operational Metrics ──
  const stats = {
    todaySales: snap?.todayTotal ?? 18450,
    todayExpenses: totalExpenses,
    cashReceived: snap?.cash ?? 9200,
    upiAmount: snap?.upi ?? 9250,
    customerUdhaar: snap?.creditDue ?? 4980,
    lowStockCount: snap?.lowStock?.length ?? 3,
    billCount: snap?.billCount ?? 42,
    totalProducts: (snap?.itemCount ?? 320) + customProducts.length,
    khataCustomersCount: snap?.creditCustomerCount ?? 4,
    inventoryValue: snap?.inventoryValue ?? 245000,
    loyaltyPointsIssued: snap?.pointsIssued ?? 1840,
    loyaltyMembers: snap?.walletCount ?? 68,
    categories: snap?.categoryCount ?? 8,
    suppliers: snap?.supplierCount ?? 6,
    openPos: snap?.openPoCount ?? 2,
    grns: snap?.grnCount ?? 14
  };

  const cashPct = stats.todaySales > 0 ? Math.round((stats.cashReceived / stats.todaySales) * 100) : 0;
  const digitalPct = stats.todaySales > 0 ? Math.round(((stats.upiAmount + (snap?.card || 0)) / stats.todaySales) * 100) : 0;

  // Catalogue items for quick billing (custom added first, then real or sample items)
  const quickItems = [
    ...customProducts,
    ...((snap?.items && snap.items.length > 0)
      ? snap.items.slice(0, 8).map((it) => {
          const variant = it.variants?.[0];
          const stock = (variant?.balances || []).reduce((sum, bal) => sum + Number(bal.onHand || 0), 0);
          return {
            id: it.id,
            code: variant?.barcode || variant?.sku || '-',
            name: it.name,
            category: it.category?.name || 'Uncategorised',
            price: Number(variant?.prices?.[0]?.price ?? it.mrp ?? 0),
            mrp: Number(it.mrp || 0),
            stock,
            unit: it.baseUnit?.code || ''
          };
        })
      : DEFAULT_FMCG_ITEMS)
  ];

  // Credit (khata) invoices with an outstanding balance
  const khataList = (snap?.creditDocs && snap.creditDocs.length > 0)
    ? snap.creditDocs.slice(0, 4)
    : DEFAULT_KHATA_LIST;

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
      // 5 metrics explicitly requested inside this main dashboard section
      dashboardMetrics: [
        { label: "Today's Total Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald', icon: DollarSign, subtext: `${stats.billCount} Bills Settled` },
        { label: "Today's Total Expenses", value: `₹${stats.todayExpenses.toLocaleString('en-IN')}`, highlight: 'rose', icon: MinusCircle, subtext: `${expenses.length} Records` },
        { label: "Cash Received", value: `₹${stats.cashReceived.toLocaleString('en-IN')}`, highlight: 'blue', icon: Wallet, subtext: `${cashPct}% of Gross Sales` },
        { label: "Total Customer Udhaar", value: `₹${stats.customerUdhaar.toLocaleString('en-IN')}`, highlight: 'amber', icon: Users, subtext: `${stats.khataCustomersCount} Active Khatas` },
        { label: "Low Stock Items", value: `${stats.lowStockCount} Items`, highlight: 'rose', icon: AlertTriangle, subtext: 'Restock Required' }
      ],
      // 3 Quick Actions explicitly requested inside this main dashboard section
      quickActionsList: [
        { label: 'New Bill', shortcut: 'F2', icon: ScanLine, action: () => navigate('/pos/terminal'), bg: 'bg-blue-600 hover:bg-blue-700 text-white' },
        { label: 'Add Product', icon: PlusCircle, action: () => setIsAddProductOpen(true), bg: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { label: 'Add Expense', icon: MinusCircle, action: () => setIsAddExpenseOpen(true), bg: 'bg-rose-600 hover:bg-rose-700 text-white' }
      ],
      subsections: [
        { label: 'Kirana Store Overview', path: '/kirana/dashboard', icon: LayoutDashboard },
        { label: 'Fast Barcode Terminal (F2)', path: '/pos/terminal', icon: ScanLine },
        { label: 'Low Stock Restock Monitor', path: '/inventory/stock', icon: AlertTriangle },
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
      subtitle: 'FMCG Catalogue, Barcodes, Inventory & Expiry Tracking',
      icon: Boxes,
      color: 'amber',
      badge: `${stats.lowStockCount} Low Stock Alerts`,
      description:
        'Manage thousands of branded FMCG and loose grocery items, auto-generate EAN barcodes, configure MRP vs selling price, batch expiry alerts, and stock adjustments.',
      primaryAction: {
        label: '+ Add New Product',
        path: '/inventory/items/new',
        icon: PlusCircle,
        primary: true
      },
      subsections: [
        { label: 'Product Catalogue & Barcodes', path: '/inventory/items', icon: Boxes },
        { label: '+ Add Product / Barcode Item', path: '/inventory/items/new', icon: PlusCircle },
        { label: 'Grocery Categories', path: '/inventory/categories', icon: Layers },
        { label: 'Stock Balances & Reorders', path: '/inventory/stock', icon: Boxes },
        { label: 'Stock Adjustments & Expiry', path: '/inventory/stock/adjust', icon: Sliders }
      ],
      kpis: [
        { label: 'Total Products', value: `${stats.totalProducts} Items` },
        { label: 'Low Stock Alerts', value: `${stats.lowStockCount} Items`, highlight: 'rose' },
        { label: 'Total Stock Value', value: `₹${(stats.inventoryValue / 100000).toFixed(2)} Lakhs`, highlight: 'emerald' },
        { label: 'Active Categories', value: `${stats.categories} Sections` }
      ]
    },
    {
      number: '4',
      id: 'kirana-suppliers',
      title: '4. Suppliers',
      subtitle: 'FMCG Distributors, Mandi Wholesalers, POs & GRN Inward',
      icon: Truck,
      color: 'indigo',
      badge: `${stats.suppliers} Distributors`,
      description:
        'Manage local grain traders, HUL/ITC distributors, Metro wholesale accounts, purchase orders, inwards goods receipt notes (GRN), and supplier payment ledgers.',
      primaryAction: {
        label: 'Suppliers Directory',
        path: '/inventory/suppliers',
        icon: Truck,
        primary: true
      },
      subsections: [
        { label: 'Suppliers & FMCG Distributors', path: '/inventory/suppliers', icon: Truck },
        { label: 'Purchase Orders (PO)', path: '/inventory/purchases', icon: FileText },
        { label: 'Goods Receipt Note (GRN)', path: '/inventory/grn', icon: Boxes }
      ],
      kpis: [
        { label: 'Active Distributors', value: `${stats.suppliers} Linked` },
        { label: 'Open Purchase Orders', value: `${stats.openPos} Pending` },
        { label: 'GRN Received', value: `${stats.grns} Inward`, highlight: 'emerald' },
        { label: 'Low Stock Items', value: `${stats.lowStockCount} Items` }
      ]
    },
    {
      number: '5',
      id: 'kirana-reports',
      title: '5. Expenses and Reports',
      subtitle: 'Daily Sales Ledger, P&L, Shop Expenses & GST Tax Hub',
      icon: BarChart3,
      color: 'rose',
      badge: 'Profit & Sales Insights',
      description:
        'Track daily shop expenses (electricity, rent, tea/snacks, transport), calculate daily gross profit margins, view top-selling items, and export monthly GST GSTR-1 summaries.',
      primaryAction: {
        label: 'View Daily Sales Report',
        path: '/reports/sales',
        icon: TrendingUp,
        primary: true
      },
      subsections: [
        { label: 'Daily Sales Report', path: '/reports/sales', icon: TrendingUp },
        { label: 'Analytics & Business Hub', path: '/reports', icon: BarChart3 },
        { label: 'Store Expenses & Shift Audit', path: '/settings/audit', icon: FileText },
        { label: 'GST Tax & Invoices Ledger', path: '/billing/invoices', icon: Receipt }
      ],
      kpis: [
        { label: "Today's Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald' },
        { label: "Today's Expenses", value: `₹${stats.todayExpenses.toLocaleString('en-IN')}`, highlight: 'rose' },
        { label: 'Avg Bill Value', value: `₹${Math.round(stats.todaySales / (stats.billCount || 1))}` },
        { label: 'Credit Outstanding', value: `₹${stats.customerUdhaar.toLocaleString('en-IN')}`, highlight: 'blue' }
      ]
    },
    {
      number: '6',
      id: 'kirana-loyalty',
      title: '6. Loyalty',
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
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <ScanLine className="w-3 h-3" />
                Press F2 for New Bill
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-slate-300 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Indian Kirana counter management: instant barcode checkout, daily shop expense ledger, cash counter balance, customer Udhaar Khata, and FMCG stock restock alerts.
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

            {/* Quick Action 2: Add Product */}
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all hover:scale-105 active:scale-95"
            >
              <PlusCircle className="w-4 h-4 stroke-[2.5]" />
              <span>+ Add Product</span>
            </button>

            {/* Quick Action 3: Add Expense */}
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm shadow-md shadow-rose-600/20 transition-all hover:scale-105 active:scale-95"
            >
              <MinusCircle className="w-4 h-4 stroke-[2.5]" />
              <span>- Add Expense</span>
            </button>

            {/* Customer Udhaar Khata Link */}
            <Link
              to="/customers"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <Users className="w-4 h-4 text-amber-300" />
              <span>Khata Book</span>
            </Link>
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
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Low Stock Items</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">
            {stats.lowStockCount} Items
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span className="text-rose-600 font-medium">Restock Required</span>
            <Link to="/inventory/stock" className="text-[11px] font-bold text-rose-600 hover:underline">
              View
            </Link>
          </div>
        </div>

        {/* Metric 6: Total Products on Shelves */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Stock on Shelves</span>
            <Boxes className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            ₹{(stats.inventoryValue / 100000).toFixed(2)}L
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
            <span>{stats.totalProducts} Barcode SKUs</span>
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="text-[11px] font-bold text-indigo-600 hover:underline"
            >
              + Item
            </button>
          </div>
        </div>
      </div>

      {/* ── 6 Main Sections Requested by User (1. Dashboard, 2. Billing, 3. Product & Stocks, 4. Suppliers, 5. Expenses and Reports, 6. Loyalty) ── */}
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

            const colorClasses = {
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
              }
            }[sec.color];

            const isMainDashboardSection = sec.id === 'kirana-dashboard';

            return (
              <div
                key={sec.id}
                className={`bg-white rounded-2xl border ${
                  isMainDashboardSection ? 'border-blue-300 ring-2 ring-blue-500/10 shadow-md' : 'border-slate-200 shadow-xs'
                } hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group ${colorClasses.border}`}
              >
                <div className="p-5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${colorClasses.iconBg}`}>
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

                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${colorClasses.badge}`}>
                      {sec.badge}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {sec.description}
                  </p>

                  {/* ── SPECIAL: Main Section 1 Dashboard Features Requested by User ── */}
                  {isMainDashboardSection ? (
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
                  ) : (
                    /* Default Section KPIs */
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

                  {/* Subsections List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Direct Modules:
                    </div>
                    {sec.subsections.map((sub, sIdx) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sIdx}
                          to={sub.path}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100/80 hover:text-blue-600 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <SubIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500" />
                            {sub.label}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Card Action Footer */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-100">
                  <Link
                    to={sec.primaryAction.path}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs ${colorClasses.btn}`}
                  >
                    <span>{sec.primaryAction.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Today's Store Expenses Ledger (Live Transparency) ── */}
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
            <Link
              to="/inventory/items"
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-xs flex items-center gap-1 transition-colors"
            >
              Full Catalogue <ArrowRight className="w-3.5 h-3.5" />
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
          {khataList.map((k) => (
            <div key={k.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{k.docNo || 'Invoice'}</h4>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700"
                  >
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
          MODAL 1: ADD EXPENSE (QUICK ACTION)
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
          MODAL 2: ADD PRODUCT (QUICK ACTION)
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
                    <option value="Flour & Grains">Flour & Grains</option>
                    <option value="Edible Oils">Edible Oils</option>
                    <option value="Spices & Seasoning">Spices & Seasoning</option>
                    <option value="Dairy & Eggs">Dairy & Eggs</option>
                    <option value="Instant Food">Instant Food</option>
                    <option value="Detergents & Household">Detergents & Household</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Rice & Pulses">Rice & Pulses</option>
                    <option value="Snacks & Biscuits">Snacks & Biscuits</option>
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
              <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                <Link
                  to="/inventory/items/new"
                  onClick={() => setIsAddProductOpen(false)}
                  className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Full Detailed Form
                </Link>

                <div className="flex items-center gap-2">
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
                    Save & Add to Shelf
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
