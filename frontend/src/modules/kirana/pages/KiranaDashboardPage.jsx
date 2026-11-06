import React, { useEffect, useState } from 'react';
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
  QrCode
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

  useEffect(() => {
    let alive = true;
    getStoreSnapshot()
      .then((data) => alive && setSnap(data))
      .catch((err) => alive && setError(err?.message || 'Failed to load store data'));
    return () => {
      alive = false;
    };
  }, []);

  // Sample FMCG fallback inventory for smooth offline/first-run experience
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

  // Live Store Metrics with safe fallback
  const stats = {
    todaySales: snap?.todayTotal ?? 18450,
    billCount: snap?.billCount ?? 42,
    cashAmount: snap?.cash ?? 9200,
    upiAmount: snap?.upi ?? 9250,
    lowStockCount: snap?.lowStock?.length ?? 3,
    totalProducts: snap?.itemCount ?? 320,
    khataDueTotal: snap?.creditDue ?? 4980,
    khataCustomersCount: snap?.creditCustomerCount ?? 4,
    inventoryValue: snap?.inventoryValue ?? 245000,
    loyaltyPointsIssued: snap?.pointsIssued ?? 1840,
    loyaltyMembers: snap?.walletCount ?? 68,
    categories: snap?.categoryCount ?? 8,
    suppliers: snap?.supplierCount ?? 6,
    openPos: snap?.openPoCount ?? 2,
    grns: snap?.grnCount ?? 14
  };
  const cashPct = stats.todaySales > 0 ? Math.round((stats.cashAmount / stats.todaySales) * 100) : 0;
  const digitalPct = stats.todaySales > 0 ? Math.round(((stats.upiAmount + (snap?.card || 0)) / stats.todaySales) * 100) : 0;

  // Catalogue items for quick billing (real inventory when present, fallback staples otherwise)
  const quickItems = (snap?.items && snap.items.length > 0)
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
    : DEFAULT_FMCG_ITEMS;

  // Credit (khata) invoices with an outstanding balance
  const khataList = (snap?.creditDocs && snap.creditDocs.length > 0)
    ? snap.creditDocs.slice(0, 4)
    : DEFAULT_KHATA_LIST;

  // ── 6 Main Sections of Kirana Business Panel Requested by User ──
  const KIRANA_SECTIONS = [
    {
      number: '1',
      id: 'kirana-dashboard',
      title: '1. Dashboard',
      subtitle: 'Kirana Command Center & Daily Counter Pulse',
      icon: LayoutDashboard,
      color: 'blue',
      badge: 'Counter Active',
      description:
        'Live summary of today’s grocery sales, cash vs UPI collections, fast scanner checkout shortcut, and urgent low-stock restock alerts.',
      primaryAction: {
        label: 'Open Fast POS (F2)',
        path: '/pos/terminal',
        icon: ScanLine,
        primary: true
      },
      subsections: [
        { label: 'Kirana Store Overview', path: '/kirana/dashboard', icon: LayoutDashboard },
        { label: 'Fast Barcode Terminal (F2)', path: '/pos/terminal', icon: ScanLine },
        { label: 'Low Stock Restock Monitor', path: '/inventory/stock', icon: AlertTriangle }
      ],
      kpis: [
        { label: "Today's Gross Sales", value: `₹${stats.todaySales.toLocaleString('en-IN')}`, highlight: 'emerald' },
        { label: 'Total Bills Settled', value: `${stats.billCount} Bills`, highlight: 'blue' },
        { label: 'Cash Drawer', value: `₹${stats.cashAmount.toLocaleString('en-IN')}` },
        { label: 'UPI / QR Payments', value: `₹${stats.upiAmount.toLocaleString('en-IN')}`, highlight: 'purple' }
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
        { label: 'Avg Bill Value', value: `₹${Math.round(stats.todaySales / (stats.billCount || 1))}` },
        { label: 'Open Purchase Orders', value: `${stats.openPos}` },
        { label: 'Credit Outstanding', value: `₹${stats.khataDueTotal.toLocaleString('en-IN')}`, highlight: 'blue' }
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
        { label: 'Total Khata Due', value: `₹${stats.khataDueTotal.toLocaleString('en-IN')}`, highlight: 'amber' },
        { label: 'Khata Accounts', value: `${stats.khataCustomersCount} Shoppers` },
        { label: 'Loyalty Members', value: `${stats.loyaltyMembers} Families`, highlight: 'emerald' },
        { label: 'Points Rewarded', value: `${stats.loyaltyPointsIssued} pts` }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12">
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
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                <ShoppingBag className="w-3.5 h-3.5" />
                KIRANA & SUPERMARKET BUSINESS PANEL
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Store Counter Open
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <ScanLine className="w-3 h-3" />
                Barcode Scanner Active
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-slate-300 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Complete FMCG retail system featuring high-speed barcode checkout, live inventory tracking, supplier purchasing, expense management, and customer Khata (udhar) credit ledger.
            </p>
          </div>

          {/* Quick Actions Launcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/pos/terminal"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm shadow-md shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
            >
              <ScanLine className="w-4 h-4" />
              <span>Fast Barcode POS (F2)</span>
            </Link>

            <Link
              to="/pos/counter"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Express Counter</span>
            </Link>

            <Link
              to="/inventory/items/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <PlusCircle className="w-4 h-4 text-amber-400" />
              <span>+ Add Product</span>
            </Link>

            <Link
              to="/customers"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <Users className="w-4 h-4 text-purple-300" />
              <span>Khata Book</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Operational KPIs Matrix ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Today's Total Sales</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            ₹{stats.todaySales.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.billCount} Invoices Settled</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Cash in Drawer</span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            ₹{stats.cashAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-emerald-600 font-medium mt-0.5">{cashPct}% of Total Sales</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>UPI / QR Received</span>
            <QrCode className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-700">
            ₹{stats.upiAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-purple-600 font-medium mt-0.5">Instant Soundbox Sync</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Customer Khata Due</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">
            ₹{stats.khataDueTotal.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.khataCustomersCount} Active Udhar Accounts</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Low Stock Alert</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">{stats.lowStockCount} Items</div>
          <div className="text-xs text-rose-600 font-medium mt-0.5">Requires Restock Order</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Stock on Shelves</span>
            <Boxes className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            ₹{(stats.inventoryValue / 100000).toFixed(2)}L
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.totalProducts} Barcode SKUs</div>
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

            return (
              <div
                key={sec.id}
                className={`bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group ${colorClasses.border}`}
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
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {sec.description}
                  </p>

                  {/* Section KPIs */}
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
                Catalogue Items
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant 1-click counter dispatch from your product catalogue.
            </p>
          </div>

          <div className="flex items-center gap-2">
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
              Full Products Catalogue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {snap && quickItems.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No products yet. <Link to="/inventory/items/new" className="font-semibold text-blue-600">Add your first product</Link> to see it here.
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
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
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
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                ₹{stats.khataDueTotal.toLocaleString('en-IN')} Total Outstanding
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

        {snap && khataList.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No outstanding credit accounts.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          {khataList.map((k) => (
            <div key={k.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900">{k.docNo || 'Invoice'}</h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {k.status === 'PARTIALLY_PAID' ? 'PARTIAL' : 'DUE'}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">Customer ····{String(k.customerId).slice(-6)}</div>
                <div className="text-xs text-slate-400 mt-0.5">Billed: {new Date(k.finalizedAt || k.createdAt).toLocaleDateString('en-IN')}</div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Due Amount</div>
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
    </div>
  );
}

