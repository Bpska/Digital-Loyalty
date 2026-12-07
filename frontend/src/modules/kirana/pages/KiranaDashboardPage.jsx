import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate, Link, useOutletContext } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import {
  ShoppingBag,
  Calendar,
  TrendingUp,
  Receipt,
  FileText,
  Printer,
  Download,
  RefreshCw,
  CheckCircle2,
  Zap,
  Smartphone,
  History,
  Search,
  X,
  ChevronRight,
  AlertCircle,
  Package,
  Layers,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  Trophy,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Users,
  Phone,
  AlertTriangle,
  Truck,
  Building2,
  Boxes,
  PlusCircle,
  Check,
  QrCode,
  IndianRupee,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { kiranaOrderService } from '../services/kiranaOrderService';
import { kiranaInventoryService } from '../services/kiranaInventoryService';
import { kiranaSupplierService } from '../services/kiranaSupplierService';
import { KiranaOrderReceiptModal } from '../components/KiranaOrderReceiptModal';

const CATEGORY_COLORS = ['#F97316', '#FACC15', '#38BDF8', '#22C55E', '#8B5CF6', '#EC4899'];

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Math.round(Number(val) || 0);
  return `₹ ${num.toLocaleString('en-IN')}`;
};

const formatCompactAxis = (val) => {
  const n = Number(val) || 0;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return `₹${n}`;
};

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function toIsoDateStr(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

// Default 10 Kirana Categories exported for KiranaAddItemPage, KiranaCategoriesPage, KiranaInstantBillPage & KiranaMobileBillPage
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
  { id: 'cat-10', name: 'Frozen Foods', code: 'CAT-FROZEN', status: 'ACTIVE', exampleProducts: 'McCain French Fries, Green Peas, Ice Cream', icon: '🧊' },
];

const isToday = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const isThisMonth = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

/** Stacked Coins Icon matching Today's Sales KPI card */
function CoinsIcon({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <ellipse cx="15" cy="12" rx="9" ry="4" fill="#FDE6C4" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 12V17C6 19.2 10 21 15 21C20 21 24 19.2 24 17V12" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M6 17V22C6 24.2 10 26 15 26C20 26 24 24.2 24 22V17" stroke="#9A4A17" strokeWidth="1.8" />
      <ellipse cx="23" cy="20" rx="7.5" ry="3.5" fill="#FCD39B" stroke="#9A4A17" strokeWidth="1.8" />
      <path d="M15.5 20V25C15.5 26.9 18.8 28.5 23 28.5C27.2 28.5 30.5 26.9 30.5 25V20" fill="#FDE6C4" stroke="#9A4A17" strokeWidth="1.8" />
    </svg>
  );
}

/** Kirana Shelf Rack SVG Icon matching Shelf Stock Health & Stock Status */
function GroceryShelfIcon({ className = 'w-7 h-7', stroke = '#1D4ED8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path d="M5 6V26M27 6V26M5 13H27M5 21H27" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      <rect x="8.5" y="7.5" width="5" height="5" rx="1" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="1.6" />
      <rect x="17.5" y="8.5" width="5.5" height="4" rx="1" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="1.6" />
      <rect x="9" y="15.5" width="6" height="5" rx="1" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="1.6" />
      <rect x="18" y="15.5" width="5" height="5" rx="1" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="1.6" />
    </svg>
  );
}

