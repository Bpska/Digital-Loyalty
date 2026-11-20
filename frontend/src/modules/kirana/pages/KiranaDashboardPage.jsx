import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShoppingBag,
  Store,
  MapPin,
  Calendar,
  Clock,
  TrendingUp,
  CreditCard,
  Receipt,
  FileText,
  Printer,
  Download,
  Eye,
  RefreshCw,
  CheckCircle2,
  Zap,
  Smartphone,
  History,
  Search,
  X,
  ChevronRight,
  ArrowUpRight,
  AlertCircle,
  Package,
  Layers,
  Sparkles,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Users,
  UserCheck,
  UserPlus,
  Phone,
  Wallet,
  AlertTriangle,
  Truck,
  Building2,
  ShieldAlert,
  Boxes,
  ArrowDownRight,
  Plus
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { kiranaOrderService } from '../services/kiranaOrderService';
import { kiranaInventoryService } from '../services/kiranaInventoryService';
import { KiranaOrderReceiptModal } from '../components/KiranaOrderReceiptModal';

// Format Indian Rupee Currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

// Default 10 Kirana Categories for category management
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

// Check if a date string is from today (from 12:00 AM midnight till now)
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

// Check if a date string is from the current calendar month
const isThisMonth = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth()
  );
};

export default function KiranaDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Active Business ID resolution
  const activeBusinessId =
    user?.business?.id ||
    user?.businessId ||
    user?.memberships?.[0]?.businessId ||
    user?.memberships?.[0]?.business?.id ||
    '01a183fb-9b37-7076-8714-677ac15e9a92';

  // Live Clock & Date
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Live Data states from PostgreSQL DB
  const [allOrders, setAllOrders] = useState([]);
  const [dbCustomers, setDbCustomers] = useState([]);
  const [dbSuppliers, setDbSuppliers] = useState([]);
  const [dbLowStockItems, setDbLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Modals state for Low Stock (Top Section)
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);
  const [lowStockSearchQuery, setLowStockSearchQuery] = useState('');

  // Modals state for Today
  const [isTodayReportModalOpen, setIsTodayReportModalOpen] = useState(false);
  const [todayReportSearchQuery, setTodayReportSearchQuery] = useState('');

  // Modals state for Month
  const [isMonthReportModalOpen, setIsMonthReportModalOpen] = useState(false);
  const [monthReportSearchQuery, setMonthReportSearchQuery] = useState('');
  const [monthReportTab, setMonthReportTab] = useState('DAYS'); // 'DAYS' | 'BILLS'
  const [expandedDayKey, setExpandedDayKey] = useState(null);

  // Modals state for Customers
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState(null);

  // Modals state for Suppliers
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');

  // Single Bill Receipt Modal
  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);

  // Fetch all orders, customers, suppliers, low stock & products from PostgreSQL DB
  const fetchData = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      setError('');
      const [ordersRes, customersRes, suppliersRes, lowStockRes, productsRes] = await Promise.all([
        kiranaOrderService.getOrders(activeBusinessId),
        kiranaOrderService.getCustomers(activeBusinessId),
        kiranaOrderService.getSuppliers(activeBusinessId),
        kiranaOrderService.getLowStockItems(activeBusinessId),
        kiranaOrderService.getProducts(activeBusinessId)
      ]);
      setAllOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setDbCustomers(Array.isArray(customersRes) ? customersRes : []);
      setDbSuppliers(Array.isArray(suppliersRes) ? suppliersRes : []);
      setDbLowStockItems(Array.isArray(lowStockRes) ? lowStockRes : []);
      if (Array.isArray(productsRes) && productsRes.length > 0) {
        kiranaInventoryService.syncBackendItems(productsRes);
      }
    } catch (err) {
      console.warn('Failed to fetch kirana data:', err);
      setError('Could not connect to store database. Please check your network.');
    } finally {
      setLoading(false);
      if (showSpinner) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-poll every 6 seconds to keep live transactions, stock & suppliers synced
    const interval = setInterval(() => {
      fetchData(false);
    }, 6000);

    const handleInventorySync = () => {
      fetchData(false);
    };
    window.addEventListener('kirana_items_changed', handleInventorySync);
    window.addEventListener('kirana_stock_changed', handleInventorySync);
    window.addEventListener('storage', handleInventorySync);

    return () => {
      clearInterval(interval);
      window.removeEventListener('kirana_items_changed', handleInventorySync);
      window.removeEventListener('kirana_stock_changed', handleInventorySync);
      window.removeEventListener('storage', handleInventorySync);
    };
  }, [activeBusinessId]);

  // Dynamic Store Name & Address resolution
  const storeName = useMemo(() => {
    return (
      user?.business?.name ||
      allOrders[0]?.businessName ||
      'Shree Ganesh Kirana & Supermarket'
    );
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
    return 'Shop 12, Main Market Road, Saheed Nagar, Bhubaneswar, Odisha 751007';
  }, [user, activeBranch, allOrders]);

  // Billing Quick Actions Counts
  const pendingMobileOrdersCount = useMemo(() => {
    return allOrders.filter(
      (o) => o.status === 'PENDING' || (!o.billNumber && o.status !== 'CANCELLED')
    ).length;
  }, [allOrders]);

  const totalConfirmedBillsCount = useMemo(() => {
    return allOrders.filter(
      (o) => o.status === 'BILLED' || o.status === 'COMPLETED' || Boolean(o.billNumber)
    ).length;
  }, [allOrders]);

  // ──────────────────────────────────────────────
  // 0. LOW STOCK ITEMS DATA (TOP SECTION)
  // ──────────────────────────────────────────────
  const lowStockItems = useMemo(() => {
    const localItems = kiranaInventoryService.getProducts() || [];
    const dbIds = new Set(dbLowStockItems.map((it) => String(it.id)));
    const localLowStock = localItems
      .filter((it) => Number(it.stock ?? 0) <= Number(it.minStock || 5) && !dbIds.has(String(it.id)))
      .map((it) => ({
        id: it.id,
        name: it.name,
        category: it.category,
        brand: it.brand || 'Store Brand',
        stock: Number(it.stock) || 0,
        minStock: Number(it.minStock) || 5,
        reorderQty: Math.max(10, (Number(it.minStock) || 5) * 3 - (Number(it.stock) || 0)),
        mrp: Number(it.mrp || it.sellingPrice || 0),
        alertStatus: Number(it.stock) <= 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
        priority: Number(it.stock) <= 0 ? 'CRITICAL' : 'HIGH'
      }));
    return [...dbLowStockItems, ...localLowStock];
  }, [dbLowStockItems]);

  const outOfStockCount = useMemo(() => {
    return lowStockItems.filter((it) => it.stock <= 0).length;
  }, [lowStockItems]);

  const criticalLowStockCount = useMemo(() => {
    return lowStockItems.filter((it) => it.stock > 0 && it.stock <= 3).length;
  }, [lowStockItems]);

  const totalReorderUnitsNeeded = useMemo(() => {
    return lowStockItems.reduce((acc, it) => acc + (Number(it.reorderQty) || 10), 0);
  }, [lowStockItems]);

  const estReorderCost = useMemo(() => {
    return lowStockItems.reduce((acc, it) => acc + (Number(it.reorderQty || 10) * Number(it.mrp || 100)), 0);
  }, [lowStockItems]);

  const filteredLowStockItems = useMemo(() => {
    if (!lowStockSearchQuery.trim()) return lowStockItems;
    const q = lowStockSearchQuery.toLowerCase().trim();
    return lowStockItems.filter((it) => {
      const name = (it.name || '').toLowerCase();
      const brand = (it.brand || '').toLowerCase();
      const cat = (it.category || '').toLowerCase();
      return name.includes(q) || brand.includes(q) || cat.includes(q);
    });
  }, [lowStockItems, lowStockSearchQuery]);

  // ──────────────────────────────────────────────
  // 1. TODAY'S SALES DATA
  // ──────────────────────────────────────────────
  const todaysBills = useMemo(() => {
    return allOrders.filter((order) => {
      const isConfirmed = order.status === 'BILLED' || order.status === 'COMPLETED' || Boolean(order.billNumber);
      const billDate = order.billedAt || order.createdAt;
      return isConfirmed && isToday(billDate);
    });
  }, [allOrders]);

  const todaysSalesTotal = useMemo(() => {
    return todaysBills.reduce((acc, bill) => acc + (Number(bill.totalAmount) || 0), 0);
  }, [todaysBills]);

  const todaysItemsSold = useMemo(() => {
    return todaysBills.reduce((acc, bill) => {
      if (bill.totalItems) return acc + Number(bill.totalItems);
      if (Array.isArray(bill.items)) {
        return acc + bill.items.reduce((s, it) => s + (Number(it.quantity || it.qty) || 1), 0);
      }
      return acc + 1;
    }, 0);
  }, [todaysBills]);

  const todaysTaxCollected = useMemo(() => {
    return todaysBills.reduce((acc, bill) => acc + (Number(bill.taxAmount) || 0), 0);
  }, [todaysBills]);

  const avgTodayBillValue = useMemo(() => {
    if (todaysBills.length === 0) return 0;
    return todaysSalesTotal / todaysBills.length;
  }, [todaysBills, todaysSalesTotal]);

  const todaysPaymentBreakdown = useMemo(() => {
    const cash = todaysBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CASH')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const upi = todaysBills
      .filter((b) => {
        const pm = (b.paymentMethod || '').toUpperCase();
        return pm === 'UPI' || pm === 'ONLINE';
      })
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const card = todaysBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CARD')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    return { cash, upi, card };
  }, [todaysBills]);

  const filteredTodayBills = useMemo(() => {
    if (!todayReportSearchQuery.trim()) return todaysBills;
    const q = todayReportSearchQuery.toLowerCase().trim();
    return todaysBills.filter((b) => {
      const billNo = (b.billNumber || '').toLowerCase();
      const orderNo = (b.orderNumber || '').toLowerCase();
      const cName = (b.customerName || '').toLowerCase();
      const cPhone = (b.customerPhone || '').toLowerCase();
      return billNo.includes(q) || orderNo.includes(q) || cName.includes(q) || cPhone.includes(q);
    });
  }, [todaysBills, todayReportSearchQuery]);

  // ──────────────────────────────────────────────
  // 2. TOTAL MONTH'S SALES DATA
  // ──────────────────────────────────────────────
  const currentMonthName = useMemo(() => {
    return currentDateTime.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }, [currentDateTime]);

  const monthsBills = useMemo(() => {
    return allOrders.filter((order) => {
      const isConfirmed = order.status === 'BILLED' || order.status === 'COMPLETED' || Boolean(order.billNumber);
      const billDate = order.billedAt || order.createdAt;
      return isConfirmed && isThisMonth(billDate);
    });
  }, [allOrders]);

  const monthsSalesTotal = useMemo(() => {
    return monthsBills.reduce((acc, bill) => acc + (Number(bill.totalAmount) || 0), 0);
  }, [monthsBills]);

  const monthsItemsSold = useMemo(() => {
    return monthsBills.reduce((acc, bill) => {
      if (bill.totalItems) return acc + Number(bill.totalItems);
      if (Array.isArray(bill.items)) {
        return acc + bill.items.reduce((s, it) => s + (Number(it.quantity || it.qty) || 1), 0);
      }
      return acc + 1;
    }, 0);
  }, [monthsBills]);

  const monthsTaxCollected = useMemo(() => {
    return monthsBills.reduce((acc, bill) => acc + (Number(bill.taxAmount) || 0), 0);
  }, [monthsBills]);

  const avgMonthBillValue = useMemo(() => {
    if (monthsBills.length === 0) return 0;
    return monthsSalesTotal / monthsBills.length;
  }, [monthsBills, monthsSalesTotal]);

  const monthsPaymentBreakdown = useMemo(() => {
    const cash = monthsBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CASH')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const upi = monthsBills
      .filter((b) => {
        const pm = (b.paymentMethod || '').toUpperCase();
        return pm === 'UPI' || pm === 'ONLINE';
      })
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const card = monthsBills
      .filter((b) => (b.paymentMethod || '').toUpperCase() === 'CARD')
      .reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    return { cash, upi, card };
  }, [monthsBills]);

  // Day-by-Day Report Breakdown for the Month
  const monthlyDayWiseBreakdown = useMemo(() => {
    const map = {};
    monthsBills.forEach((b) => {
      const raw = b.billedAt || b.createdAt;
      if (!raw) return;
      const d = new Date(raw);
      const dateKey = d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      if (!map[dateKey]) {
        map[dateKey] = {
          dateStr: dateKey,
          timestamp: d.getTime(),
          dayName: d.toLocaleDateString('en-IN', { weekday: 'long' }),
          salesTotal: 0,
          billsCount: 0,
          itemsCount: 0,
          taxTotal: 0,
          bills: []
        };
      }
      map[dateKey].salesTotal += Number(b.totalAmount) || 0;
      map[dateKey].billsCount += 1;
      map[dateKey].taxTotal += Number(b.taxAmount) || 0;
      const items = Number(b.totalItems) || (Array.isArray(b.items) ? b.items.length : 1);
      map[dateKey].itemsCount += items;
      map[dateKey].bills.push(b);
    });
    return Object.values(map).sort((a, b) => b.timestamp - a.timestamp);
  }, [monthsBills]);

  const filteredMonthBills = useMemo(() => {
    if (!monthReportSearchQuery.trim()) return monthsBills;
    const q = monthReportSearchQuery.toLowerCase().trim();
    return monthsBills.filter((b) => {
      const billNo = (b.billNumber || '').toLowerCase();
      const orderNo = (b.orderNumber || '').toLowerCase();
      const cName = (b.customerName || '').toLowerCase();
      const cPhone = (b.customerPhone || '').toLowerCase();
      return billNo.includes(q) || orderNo.includes(q) || cName.includes(q) || cPhone.includes(q);
    });
  }, [monthsBills, monthReportSearchQuery]);

  // ──────────────────────────────────────────────
  // 3. CUSTOMERS DATA (REAL-TIME DB AGGREGATION)
  // ──────────────────────────────────────────────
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
          bills: []
        });
      }
    });

    allOrders.forEach((order) => {
      const rawPhone = (order.customerPhone || '').trim();
      if (!rawPhone) return;

      const existing = map.get(rawPhone);
      const isConfirmed = order.status === 'BILLED' || order.status === 'COMPLETED' || Boolean(order.billNumber);
      const orderDate = order.billedAt || order.createdAt;
      const amt = Number(order.totalAmount || 0);

      if (existing) {
        if (!existing.bills.some((b) => b.id === order.id)) {
          existing.bills.push(order);
        }
        if (order.customerName && existing.customerName === 'Customer') {
          existing.customerName = order.customerName;
        }
        if (orderDate && (!existing.lastOrderDate || new Date(orderDate) > new Date(existing.lastOrderDate))) {
          existing.lastOrderDate = orderDate;
        }
      } else {
        map.set(rawPhone, {
          customerPhone: rawPhone,
          customerName: order.customerName || 'Customer',
          customerAddress: order.customerAddress || '',
          totalOrders: 1,
          totalBills: isConfirmed ? 1 : 0,
          totalSpent: isConfirmed ? amt : 0,
          lastOrderDate: orderDate,
          firstOrderDate: order.createdAt || orderDate,
          isRegistered: rawPhone.length >= 10,
          customerType: order.notes?.includes('Manual') ? 'Counter Customer' : 'Mobile App Customer',
          bills: [order]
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

  const repeatCustomersCount = useMemo(() => {
    return consolidatedCustomers.filter((c) => (c.totalOrders > 1 || c.bills.length > 1)).length;
  }, [consolidatedCustomers]);

  const newCustomersThisMonthCount = useMemo(() => {
    return consolidatedCustomers.filter((c) => {
      const d = c.firstOrderDate || c.lastOrderDate;
      return d && isThisMonth(d);
    }).length;
  }, [consolidatedCustomers]);

  const totalCustomerLifetimeSpend = useMemo(() => {
    return consolidatedCustomers.reduce((acc, c) => acc + (Number(c.totalSpent) || 0), 0);
  }, [consolidatedCustomers]);

  const avgCustomerSpend = useMemo(() => {
    if (totalCustomersCount === 0) return 0;
    return totalCustomerLifetimeSpend / totalCustomersCount;
  }, [totalCustomerLifetimeSpend, totalCustomersCount]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return consolidatedCustomers;
    const q = customerSearchQuery.toLowerCase().trim();
    return consolidatedCustomers.filter((c) => {
      const name = (c.customerName || '').toLowerCase();
      const phone = (c.customerPhone || '').toLowerCase();
      return name.includes(q) || phone.includes(q);
    });
  }, [consolidatedCustomers, customerSearchQuery]);

  // ──────────────────────────────────────────────
  // 4. SUPPLIERS DATA (POSTGRESQL DB)
  // ──────────────────────────────────────────────
  const suppliersList = useMemo(() => {
    return dbSuppliers;
  }, [dbSuppliers]);

  const totalSuppliersPurchases = useMemo(() => {
    return suppliersList.reduce((acc, s) => acc + (Number(s.totalPurchasesAmount) || 0), 0);
  }, [suppliersList]);

  const totalSuppliersOutstandingDue = useMemo(() => {
    return suppliersList.reduce((acc, s) => acc + (Number(s.outstandingDue) || 0), 0);
  }, [suppliersList]);

  const totalSuppliersPaid = useMemo(() => {
    return suppliersList.reduce((acc, s) => acc + (Number(s.totalPaid) || 0), 0);
  }, [suppliersList]);

  const filteredSuppliers = useMemo(() => {
    if (!supplierSearchQuery.trim()) return suppliersList;
    const q = supplierSearchQuery.toLowerCase().trim();
    return suppliersList.filter((s) => {
      const name = (s.name || '').toLowerCase();
      const contact = (s.contactPerson || '').toLowerCase();
      const phone = (s.phone || '').toLowerCase();
      return name.includes(q) || contact.includes(q) || phone.includes(q);
    });
  }, [suppliersList, supplierSearchQuery]);

  // ── Download Low Stock Report (jsPDF) ──
  function handleDownloadLowStockReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      // ── Dashboard Brand Header Banner (#004D39 Deep Forest with #007F5F Emerald Accent) ──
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
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Audit Time: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setDrawColor(209, 231, 221);
      doc.line(14, y, pageWidth - 14, y);
      y += 5;

      // Summary Box (Mint Container #E8F5E9 with Emerald Border #A7F3D0)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'S');

      const colWidth = (pageWidth - 28) / 4;
      const metrics = [
        { label: 'TOTAL LOW STOCK', val: `${lowStockItems.length} Products` },
        { label: 'OUT OF STOCK (0)', val: `${outOfStockCount} Items` },
        { label: 'REORDER UNITS', val: `${totalReorderUnitsNeeded} Units` },
        { label: 'EST. RESTOCK COST', val: `Rs. ${estReorderCost.toLocaleString('en-IN')}` }
      ];

      metrics.forEach((m, idx) => {
        const xPos = 14 + idx * colWidth + colWidth / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(0, 77, 57);
        doc.text(m.label, xPos, y + 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(idx === 1 && outOfStockCount > 0 ? 220 : 0, idx === 1 && outOfStockCount > 0 ? 38 : 127, idx === 1 && outOfStockCount > 0 ? 38 : 95);
        doc.text(m.val, xPos, y + 18, { align: 'center' });
      });

      y += 32;

      // Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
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
        doc.setFontSize(9);
        doc.setTextColor(148, 163, 184);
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
          const rawPName = String(it.name || 'Product');
          const pName = doc.splitTextToSize(rawPName, 55)[0];
          doc.text(pName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          const catName = doc.splitTextToSize(String(it.category || 'Grocery'), 38)[0];
          doc.text(catName, 76, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(it.stock <= 0 ? 220 : 0, it.stock <= 0 ? 38 : 77, it.stock <= 0 ? 38 : 57);
          doc.text(`${it.stock} ${it.unit || 'PCS'}`, 118, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(`${it.minStock || 5} ${it.unit || 'PCS'}`, 148, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 127, 95);
          doc.text(`+${it.reorderQty || 15} ${it.unit || 'PCS'}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Kirana Store Business Management Portal · Official Inventory Audit Report', pageWidth / 2, 285, { align: 'center' });

      const fileName = `Kirana_Low_Stock_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate low stock report PDF:', e);
      window.print();
    }
  }

  // ── Download Suppliers Report (jsPDF) ──
  function handleDownloadSuppliersReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      // ── Dashboard Brand Header Banner ──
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
      doc.text('KIRANA STORE SUPPLIERS & VENDORS AUDIT DIRECTORY', pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `As of: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setDrawColor(209, 231, 221);
      doc.line(14, y, pageWidth - 14, y);
      y += 5;

      // Summary Box (Mint Container #E8F5E9 with Emerald Border #A7F3D0)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'S');

      const colWidth = (pageWidth - 28) / 4;
      const metrics = [
        { label: 'TOTAL SUPPLIERS', val: `${suppliersList.length} Vendors` },
        { label: 'TOTAL PURCHASES', val: `Rs. ${totalSuppliersPurchases.toLocaleString('en-IN')}` },
        { label: 'OUTSTANDING DUE', val: `Rs. ${totalSuppliersOutstandingDue.toLocaleString('en-IN')}` },
        { label: 'TOTAL PAID', val: `Rs. ${totalSuppliersPaid.toLocaleString('en-IN')}` }
      ];

      metrics.forEach((m, idx) => {
        const xPos = 14 + idx * colWidth + colWidth / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(0, 77, 57);
        doc.text(m.label, xPos, y + 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(idx === 2 && totalSuppliersOutstandingDue > 0 ? 185 : 0, idx === 2 && totalSuppliersOutstandingDue > 0 ? 28 : 127, idx === 2 && totalSuppliersOutstandingDue > 0 ? 28 : 95);
        doc.text(m.val, xPos, y + 18, { align: 'center' });
      });

      y += 32;

      // Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('SUPPLIER / DISTRIBUTOR', 16, y + 4.8);
      doc.text('CONTACT PERSON', 76, y + 4.8);
      doc.text('PHONE', 118, y + 4.8);
      doc.text('TERMS', 152, y + 4.8);
      doc.text('BALANCE DUE', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      if (suppliersList.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(148, 163, 184);
        doc.text('No suppliers recorded in database.', pageWidth / 2, y + 10, { align: 'center' });
      } else {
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
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          const rawSName = String(s.name || 'Supplier');
          const sName = doc.splitTextToSize(rawSName, 56)[0];
          doc.text(sName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          const cPerson = doc.splitTextToSize(String(s.contactPerson || 'Direct'), 38)[0];
          doc.text(cPerson, 76, y + 4.5);
          doc.text(s.phone || 'N/A', 118, y + 4.5);
          doc.text(`${s.paymentTermsDays || 30} days`, 152, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(s.outstandingDue > 0 ? 185 : 0, s.outstandingDue > 0 ? 28 : 127, s.outstandingDue > 0 ? 28 : 95);
          doc.text(`Rs. ${Number(s.outstandingDue || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Kirana Store Business Management Portal · Official Supplier Audit Directory', pageWidth / 2, 285, { align: 'center' });

      const fileName = `Kirana_Suppliers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate suppliers report PDF:', e);
      window.print();
    }
  }

  // ── Download Customer Directory Report (jsPDF) ──
  function handleDownloadCustomerReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      // ── Dashboard Brand Header Banner ──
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
      doc.text('KIRANA STORE CUSTOMERS DIRECTORY & SPEND AUDIT', pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `As of: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setDrawColor(209, 231, 221);
      doc.line(14, y, pageWidth - 14, y);
      y += 5;

      // Summary Box (Mint Container #E8F5E9 with Emerald Border #A7F3D0)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'S');

      const colWidth = (pageWidth - 28) / 4;
      const metrics = [
        { label: 'TOTAL CUSTOMERS', val: `${totalCustomersCount} Families` },
        { label: 'REPEAT BUYERS', val: `${repeatCustomersCount} Loyal` },
        { label: 'NEW THIS MONTH', val: `${newCustomersThisMonthCount} Customers` },
        { label: 'AVG SPEND / CUST', val: `Rs. ${Math.round(avgCustomerSpend).toLocaleString('en-IN')}` }
      ];

      metrics.forEach((m, idx) => {
        const xPos = 14 + idx * colWidth + colWidth / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(0, 77, 57);
        doc.text(m.label, xPos, y + 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(0, 127, 95);
        doc.text(m.val, xPos, y + 18, { align: 'center' });
      });

      y += 32;

      // Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('CUSTOMER NAME', 16, y + 4.8);
      doc.text('PHONE', 76, y + 4.8);
      doc.text('TYPE', 114, y + 4.8);
      doc.text('ORDERS', 148, y + 4.8);
      doc.text('TOTAL SPENT', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      if (consolidatedCustomers.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(148, 163, 184);
        doc.text('No customers recorded in database yet.', pageWidth / 2, y + 10, { align: 'center' });
      } else {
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
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          const rawCName = String(c.customerName || 'Customer');
          const cName = doc.splitTextToSize(rawCName, 56)[0];
          doc.text(cName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          doc.text(c.customerPhone || 'N/A', 76, y + 4.5);
          const cType = doc.splitTextToSize(String(c.customerType || 'Counter Customer'), 32)[0];
          doc.text(cType, 114, y + 4.5);
          doc.text(`${c.totalBills || c.bills?.length || 0} bills`, 148, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 127, 95);
          doc.text(`Rs. ${Number(c.totalSpent || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Kirana Store Business Management Portal · Official Customer Audit Directory', pageWidth / 2, 285, { align: 'center' });

      const fileName = `Kirana_Customers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate customer report PDF:', e);
      window.print();
    }
  }

  // ── Download & Print Today's Report (jsPDF) ──
  function handleDownloadTodaysReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      // ── Dashboard Brand Header Banner ──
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
      doc.text("TODAY'S SALES & BILLING AUDIT REPORT", pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Date: ${currentDateTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}  |  Generated At: ${currentDateTime.toLocaleTimeString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setDrawColor(209, 231, 221);
      doc.line(14, y, pageWidth - 14, y);
      y += 5;

      // Summary Box (Mint Container #E8F5E9 with Emerald Border #A7F3D0)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'S');

      const colWidth = (pageWidth - 28) / 4;
      const metrics = [
        { label: "TODAY'S TOTAL SALES", val: `Rs. ${todaysSalesTotal.toLocaleString('en-IN')}` },
        { label: 'BILLS GENERATED', val: `${todaysBills.length} Bills` },
        { label: 'TOTAL ITEMS SOLD', val: `${todaysItemsSold} Items` },
        { label: 'GST COLLECTED', val: `Rs. ${todaysTaxCollected.toLocaleString('en-IN')}` }
      ];

      metrics.forEach((m, idx) => {
        const xPos = 14 + idx * colWidth + colWidth / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(0, 77, 57);
        doc.text(m.label, xPos, y + 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(0, 127, 95);
        doc.text(m.val, xPos, y + 18, { align: 'center' });
      });

      y += 32;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Payment Modes: Cash: Rs. ${todaysPaymentBreakdown.cash.toLocaleString('en-IN')}  |  UPI/Online: Rs. ${todaysPaymentBreakdown.upi.toLocaleString('en-IN')}  |  Card: Rs. ${todaysPaymentBreakdown.card.toLocaleString('en-IN')}`,
        14,
        y
      );
      y += 6;

      // Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('BILL #', 16, y + 4.8);
      doc.text('TIME', 45, y + 4.8);
      doc.text('CUSTOMER', 70, y + 4.8);
      doc.text('ITEMS', 118, y + 4.8);
      doc.text('PAYMENT', 144, y + 4.8);
      doc.text('AMOUNT', pageWidth - 16, y + 4.8, { align: 'right' });
      y += 7;

      if (todaysBills.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(148, 163, 184);
        doc.text('No bills generated today yet.', pageWidth / 2, y + 10, { align: 'center' });
      } else {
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
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          doc.text(b.billNumber || `INV-KIR-${b.id?.slice(0, 4)}`, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          const timeStr = b.billedAt ? new Date(b.billedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Today';
          doc.text(timeStr, 45, y + 4.5);

          const rawCust = `${b.customerName || 'Customer'} (${b.customerPhone ? b.customerPhone.slice(-4) : 'N/A'})`;
          const cust = doc.splitTextToSize(rawCust, 44)[0];
          doc.text(cust, 70, y + 4.5);

          const itemCount = `${b.totalItems || b.items?.length || 1} items`;
          doc.text(itemCount, 118, y + 4.5);
          doc.text((b.paymentMethod || 'CASH').toUpperCase(), 144, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 127, 95);
          doc.text(`Rs. ${Number(b.totalAmount || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      y += 8;
      // Grand Summary Highlight Box
      doc.setFillColor(232, 245, 233);
      doc.rect(14, y, pageWidth - 28, 8, 'F');
      doc.setDrawColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 8, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(0, 77, 57);
      doc.text("TOTAL TODAY'S SALES:", 16, y + 5.5);

      doc.setFontSize(11);
      doc.setTextColor(0, 127, 95);
      doc.text(`Rs. ${todaysSalesTotal.toLocaleString('en-IN')}`, pageWidth - 16, y + 5.5, { align: 'right' });

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Kirana Store Business Management Portal · Official Daily Sales Report', pageWidth / 2, 285, { align: 'center' });

      const fileName = `Todays_Sales_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate today report PDF:', e);
      window.print();
    }
  }

  // ── Download & Print Month's Report (jsPDF) ──
  function handleDownloadMonthsReport() {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 0;

      // ── Dashboard Brand Header Banner ──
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
      doc.text(`MONTHLY SALES & BILLING AUDIT REPORT - ${currentMonthName.toUpperCase()}`, pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Period: 01 ${currentMonthName} – Till Date  |  Generated At: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setDrawColor(209, 231, 221);
      doc.line(14, y, pageWidth - 14, y);
      y += 5;

      // Summary Box (Mint Container #E8F5E9 with Emerald Border #A7F3D0)
      doc.setFillColor(232, 245, 233);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'F');
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, pageWidth - 28, 26, 3, 3, 'S');

      const colWidth = (pageWidth - 28) / 4;
      const metrics = [
        { label: "TOTAL MONTH'S SALES", val: `Rs. ${monthsSalesTotal.toLocaleString('en-IN')}` },
        { label: 'BILLS THIS MONTH', val: `${monthsBills.length} Bills` },
        { label: 'TOTAL ITEMS SOLD', val: `${monthsItemsSold} Items` },
        { label: 'GST COLLECTED', val: `Rs. ${monthsTaxCollected.toLocaleString('en-IN')}` }
      ];

      metrics.forEach((m, idx) => {
        const xPos = 14 + idx * colWidth + colWidth / 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(0, 77, 57);
        doc.text(m.label, xPos, y + 8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(0, 127, 95);
        doc.text(m.val, xPos, y + 18, { align: 'center' });
      });

      y += 32;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(0, 77, 57);
      doc.text('DAILY SALES SUMMARY (ALL DAYS IN THIS MONTH):', 14, y);
      y += 4;

      // Table Header (Primary Emerald #007F5F)
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y, pageWidth - 28, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('DATE', 16, y + 4.5);
      doc.text('DAY', 55, y + 4.5);
      doc.text('BILLS COUNT', 88, y + 4.5);
      doc.text('ITEMS SOLD', 126, y + 4.5);
      doc.text('DAY TOTAL SALES', pageWidth - 16, y + 4.5, { align: 'right' });
      y += 6.5;

      if (monthlyDayWiseBreakdown.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(148, 163, 184);
        doc.text('No sales recorded for this month yet.', pageWidth / 2, y + 6, { align: 'center' });
      } else {
        monthlyDayWiseBreakdown.forEach((day, idx) => {
          if (y > 270) {
            doc.addPage();
            y = 15;
          }
          if (idx % 2 === 1) {
            doc.setFillColor(244, 251, 247);
            doc.rect(14, y, pageWidth - 28, 6, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(15, 23, 42);
          doc.text(day.dateStr, 16, y + 4.2);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(day.dayName, 55, y + 4.2);
          doc.text(`${day.billsCount} bills`, 88, y + 4.2);
          doc.text(`${day.itemsCount} items`, 126, y + 4.2);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 127, 95);
          doc.text(`Rs. ${day.salesTotal.toLocaleString('en-IN')}`, pageWidth - 16, y + 4.2, { align: 'right' });
          y += 6;
        });
      }

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Kirana Store Business Management Portal · Official Monthly Sales Report', pageWidth / 2, 285, { align: 'center' });

      const fileName = `Monthly_Sales_Report_${currentDateTime.getFullYear()}_${String(currentDateTime.getMonth() + 1).padStart(2, '0')}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate monthly report PDF:', e);
      window.print();
    }
  }

  return (
    <div className="space-y-6 pb-14 max-w-7xl mx-auto">
      {/* ── TOP SECTION: KIRANA STORE LIVE BANNER (MATCHING STOREFRONT GRAPHIC & WAVES) ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#003827] via-[#004B35] to-[#00442E] text-white shadow-xl border border-emerald-500/25 px-5 sm:px-8 py-5 sm:py-6">
        {/* Layered Smooth Ambient SVG Wave Curves (Proportional 1024x160) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          preserveAspectRatio="none"
          viewBox="0 0 1024 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle Ambient Radial Glow Behind Right Store */}
          <ellipse cx="820" cy="80" rx="280" ry="80" fill="#006648" fillOpacity="0.35" />

          {/* Left subtle curved ambient backdrop */}
          <path
            d="M0 30 C120 45, 200 90, 260 160 H0 Z"
            fill="#00573C"
            fillOpacity="0.2"
          />

          {/* Wave 1: Gentle smooth flowing baseline for the store */}
          <path
            d="M0 115 C200 95, 380 135, 560 120 C740 105, 880 130, 1024 118 V160 H0 Z"
            fill="#00271A"
            fillOpacity="0.75"
          />

          {/* Wave 2: Soft lower base curve */}
          <path
            d="M0 135 C180 120, 360 148, 540 138 C720 128, 880 145, 1024 135 V160 H0 Z"
            fill="#001F15"
            fillOpacity="0.85"
          />
        </svg>

        {/* Banner Content Layout: Name and Content on LEFT, 3D Illustration on RIGHT */}
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 lg:gap-8">
          {/* Left Block: Store Details, Name with Color Gradient & 2-3 Line Description */}
          <div className="flex-1 space-y-2.5 text-center md:text-left">
            {/* Store Verified Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00271A]/80 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide shadow-xs backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Digital Kirana & Supermarket Hub</span>
            </div>

            {/* Attractive Store Name with Warm Gold & Emerald Gradient */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-[38px] font-black tracking-tight leading-tight">
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent drop-shadow-xs">
                {storeName || 'Shree Ganesh Kirana & Supermarket'}
              </span>
            </h1>

            {/* Location */}
            <div className="flex items-center justify-center md:justify-start gap-1.5 text-xs sm:text-sm text-emerald-100/90 font-medium">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{storeAddress || 'Shop 12, Main Market Road, Saheed Nagar, Bhubaneswar'}</span>
            </div>

            {/* 2-3 Line Description */}
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-normal max-w-2xl">
              Your trusted neighborhood digital grocery store providing daily fresh produce, packaged staples, personal care, and household provisions. Powered by smart barcode billing, real-time stock monitoring, and transparent customer khata ledger.
            </p>

            {/* Highlights Chips */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-[11px] font-semibold text-emerald-100">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/20 backdrop-blur-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                Daily Fresh Produce & Staples
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/20 backdrop-blur-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Instant Barcode & POS Billing
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/20 backdrop-blur-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                Customer Khata & Supplier Sync
              </span>
            </div>
          </div>

          {/* Right Block: 3D Kirana Store Illustration */}
          <div className="flex items-center justify-center shrink-0 -my-3 sm:-my-5 select-none pointer-events-none">
            <img
              src="/kirana_store_illustration.png"
              alt="Kirana Store"
              className="h-32 sm:h-40 md:h-44 lg:h-52 w-auto object-contain drop-shadow-2xl select-none pointer-events-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── DASHBOARD SECTION BEGINS ── */}
      <div className="space-y-6">
        {/* ── 0. TOP CRITICAL SECTION: EYE-CATCHING LOW STOCK WARNING ALERT ── */}
        <div className="rounded-2xl border-2 border-red-300 bg-gradient-to-r from-red-50/90 via-rose-50/60 to-amber-50/40 p-6 md:p-8 shadow-md relative overflow-hidden ring-1 ring-red-400/20">
          {/* Glowing Animated Top Alert Stripe */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-red-200/80">
            {/* Low stock count & live warning badge block */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-600 text-white shadow-xs">
                  <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
                  Critical Stock Warning · Immediate Restock
                </span>
                <span className="text-[11px] font-bold text-red-800 bg-red-100/90 px-2 py-0.5 rounded-md border border-red-200">
                  Safety Limit: ≤ 5 units
                </span>
              </div>

              {/* Bold Eye-Catching Low Stock Numbers */}
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-5xl sm:text-6xl font-black tracking-tight text-red-600">
                  {lowStockItems.length}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-red-700 uppercase tracking-wider">
                  {lowStockItems.length === 1 ? 'Product running out of stock' : 'Products running out of stock'}
                </span>
              </div>

              {/* Urgent Breakdown Badges */}
              <div className="flex items-center gap-2 flex-wrap text-xs pt-0.5">
                <span className="inline-flex items-center gap-1 font-bold text-red-900 bg-red-100/90 px-2.5 py-1 rounded-md border border-red-300">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                  {outOfStockCount} Completely Out of Stock (0 Units)
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-900 bg-amber-100/90 px-2.5 py-1 rounded-md border border-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  {criticalLowStockCount} Dangerously Low (1–3 Units)
                </span>
              </div>
            </div>

            {/* ACTION BUTTONS FOR LOW STOCK */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Button 1: View Low Stock List */}
              <button
                type="button"
                onClick={() => setIsLowStockModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md shadow-red-600/30 transition-all hover:scale-105 active:scale-95"
              >
                <Eye className="w-4 h-4" />
                <span>Open Restock Checklist</span>
                <span className="px-1.5 py-0.5 rounded text-[11px] bg-white/20 font-mono font-bold">
                  {lowStockItems.length}
                </span>
              </button>

              {/* Button 2: Download / Print Low Stock Report */}
              <button
                type="button"
                onClick={handleDownloadLowStockReport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-red-50 text-red-700 font-bold text-xs border-2 border-red-300 shadow-xs transition-all hover:border-red-400"
              >
                <Printer className="w-4 h-4 text-red-600" />
                <span>Download Checklist PDF</span>
              </button>
            </div>
          </div>

          {/* Low Stock Supporting Metrics Grid (High Visibility Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6">
            <div className="p-4 rounded-xl bg-white/95 border-2 border-red-300 shadow-xs hover:border-red-400 transition-colors space-y-1">
              <span className="text-[11px] font-black uppercase text-red-700 tracking-wider block">
                Out of Stock (0)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-red-600 flex items-center gap-1.5">
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                <span>{outOfStockCount}</span>
              </div>
              <p className="text-[10px] font-bold text-red-600/80">Immediate Restock Required</p>
            </div>

            <div className="p-4 rounded-xl bg-white/95 border-2 border-amber-300 shadow-xs hover:border-amber-400 transition-colors space-y-1">
              <span className="text-[11px] font-black uppercase text-amber-800 tracking-wider block">
                Critical (1–3 Units)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-700 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{criticalLowStockCount}</span>
              </div>
              <p className="text-[10px] font-bold text-amber-700/80">Running Out Very Fast</p>
            </div>

            <div className="p-4 rounded-xl bg-white/95 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#4B5563] tracking-wider block">
                Units to Reorder
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#1F2937] flex items-center gap-1.5">
                <Boxes className="w-5 h-5 text-[#4B5563] shrink-0" />
                <span>{totalReorderUnitsNeeded}</span>
              </div>
              <p className="text-[10px] text-[#4B5563]">Recommended Units</p>
            </div>

            <div className="p-4 rounded-xl bg-white/95 border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#4B5563] tracking-wider block">
                Est. Restock Value
              </span>
              <div className="text-2xl sm:text-3xl font-black text-[#007F5F] flex items-center gap-1.5">
                <span>{formatINR(estReorderCost)}</span>
              </div>
              <p className="text-[10px] text-[#4B5563]">Estimated Vendor Cost</p>
            </div>
          </div>
        </div>

        {/* ── QUICK ACCESS TO BILLING MODULES (3 SIMPLE, ATTRACTIVE ACTION BUTTONS) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Button 1: Instant Bill */}
          <Link
            to="/kirana/instant-bill"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <Zap className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                  Instant Bill
                </span>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  Counter POS Terminal
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>

          {/* Button 2: Mobile Bill */}
          <Link
            to="/kirana/mobile-bill"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <Smartphone className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                    Mobile Bill
                  </span>
                  {pendingMobileOrdersCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#E8F5E9] text-[#004D39] border border-[#007F5F]/20 shrink-0">
                      {pendingMobileOrdersCount} New
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  App Customer Orders
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>

          {/* Button 3: Bill History */}
          <Link
            to="/kirana/bill-history"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <History className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                    Bill History
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#F7F8FA] text-[#4B5563] border border-[#E5E7EB] shrink-0">
                    {totalConfirmedBillsCount} Bills
                  </span>
                </div>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  Past Invoices & Receipts
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>
        </div>

        {/* ── QUICK ACCESS TO PRODUCTS & INVENTORY (4 SIMPLE, ATTRACTIVE ACTION BUTTONS) ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Button 1: Add New Product */}
          <Link
            to="/kirana/items/new"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                  Add Product
                </span>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  New Catalogue Item
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>

          {/* Button 2: All Products Catalogue */}
          <Link
            to="/kirana/products"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <Boxes className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                  All Products
                </span>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  Store Catalogue
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>

          {/* Button 3: Available Stock */}
          <Link
            to="/kirana/available-stock"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#007F5F] hover:bg-[#E8F5E9]/40 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#E8F5E9] text-[#007F5F] flex items-center justify-center shrink-0 border border-[#007F5F]/20 group-hover:bg-[#007F5F] group-hover:text-white transition-all">
                <Layers className="w-5 h-5 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs sm:text-sm text-[#1F2937] group-hover:text-[#007F5F] transition-colors truncate block">
                  Available Stock
                </span>
                <span className="text-[10.5px] text-[#4B5563] truncate block">
                  Shelf Stock Level
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#4B5563] group-hover:text-[#007F5F] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>

          {/* Button 4: Low Stock Alerts (Eye-Catching Alert Style) */}
          <Link
            to="/kirana/low-stock"
            className="group flex items-center justify-between p-3.5 sm:px-4 sm:py-3.5 rounded-xl bg-gradient-to-r from-red-50/90 to-rose-50/80 border-2 border-red-300 hover:border-red-500 hover:shadow-md transition-all shadow-xs ring-1 ring-red-400/20"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-all">
                <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs sm:text-sm text-red-900 group-hover:text-red-700 transition-colors truncate block">
                    Low Stock
                  </span>
                  {lowStockItems.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-red-600 text-white shadow-xs shrink-0 animate-pulse">
                      {lowStockItems.length} Low
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] font-semibold text-red-700/80 truncate block">
                  Reorder Warning
                </span>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-red-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ml-1.5" />
          </Link>
        </div>

        {/* ── 2×2 CORE BUSINESS METRICS GRID (2 ROWS × 2 SECTIONS) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── ROW 1, COL 1: TODAY'S SALE ── */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#007F5F]" />

            <div>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider bg-[#E8F5E9] text-[#004D39]">
                      <TrendingUp className="w-3.5 h-3.5 text-[#007F5F]" />
                      Today's Sale
                    </span>
                    <span className="text-[11px] font-medium text-[#4B5563]">
                      (Resets daily at 12:00 AM midnight)
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F2937]">
                      {formatINR(todaysSalesTotal)}
                    </span>
                    <span className="text-xs font-medium text-[#4B5563] uppercase tracking-wider">
                      Total revenue today
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] flex items-center gap-1.5 truncate">
                    <Calendar className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                    <span>Transactions for <strong className="font-semibold text-[#1F2937]">{currentDateTime.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
                  </p>
                </div>

                <div className="flex sm:flex-col sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsTodayReportModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-medium text-xs shadow-sm transition-all focus-visible:ring-2 ring-[#007F5F]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Report</span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] bg-white/20 font-mono">
                      {todaysBills.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTodaysReport}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E8F5E9] text-[#007F5F] font-medium text-xs border border-[#007F5F] shadow-sm transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#007F5F]" />
                    <span>Download / Print</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Bills Today
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Receipt className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{todaysBills.length}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Confirmed bills</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Items Sold
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Package className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{todaysItemsSold}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Units checked out</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    GST / Tax
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(todaysTaxCollected)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Tax accounted</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Avg. Bill Value
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(avgTodayBillValue)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Ticket size</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── ROW 1, COL 2: TOTAL MONTH'S SALE ── */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#007F5F]" />

            <div>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider bg-[#E8F5E9] text-[#004D39]">
                      <CalendarDays className="w-3.5 h-3.5 text-[#007F5F]" />
                      Total Month's Sale
                    </span>
                    <span className="text-[11px] font-medium text-[#4B5563]">
                      (Resets 1st of month)
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F2937]">
                      {formatINR(monthsSalesTotal)}
                    </span>
                    <span className="text-xs font-medium text-[#4B5563] uppercase tracking-wider">
                      Revenue this month
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] flex items-center gap-1.5 truncate">
                    <BarChart3 className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                    <span>Aggregated for <strong className="font-semibold text-[#1F2937]">{currentMonthName}</strong></span>
                  </p>
                </div>

                <div className="flex sm:flex-col sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMonthReportModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-medium text-xs shadow-sm transition-all focus-visible:ring-2 ring-[#007F5F]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Month Report</span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] bg-white/20 font-mono">
                      {monthsBills.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMonthsReport}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E8F5E9] text-[#007F5F] font-medium text-xs border border-[#007F5F] shadow-sm transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#007F5F]" />
                    <span>Download / Print</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Bills This Month
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Receipt className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{monthsBills.length}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Total monthly bills</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Items Sold
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Package className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{monthsItemsSold}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Units checked out</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    GST / Tax
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(monthsTaxCollected)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Monthly tax</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Avg. Bill Value
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(avgMonthBillValue)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Monthly ticket size</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── ROW 2, COL 1: STORE CUSTOMERS BASE ── */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#007F5F]" />

            <div>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider bg-[#E8F5E9] text-[#004D39]">
                      <Users className="w-3.5 h-3.5 text-[#007F5F]" />
                      Store Customers Base
                    </span>
                    <span className="text-[11px] font-medium text-[#4B5563]">
                      (Auto-updated)
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F2937]">
                      {totalCustomersCount}
                    </span>
                    <span className="text-xs font-medium text-[#4B5563] uppercase tracking-wider">
                      {totalCustomersCount === 1 ? 'Customer recorded' : 'Unique customers recorded'}
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] flex items-center gap-1.5 truncate">
                    <UserCheck className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                    <span>Real database customers • <strong className="font-semibold text-[#1F2937]">{repeatCustomersCount} repeat buyers</strong></span>
                  </p>
                </div>

                <div className="flex sm:flex-col sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCustomerModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-medium text-xs shadow-sm transition-all focus-visible:ring-2 ring-[#007F5F]"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>View Directory</span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] bg-white/20 font-mono">
                      {totalCustomersCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadCustomerReport}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E8F5E9] text-[#007F5F] font-medium text-xs border border-[#007F5F] shadow-sm transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#007F5F]" />
                    <span>Download / Print</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Total Customers
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Users className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{totalCustomersCount}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Counter & app</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Repeat Buyers
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <UserCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>{repeatCustomersCount}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">2+ orders</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    New This Month
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <UserPlus className="w-4 h-4 text-[#007F5F] shrink-0" />
                    <span>{newCustomersThisMonthCount}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">New families</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Avg. Customer Spend
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(avgCustomerSpend)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Lifetime value</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── ROW 2, COL 2: KIRANA SUPPLIERS & DISTRIBUTORS ── */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#007F5F]" />

            <div>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider bg-[#E8F5E9] text-[#004D39]">
                      <Truck className="w-3.5 h-3.5 text-[#007F5F]" />
                      Suppliers & Vendors
                    </span>
                    <span className="text-[11px] font-medium text-[#4B5563]">
                      (FMCG & Mandis)
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F2937]">
                      {suppliersList.length}
                    </span>
                    <span className="text-xs font-medium text-[#4B5563] uppercase tracking-wider">
                      {suppliersList.length === 1 ? 'Supplier registered' : 'Registered suppliers'}
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] flex items-center gap-1.5 truncate">
                    <Building2 className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                    <span>Active suppliers • <strong className="font-semibold text-[#DC2626]">{formatINR(totalSuppliersOutstandingDue)} due</strong></span>
                  </p>
                </div>

                <div className="flex sm:flex-col sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-medium text-xs shadow-sm transition-all focus-visible:ring-2 ring-[#007F5F]"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>View Suppliers</span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] bg-white/20 font-mono">
                      {suppliersList.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadSuppliersReport}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E8F5E9] text-[#007F5F] font-medium text-xs border border-[#007F5F] shadow-sm transition-all"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#007F5F]" />
                    <span>Download / Print</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Total Suppliers
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <Building2 className="w-4 h-4 text-[#4B5563] shrink-0" />
                    <span>{suppliersList.length}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Verified partners</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Purchases
                  </span>
                  <div className="text-xl font-bold text-[#1F2937] flex items-center gap-1.5 truncate">
                    <span>{formatINR(totalSuppliersPurchases)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Procurement</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Balance Due
                  </span>
                  <div className="text-xl font-bold text-[#DC2626] flex items-center gap-1.5 truncate">
                    <span>{formatINR(totalSuppliersOutstandingDue)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Payable to vendors</p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
                  <span className="text-[10px] font-medium uppercase text-[#4B5563] tracking-wider truncate block">
                    Total Paid
                  </span>
                  <div className="text-xl font-bold text-[#16A34A] flex items-center gap-1.5 truncate">
                    <span>{formatINR(totalSuppliersPaid)}</span>
                  </div>
                  <p className="text-[9.5px] text-[#4B5563] truncate">Cleared to vendors</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MODAL 0: LOW STOCK RESTOCK CHECKLIST ── */}
      {isLowStockModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">
                    Low Stock & Reorder Checklist
                  </h3>
                  <p className="text-xs text-slate-400">
                    Live inventory items below safety stock threshold (≤ 5 units)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadLowStockReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white text-xs font-medium shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Reorder PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLowStockModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-rose-50/70 border-b border-rose-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">
                    Total Low Stock
                  </span>
                  <p className="text-xl font-black text-rose-950">{lowStockItems.length}</p>
                </div>
                <div className="h-8 w-px bg-rose-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">
                    Out of Stock
                  </span>
                  <p className="text-xl font-black text-rose-950">{outOfStockCount}</p>
                </div>
                <div className="h-8 w-px bg-rose-200 hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">
                    Total Units to Reorder
                  </span>
                  <p className="text-xs font-bold text-rose-950">
                    {totalReorderUnitsNeeded} units (~{formatINR(estReorderCost)})
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter product, brand..."
                  value={lowStockSearchQuery}
                  onChange={(e) => setLowStockSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {filteredLowStockItems.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No low stock items found matching your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLowStockItems.map((item) => {
                    const isZero = item.stock <= 0;
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-rose-300 transition-all shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                              isZero
                                ? 'bg-rose-50 text-rose-600 border-rose-200 font-black'
                                : 'bg-amber-50 text-amber-600 border-amber-200 font-black'
                            }`}
                          >
                            <AlertTriangle className="w-5 h-5" />
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-slate-900">
                                {item.name}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                  isZero
                                    ? 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                                }`}
                              >
                                {isZero ? 'OUT OF STOCK' : 'LOW STOCK'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                              <span>Brand: <strong className="text-slate-700">{item.brand}</strong></span>
                              <span>•</span>
                              <span>Category: {item.category}</span>
                              <span>•</span>
                              <span>MRP: {formatINR(item.mrp)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                          <div className="text-left sm:text-right">
                            <span
                              className={`text-base font-black ${
                                isZero ? 'text-rose-600' : 'text-amber-600'
                              }`}
                            >
                              {item.stock} {item.unit || 'PCS'} left
                            </span>
                            <p className="text-[10px] text-slate-400 font-semibold uppercase">
                              Safety Min: {item.minStock || 5} {item.unit || 'PCS'}
                            </p>
                          </div>

                          <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs flex items-center gap-1.5">
                            <span>Reorder:</span>
                            <span className="text-emerald-700 font-black">+{item.reorderQty || 15} {item.unit || 'PCS'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {filteredLowStockItems.length} of {lowStockItems.length} items needing reorder
              </span>
              <button
                type="button"
                onClick={() => setIsLowStockModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors"
              >
                Close Checklist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 1: TODAY'S SALES REPORT ── */}
      {isTodayReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">Today's Sales Report</h3>
                  <p className="text-xs text-slate-400">
                    {currentDateTime.toLocaleDateString('en-IN', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}{' '}
                    • All bills created today till {currentDateTime.toLocaleTimeString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadTodaysReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsTodayReportModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/70 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">
                    Total Today's Sales
                  </span>
                  <p className="text-xl font-black text-emerald-900">
                    {formatINR(todaysSalesTotal)}
                  </p>
                </div>
                <div className="h-8 w-px bg-emerald-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">
                    Total Bills
                  </span>
                  <p className="text-xl font-black text-emerald-900">{todaysBills.length}</p>
                </div>
                <div className="h-8 w-px bg-emerald-200 hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">
                    Cash vs UPI
                  </span>
                  <p className="text-xs font-bold text-emerald-900">
                    Cash: {formatINR(todaysPaymentBreakdown.cash)} | UPI: {formatINR(todaysPaymentBreakdown.upi)}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search bill #, customer..."
                  value={todayReportSearchQuery}
                  onChange={(e) => setTodayReportSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {filteredTodayBills.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Receipt className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">No bills found for today</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Transactions generated today via Instant Bill or Mobile Bill will automatically show up here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Click any bill to view itemized breakdown ({filteredTodayBills.length} bills)
                  </p>

                  {filteredTodayBills.map((bill) => {
                    const billNo = bill.billNumber || `INV-KIR-${bill.id?.slice(0, 6)}`;
                    const timeStr = bill.billedAt
                      ? new Date(bill.billedAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Today';
                    const itemsCount = bill.totalItems || bill.items?.length || 1;
                    const isMobileOrder = Boolean(bill.orderNumber && !bill.notes?.includes('Manual'));

                    return (
                      <div
                        key={bill.id}
                        onClick={() => setSelectedBillForReceipt(bill)}
                        className="p-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50/80 hover:border-emerald-300 transition-all cursor-pointer shadow-2xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <Receipt className="w-5 h-5" />
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm text-slate-900">
                                {billNo}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                  isMobileOrder
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                              >
                                {isMobileOrder ? 'Mobile Bill' : 'Instant Bill'}
                              </span>
                              <span className="text-xs text-slate-400 font-mono">• {timeStr}</span>
                            </div>

                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-600">
                              <span className="font-semibold text-slate-800">
                                {bill.customerName || 'Walk-in Customer'}
                              </span>
                              {bill.customerPhone && (
                                <span className="font-mono text-slate-400 text-[11px]">
                                  ({bill.customerPhone})
                                </span>
                              )}
                              <span>•</span>
                              <span className="text-slate-500 font-medium">
                                {itemsCount} {itemsCount === 1 ? 'item' : 'items'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                          <div className="text-left sm:text-right">
                            <div className="text-base font-black text-slate-900">
                              {formatINR(bill.totalAmount)}
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase">
                              {bill.paymentMethod || 'CASH'} • PAID
                            </span>
                          </div>

                          <button
                            type="button"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 group-hover:bg-emerald-600 group-hover:text-white text-slate-700 text-xs font-bold transition-colors"
                          >
                            <span>View Bill</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {filteredTodayBills.length} of {todaysBills.length} bills generated today
              </span>
              <button
                type="button"
                onClick={() => setIsTodayReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: TOTAL MONTH'S SALES REPORT ── */}
      {isMonthReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">
                    Monthly Sales & Audit Report ({currentMonthName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Day-by-day sales summary and individual invoice breakdown for {currentMonthName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMonthsReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white text-xs font-medium shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Month PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMonthReportModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#F7F8FA] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Total Month's Revenue
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">
                    {formatINR(monthsSalesTotal)}
                  </p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB]" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Bills Generated
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">{monthsBills.length}</p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB] hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Cash vs UPI
                  </span>
                  <p className="text-xs font-semibold text-[#1F2937]">
                    Cash: {formatINR(monthsPaymentBreakdown.cash)} | UPI: {formatINR(monthsPaymentBreakdown.upi)}
                  </p>
                </div>
              </div>

              <div className="flex items-center bg-white p-1 rounded-lg border border-[#E5E7EB] shadow-2xs">
                <button
                  type="button"
                  onClick={() => setMonthReportTab('DAYS')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                    monthReportTab === 'DAYS'
                      ? 'bg-[#007F5F] text-white shadow-xs'
                      : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Day-by-Day Reports ({monthlyDayWiseBreakdown.length} days)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMonthReportTab('BILLS')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                    monthReportTab === 'BILLS'
                      ? 'bg-[#007F5F] text-white shadow-xs'
                      : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>All Invoices ({monthsBills.length})</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {monthReportTab === 'DAYS' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Daily Sales Breakdown for {currentMonthName}
                    </p>
                    <span className="text-xs text-blue-700 font-semibold">
                      Click any day to view transactions for that date
                    </span>
                  </div>

                  {monthlyDayWiseBreakdown.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-sm">
                      No daily records found for {currentMonthName}.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {monthlyDayWiseBreakdown.map((day) => {
                        const isExpanded = expandedDayKey === day.dateStr;
                        return (
                          <div
                            key={day.dateStr}
                            className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs transition-all"
                          >
                            <div
                              onClick={() => setExpandedDayKey(isExpanded ? null : day.dateStr)}
                              className="p-4 hover:bg-slate-50/80 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center font-black text-xs shrink-0">
                                  {day.dateStr.split(' ')[0]}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-extrabold text-sm text-slate-900">
                                      {day.dateStr}
                                    </span>
                                    <span className="text-xs text-slate-400">({day.dayName})</span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {day.billsCount} {day.billsCount === 1 ? 'bill' : 'bills'} • {day.itemsCount} items checked out
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                <div className="text-left sm:text-right">
                                  <span className="text-base font-black text-slate-900">
                                    {formatINR(day.salesTotal)}
                                  </span>
                                  <p className="text-[10px] text-slate-400 uppercase font-semibold">
                                    Total Day's Sales
                                  </p>
                                </div>
                                <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                                  <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180 text-blue-600' : ''}`} />
                                </div>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="bg-slate-50/70 p-4 border-t border-slate-100 space-y-2">
                                <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                                  Bills on {day.dateStr}:
                                </p>
                                {day.bills.map((b) => {
                                  const bNo = b.billNumber || `INV-KIR-${b.id?.slice(0, 4)}`;
                                  const timeStr = b.billedAt ? new Date(b.billedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
                                  return (
                                    <div
                                      key={b.id}
                                      onClick={() => setSelectedBillForReceipt(b)}
                                      className="p-3 bg-white rounded-xl border border-slate-200 hover:border-blue-400 flex items-center justify-between cursor-pointer transition-colors shadow-2xs"
                                    >
                                      <div className="flex items-center gap-3">
                                        <Receipt className="w-4 h-4 text-blue-600" />
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-slate-900">{bNo}</span>
                                            {timeStr && <span className="text-[10px] text-slate-400 font-mono">• {timeStr}</span>}
                                          </div>
                                          <p className="text-[11px] text-slate-600">
                                            {b.customerName || 'Customer'} • {b.totalItems || b.items?.length || 1} items
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-3">
                                        <span className="font-black text-xs text-slate-900">{formatINR(b.totalAmount)}</span>
                                        <span className="text-[11px] font-bold text-blue-700 hover:underline">View</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {monthReportTab === 'BILLS' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      All {filteredMonthBills.length} Invoices Created in {currentMonthName}
                    </p>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Filter by bill #, customer..."
                        value={monthReportSearchQuery}
                        onChange={(e) => setMonthReportSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {filteredMonthBills.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-sm">
                      No invoices found matching your filter.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredMonthBills.map((bill) => {
                        const billNo = bill.billNumber || `INV-KIR-${bill.id?.slice(0, 6)}`;
                        const dateStr = bill.billedAt
                          ? new Date(bill.billedAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'This Month';
                        const itemsCount = bill.totalItems || bill.items?.length || 1;
                        const isMobile = Boolean(bill.orderNumber && !bill.notes?.includes('Manual'));

                        return (
                          <div
                            key={bill.id}
                            onClick={() => setSelectedBillForReceipt(bill)}
                            className="p-4 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] hover:border-[#007F5F] transition-all cursor-pointer shadow-2xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#007F5F] border border-[#007F5F]/20 flex items-center justify-center shrink-0 group-hover:bg-[#007F5F] group-hover:text-white transition-colors">
                                <Receipt className="w-5 h-5" />
                              </div>

                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-sm text-[#1F2937]">
                                    {billNo}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                      isMobile
                                        ? 'bg-[#E8F5E9] text-[#004D39] border border-[#007F5F]/20'
                                        : 'bg-[#E8F5E9] text-[#004D39] border border-[#007F5F]/20'
                                    }`}
                                  >
                                    {isMobile ? 'Mobile Bill' : 'Instant Bill'}
                                  </span>
                                  <span className="text-xs text-[#4B5563] font-mono">• {dateStr}</span>
                                </div>

                                <div className="flex items-center gap-2 mt-1 text-xs text-[#4B5563]">
                                  <span className="font-semibold text-[#1F2937]">
                                    {bill.customerName || 'Walk-in Customer'}
                                  </span>
                                  {bill.customerPhone && (
                                    <span className="font-mono text-[#4B5563] text-[11px]">
                                      ({bill.customerPhone})
                                    </span>
                                  )}
                                  <span>•</span>
                                  <span className="text-[#4B5563] font-medium">
                                    {itemsCount} {itemsCount === 1 ? 'item' : 'items'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E5E7EB]">
                              <div className="text-left sm:text-right">
                                <div className="text-base font-bold text-[#1F2937]">
                                  {formatINR(bill.totalAmount)}
                                </div>
                                <span className="text-[10px] font-semibold text-[#16A34A] uppercase">
                                  {bill.paymentMethod || 'CASH'} • PAID
                                </span>
                              </div>

                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F7F8FA] group-hover:bg-[#007F5F] group-hover:text-white text-[#4B5563] text-xs font-medium transition-colors"
                              >
                                <span>View Bill</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Total revenue in {currentMonthName}:{' '}
                <strong className="text-slate-900">{formatINR(monthsSalesTotal)}</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsMonthReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: STORE CUSTOMERS DIRECTORY & HISTORY ── */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">
                    Store Customer Directory & Lifetime History
                  </h3>
                  <p className="text-xs text-slate-400">
                    All customers recorded through mobile app orders & retail counter billing
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCustomerReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white text-xs font-medium shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Directory PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomerModalOpen(false);
                    setSelectedCustomerForHistory(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#F7F8FA] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Total Unique Customers
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">{totalCustomersCount}</p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB]" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Repeat Buyers
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">{repeatCustomersCount}</p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB] hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Total Customer Spend
                  </span>
                  <p className="text-xs font-semibold text-[#1F2937]">
                    {formatINR(totalCustomerLifetimeSpend)}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, phone..."
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-[#E5E7EB] bg-white focus:outline-hidden focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {filteredCustomers.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No customers found matching your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Customer Roster ({filteredCustomers.length} customers)
                  </p>

                  <div className="space-y-3">
                    {filteredCustomers.map((cust) => {
                      const isExpanded = selectedCustomerForHistory?.customerPhone === cust.customerPhone;
                      const lastDateStr = cust.lastOrderDate
                        ? new Date(cust.lastOrderDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })
                        : 'Recent';

                      return (
                        <div
                          key={cust.customerPhone}
                          className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:border-purple-300 transition-all"
                        >
                          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#007F5F] font-bold text-sm flex items-center justify-center shrink-0 border border-[#007F5F]/20">
                                {(cust.customerName || 'C').charAt(0).toUpperCase()}
                              </div>

                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-sm text-slate-900">
                                    {cust.customerName || 'Customer'}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                      cust.isRegistered || cust.customerType?.includes('Mobile')
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-purple-50 text-purple-700 border border-purple-200'
                                    }`}
                                  >
                                    {cust.customerType || (cust.isRegistered ? 'Mobile App Customer' : 'Counter Customer')}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 font-mono">
                                  <Phone className="w-3.5 h-3.5 text-purple-600 inline" />
                                  <span>{cust.customerPhone}</span>
                                  <span>•</span>
                                  <span className="text-slate-400 font-sans">
                                    Last Active: {lastDateStr}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-5 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                              <div className="text-left sm:text-right">
                                <div className="text-base font-black text-slate-900">
                                  {formatINR(cust.totalSpent)}
                                </div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">
                                  {cust.totalOrders || cust.bills.length || 1} Total Orders
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedCustomerForHistory(isExpanded ? null : cust)
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                  isExpanded
                                    ? 'bg-[#007F5F] text-white shadow-xs'
                                    : 'bg-white border border-[#007F5F] text-[#007F5F] hover:bg-[#E8F5E9]'
                                }`}
                              >
                                <span>{isExpanded ? 'Hide History' : 'View History'}</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="bg-[#F7F8FA] p-4 border-t border-[#E5E7EB] space-y-2.5">
                              <p className="text-[11px] font-bold text-[#1F2937] uppercase tracking-wider">
                                Order & Bill History for {cust.customerName}:
                              </p>

                              {cust.bills && cust.bills.length > 0 ? (
                                cust.bills.map((b) => {
                                  const bNo = b.billNumber || `INV-KIR-${b.id?.slice(0, 4)}`;
                                  const dateStr = b.billedAt
                                    ? new Date(b.billedAt).toLocaleDateString('en-IN', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })
                                    : 'Recent';

                                  return (
                                    <div
                                      key={b.id}
                                      onClick={() => setSelectedBillForReceipt(b)}
                                      className="p-3 bg-white rounded-xl border border-slate-200 hover:border-purple-400 flex items-center justify-between cursor-pointer transition-colors shadow-2xs"
                                    >
                                      <div className="flex items-center gap-3">
                                        <Receipt className="w-4 h-4 text-purple-600" />
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-slate-900">
                                              {bNo}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-mono">
                                              • {dateStr}
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-slate-500">
                                            {b.totalItems || b.items?.length || 1} items • Payment:{' '}
                                            {(b.paymentMethod || 'CASH').toUpperCase()}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-3">
                                        <span className="font-black text-xs text-slate-900">
                                          {formatINR(b.totalAmount)}
                                        </span>
                                        <span className="text-[11px] font-bold text-purple-700 hover:underline">
                                          View Bill Receipt
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })
                              ) : (
                                <p className="text-xs text-slate-500 italic">
                                  Customer record established through store transactions.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Total registered customer base:{' '}
                <strong className="text-slate-900">{totalCustomersCount} Customers</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCustomerModalOpen(false);
                  setSelectedCustomerForHistory(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors"
              >
                Close Directory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 4: SUPPLIERS DIRECTORY ── */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">
                    Kirana Suppliers & Distributors Directory
                  </h3>
                  <p className="text-xs text-slate-400">
                    FMCG wholesalers, grain mandis & direct supply chain partners
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSuppliersReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white text-xs font-medium shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Directory PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#F7F8FA] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Total Suppliers
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">{suppliersList.length}</p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB]" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#4B5563] tracking-wider">
                    Total Purchases
                  </span>
                  <p className="text-xl font-bold text-[#1F2937]">{formatINR(totalSuppliersPurchases)}</p>
                </div>
                <div className="h-8 w-px bg-[#E5E7EB] hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-[#DC2626] tracking-wider">
                    Total Outstanding Due
                  </span>
                  <p className="text-xs font-bold text-[#DC2626]">
                    {formatINR(totalSuppliersOutstandingDue)}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#4B5563] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter supplier, contact..."
                  value={supplierSearchQuery}
                  onChange={(e) => setSupplierSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-[#E5E7EB] bg-white focus:outline-hidden focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {filteredSuppliers.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No suppliers found matching your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSuppliers.map((supplier) => {
                    return (
                      <div
                        key={supplier.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-300 transition-all shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                            <Building2 className="w-5 h-5" />
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-slate-900">
                                {supplier.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {supplier.status || 'ACTIVE'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                              <span>Contact: <strong className="text-slate-700">{supplier.contactPerson}</strong></span>
                              <span>•</span>
                              <Phone className="w-3 h-3 text-teal-600 inline" />
                              <span className="font-mono">{supplier.phone}</span>
                              {supplier.gstin && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono text-[11px] text-slate-400">GSTIN: {supplier.gstin}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                          <div className="text-left sm:text-right">
                            <span className="text-base font-black text-rose-600">
                              {formatINR(supplier.outstandingDue || 0)}
                            </span>
                            <p className="text-[10px] text-slate-400 font-semibold uppercase">
                              Balance Due
                            </p>
                          </div>

                          <div className="text-left sm:text-right">
                            <span className="text-xs font-bold text-slate-700">
                              {formatINR(supplier.totalPaid || 0)}
                            </span>
                            <p className="text-[10px] text-slate-400 font-semibold uppercase">
                              Total Paid
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {filteredSuppliers.length} of {suppliersList.length} verified suppliers
              </span>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors"
              >
                Close Directory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── RECEIPT SLIP MODAL FOR AN INDIVIDUAL BILL ── */}
      {selectedBillForReceipt && (
        <KiranaOrderReceiptModal
          isOpen={Boolean(selectedBillForReceipt)}
          onClose={() => setSelectedBillForReceipt(null)}
          order={selectedBillForReceipt}
          business={{
            name: storeName,
            address: storeAddress
          }}
        />
      )}
    </div>
  );
}