/** Mini Sparkline inside Today's Sales KPI card */
function MiniSparkline({ points = [] }) {
  const safe = points.length >= 2 ? points : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const coords = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * 52 + 2;
    const y = 20 - ((v - min) / span) * 16;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 56 24" className="w-14 h-6 shrink-0" fill="none">
      <polyline
        points={coords.join(' ')}
        stroke="#16A34A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Smart grocery / FMCG thumbnail */
function GroceryThumbnail({ name = '', category = '' }) {
  const lower = `${name} ${category}`.toLowerCase();
  let emoji = '🌾';
  let bg = 'from-[#FDE8D0] to-[#F6C89F]';
  if (lower.includes('milk') || lower.includes('dairy') || lower.includes('butter') || lower.includes('paneer') || lower.includes('curd')) {
    emoji = '🥛';
    bg = 'from-[#EAF4FF] to-[#BFD9FF]';
  } else if (lower.includes('biscuit') || lower.includes('snack') || lower.includes('chip') || lower.includes('maggi') || lower.includes('noodle')) {
    emoji = '🍪';
    bg = 'from-[#FFF1D6] to-[#FBD38D]';
  } else if (lower.includes('oil') || lower.includes('ghee')) {
    emoji = '🛢️';
    bg = 'from-[#FEF3C7] to-[#FDE68A]';
  } else if (lower.includes('soap') || lower.includes('personal') || lower.includes('shampoo') || lower.includes('paste')) {
    emoji = '🧴';
    bg = 'from-[#FCE7F3] to-[#F9A8D4]';
  } else if (lower.includes('house') || lower.includes('surf') || lower.includes('clean') || lower.includes('detergent')) {
    emoji = '🧹';
    bg = 'from-[#E9F7E4] to-[#C6E8BA]';
  } else if (lower.includes('tea') || lower.includes('coffee') || lower.includes('juice') || lower.includes('drink') || lower.includes('bev')) {
    emoji = '🧃';
    bg = 'from-[#F3E8FF] to-[#D8B4FE]';
  } else if (lower.includes('spice') || lower.includes('masala') || lower.includes('haldi') || lower.includes('chilli')) {
    emoji = '🌶️';
    bg = 'from-[#FFE4E6] to-[#FECDD3]';
  } else if (lower.includes('frozen') || lower.includes('ice')) {
    emoji = '🧊';
    bg = 'from-[#E0F2FE] to-[#BAE6FD]';
  }
  return (
    <div
      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${bg} border border-[#E8D2BD] flex items-center justify-center text-lg shrink-0 shadow-2xs`}
    >
      {emoji}
    </div>
  );
}

export default function KiranaDashboardPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';

  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentDateTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Live Data states
  const [allOrders, setAllOrders] = useState([]);
  const [dbCustomers, setDbCustomers] = useState([]);
  const [dbSuppliers, setDbSuppliers] = useState([]);
  const [localSuppliers, setLocalSuppliers] = useState([]);
  const [dbLowStockItems, setDbLowStockItems] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Interactive Period Selectors per Widget (matching Café & Salon Dashboards)
  const [kpiScope, setKpiScope] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [dailySalesPeriod, setDailySalesPeriod] = useState('today'); // 'today' | 'yesterday' | 'allTime'
  const [billsModePeriod, setBillsModePeriod] = useState('today'); // 'today' | 'thisWeek' | 'allTime'
  const [weeklyTrendPeriod, setWeeklyTrendPeriod] = useState('thisWeek'); // 'thisWeek' | 'lastWeek' | 'last30Days'
  const [userChangedScope, setUserChangedScope] = useState(false);

  // Header Popover states
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const dateMenuRef = useRef(null);
  const quickActionsRef = useRef(null);

  // Audit Modals & Receipt Slip Modal (100% preserved from Kirana workflow)
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);
  const [lowStockSearchQuery, setLowStockSearchQuery] = useState('');

  const [isTodayReportModalOpen, setIsTodayReportModalOpen] = useState(false);
  const [todayReportSearchQuery, setTodayReportSearchQuery] = useState('');

  const [isMonthReportModalOpen, setIsMonthReportModalOpen] = useState(false);
  const [monthReportSearchQuery, setMonthReportSearchQuery] = useState('');
  const [monthReportTab, setMonthReportTab] = useState('DAYS');
  const [expandedDayKey, setExpandedDayKey] = useState(null);

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState(null);

  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');

  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);

  const fetchData = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setRefreshing(true);
      try {
        setError('');
        setCatalogProducts(kiranaInventoryService.getProducts() || []);
        setLocalSuppliers(kiranaSupplierService.getSuppliersWithFinancials() || []);

        const [ordersRes, customersRes, suppliersRes, lowStockRes, productsRes] = await Promise.all([
          kiranaOrderService.getOrders(activeBusinessId),
          kiranaOrderService.getCustomers(activeBusinessId),
          kiranaOrderService.getSuppliers(activeBusinessId),
          kiranaOrderService.getLowStockItems(activeBusinessId),
          kiranaOrderService.getProducts(activeBusinessId),
        ]);

        const ordersArr = Array.isArray(ordersRes) ? ordersRes : [];
        setAllOrders(ordersArr);
        setDbCustomers(Array.isArray(customersRes) ? customersRes : []);
        setDbSuppliers(Array.isArray(suppliersRes) ? suppliersRes : []);
        setDbLowStockItems(Array.isArray(lowStockRes) ? lowStockRes : []);

        if (Array.isArray(productsRes) && productsRes.length > 0) {
          kiranaInventoryService.syncBackendItems(productsRes);
        }
        setCatalogProducts(kiranaInventoryService.getProducts() || []);
        setLocalSuppliers(kiranaSupplierService.getSuppliersWithFinancials() || []);

        // Smart initial chart scope: if 0 confirmed bills today but historical bills exist, surface them cleanly
        if (!userChangedScope) {
          const confirmedToday = ordersArr.some((o) => {
            const ok = o.status === 'BILLED' || o.status === 'COMPLETED' || Boolean(o.billNumber);
            return ok && isToday(o.billedAt || o.createdAt);
          });
          const confirmedAny = ordersArr.some(
            (o) => o.status === 'BILLED' || o.status === 'COMPLETED' || Boolean(o.billNumber),
          );
          if (!confirmedToday && confirmedAny) {
            setDailySalesPeriod('allTime');
            setBillsModePeriod('allTime');
          } else {
            setDailySalesPeriod('today');
            setBillsModePeriod('today');
          }
        }
      } catch (err) {
        console.warn('Failed to fetch kirana data:', err);
        setError('Could not connect to store database. Showing synced local records.');
      } finally {
        setLoading(false);
        if (showSpinner) setRefreshing(false);
      }
    },
    [activeBusinessId, userChangedScope],
  );

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => fetchData(false), 8000);
    const handleInventorySync = () => fetchData(false);

    window.addEventListener('kirana_items_changed', handleInventorySync);
    window.addEventListener('kirana_stock_changed', handleInventorySync);
    window.addEventListener('kirana_suppliers_changed', handleInventorySync);
    window.addEventListener('storage', handleInventorySync);

    return () => {
      clearInterval(interval);
      window.removeEventListener('kirana_items_changed', handleInventorySync);
      window.removeEventListener('kirana_stock_changed', handleInventorySync);
      window.removeEventListener('kirana_suppliers_changed', handleInventorySync);
      window.removeEventListener('storage', handleInventorySync);
    };
  }, [fetchData]);

  // Close popovers on outside click
  useEffect(() => {
    const handleDocClick = (e) => {
      if (dateMenuRef.current && !dateMenuRef.current.contains(e.target)) setDateMenuOpen(false);
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target)) setQuickActionsOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // Store & Owner Identity
  const storeName = useMemo(() => {
    return user?.business?.name || allOrders[0]?.businessName || 'Shree Ganesh Kirana & Supermarket';
  }, [user, allOrders]);

  const storeAddress = useMemo(() => {
    if (user?.business?.address) return user.business.address;
    if (activeBranch?.addressLine1) {
      return [activeBranch.addressLine1, activeBranch.city, activeBranch.state, activeBranch.postalCode]
        .filter(Boolean)
        .join(', ');
    }
    if (allOrders[0]?.customerAddress && allOrders[0].customerAddress !== 'Store Counter') {
      return allOrders[0].customerAddress;
    }
    return 'Shop 12, Main Market Road, Saheed Nagar, Bhubaneswar';
  }, [user, activeBranch, allOrders]);

  const fullUserName = user?.name || user?.business?.name || 'Kirana Owner';
  const firstName = fullUserName.trim().split(/\s+/)[0] || 'Owner';

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  // Confirmed Bills & Pending Mobile Orders
  const confirmedBills = useMemo(() => {
    return allOrders.filter(
      (o) => o.status === 'BILLED' || o.status === 'COMPLETED' || Boolean(o.billNumber),
    );
  }, [allOrders]);

  const pendingMobileOrdersCount = useMemo(() => {
    return allOrders.filter(
      (o) => o.status === 'PENDING' || (!o.billNumber && o.status !== 'CANCELLED'),
    ).length;
  }, [allOrders]);

  // Low Stock Items (merged DB + local Kirana inventory)
  const lowStockItems = useMemo(() => {
    const dbIds = new Set(dbLowStockItems.map((it) => String(it.id)));
    const localLowStock = catalogProducts
      .filter((it) => Number(it.stock ?? 0) <= Number(it.minStock || 5) && !dbIds.has(String(it.id)))
      .map((it) => ({
        id: it.id,
        name: it.name,
        category: it.category || 'Grocery & Staples',
        brand: it.brand || 'Store Brand',
        unit: it.unitType || 'PCS',
        stock: Number(it.stock) || 0,
        minStock: Number(it.minStock) || 5,
        reorderQty: Math.max(10, (Number(it.minStock) || 5) * 3 - (Number(it.stock) || 0)),
        mrp: Number(it.mrp || it.sellingPrice || 0),
      }));
    return [...dbLowStockItems, ...localLowStock];
  }, [dbLowStockItems, catalogProducts]);

  const outOfStockCount = useMemo(
    () => lowStockItems.filter((it) => Number(it.stock) <= 0).length,
    [lowStockItems],
  );
  const totalReorderUnitsNeeded = useMemo(
    () => lowStockItems.reduce((acc, it) => acc + (Number(it.reorderQty) || 10), 0),
    [lowStockItems],
  );
  const estReorderCost = useMemo(
    () => lowStockItems.reduce((acc, it) => acc + Number(it.reorderQty || 10) * Number(it.mrp || 100), 0),
    [lowStockItems],
  );

  const filteredLowStockItems = useMemo(() => {
    if (!lowStockSearchQuery.trim()) return lowStockItems;
    const q = lowStockSearchQuery.toLowerCase().trim();
    return lowStockItems.filter(
      (it) =>
        (it.name || '').toLowerCase().includes(q) ||
        (it.brand || '').toLowerCase().includes(q) ||
        (it.category || '').toLowerCase().includes(q),
    );
  }, [lowStockItems, lowStockSearchQuery]);

  // Today's & Month's Sales (used by Modals & PDF Exports)
  const todaysBills = useMemo(
    () => confirmedBills.filter((b) => isToday(b.billedAt || b.createdAt)),
    [confirmedBills],
  );
  const todaysSalesTotal = useMemo(
    () => todaysBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0),
    [todaysBills],
  );
  const todaysItemsSold = useMemo(() => {
    return todaysBills.reduce((acc, bill) => {
      if (bill.totalItems) return acc + Number(bill.totalItems);
      if (Array.isArray(bill.items)) {
        return acc + bill.items.reduce((s, it) => s + (Number(it.quantity || it.qty) || 1), 0);
      }
      return acc + 1;
    }, 0);
  }, [todaysBills]);
  const todaysTaxCollected = useMemo(
    () => todaysBills.reduce((acc, b) => acc + (Number(b.taxAmount) || 0), 0),
    [todaysBills],
  );
  const todaysPaymentBreakdown = useMemo(() => {
    const cash = todaysBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CASH')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const upi = todaysBills
      .filter((b) => ['UPI', 'ONLINE', 'UPI_QR'].includes((b.paymentMethod || '').toUpperCase()))
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const card = todaysBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CARD')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    return { cash, upi, card };
  }, [todaysBills]);

  const filteredTodayBills = useMemo(() => {
    if (!todayReportSearchQuery.trim()) return todaysBills;
    const q = todayReportSearchQuery.toLowerCase().trim();
    return todaysBills.filter(
      (b) =>
        (b.billNumber || '').toLowerCase().includes(q) ||
        (b.orderNumber || '').toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerPhone || '').toLowerCase().includes(q),
    );
  }, [todaysBills, todayReportSearchQuery]);

  const currentMonthName = useMemo(
    () => currentDateTime.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    [currentDateTime],
  );
  const monthsBills = useMemo(
    () => confirmedBills.filter((b) => isThisMonth(b.billedAt || b.createdAt)),
    [confirmedBills],
  );
  const monthsSalesTotal = useMemo(
    () => monthsBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0),
    [monthsBills],
  );
  const monthsItemsSold = useMemo(() => {
    return monthsBills.reduce((acc, bill) => {
      if (bill.totalItems) return acc + Number(bill.totalItems);
      if (Array.isArray(bill.items)) {
        return acc + bill.items.reduce((s, it) => s + (Number(it.quantity || it.qty) || 1), 0);
      }
      return acc + 1;
    }, 0);
  }, [monthsBills]);
  const monthsTaxCollected = useMemo(
    () => monthsBills.reduce((acc, b) => acc + (Number(b.taxAmount) || 0), 0),
    [monthsBills],
  );
  const monthsPaymentBreakdown = useMemo(() => {
    const cash = monthsBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CASH')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const upi = monthsBills
      .filter((b) => ['UPI', 'ONLINE', 'UPI_QR'].includes((b.paymentMethod || '').toUpperCase()))
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const card = monthsBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CARD')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    return { cash, upi, card };
  }, [monthsBills]);

  const monthlyDayWiseBreakdown = useMemo(() => {
    const map = {};
    monthsBills.forEach((b) => {
      const raw = b.billedAt || b.createdAt;
      if (!raw) return;
      const d = new Date(raw);
      const dateKey = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      if (!map[dateKey]) {
        map[dateKey] = {
          dateStr: dateKey,
          timestamp: d.getTime(),
          dayName: d.toLocaleDateString('en-IN', { weekday: 'long' }),
          salesTotal: 0,
          billsCount: 0,
          itemsCount: 0,
          bills: [],
        };
      }
      map[dateKey].salesTotal += Number(b.totalAmount) || 0;
      map[dateKey].billsCount += 1;
      map[dateKey].itemsCount += Number(b.totalItems) || (Array.isArray(b.items) ? b.items.length : 1);
      map[dateKey].bills.push(b);
    });
    return Object.values(map).sort((a, b) => b.timestamp - a.timestamp);
  }, [monthsBills]);

  const filteredMonthBills = useMemo(() => {
    if (!monthReportSearchQuery.trim()) return monthsBills;
    const q = monthReportSearchQuery.toLowerCase().trim();
    return monthsBills.filter(
      (b) =>
        (b.billNumber || '').toLowerCase().includes(q) ||
        (b.orderNumber || '').toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerPhone || '').toLowerCase().includes(q),
    );
  }, [monthsBills, monthReportSearchQuery]);

  // Consolidated Customers (DB + orders)
  const consolidatedCustomers = useMemo(() => {
    const map = new Map();
    dbCustomers.forEach((c) => {
      const cleanPhone = (c.customerPhone || '').trim();
      if (cleanPhone) {
        map.set(cleanPhone, {
          customerPhone: cleanPhone,
          customerName: c.customerName || 'Customer',
          customerAddress: c.customerAddress || '',
          totalOrders: Number(c.totalOrders) || 0,
          totalBills: Number(c.totalBills) || 0,
          totalSpent: Number(c.totalSpent) || 0,
          lastOrderDate: c.lastOrderDate || '',
          firstOrderDate: c.firstOrderDate || '',
          isRegistered: Boolean(c.isRegistered),
          customerType: c.customerType || 'Counter Customer',
          bills: [],
        });
      }
    });

    allOrders.forEach((order) => {
      const rawPhone = (order.customerPhone || '').trim();
      if (!rawPhone) return;
      const existing = map.get(rawPhone);
      const isConf = order.status === 'BILLED' || order.status === 'COMPLETED' || Boolean(order.billNumber);
      const orderDate = order.billedAt || order.createdAt;
      const amt = Number(order.totalAmount || 0);

      if (existing) {
        if (!existing.bills.some((b) => b.id === order.id)) existing.bills.push(order);
        if (order.customerName && existing.customerName === 'Customer') existing.customerName = order.customerName;
        if (orderDate && (!existing.lastOrderDate || new Date(orderDate) > new Date(existing.lastOrderDate))) {
          existing.lastOrderDate = orderDate;
        }
      } else {
        map.set(rawPhone, {
          customerPhone: rawPhone,
          customerName: order.customerName || 'Customer',
          customerAddress: order.customerAddress || '',
          totalOrders: 1,
          totalBills: isConf ? 1 : 0,
          totalSpent: isConf ? amt : 0,
          lastOrderDate: orderDate,
          firstOrderDate: order.createdAt || orderDate,
          isRegistered: rawPhone.length >= 10,
          customerType: order.notes?.includes('Manual') ? 'Counter Customer' : 'Mobile App Customer',
          bills: [order],
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const tA = a.lastOrderDate ? new Date(a.lastOrderDate).getTime() : 0;
      const tB = b.lastOrderDate ? new Date(b.lastOrderDate).getTime() : 0;
      return tB - tA;
    });
  }, [dbCustomers, allOrders]);

  const totalCustomersCount = consolidatedCustomers.length;
  const repeatCustomersCount = useMemo(
    () => consolidatedCustomers.filter((c) => c.totalOrders > 1 || c.bills.length > 1).length,
    [consolidatedCustomers],
  );
  const newCustomersThisMonthCount = useMemo(
    () =>
      consolidatedCustomers.filter((c) => {
        const d = c.firstOrderDate || c.lastOrderDate;
        return d && isThisMonth(d);
      }).length,
    [consolidatedCustomers],
  );
  const totalCustomerLifetimeSpend = useMemo(
    () => consolidatedCustomers.reduce((acc, c) => acc + (Number(c.totalSpent) || 0), 0),
    [consolidatedCustomers],
  );
  const avgCustomerSpend = totalCustomersCount > 0 ? totalCustomerLifetimeSpend / totalCustomersCount : 0;

  const filteredCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return consolidatedCustomers;
    const q = customerSearchQuery.toLowerCase().trim();
    return consolidatedCustomers.filter(
      (c) =>
        (c.customerName || '').toLowerCase().includes(q) ||
        (c.customerPhone || '').toLowerCase().includes(q),
    );
  }, [consolidatedCustomers, customerSearchQuery]);

  // Unified Suppliers (PostgreSQL + kiranaSupplierService)
  const suppliersList = useMemo(() => {
    const map = new Map();
    dbSuppliers.forEach((s) => {
      const key = String(s.id || s.name).toLowerCase();
      map.set(key, {
        ...s,
        phone: s.phone || s.mobileNumber || '',
        contactPerson: s.contactPerson || s.businessName || s.name,
        totalPurchasesAmount: Number(s.totalPurchasesAmount ?? s.totalPurchases ?? 0),
        outstandingDue: Number(s.outstandingDue ?? s.outstandingBalance ?? 0),
        totalPaid: Number(s.totalPaid ?? 0),
      });
    });
    localSuppliers.forEach((s) => {
      const key = String(s.id || s.name).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          ...s,
          phone: s.mobileNumber || s.phone || '',
          contactPerson: s.businessName || s.name,
          totalPurchasesAmount: Number(s.totalPurchases ?? 0),
          outstandingDue: Number(s.outstandingBalance ?? 0),
          totalPaid: Number(s.totalPaid ?? 0),
        });
      }
    });
    return [...map.values()];
  }, [dbSuppliers, localSuppliers]);

  const totalSuppliersPurchases = useMemo(
    () => suppliersList.reduce((acc, s) => acc + (Number(s.totalPurchasesAmount) || 0), 0),
    [suppliersList],
  );
  const totalSuppliersOutstandingDue = useMemo(
    () => suppliersList.reduce((acc, s) => acc + (Number(s.outstandingDue) || 0), 0),
    [suppliersList],
  );
  const totalSuppliersPaid = useMemo(
    () => suppliersList.reduce((acc, s) => acc + (Number(s.totalPaid) || 0), 0),
    [suppliersList],
  );

  const filteredSuppliers = useMemo(() => {
    if (!supplierSearchQuery.trim()) return suppliersList;
    const q = supplierSearchQuery.toLowerCase().trim();
    return suppliersList.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.contactPerson || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q),
    );
  }, [suppliersList, supplierSearchQuery]);

  // ── Comprehensive Kirana Analytics for Charts & KPIs ──
  const analytics = useMemo(() => {
    const now = new Date();
    const todayKey = toIsoDateStr(now);
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const yesterdayKey = toIsoDateStr(yest);

    const dayOfWeek = now.getDay();
    const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - diffToMon);
    const weekStartKey = toIsoDateStr(weekStart);

    const lastWeekStart = new Date(weekStart);
    lastWeekStart.setDate(weekStart.getDate() - 7);

    // Map product name -> category & cost lookup for accurate category & profit margin calculation
    const productMetaByName = new Map();
    catalogProducts.forEach((p) => {
      if (p.name) {
        productMetaByName.set(p.name.trim().toLowerCase(), p);
      }
    });

    const getOrderDateStr = (o) => {
      const raw = o.billedAt || o.createdAt;
      if (!raw) return todayKey;
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? todayKey : toIsoDateStr(d);
    };

    const getOrderHour = (o) => {
      const raw = o.billedAt || o.createdAt;
      if (!raw) return 11;
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? 11 : d.getHours();
    };

    const billsToday = confirmedBills.filter((b) => getOrderDateStr(b) === todayKey);
    const billsYesterday = confirmedBills.filter((b) => getOrderDateStr(b) === yesterdayKey);
    const billsWeek = confirmedBills.filter((b) => getOrderDateStr(b) >= weekStartKey);

    const todaySales = billsToday.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const yesterdaySales = billsYesterday.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const weekSales = billsWeek.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const allTimeSales = confirmedBills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);

    const salesGrowthPct =
      yesterdaySales > 0
        ? Math.round(((todaySales - yesterdaySales) / yesterdaySales) * 100)
        : todaySales > 0
        ? 100
        : 0;

    const billsGrowthPct =
      billsYesterday.length > 0
        ? Math.round(((billsToday.length - billsYesterday.length) / billsYesterday.length) * 100)
        : billsToday.length > 0
        ? 100
        : 0;

    // 7-day sparkline
    const sparkline7d = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dKey = toIsoDateStr(d);
      const sum = confirmedBills
        .filter((b) => getOrderDateStr(b) === dKey)
        .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
      sparkline7d.push(sum);
    }

    // Kirana Store Hourly Curve (7 AM .. 10 PM)
    const storeHours = [
      { hr: 7, label: '7:00 AM' },
      { hr: 9, label: '9:00 AM' },
      { hr: 11, label: '11:00 AM' },
      { hr: 13, label: '1:00 PM' },
      { hr: 15, label: '3:00 PM' },
      { hr: 17, label: '5:00 PM' },
      { hr: 19, label: '7:00 PM' },
      { hr: 21, label: '9:00 PM' },
      { hr: 22, label: '10:00 PM' },
    ];

    const buildHourlySeries = (subset) =>
      storeHours.map((slot, idx) => {
        const nextHr = storeHours[idx + 1]?.hr ?? 24;
        const sales = subset
          .filter((b) => {
            const h = getOrderHour(b);
            if (idx === 0) return h < nextHr;
            return h >= slot.hr && h < nextHr;
          })
          .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
        return { hour: slot.label, sales };
      });

    // Category Breakdown from Bill Line Items
    const inferCategory = (itemName = '', explicitCat = '') => {
      if (explicitCat) return explicitCat;
      const hit = productMetaByName.get(String(itemName).trim().toLowerCase());
      if (hit?.category) return hit.category;
      const lower = String(itemName).toLowerCase();
      if (lower.includes('milk') || lower.includes('butter') || lower.includes('paneer') || lower.includes('curd')) return 'Dairy Products';
      if (lower.includes('biscuit') || lower.includes('snack') || lower.includes('lays') || lower.includes('maggi')) return 'Biscuits & Snacks';
      if (lower.includes('oil') || lower.includes('ghee')) return 'Oil & Ghee';
      if (lower.includes('soap') || lower.includes('shampoo') || lower.includes('paste')) return 'Personal Care';
      if (lower.includes('surf') || lower.includes('vim') || lower.includes('harpic')) return 'Household Items';
      if (lower.includes('tea') || lower.includes('coffee') || lower.includes('juice') || lower.includes('cola')) return 'Beverages';
      if (lower.includes('masala') || lower.includes('haldi') || lower.includes('mirch')) return 'Spices & Masala';
      return 'Grocery & Staples';
    };

    const buildCategorySales = (subset) => {
      const map = new Map();
      subset.forEach((b) => {
        if (Array.isArray(b.items) && b.items.length > 0) {
          b.items.forEach((it) => {
            const cat = inferCategory(it.name || it.productName, it.category);
            const qty = Number(it.quantity || it.qty) || 1;
            const lineAmt = Number(it.total || it.lineTotal) || qty * Number(it.price || it.sellingPrice || 0);
            map.set(cat, (map.get(cat) || 0) + (lineAmt || 0));
          });
        } else {
          map.set('Grocery & Staples', (map.get('Grocery & Staples') || 0) + (Number(b.totalAmount) || 0));
        }
      });
      const total = [...map.values()].reduce((a, b) => a + b, 0);
      if (total <= 0) return { total: 0, items: [] };
      const items = [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, amount]) => ({
          name,
          amount,
          pct: Math.max(1, Math.round((amount / total) * 100)),
        }));
      return { total, items };
    };

    const shelfCatalogShare = (() => {
      if (catalogProducts.length === 0) return [];
      const map = new Map();
      catalogProducts.forEach((p) => {
        const cat = p.category || 'Grocery & Staples';
        map.set(cat, (map.get(cat) || 0) + 1);
      });
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => ({
          name,
          count,
          pct: Math.max(1, Math.round((count / catalogProducts.length) * 100)),
        }));
    })();

    // Glance Financials
    const buildGlance = (subset) => {
      const grossSales = subset.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
      const upiPaid = subset
        .filter((b) => ['UPI', 'ONLINE', 'UPI_QR'].includes((b.paymentMethod || '').toUpperCase()))
        .reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
      const cashPaid = Math.max(0, grossSales - upiPaid);

      // Estimate COGS from catalog purchasePrice or standard 82% FMCG cost ratio
      let estCost = 0;
      subset.forEach((b) => {
        if (Array.isArray(b.items) && b.items.length > 0) {
          b.items.forEach((it) => {
            const qty = Number(it.quantity || it.qty) || 1;
            const sell = Number(it.price || it.sellingPrice) || 0;
            const meta = productMetaByName.get(String(it.name || it.productName || '').trim().toLowerCase());
            const unitCost = meta?.purchasePrice > 0 ? Number(meta.purchasePrice) : sell * 0.82;
            estCost += qty * unitCost;
          });
        } else {
          estCost += (Number(b.totalAmount) || 0) * 0.82;
        }
      });
      const estMarginAmt = Math.max(0, Math.round(grossSales - estCost));
      const marginPct = grossSales > 0 ? Math.max(1, Math.round((estMarginAmt / grossSales) * 100)) : 0;
      return {
        grossSales,
        upiPaid,
        cashPaid,
        estMarginAmt,
        marginPct,
      };
    };

    // Top Selling Products
    const buildTopProducts = (subset) => {
      const map = new Map();
      subset.forEach((b) => {
        if (!Array.isArray(b.items)) return;
        b.items.forEach((it) => {
          const pName = (it.name || it.productName || 'Grocery Item').trim();
          const prev = map.get(pName) || {
            id: it.productId || it.id || pName,
            name: pName,
            category: inferCategory(pName, it.category),
            qty: 0,
            revenue: 0,
          };
          const q = Number(it.quantity || it.qty) || 1;
          const lineAmt = Number(it.total || it.lineTotal) || q * Number(it.price || it.sellingPrice || 0);
          prev.qty += q;
          prev.revenue += lineAmt;
          map.set(pName, prev);
        });
      });
      return [...map.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5);
    };

    const catalogueFallback = catalogProducts.slice(0, 5).map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category || 'Grocery & Staples',
      qty: Number(p.stock ?? 0),
      unitType: p.unitType || 'PCS',
      revenue: Number(p.sellingPrice || p.mrp || 0),
    }));

    // Bills by Channel & Tender
    const buildBillsByMode = (subset) => {
      const total = subset.length;
      if (total === 0) {
        return {
          total: 0,
          counterPos: { count: 0, pct: 0 },
          mobileApp: { count: 0, pct: 0 },
          upiDigital: { count: 0, pct: 0 },
        };
      }
      const mobileCount = subset.filter((b) => Boolean(b.orderNumber && !b.notes?.includes('Manual'))).length;
      const counterCount = total - mobileCount;
      const upiCount = subset.filter((b) =>
        ['UPI', 'ONLINE', 'UPI_QR'].includes((b.paymentMethod || '').toUpperCase()),
      ).length;
      return {
        total,
        counterPos: { count: counterCount, pct: Math.round((counterCount / total) * 100) },
        mobileApp: { count: mobileCount, pct: Math.round((mobileCount / total) * 100) },
        upiDigital: { count: upiCount, pct: Math.round((upiCount / total) * 100) },
      };
    };

    // Peak Store Hours (6 windows across Kirana operating day)
    const peakWindows = [
      { topLabel: '7 AM', botLabel: '10 AM', label: '7:00 AM – 10:00 AM', start: 0, end: 9 },
      { topLabel: '10 AM', botLabel: '1 PM', label: '10:00 AM – 1:00 PM', start: 10, end: 12 },
      { topLabel: '1 PM', botLabel: '4 PM', label: '1:00 PM – 4:00 PM', start: 13, end: 15 },
      { topLabel: '4 PM', botLabel: '7 PM', label: '4:00 PM – 7:00 PM', start: 16, end: 18 },
      { topLabel: '7 PM', botLabel: '9 PM', label: '7:00 PM – 9:00 PM', start: 19, end: 20 },
      { topLabel: '9 PM', botLabel: '11 PM', label: '9:00 PM – 11:00 PM', start: 21, end: 23 },
    ];

    const buildPeakSlots = (subset) =>
      peakWindows.map((win) => {
        const count = subset.filter((b) => {
          const hr = getOrderHour(b);
          return hr >= win.start && hr <= win.end;
        }).length;
        return {
          topLabel: win.topLabel,
          botLabel: win.botLabel,
          label: win.label,
          orders: count,
        };
      });

    // Weekly Sales Trend
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const thisWeekSeries = dayNames.map((dayLabel, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const dKey = toIsoDateStr(d);
      const sales = confirmedBills
        .filter((b) => getOrderDateStr(b) === dKey)
        .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
      return { day: dayLabel, sales };
    });

    const lastWeekSeries = dayNames.map((dayLabel, idx) => {
      const d = new Date(lastWeekStart);
      d.setDate(lastWeekStart.getDate() + idx);
      const dKey = toIsoDateStr(d);
      const sales = confirmedBills
        .filter((b) => getOrderDateStr(b) === dKey)
        .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
      return { day: dayLabel, sales };
    });

    const last30Series = [];
    for (let bucket = 5; bucket >= 0; bucket--) {
      const endD = new Date(now);
      endD.setDate(now.getDate() - bucket * 5);
      const startD = new Date(endD);
      startD.setDate(endD.getDate() - 4);
      const sKey = toIsoDateStr(startD);
      const eKey = toIsoDateStr(endD);
      const label = endD.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      const sales = confirmedBills
        .filter((b) => {
          const dk = getOrderDateStr(b);
          return dk >= sKey && dk <= eKey;
        })
        .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
      last30Series.push({ day: label, sales });
    }

    // Shelf Stock Health
    const totalSkus = Math.max(catalogProducts.length, lowStockItems.length);
    const lowNonZeroCount = Math.max(0, lowStockItems.length - outOfStockCount);
    const healthySkus = Math.max(0, totalSkus - lowStockItems.length);
    const healthyPct = totalSkus > 0 ? Math.round((healthySkus / totalSkus) * 100) : 100;

    return {
      kpis: {
        todaySales,
        weekSales,
        allTimeSales,
        salesGrowthPct,
        sparkline7d,
        todayBillsCount: billsToday.length,
        weekBillsCount: billsWeek.length,
        allTimeBillsCount: confirmedBills.length,
        billsGrowthPct,
        totalSkus,
        healthySkus,
        lowNonZeroCount,
        outOfStockCount,
        healthyPct,
      },
      dailySalesSeries: {
        today: buildHourlySeries(billsToday),
        yesterday: buildHourlySeries(billsYesterday),
        allTime: buildHourlySeries(confirmedBills),
      },
      categorySales: {
        today: buildCategorySales(billsToday),
        thisWeek: buildCategorySales(billsWeek),
        allTime: buildCategorySales(confirmedBills),
        shelfShare: shelfCatalogShare,
      },
      glance: {
        today: buildGlance(billsToday),
        thisWeek: buildGlance(billsWeek),
        allTime: buildGlance(confirmedBills),
      },
      topProducts: {
        today: buildTopProducts(billsToday),
        thisWeek: buildTopProducts(billsWeek),
        allTime: buildTopProducts(confirmedBills),
        catalogueFallback,
      },
      billsByMode: {
        today: buildBillsByMode(billsToday),
        thisWeek: buildBillsByMode(billsWeek),
        allTime: buildBillsByMode(confirmedBills),
      },
      peakHours: {
        today: buildPeakSlots(billsToday),
        allTime: buildPeakSlots(confirmedBills),
      },
      weeklyTrend: {
        thisWeek: thisWeekSeries,
        lastWeek: lastWeekSeries,
        last30Days: last30Series,
      },
    };
  }, [confirmedBills, catalogProducts, lowStockItems, outOfStockCount]);

  const { kpis } = analytics;

  const displayedSales =
    kpiScope === 'allTime'
      ? kpis.allTimeSales
      : kpiScope === 'thisWeek'
      ? kpis.weekSales
      : kpis.todaySales;
  const displayedBillsCount =
    kpiScope === 'allTime'
      ? kpis.allTimeBillsCount
      : kpiScope === 'thisWeek'
      ? kpis.weekBillsCount
      : kpis.todayBillsCount;
  const displayedBasketAvg =
    displayedBillsCount > 0
      ? Math.round(displayedSales / displayedBillsCount)
      : kpis.allTimeBillsCount > 0
      ? Math.round(kpis.allTimeSales / kpis.allTimeBillsCount)
      : 0;

  const salesLabel =
    kpiScope === 'allTime' ? 'Total Sales' : kpiScope === 'thisWeek' ? 'Week Sales' : "Today's Sales";

  // 1. Daily Store Sales Chart Data & Peak Bubble
  const dailyChartData = useMemo(() => {
    const series = analytics.dailySalesSeries[dailySalesPeriod] || analytics.dailySalesSeries.today || [];
    let maxVal = -1;
    let peakIndex = -1;
    series.forEach((pt, idx) => {
      if (pt.sales > maxVal) {
        maxVal = pt.sales;
        peakIndex = idx;
      }
    });
    return series.map((pt, idx) => ({
      ...pt,
      isPeak: maxVal > 0 && idx === peakIndex,
    }));
  }, [analytics, dailySalesPeriod]);

  // 2. Category Donut Breakdown
  const categoryBreakdown = useMemo(() => {
    const todayCat = analytics.categorySales.today;
    const weekCat = analytics.categorySales.thisWeek;
    const allCat = analytics.categorySales.allTime;
    const shelfShare = analytics.categorySales.shelfShare || [];

    if (kpiScope === 'today' && todayCat.items.length > 0) {
      return { total: todayCat.total, items: todayCat.items, mode: 'Today Sales' };
    }
    if (kpiScope === 'thisWeek' && weekCat.items.length > 0) {
      return { total: weekCat.total, items: weekCat.items, mode: 'Week Sales' };
    }
    if (allCat.items.length > 0) {
      return {
        total: allCat.total,
        items: allCat.items,
        mode: todayCat.items.length > 0 ? 'Total Sales' : 'All-Time Sales',
      };
    }
    if (shelfShare.length > 0) {
      return {
        total: 0,
        items: shelfShare.map((c) => ({ name: c.name, amount: c.count, pct: c.pct })),
        mode: 'Shelf Share',
      };
    }
    return { total: 0, items: [], mode: 'Category Sales' };
  }, [analytics, kpiScope]);

  // 3. Glance Financials
  const activeGlance = useMemo(() => {
    const gToday = analytics.glance.today;
    const gWeek = analytics.glance.thisWeek;
    const gAll = analytics.glance.allTime;
    if (kpiScope === 'allTime') return { ...gAll, label: 'Overall at a Glance' };
    if (kpiScope === 'thisWeek') return { ...gWeek, label: 'This Week at a Glance' };
    if (gToday.grossSales > 0) return { ...gToday, label: 'Today at a Glance' };
    if (gAll.grossSales > 0) return { ...gAll, label: 'Today at a Glance (Cumulative)' };
    return { ...gToday, label: 'Today at a Glance' };
  }, [analytics, kpiScope]);

  // 4. Top Selling Products
  const topSelling = useMemo(() => {
    const tToday = analytics.topProducts.today;
    const tWeek = analytics.topProducts.thisWeek;
    const tAll = analytics.topProducts.allTime;
    const tCat = analytics.topProducts.catalogueFallback;

    if (kpiScope === 'today' && tToday.length > 0) return { list: tToday, tag: 'Today', isCatalog: false };
    if (kpiScope === 'thisWeek' && tWeek.length > 0) return { list: tWeek, tag: 'This Week', isCatalog: false };
    if (tAll.length > 0) return { list: tAll, tag: tToday.length > 0 ? 'Today' : 'All Time', isCatalog: false };
    return { list: tCat, tag: 'Store Shelf', isCatalog: true };
  }, [analytics, kpiScope]);

  // 5. Stock Health Donut Data
  const stockDonutData = useMemo(() => {
    const healthy = kpis.healthySkus || 0;
    const low = kpis.lowNonZeroCount || 0;
    const out = kpis.outOfStockCount || 0;
    if (healthy + low + out === 0) {
      return [{ name: 'Empty Shelf', value: 1, color: '#E5DDD5' }];
    }
    return [
      { name: 'In Stock', value: healthy, color: '#22C55E' },
      { name: 'Low Stock', value: low, color: '#F59E0B' },
      { name: 'Out of Stock', value: out, color: '#EF4444' },
    ].filter((d) => d.value > 0);
  }, [kpis.healthySkus, kpis.lowNonZeroCount, kpis.outOfStockCount]);

  // 6. Bills by Mode
  const billsModeStats = useMemo(
    () => analytics.billsByMode[billsModePeriod] || analytics.billsByMode.allTime,
    [analytics, billsModePeriod],
  );

  // 7. Peak Store Hours
  const peakHoursData = useMemo(() => {
    const todaySlots = analytics.peakHours.today;
    const allSlots = analytics.peakHours.allTime;
    const hasToday = todaySlots.some((s) => s.orders > 0);
    const chosen = kpiScope === 'today' && hasToday ? todaySlots : allSlots;

    let maxOrders = -1;
    let peakIdx = -1;
    chosen.forEach((s, i) => {
      if (s.orders > maxOrders) {
        maxOrders = s.orders;
        peakIdx = i;
      }
    });
    return chosen.map((s, i) => ({
      ...s,
      isPeak: maxOrders > 0 && i === peakIdx,
    }));
  }, [analytics, kpiScope]);

  // 8. Weekly Sales Trend
  const weeklyTrendData = useMemo(() => {
    const series = analytics.weeklyTrend[weeklyTrendPeriod] || analytics.weeklyTrend.thisWeek;
    if (
      weeklyTrendPeriod === 'thisWeek' &&
      series.every((d) => d.sales === 0) &&
      analytics.weeklyTrend.last30Days.some((d) => d.sales > 0)
    ) {
      return analytics.weeklyTrend.last30Days;
    }
    return series;
  }, [analytics, weeklyTrendPeriod]);

  // ── Official jsPDF Export Generators (100% preserved) ──
  function handleDownloadLowStockReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 22, 'F');
      doc.setFillColor(0, 127, 95);
      doc.rect(0, 22, pageWidth, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(255, 255, 255);
      doc.text(storeName.toUpperCase(), pageWidth / 2, 10, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(232, 245, 233);
      doc.text(storeAddress, pageWidth / 2, 16.5, { align: 'center' });

      y = 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 77, 57);
      doc.text('CRITICAL LOW STOCK INVENTORY & RESTOCK CHECKLIST', pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('PRODUCT NAME', 16, y + 4.8);
      doc.text('CATEGORY', 76, y + 4.8);
      doc.text('CURRENT STOCK', 118, y + 4.8);
      doc.text('MIN LEVEL', 148, y + 4.8);
      doc.text('REORDER QTY', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      if (lowStockItems.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(100, 116, 139);
        doc.text('All products are healthy and in stock. Zero low-stock alerts!', pageWidth / 2, y + 10, { align: 'center' });
      } else {
        lowStockItems.forEach((it, idx) => {
          if (y > 270) {
            doc.addPage();
            y = 15;
          }
          if (idx % 2 === 1) {
            doc.setFillColor(244, 251, 247);
            doc.rect(14, y, pageWidth - 28, 6.5, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          doc.text(doc.splitTextToSize(String(it.name || 'Product'), 55)[0], 16, y + 4.5);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          doc.text(doc.splitTextToSize(String(it.category || 'Grocery'), 38)[0], 76, y + 4.5);
          doc.text(`${it.stock} ${it.unit || 'PCS'}`, 118, y + 4.5);
          doc.text(`${it.minStock || 5} ${it.unit || 'PCS'}`, 148, y + 4.5);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 127, 95);
          doc.text(`+${it.reorderQty || 15} ${it.unit || 'PCS'}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }
      doc.save(`Kirana_Low_Stock_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`);
    } catch {
      window.print();
    }
  }

  function handleDownloadTodaysReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 22, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(255, 255, 255);
      doc.text(storeName.toUpperCase(), pageWidth / 2, 10, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(storeAddress, pageWidth / 2, 16.5, { align: 'center' });

      y = 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 77, 57);
      doc.text(`TODAY'S SALES REPORT — Rs. ${todaysSalesTotal.toLocaleString('en-IN')} (${todaysBills.length} Bills)`, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('BILL #', 16, y + 4.8);
      doc.text('CUSTOMER', 65, y + 4.8);
      doc.text('PAYMENT', 135, y + 4.8);
      doc.text('AMOUNT', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      todaysBills.forEach((b, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(14, y, pageWidth - 28, 6.5, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(b.billNumber || `INV-KIR-${String(b.id || '').slice(0, 4)}`, 16, y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text(doc.splitTextToSize(`${b.customerName || 'Customer'}`, 62)[0], 65, y + 4.5);
        doc.text((b.paymentMethod || 'CASH').toUpperCase(), 135, y + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`Rs. ${Number(b.totalAmount || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
        y += 6.5;
      });
      doc.save(`Todays_Sales_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`);
    } catch {
      window.print();
    }
  }

  function handleDownloadMonthsReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 22, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(255, 255, 255);
      doc.text(storeName.toUpperCase(), pageWidth / 2, 10, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(storeAddress, pageWidth / 2, 16.5, { align: 'center' });

      y = 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 77, 57);
      doc.text(`MONTHLY SALES REPORT (${currentMonthName.toUpperCase()}) — Rs. ${monthsSalesTotal.toLocaleString('en-IN')}`, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('DATE', 16, y + 4.8);
      doc.text('DAY', 65, y + 4.8);
      doc.text('BILLS', 118, y + 4.8);
      doc.text('TOTAL SALES', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      monthlyDayWiseBreakdown.forEach((day, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(14, y, pageWidth - 28, 6.5, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(day.dateStr, 16, y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text(day.dayName, 65, y + 4.5);
        doc.text(`${day.billsCount} bills`, 118, y + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`Rs. ${day.salesTotal.toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
        y += 6.5;
      });
      doc.save(`Monthly_Sales_Report_${currentDateTime.getFullYear()}_${String(currentDateTime.getMonth() + 1).padStart(2, '0')}.pdf`);
    } catch {
      window.print();
    }
  }

  function handleDownloadCustomerReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 22, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(255, 255, 255);
      doc.text(storeName.toUpperCase(), pageWidth / 2, 10, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(storeAddress, pageWidth / 2, 16.5, { align: 'center' });

      y = 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 77, 57);
      doc.text(`CUSTOMERS DIRECTORY (${totalCustomersCount} CUSTOMERS)`, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('CUSTOMER', 16, y + 4.8);
      doc.text('PHONE', 85, y + 4.8);
      doc.text('ORDERS', 135, y + 4.8);
      doc.text('TOTAL SPENT', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      consolidatedCustomers.forEach((c, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(14, y, pageWidth - 28, 6.5, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(doc.splitTextToSize(String(c.customerName || 'Customer'), 64)[0], 16, y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text(c.customerPhone || 'N/A', 85, y + 4.5);
        doc.text(`${c.totalBills || c.bills?.length || 1}`, 135, y + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`Rs. ${Number(c.totalSpent || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
        y += 6.5;
      });
      doc.save(`Kirana_Customers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`);
    } catch {
      window.print();
    }
  }

  function handleDownloadSuppliersReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      doc.setFillColor(0, 77, 57);
      doc.rect(0, 0, pageWidth, 22, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(255, 255, 255);
      doc.text(storeName.toUpperCase(), pageWidth / 2, 10, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(storeAddress, pageWidth / 2, 16.5, { align: 'center' });

      y = 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 77, 57);
      doc.text(`SUPPLIERS & VENDORS DIRECTORY (${suppliersList.length} VENDORS)`, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('SUPPLIER', 16, y + 4.8);
      doc.text('PHONE', 90, y + 4.8);
      doc.text('PAID', 135, y + 4.8);
      doc.text('BALANCE DUE', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      suppliersList.forEach((s, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        if (idx % 2 === 1) {
          doc.setFillColor(244, 251, 247);
          doc.rect(14, y, pageWidth - 28, 6.5, 'F');
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(doc.splitTextToSize(String(s.name || 'Supplier'), 68)[0], 16, y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text(s.phone || 'N/A', 90, y + 4.5);
        doc.text(`Rs. ${Number(s.totalPaid || 0).toLocaleString('en-IN')}`, 135, y + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`Rs. ${Number(s.outstandingDue || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
        y += 6.5;
      });
      doc.save(`Kirana_Suppliers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`);
    } catch {
      window.print();
    }
  }

  // Custom Peak Dot & Callout Bubble for Daily Store Sales AreaChart
  const renderDailyPeakDot = (props) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload?.isPeak) return null;
    const labelText = `₹${Math.round(payload.sales).toLocaleString('en-IN')}`;
    const pillW = Math.max(46, labelText.length * 7.5 + 16);
    return (
      <g key={`peak-${payload.hour}`}>
        <rect
          x={cx - pillW / 2}
          y={Math.max(4, cy - 34)}
          width={pillW}
          height={22}
          rx={11}
          fill="#C25216"
        />
        <text
          x={cx}
          y={Math.max(19, cy - 19)}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11"
          fontWeight="800"
        >
          {labelText}
        </text>
        <circle cx={cx} cy={cy} r={5.5} fill="#EA6C1E" stroke="#FFFFFF" strokeWidth={2.5} />
      </g>
    );
  };

  // Custom Crown + Callout Badge for Peak Hours BarChart
  const renderPeakCrownLabel = (props) => {
    const { x, y, width, index } = props;
    const entry = peakHoursData[index];
    if (!entry?.isPeak || entry.orders <= 0) return null;
    const cx = x + width / 2;
    const badgeText = `Peak: ${entry.orders} Bills`;
    const bw = Math.max(88, badgeText.length * 6.2 + 16);
    return (
      <g>
        <rect x={cx - bw / 2} y={Math.max(0, y - 40)} width={bw} height={20} rx={6} fill="#6D28D9" />
        <polygon
          points={`${cx - 4},${Math.max(20, y - 20)} ${cx + 4},${Math.max(20, y - 20)} ${cx},${Math.max(24, y - 16)}`}
          fill="#6D28D9"
        />
        <text
          x={cx}
          y={Math.max(14, y - 26)}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="700"
        >
          {badgeText}
        </text>
        <path
          d={`M${cx - 8} ${Math.max(36, y - 4)} L${cx - 10} ${Math.max(26, y - 14)} L${cx - 4} ${Math.max(31, y - 9)} L${cx} ${Math.max(24, y - 16)} L${cx + 4} ${Math.max(31, y - 9)} L${cx + 10} ${Math.max(26, y - 14)} L${cx + 8} ${Math.max(36, y - 4)} Z`}
          fill="#F59E0B"
          stroke="#D97706"
          strokeWidth="0.8"
        />
      </g>
    );
  };

  const quickActions = [
    {
      label: 'Instant Bill',
      icon: Zap,
      bg: 'bg-[#FFF3E6] hover:bg-[#FFE8CF] border-[#F5D8BC]',
      iconColor: 'text-[#C25216]',
      path: '/kirana/instant-bill',
    },
    {
      label: pendingMobileOrdersCount > 0 ? `Mobile (${pendingMobileOrdersCount})` : 'Mobile Bill',
      icon: Smartphone,
      bg: 'bg-[#F3EEFF] hover:bg-[#E7DDFF] border-[#DDD0FF]',
      iconColor: 'text-[#6D28D9]',
      path: '/kirana/mobile-bill',
    },
    {
      label: 'Add Product',
      icon: PlusCircle,
      bg: 'bg-[#E9FBF0] hover:bg-[#D5F6E3] border-[#BBEAD0]',
      iconColor: 'text-[#15803D]',
      path: '/kirana/items/new',
    },
    {
      label: 'Low Stock',
      icon: AlertTriangle,
      bg: 'bg-[#FFEFF2] hover:bg-[#FFE0E6] border-[#FCCDD6]',
      iconColor: 'text-[#E11D48]',
      path: '/kirana/low-stock',
    },
    {
      label: 'Purchase In',
      icon: Truck,
      bg: 'bg-[#EAF4FF] hover:bg-[#D8EAFF] border-[#C0DCFF]',
      iconColor: 'text-[#1D4ED8]',
      path: '/kirana/purchases',
    },
    {
      label: 'Bill History',
      icon: History,
      bg: 'bg-[#F9EEFF] hover:bg-[#F2DFFF] border-[#E8CEFF]',
      iconColor: 'text-[#9333EA]',
      path: '/kirana/bill-history',
    },
  ];

  return (
    <div className="space-y-4 pb-10 text-[#2B1409]">
      {/* Notice Banner if offline fallback */}
      {error && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-800 font-medium">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchData(true)}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ──────────────── ROW 1: GREETING & UTILITY HEADER ──────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pt-0.5">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507] flex items-center gap-2">
            <span>
              {getTimeGreeting()}, {firstName}!
            </span>
            <span className="inline-block animate-pulse">👋</span>
            {refreshing && (
              <RefreshCw className="w-4 h-4 text-[#C25216] animate-spin ml-1" title="Syncing kirana database..." />
            )}
          </h1>
          <p className="text-[13px] text-[#6F5444] font-medium mt-0.5">
            Track counter bills, grocery stock, suppliers, customer khata and grow your kirana store.
          </p>
        </div>

        {/* Right Controls: Search, Date/Scope Selector, Quick Actions Popover */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Unified Kirana Search Bar Button (Opens Ctrl+K Search Modal on Click) */}
          <button
            type="button"
            onClick={() => {
              if (outletCtx?.onOpenCommand) {
                outletCtx.onOpenCommand();
              } else {
                window.dispatchEvent(new CustomEvent('heylane_open_command_palette'));
              }
            }}
            className="h-10 flex-1 sm:flex-initial sm:w-[295px] rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D96B27] hover:bg-[#FFF9F4] px-3.5 flex items-center justify-between gap-2.5 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#D96B27]/20 transition-all cursor-pointer group text-left"
            title="Search kirana products, bills, suppliers or customers (Ctrl+K)"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-[#8C6D5B] group-hover:text-[#C25216] shrink-0 transition-colors" />
              <span className="text-xs text-[#9C8171] group-hover:text-[#5C3D28] font-medium truncate transition-colors">
                Search products, bills, suppliers...
              </span>
            </span>
            <kbd className="shrink-0 inline-flex items-center justify-center h-6 px-2 rounded-md bg-[#F5ECE2] group-hover:bg-[#EFE0D0] border border-[#E2D0BF] text-[10.5px] font-bold text-[#6E4E3A] leading-none transition-colors">
              Ctrl+K
            </kbd>
          </button>

          {/* Date & Global Period Filter Pill */}
          <div ref={dateMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setDateMenuOpen((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-2 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-[#9A4A17]" />
              <span>
                {kpiScope === 'today'
                  ? formattedToday
                  : kpiScope === 'thisWeek'
                  ? `This Week · ${formattedToday}`
                  : `All Time · ${formattedToday}`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8C6D5B]" />
            </button>

            {dateMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-1.5 z-30 text-xs">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B69]">
                  Store Data Scope
                </div>
                {[
                  { key: 'today', label: `Today (${formattedToday})` },
                  { key: 'thisWeek', label: 'This Week (Mon – Sun)' },
                  { key: 'allTime', label: 'All Time (Full DB History)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setUserChangedScope(true);
                      setKpiScope(opt.key);
                      if (opt.key === 'today') {
                        setDailySalesPeriod('today');
                        setBillsModePeriod('today');
                      } else if (opt.key === 'thisWeek') {
                        setBillsModePeriod('thisWeek');
                      } else {
                        setDailySalesPeriod('allTime');
                        setBillsModePeriod('allTime');
                      }
                      setDateMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-semibold transition-colors ${
                      kpiScope === opt.key
                        ? 'bg-[#FFF3E6] text-[#C25216]'
                        : 'text-[#3B1A0B] hover:bg-[#FAF4EC]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {kpiScope === opt.key && <Check className="w-3.5 h-3.5 text-[#C25216]" />}
                  </button>
                ))}
                <div className="border-t border-[#F2E6DA] my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setDateMenuOpen(false);
                    setIsMonthReportModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#3B1A0B] hover:bg-[#FAF4EC] font-semibold"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C25216]" />
                  <span>Monthly Sales Audit ({currentMonthName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateMenuOpen(false);
                    fetchData(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#6E4E3A] hover:bg-[#FAF4EC] font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Live Data</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions Popover Button */}
          <div ref={quickActionsRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickActionsOpen((v) => !v)}
              className="h-10 px-3 rounded-xl bg-[#FFFDFB] border border-[#E8D7C6] hover:border-[#D4B499] flex items-center gap-1.5 text-xs font-bold text-[#3B1A0B] shadow-2xs transition-colors cursor-pointer"
              title="Kirana Quick Actions"
              aria-label="Kirana Quick Actions"
            >
              <Zap className="w-4 h-4 text-[#C25216]" />
              <span className="hidden sm:inline">Quick Actions</span>
              {pendingMobileOrdersCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            {quickActionsOpen && (
              <div className="absolute right-0 mt-1.5 w-84 rounded-2xl bg-white border border-[#EAD8C7] shadow-xl p-3.5 z-40">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="text-xs font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#C25216]" />
                    <span>Kirana Quick Actions</span>
                  </div>
                  <span className="text-[10px] font-semibold text-[#7D6252]">Store Shortcuts</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {quickActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.path}
                        type="button"
                        onClick={() => {
                          setQuickActionsOpen(false);
                          navigate(act.path);
                        }}
                        className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${act.bg}`}
                      >
                        <Icon className={`w-4 h-4 ${act.iconColor}`} strokeWidth={2.1} />
                        <span className="text-[10.5px] font-bold text-[#2B1409] leading-tight">
                          {act.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Audit & PDF Exports Strip */}
                <div className="mt-3 pt-2.5 border-t border-[#F2E6DA] space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C6D5B] px-1">
                    Audit Ledgers & PDF Reports
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        setIsTodayReportModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[#C25216]" />
                      <span>Today Sales PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        setIsMonthReportModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarDays className="w-3.5 h-3.5 text-[#C25216]" />
                      <span>Month Audit PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        setIsLowStockModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span>Restock Checklist</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickActionsOpen(false);
                        setIsSupplierModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAF4EC] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#3B1A0B] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Suppliers Audit</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 2: 6 COMPACT KIRANA KPI SUMMARY CARDS ──────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {/* 1. Today's Sales */}
        <div
          onClick={() => setIsTodayReportModalOpen(true)}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FDEBD7] border border-[#F4D6B6] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/75 border border-[#F0CCA6] flex items-center justify-center shrink-0">
              <CoinsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">{salesLabel}</div>
              <div className="text-lg font-black text-[#1F0E05] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedSales)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1">
            <span
              className={`text-[10px] font-bold flex items-center gap-0.5 ${
                kpis.salesGrowthPct >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {kpiScope === 'today' && kpis.todaySales === 0 && kpis.allTimeSales > 0 ? (
                <span className="text-[#8C4A19]">All-time: {formatINR(kpis.allTimeSales)}</span>
              ) : (
                <>
                  <span>{kpis.salesGrowthPct >= 0 ? '↑' : '↓'}</span>
                  <span>
                    {kpis.salesGrowthPct >= 0 ? `+${kpis.salesGrowthPct}%` : `${kpis.salesGrowthPct}%`} vs yesterday
                  </span>
                </>
              )}
            </span>
            <MiniSparkline points={kpis.sparkline7d} />
          </div>
        </div>

        {/* 2. Total Bills */}
        <div
          onClick={() => navigate('/kirana/bill-history')}
          className="rounded-xl bg-gradient-to-br from-[#F5F1FF] to-[#EAE2FF] border border-[#D8CAFF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#D2C0FF] flex items-center justify-center text-[#5B21B6] shrink-0">
              <Receipt className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#463366] truncate">Total Bills</div>
              <div className="text-lg font-black text-[#1E1035] tracking-tight leading-tight">
                {loading ? '...' : displayedBillsCount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D] flex items-center justify-between">
            {pendingMobileOrdersCount > 0 ? (
              <span className="text-[#B45309]">{pendingMobileOrdersCount} mobile orders new</span>
            ) : kpiScope === 'today' && kpis.todayBillsCount === 0 && kpis.allTimeBillsCount > 0 ? (
              <span className="text-[#5B21B6]">All-time: {kpis.allTimeBillsCount} bills</span>
            ) : (
              <span>
                {kpis.billsGrowthPct >= 0 ? `↑ +${kpis.billsGrowthPct}%` : `↓ ${kpis.billsGrowthPct}%`}
              </span>
            )}
          </div>
        </div>

        {/* 3. Store Customers */}
        <div
          onClick={() => setIsCustomerModalOpen(true)}
          className="rounded-xl bg-gradient-to-br from-[#EEFAF3] to-[#DCF4E6] border border-[#BDE7CE] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B2E2C6] flex items-center justify-center text-[#15803D] shrink-0">
              <Users className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#27563B] truncate">Store Customers</div>
              <div className="text-lg font-black text-[#0F2E1C] tracking-tight leading-tight">
                {loading ? '...' : totalCustomersCount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            {repeatCustomersCount > 0 ? `${repeatCustomersCount} repeat buyers` : '↑ +0% registered'}
          </div>
        </div>

        {/* 4. Avg. Basket Value */}
        <div
          onClick={() => setIsMonthReportModalOpen(true)}
          className="rounded-xl bg-gradient-to-br from-[#FFF0F3] to-[#FFE2E8] border border-[#FCCAD5] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#F9BCCA] flex items-center justify-center text-[#BE123C] shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#682A3A] truncate">Avg. Basket Value</div>
              <div className="text-lg font-black text-[#2D0B14] tracking-tight leading-tight truncate">
                {loading ? '...' : formatINR(displayedBasketAvg)}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#15803D]">
            Month: {formatINR(monthsSalesTotal)}
          </div>
        </div>

        {/* 5. Shelf Stock Health */}
        <div
          onClick={() => navigate('/kirana/available-stock')}
          className="rounded-xl bg-gradient-to-br from-[#EDF5FF] to-[#DCEBFF] border border-[#BFD9FF] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#B3D2FF] flex items-center justify-center shrink-0">
              <GroceryShelfIcon className="w-5 h-5" stroke="#1D4ED8" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#284777] truncate">Shelf Stock Health</div>
              <div className="text-lg font-black text-[#0F2342] tracking-tight leading-tight">
                {loading ? '...' : `${kpis.healthyPct}%`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#284777]">
            {kpis.healthySkus} / {kpis.totalSkus} Healthy SKUs
          </div>
        </div>

        {/* 6. Active Products */}
        <div
          onClick={() => navigate('/kirana/products')}
          className="rounded-xl bg-gradient-to-br from-[#FFF6EC] to-[#FCE9D4] border border-[#F5D4B3] p-3 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/80 border border-[#EFC69E] flex items-center justify-center text-[#B45309] shrink-0">
              <ShoppingBag className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#5C3A24] truncate">Active Products</div>
              <div className="text-lg font-black text-[#241005] tracking-tight leading-tight">
                {loading ? '...' : catalogProducts.length}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold flex items-center gap-1">
            {lowStockItems.length > 0 ? (
              <span className="text-[#DC2626] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>{lowStockItems.length} Low Stock</span>
              </span>
            ) : (
              <span className="text-[#15803D] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 fill-[#16A34A] text-white shrink-0" />
                <span>{catalogProducts.length === 0 ? 'Add First Product' : 'All In Stock'}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 3: DAILY STORE SALES + SALES BY CATEGORY + TODAY AT A GLANCE ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Store Sales Smooth Area Chart (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>Daily Store Sales</span>
            </h2>
            <select
              value={dailySalesPeriod}
              onChange={(e) => {
                setUserChangedScope(true);
                setDailySalesPeriod(e.target.value);
              }}
              className="px-3 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="allTime">All Time</option>
            </select>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChartData} margin={{ top: 38, right: 14, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="kiranaDailyOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EA6C1E" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#EA6C1E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10.5, fill: '#7D6252', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10.5, fill: '#7D6252', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [formatINR(val), 'Sales']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #EAD8C7',
                    backgroundColor: '#FFFDFB',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#DF6318"
                  strokeWidth={2.6}
                  fill="url(#kiranaDailyOrange)"
                  dot={renderDailyPeakDot}
                  activeDot={{ r: 5, fill: '#C25216', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Grocery Category Donut Chart (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#C25216]" />
              <span>Sales by Category</span>
            </h2>
            <span className="text-[11px] font-bold text-[#8C6D5B]">{categoryBreakdown.mode}</span>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-xs text-[#8C6D5B]">No grocery categories or sales recorded yet.</p>
              <Link
                to="/kirana/categories"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Manage Categories
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 flex-1 min-h-[205px]">
              <div className="relative w-[170px] h-[170px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey={(entry) => Math.max(entry.amount || entry.pct, 1)}
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((_, idx) => (
                        <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(_, name, props) => [
                        categoryBreakdown.mode === 'Shelf Share'
                          ? `${props.payload.pct}% (${props.payload.amount} SKUs)`
                          : `${formatINR(props.payload.amount)} (${props.payload.pct}%)`,
                        name,
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #EAD8C7',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                  <div className="text-[15px] font-black text-[#2B1409] leading-tight">
                    {categoryBreakdown.mode === 'Shelf Share'
                      ? `${catalogProducts.length} SKUs`
                      : formatINR(categoryBreakdown.total)}
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#7D6252] mt-0.5">
                    {categoryBreakdown.mode}
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 min-w-0">
                {categoryBreakdown.items.map((cat, idx) => (
                  <div key={cat.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                      />
                      <span className="font-bold text-[#3B1A0B] truncate">{cat.name}</span>
                    </div>
                    <span className="font-extrabold text-[#2B1409] shrink-0">{cat.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Today at a Glance Financial Card (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
          <h2 className="text-[16px] font-extrabold text-[#3B1A0B] flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-[#C25216]" />
            <span className="truncate">{activeGlance.label}</span>
          </h2>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Receipt className="w-3.5 h-3.5 text-[#D97706]" />
                Gross Bill Sales
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.grossSales)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <QrCode className="w-3.5 h-3.5 text-[#EA580C]" />
                UPI / Digital Paid
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.upiPaid)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#F5ECE2]">
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <IndianRupee className="w-3.5 h-3.5 text-[#B45309]" />
                Cash Counter
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(activeGlance.cashPaid)}
              </span>
            </div>

            <div
              onClick={() => setIsSupplierModalOpen(true)}
              className="flex items-center justify-between text-xs pb-1 cursor-pointer hover:opacity-80"
              title="Click to view Supplier Dues Directory"
            >
              <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                <Truck className="w-3.5 h-3.5 text-[#16A34A]" />
                Supplier Balance Due
              </span>
              <span className="font-black text-[13.5px] text-[#2B1409]">
                {formatINR(totalSuppliersOutstandingDue)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#E8F8EE] border border-[#BBEAD0] px-3.5 py-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-extrabold text-[#15803D]">
              <span className="font-black text-sm">%</span>
              <span>Est. Retail Margin</span>
            </span>
            <span className="text-sm font-black text-[#15803D]">{activeGlance.marginPct}%</span>
          </div>
        </div>
      </div>

      {/* ──────────────── ROW 4 & 5: 6 KIRANA ANALYTICS CARDS (LEFT 9 COLS) + FULL-HEIGHT RECENT BILLS (RIGHT 3 COLS) ──────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-9 gap-4">
          {/* 1. Top Selling Products (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
                <span className="truncate">
                  Top Products <span className="text-xs font-semibold text-[#7D6252]">({topSelling.tag})</span>
                </span>
              </h2>
              <Link
                to="/kirana/products"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {topSelling.list.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <p className="text-xs text-[#8C6D5B]">No grocery products added yet.</p>
                <Link
                  to="/kirana/items/new"
                  className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
                >
                  + Add Product
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1">
                {topSelling.list.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => navigate('/kirana/products')}
                    className="flex items-center justify-between gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-[#FAF4EC] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GroceryThumbnail name={item.name} category={item.category} />
                      <span className="text-xs font-extrabold text-[#2B1409] truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="text-[#7D6252] font-semibold">
                        {topSelling.isCatalog ? `${item.qty} ${item.unitType || 'PCS'}` : `${item.qty} Sold`}
                      </span>
                      <span className="font-black text-[#2B1409] min-w-[58px] text-right">
                        {formatINR(item.revenue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Stock Health Status (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <GroceryShelfIcon className="w-4 h-4" stroke="#C25216" />
                <span>Stock Status</span>
              </h2>
              <Link
                to="/kirana/available-stock"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>View Shelf</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex items-center justify-between gap-3 flex-1">
              <div className="relative w-[132px] h-[132px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stockDonutData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={60}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {stockDonutData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <div className="text-2xl font-black text-[#2B1409] leading-none">{kpis.totalSkus}</div>
                  <div className="text-[11px] font-semibold text-[#7D6252] mt-0.5">SKUs</div>
                </div>
              </div>

              <div className="flex-1 space-y-2">
                <div
                  onClick={() => navigate('/kirana/available-stock')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECFDF3] border border-[#C6F6D5] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#14532D]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    In Stock
                  </span>
                  <span className="text-xs font-black text-[#14532D]">{kpis.healthySkus}</span>
                </div>

                <div
                  onClick={() => setIsLowStockModalOpen(true)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" />
                    Low Stock
                  </span>
                  <span className="text-xs font-black text-[#78350F]">{kpis.lowNonZeroCount}</span>
                </div>

                <div
                  onClick={() => navigate('/kirana/low-stock')}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFE4E6] border border-[#FECDD3] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-xs font-bold text-[#9F1239]">
                    <AlertCircle className="w-3.5 h-3.5 text-[#E11D48]" />
                    Out of Stock
                  </span>
                  <span className="text-xs font-black text-[#9F1239]">{kpis.outOfStockCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Bills by Mode (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#C25216]" />
                <span>Bills by Mode</span>
              </h2>
              <select
                value={billsModePeriod}
                onChange={(e) => {
                  setUserChangedScope(true);
                  setBillsModePeriod(e.target.value);
                }}
                className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
              >
                <option value="today">Today</option>
                <option value="thisWeek">This Week</option>
                <option value="allTime">All Time</option>
              </select>
            </div>

            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {/* Counter Instant POS */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF4E8] border border-[#F2D5B8] flex items-center justify-center text-[#B45309] shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">Counter POS</span>
                    <span className="text-[#7D6252] font-bold">{billsModeStats.counterPos.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-500"
                      style={{ width: `${billsModeStats.counterPos.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {billsModeStats.counterPos.count}
                </div>
              </div>

              {/* Mobile App Orders */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF3E6] border border-[#F5D6B8] flex items-center justify-center text-[#EA580C] shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">Mobile App</span>
                    <span className="text-[#7D6252] font-bold">{billsModeStats.mobileApp.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#EA580C] transition-all duration-500"
                      style={{ width: `${billsModeStats.mobileApp.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {billsModeStats.mobileApp.count}
                </div>
              </div>

              {/* UPI / Digital Tender */}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F4EEFF] border border-[#DDD0FF] flex items-center justify-center text-[#7C3AED] shrink-0">
                  <QrCode className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#2B1409]">UPI / Digital</span>
                    <span className="text-[#7D6252] font-bold">{billsModeStats.upiDigital.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE7DF] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#7C3AED] transition-all duration-500"
                      style={{ width: `${billsModeStats.upiDigital.pct}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-black text-[#2B1409] w-9 text-right">
                  {billsModeStats.upiDigital.count}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Peak Store Hours (Bills) Bar Chart (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5 mb-2">
              <BarChart3 className="w-4 h-4 text-[#C25216]" />
              <span>
                Peak Hours <span className="text-xs font-semibold text-[#7D6252]">(Bills)</span>
              </span>
            </h2>

            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData} margin={{ top: 44, right: 4, left: -24, bottom: 8 }}>
                  <defs>
                    <linearGradient id="kiranaPeakPurpleBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9333EA" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#C084FC" stopOpacity={0.65} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="topLabel"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tick={({ x, y, index }) => {
                      const slot = peakHoursData[index];
                      return (
                        <g transform={`translate(${x},${y + 8})`}>
                          <text x={0} y={0} textAnchor="middle" fill="#5C4435" fontSize="9" fontWeight="700">
                            {slot?.topLabel}
                          </text>
                          <text x={0} y={11} textAnchor="middle" fill="#8C6D5B" fontSize="8.5" fontWeight="600">
                            {slot?.botLabel}
                          </text>
                        </g>
                      );
                    }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} Bills`, 'Volume']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    fill="url(#kiranaPeakPurpleBar)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={24}
                    label={renderPeakCrownLabel}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Weekly Sales Trend Area Chart (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#C25216]" />
                <span>Weekly Sales Trend</span>
              </h2>
              <select
                value={weeklyTrendPeriod}
                onChange={(e) => setWeeklyTrendPeriod(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-xs font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
              >
                <option value="thisWeek">This Week</option>
                <option value="lastWeek">Last Week</option>
                <option value="last30Days">Last 30 Days</option>
              </select>
            </div>

            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData} margin={{ top: 14, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kiranaWeeklyEmerald" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22C55E" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2E7DC" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: '#6F5444', fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactAxis}
                    tick={{ fontSize: 10, fill: '#7D6252', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatINR(val), 'Sales']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAD8C7',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    fill="url(#kiranaWeeklyEmerald)"
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#16A34A', strokeWidth: 2.2 }}
                    activeDot={{ r: 5, fill: '#16A34A', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Low Stock & Reorder Alerts (3 cols) */}
          <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#C25216]" />
                <span>Low Stock Alerts</span>
              </h2>
              <Link
                to="/kirana/low-stock"
                className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                <CheckCircle2 className="w-7 h-7 text-[#16A34A]/70 mb-1.5" />
                <p className="text-xs text-[#7D6252] font-medium">
                  {catalogProducts.length === 0
                    ? 'No products added to shelf yet.'
                    : 'All shelf products are well stocked!'}
                </p>
                <Link
                  to={catalogProducts.length === 0 ? '/kirana/items/new' : '/kirana/available-stock'}
                  className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
                >
                  {catalogProducts.length === 0 ? '+ Add First Product' : 'Manage Stock'}
                </Link>
              </div>
            ) : (
              <div className="space-y-3 flex-1 flex flex-col justify-center">
                {lowStockItems.slice(0, 4).map((inv) => {
                  const isZero = Number(inv.stock) <= 0;
                  return (
                    <div
                      key={inv.id}
                      onClick={() => setIsLowStockModalOpen(true)}
                      className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#FFF4E8] border border-[#EED3B8] flex items-center justify-center text-[#9A4A17] shrink-0">
                          <Package className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-extrabold text-[#2B1409] truncate">{inv.name}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                            isZero
                              ? 'bg-[#FFE4E8] text-[#E11D48]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {isZero ? 'Out' : 'Low'}
                        </span>
                        <span className="font-bold text-[#5C4435] min-w-[66px] text-right">
                          {inv.stock} {inv.unit || 'PCS'} left
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT FULL-HEIGHT COLUMN: Recent Bills & Mobile Orders (Spans both Row 4 & Row 5) */}
        <div className="xl:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
            <h2 className="text-[15.5px] font-extrabold text-[#3B1A0B] flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-[#C25216]" />
              <span>Recent Bills & Orders</span>
            </h2>
            <Link
              to="/kirana/bill-history"
              className="text-xs font-bold text-[#C25216] hover:text-[#9A3B0B] flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {allOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-xs text-[#7D6252] font-medium">No kirana bills or orders yet.</p>
              <Link
                to="/kirana/instant-bill"
                className="mt-2 px-3 py-1.5 rounded-xl bg-[#FFF3E6] text-[#C25216] text-xs font-bold"
              >
                + Create Instant Bill
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
              {allOrders.slice(0, 10).map((ord) => {
                const isPending = ord.status === 'PENDING' || (!ord.billNumber && ord.status !== 'CANCELLED');
                const isMobile = Boolean(ord.orderNumber && !ord.notes?.includes('Manual'));
                const refCode = ord.billNumber || ord.orderNumber || `INV-${String(ord.id || '').slice(0, 5)}`;

                const modeStyle = isMobile
                  ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                  : 'bg-[#F3E8FF] text-[#7E22CE]';

                const statusStyle = isPending
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#DCFCE7] text-[#15803D]';

                return (
                  <div
                    key={ord.id || refCode}
                    onClick={() => {
                      if (isPending) {
                        navigate('/kirana/mobile-bill');
                      } else {
                        setSelectedBillForReceipt(ord);
                      }
                    }}
                    title={`${ord.customerName || 'Walk-in'} · ${isPending ? 'Click to generate bill' : 'Click to view & print receipt'}`}
                    className="flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#FAF4EC] px-2 py-1.5 rounded-xl transition-colors"
                  >
                    <div className="min-w-0 max-w-[90px]">
                      <div className="font-extrabold text-[#2B1409] truncate">{refCode}</div>
                      <div className="text-[10px] text-[#7D6252] truncate">
                        {ord.customerName || 'Walk-in'}
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${modeStyle}`}>
                      {isMobile ? 'Mobile' : 'Counter'}
                    </span>

                    <span className="font-black text-[#2B1409] shrink-0">
                      {formatINR(ord.totalAmount)}
                    </span>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${statusStyle}`}>
                      {isPending ? 'Pending' : 'Paid'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL 0: LOW STOCK RESTOCK CHECKLIST ── */}
      {isLowStockModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black tracking-tight">Low Stock & Reorder Checklist</h3>
                  <p className="text-xs text-slate-400">
                    {lowStockItems.length} items below safety threshold • ~{formatINR(estReorderCost)} est. restock ({totalReorderUnitsNeeded} units)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadLowStockReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLowStockModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter product, brand, category..."
                  value={lowStockSearchQuery}
                  onChange={(e) => setLowStockSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                />
              </div>
              <Link
                to="/kirana/purchases"
                onClick={() => setIsLowStockModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0"
              >
                + Record Purchase In
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {filteredLowStockItems.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">No low stock items found.</div>
              ) : (
                filteredLowStockItems.map((item) => {
                  const isZero = Number(item.stock) <= 0;
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-extrabold text-xs sm:text-sm text-slate-900">{item.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.brand} • {item.category} • MRP {formatINR(item.mrp)}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className={`text-xs font-black ${isZero ? 'text-rose-600' : 'text-amber-600'}`}>
                          {item.stock} {item.unit || 'PCS'} left
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          Reorder +{item.reorderQty || 15}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 1: TODAY'S SALES REPORT ── */}
      {isTodayReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-base font-black">Today's Sales Report — {formatINR(todaysSalesTotal)}</h3>
                <p className="text-xs text-slate-400">
                  {todaysBills.length} bills • {todaysItemsSold} items sold • GST {formatINR(todaysTaxCollected)} • Cash {formatINR(todaysPaymentBreakdown.cash)} | UPI {formatINR(todaysPaymentBreakdown.upi)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadTodaysReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsTodayReportModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-200">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search bill #, customer..."
                  value={todayReportSearchQuery}
                  onChange={(e) => setTodayReportSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {filteredTodayBills.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">No bills generated today yet.</div>
              ) : (
                filteredTodayBills.map((bill) => (
                  <div
                    key={bill.id}
                    onClick={() => setSelectedBillForReceipt(bill)}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-emerald-400 cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-mono font-extrabold text-xs sm:text-sm text-slate-900">
                        {bill.billNumber || `INV-KIR-${String(bill.id || '').slice(0, 5)}`}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {bill.customerName || 'Walk-in Customer'} • {bill.totalItems || bill.items?.length || 1} items • {(bill.paymentMethod || 'CASH').toUpperCase()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-black text-sm text-slate-900">{formatINR(bill.totalAmount)}</span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: MONTHLY SALES REPORT ── */}
      {isMonthReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-base font-black">Monthly Sales Audit ({currentMonthName}) — {formatINR(monthsSalesTotal)}</h3>
                <p className="text-xs text-slate-400">
                  {monthsBills.length} bills • {monthsItemsSold} items • GST {formatINR(monthsTaxCollected)} • Cash {formatINR(monthsPaymentBreakdown.cash)} | UPI {formatINR(monthsPaymentBreakdown.upi)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMonthsReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Month PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMonthReportModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMonthReportTab('DAYS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    monthReportTab === 'DAYS' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Day-by-Day {countSuffix(monthlyDayWiseBreakdown.length)}
                </button>
                <button
                  type="button"
                  onClick={() => setMonthReportTab('BILLS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    monthReportTab === 'BILLS' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  All Invoices {countSuffix(monthsBills.length)}
                </button>
              </div>

              {monthReportTab === 'BILLS' && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter invoice..."
                    value={monthReportSearchQuery}
                    onChange={(e) => setMonthReportSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {monthReportTab === 'DAYS' ? (
                monthlyDayWiseBreakdown.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-xs">No sales recorded this month yet.</div>
                ) : (
                  monthlyDayWiseBreakdown.map((day) => {
                    const isExp = expandedDayKey === day.dateStr;
                    return (
                      <div key={day.dateStr} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <div
                          onClick={() => setExpandedDayKey(isExp ? null : day.dateStr)}
                          className="p-3.5 cursor-pointer flex items-center justify-between"
                        >
                          <div>
                            <span className="font-extrabold text-sm text-slate-900">{day.dateStr}</span>
                            <span className="text-xs text-slate-500 ml-2">({day.dayName} • {day.billsCount} bills)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-slate-900">{formatINR(day.salesTotal)}</span>
                            <ChevronDown className={`w-4 h-4 transition-transform ${isExp ? 'rotate-180' : ''}`} />
                          </div>
                        </div>
                        {isExp && (
                          <div className="p-3 bg-slate-50 border-t border-slate-100 space-y-1.5">
                            {day.bills.map((b) => (
                              <div
                                key={b.id}
                                onClick={() => setSelectedBillForReceipt(b)}
                                className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs cursor-pointer"
                              >
                                <span className="font-mono font-bold">{b.billNumber || `INV-${String(b.id || '').slice(0, 5)}`} • {b.customerName || 'Customer'}</span>
                                <span className="font-black">{formatINR(b.totalAmount)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )
              ) : filteredMonthBills.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">No matching invoices.</div>
              ) : (
                filteredMonthBills.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBillForReceipt(b)}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-mono font-bold text-xs text-slate-900">
                        {b.billNumber || `INV-KIR-${String(b.id || '').slice(0, 5)}`}
                      </div>
                      <div className="text-[11px] text-slate-500">{b.customerName || 'Customer'}</div>
                    </div>
                    <span className="font-black text-sm text-slate-900">{formatINR(b.totalAmount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: STORE CUSTOMERS DIRECTORY ── */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-base font-black">Store Customer Khata & Directory {countSuffix(totalCustomersCount)}</h3>
                <p className="text-xs text-slate-400">
                  {repeatCustomersCount} repeat buyers • {newCustomersThisMonthCount} new this month • Avg spend {formatINR(avgCustomerSpend)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCustomerReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Directory PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomerModalOpen(false);
                    setSelectedCustomerForHistory(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-200">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search customer name or phone..."
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {filteredCustomers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">No customers recorded yet.</div>
              ) : (
                filteredCustomers.map((cust) => {
                  const isExp = selectedCustomerForHistory?.customerPhone === cust.customerPhone;
                  return (
                    <div key={cust.customerPhone} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                      <div className="p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-extrabold text-sm text-slate-900">{cust.customerName}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3 h-3" />
                            <span>{cust.customerPhone}</span>
                            <span>•</span>
                            <span>{cust.totalOrders || cust.bills.length || 1} orders</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-black text-sm text-slate-900">{formatINR(cust.totalSpent)}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerForHistory(isExp ? null : cust)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold"
                          >
                            {isExp ? 'Hide' : 'Bills'}
                          </button>
                        </div>
                      </div>
                      {isExp && cust.bills?.length > 0 && (
                        <div className="p-3 bg-slate-50 border-t border-slate-100 space-y-1.5">
                          {cust.bills.map((b) => (
                            <div
                              key={b.id}
                              onClick={() => setSelectedBillForReceipt(b)}
                              className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs cursor-pointer"
                            >
                              <span className="font-mono font-bold">{b.billNumber || `INV-${String(b.id || '').slice(0, 5)}`}</span>
                              <span className="font-black">{formatINR(b.totalAmount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 4: SUPPLIERS DIRECTORY ── */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-base font-black">Suppliers & Vendors Directory {countSuffix(suppliersList.length)}</h3>
                <p className="text-xs text-slate-400">
                  Purchases {formatINR(totalSuppliersPurchases)} • Paid {formatINR(totalSuppliersPaid)} • Due {formatINR(totalSuppliersOutstandingDue)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSuppliersReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Suppliers PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter supplier, contact, phone..."
                  value={supplierSearchQuery}
                  onChange={(e) => setSupplierSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                />
              </div>
              <Link
                to="/kirana/suppliers/new"
                onClick={() => setIsSupplierModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0"
              >
                + Add Supplier
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {filteredSuppliers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">No suppliers registered yet.</div>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <div
                    key={supplier.id}
                    onClick={() => {
                      setIsSupplierModalOpen(false);
                      navigate(`/kirana/suppliers/${supplier.id}`);
                    }}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-emerald-400 cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-slate-900">{supplier.name}</div>
                        <div className="text-xs text-slate-500">
                          {supplier.contactPerson} • {supplier.phone || 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-black text-sm text-rose-600">
                        Due: {formatINR(supplier.outstandingDue || 0)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Paid: {formatINR(supplier.totalPaid || 0)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── RECEIPT SLIP MODAL FOR AN INDIVIDUAL KIRANA BILL ── */}
      {selectedBillForReceipt && (
        <KiranaOrderReceiptModal
          isOpen={Boolean(selectedBillForReceipt)}
          onClose={() => setSelectedBillForReceipt(null)}
          order={selectedBillForReceipt}
          business={{
            name: storeName,
            address: storeAddress,
          }}
        />
      )}
    </div>
  );
}
