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
  ArrowDownRight
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { kiranaOrderService } from '../services/kiranaOrderService';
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

  // Fetch all orders, customers, suppliers & low stock from PostgreSQL DB
  const fetchData = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      setError('');
      const [ordersRes, customersRes, suppliersRes, lowStockRes] = await Promise.all([
        kiranaOrderService.getOrders(activeBusinessId),
        kiranaOrderService.getCustomers(activeBusinessId),
        kiranaOrderService.getSuppliers(activeBusinessId),
        kiranaOrderService.getLowStockItems(activeBusinessId)
      ]);
      setAllOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setDbCustomers(Array.isArray(customersRes) ? customersRes : []);
      setDbSuppliers(Array.isArray(suppliersRes) ? suppliersRes : []);
      setDbLowStockItems(Array.isArray(lowStockRes) ? lowStockRes : []);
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
    return () => clearInterval(interval);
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
    return dbLowStockItems;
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
  const handleDownloadLowStockReport = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(225, 29, 72); // Rose 600
      doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(storeAddress, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('CRITICAL LOW STOCK INVENTORY & RESTOCK CHECKLIST', pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Audit Time: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      // Summary Box
      doc.setFillColor(255, 241, 242); // Rose 50
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
      doc.setDrawColor(254, 205, 211); // Rose 200
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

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
        doc.setTextColor(100, 116, 139);
        doc.text(m.label, xPos, y + 9, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(225, 29, 72);
        doc.text(m.val, xPos, y + 19, { align: 'center' });
      });

      y += 34;

      // Table Header
      doc.setFillColor(225, 29, 72);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('PRODUCT NAME', 16, y + 4.8);
      doc.text('CATEGORY', 80, y + 4.8);
      doc.text('CURRENT STOCK', 125, y + 4.8);
      doc.text('MIN LEVEL', 155, y + 4.8);
      doc.text('SUGGESTED REORDER', pageWidth - 16, y + 4.8, { align: 'right' });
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
            doc.setFillColor(255, 241, 242);
            doc.rect(14, y, pageWidth - 28, 6.5, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          const pName = it.name || 'Product';
          doc.text(pName.length > 32 ? pName.slice(0, 30) + '...' : pName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          doc.text(it.category || 'Grocery', 80, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(it.stock <= 0 ? 225 : 217, it.stock <= 0 ? 29 : 119, it.stock <= 0 ? 72 : 6);
          doc.text(`${it.stock} ${it.unit || 'PCS'}`, 125, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(`${it.minStock || 5} ${it.unit || 'PCS'}`, 155, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 118, 110);
          doc.text(`+${it.reorderQty || 15} ${it.unit || 'PCS'}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      const fileName = `Kirana_Low_Stock_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate low stock report PDF:', e);
      window.print();
    }
  };

  // ── Download Suppliers Report (jsPDF) ──
  const handleDownloadSuppliersReport = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(13, 148, 136); // Teal 600
      doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(storeAddress, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('KIRANA STORE SUPPLIERS & VENDORS AUDIT DIRECTORY', pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `As of: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      // Summary Box
      doc.setFillColor(240, 253, 250); // Teal 50
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
      doc.setDrawColor(204, 251, 241); // Teal 200
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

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
        doc.setTextColor(100, 116, 139);
        doc.text(m.label, xPos, y + 9, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(13, 148, 136);
        doc.text(m.val, xPos, y + 19, { align: 'center' });
      });

      y += 34;

      // Table Header
      doc.setFillColor(13, 148, 136);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('SUPPLIER / DISTRIBUTOR', 16, y + 4.8);
      doc.text('CONTACT PERSON', 80, y + 4.8);
      doc.text('PHONE', 125, y + 4.8);
      doc.text('TERMS', 155, y + 4.8);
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
            doc.setFillColor(240, 253, 250);
            doc.rect(14, y, pageWidth - 28, 6.5, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          const sName = s.name || 'Supplier';
          doc.text(sName.length > 32 ? sName.slice(0, 30) + '...' : sName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          doc.text(s.contactPerson || 'Direct', 80, y + 4.5);
          doc.text(s.phone || 'N/A', 125, y + 4.5);
          doc.text(`${s.paymentTermsDays || 30} days`, 155, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(185, 28, 28);
          doc.text(`Rs. ${Number(s.outstandingDue || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      const fileName = `Kirana_Suppliers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate suppliers report PDF:', e);
      window.print();
    }
  };

  // ── Download Customer Directory Report (jsPDF) ──
  const handleDownloadCustomerReport = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(79, 70, 229); // Indigo 600
      doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(storeAddress, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('KIRANA STORE CUSTOMERS DIRECTORY & SPEND AUDIT', pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `As of: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      // Summary Box
      doc.setFillColor(238, 242, 255); // Indigo 50
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
      doc.setDrawColor(199, 210, 254); // Indigo 200
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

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
        doc.setTextColor(100, 116, 139);
        doc.text(m.label, xPos, y + 9, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(79, 70, 229);
        doc.text(m.val, xPos, y + 19, { align: 'center' });
      });

      y += 34;

      // Table Header
      doc.setFillColor(79, 70, 229);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('CUSTOMER NAME', 16, y + 4.8);
      doc.text('PHONE', 75, y + 4.8);
      doc.text('TYPE', 115, y + 4.8);
      doc.text('BILLS COUNT', 150, y + 4.8);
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
            doc.setFillColor(245, 247, 255);
            doc.rect(14, y, pageWidth - 28, 6.5, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          const cName = c.customerName || 'Customer';
          doc.text(cName.length > 28 ? cName.slice(0, 26) + '...' : cName, 16, y + 4.5);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(71, 85, 105);
          doc.text(c.customerPhone || 'N/A', 75, y + 4.5);
          doc.text(c.customerType || 'Counter Customer', 115, y + 4.5);
          doc.text(`${c.totalBills || c.bills?.length || 0} bills`, 150, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(79, 70, 229);
          doc.text(`Rs. ${Number(c.totalSpent || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      const fileName = `Kirana_Customers_Directory_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate customer report PDF:', e);
      window.print();
    }
  };

  // ── Download & Print Today's Report (jsPDF) ──
  const handleDownloadTodaysReport = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(15, 118, 110);
      doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(storeAddress, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text("TODAY'S SALES & BILLING AUDIT REPORT", pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Date: ${currentDateTime.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}  |  Generated At: ${currentDateTime.toLocaleTimeString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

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
        doc.setTextColor(100, 116, 139);
        doc.text(m.label, xPos, y + 9, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(15, 118, 110);
        doc.text(m.val, xPos, y + 19, { align: 'center' });
      });

      y += 34;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Payment Modes: Cash: Rs. ${todaysPaymentBreakdown.cash.toLocaleString('en-IN')}  |  UPI/Online: Rs. ${todaysPaymentBreakdown.upi.toLocaleString('en-IN')}  |  Card: Rs. ${todaysPaymentBreakdown.card.toLocaleString('en-IN')}`,
        14,
        y
      );
      y += 6;

      doc.setFillColor(15, 118, 110);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('BILL #', 16, y + 4.8);
      doc.text('TIME', 45, y + 4.8);
      doc.text('CUSTOMER', 70, y + 4.8);
      doc.text('ITEMS', 115, y + 4.8);
      doc.text('PAYMENT', 140, y + 4.8);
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
            doc.setFillColor(248, 250, 252);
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

          const cust = `${b.customerName || 'Customer'} (${b.customerPhone ? b.customerPhone.slice(-4) : 'N/A'})`;
          doc.text(cust.length > 22 ? cust.slice(0, 20) + '...' : cust, 70, y + 4.5);

          const itemCount = `${b.totalItems || b.items?.length || 1} items`;
          doc.text(itemCount, 115, y + 4.5);
          doc.text((b.paymentMethod || 'CASH').toUpperCase(), 140, y + 4.5);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 118, 110);
          doc.text(`Rs. ${Number(b.totalAmount || 0).toLocaleString('en-IN')}`, pageWidth - 16, y + 4.5, { align: 'right' });
          y += 6.5;
        });
      }

      y += 8;
      doc.setFillColor(241, 245, 249);
      doc.rect(14, y, pageWidth - 28, 8, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.rect(14, y, pageWidth - 28, 8, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("TOTAL TODAY'S SALES:", 16, y + 5.5);

      doc.setFontSize(11);
      doc.setTextColor(15, 118, 110);
      doc.text(`Rs. ${todaysSalesTotal.toLocaleString('en-IN')}`, pageWidth - 16, y + 5.5, { align: 'right' });

      const fileName = `Todays_Sales_Report_${currentDateTime.toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate today report PDF:', e);
      window.print();
    }
  };

  // ── Download & Print Month's Report (jsPDF) ──
  const handleDownloadMonthsReport = () => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(30, 58, 138);
      doc.text(storeName.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(storeAddress, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(`MONTHLY SALES & BILLING AUDIT REPORT - ${currentMonthName.toUpperCase()}`, pageWidth / 2, y, { align: 'center' });
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dateText = `Period: 01 ${currentMonthName} – Till Date  |  Generated At: ${currentDateTime.toLocaleString('en-IN')}`;
      doc.text(dateText, pageWidth / 2, y, { align: 'center' });
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, y, pageWidth - 28, 28, 3, 3, 'S');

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
        doc.setTextColor(100, 116, 139);
        doc.text(m.label, xPos, y + 9, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 58, 138);
        doc.text(m.val, xPos, y + 19, { align: 'center' });
      });

      y += 34;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('DAILY SALES SUMMARY (ALL DAYS IN THIS MONTH):', 14, y);
      y += 4;

      doc.setFillColor(30, 58, 138);
      doc.rect(14, y, pageWidth - 28, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('DATE', 16, y + 4.5);
      doc.text('DAY', 55, y + 4.5);
      doc.text('BILLS COUNT', 85, y + 4.5);
      doc.text('ITEMS SOLD', 125, y + 4.5);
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
            doc.setFillColor(248, 250, 252);
            doc.rect(14, y, pageWidth - 28, 6, 'F');
          }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(15, 23, 42);
          doc.text(day.dateStr, 16, y + 4.2);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(day.dayName, 55, y + 4.2);
          doc.text(`${day.billsCount} bills`, 85, y + 4.2);
          doc.text(`${day.itemsCount} items`, 125, y + 4.2);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(30, 58, 138);
          doc.text(`Rs. ${day.salesTotal.toLocaleString('en-IN')}`, pageWidth - 16, y + 4.2, { align: 'right' });
          y += 6;
        });
      }

      const fileName = `Monthly_Sales_Report_${currentDateTime.getFullYear()}_${String(currentDateTime.getMonth() + 1).padStart(2, '0')}.pdf`;
      doc.save(fileName);
    } catch (e) {
      console.error('Failed to generate monthly report PDF:', e);
      window.print();
    }
  };

  return (
    <div className="space-y-6 pb-14 max-w-7xl mx-auto">
      {/* ── TOP SECTION: STORE NAME & ADDRESS ONLY ── */}
      <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 rounded-3xl p-6 md:p-8 text-white shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-80 h-80 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <Store className="w-6 h-6 text-emerald-400" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-emerald-200">
                  {storeName}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium pl-14">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="tracking-wide text-slate-300/90">{storeAddress}</span>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-start md:items-end justify-between gap-2 border-t md:border-t-0 pt-4 md:pt-0 border-slate-800">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Counter Live & Active</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {currentDateTime.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short'
                })}{' '}
                • {currentDateTime.toLocaleTimeString('en-IN')}
              </span>
              <button
                type="button"
                onClick={() => fetchData(true)}
                title="Refresh Live Data"
                className="p-1 hover:text-white rounded-lg hover:bg-slate-800 transition-colors ml-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
            </div>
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
        {/* ── 0. TOP CRITICAL SECTION: LOW STOCK ITEMS ALERT ── */}
        <div className="bg-white rounded-3xl border border-rose-200 p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          {/* Top highlight bar in Rose / Amber */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-600 via-amber-500 to-orange-500" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            {/* Low stock count block */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  Low Stock Alert (Live Restock Needed)
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  (Safety threshold ≤ 5 units)
                </span>
              </div>

              {/* Huge attractive low stock count */}
              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
                  {lowStockItems.length}
                </span>
                <span className="text-xs font-bold text-rose-600 uppercase tracking-wider">
                  {lowStockItems.length === 1 ? 'Product running low' : 'Products running low on stock'}
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                Critical items need reordering to prevent retail counter stock-outs •{' '}
                <span className="font-semibold text-rose-700">{outOfStockCount} items completely out of stock</span>
              </p>
            </div>

            {/* ACTION BUTTONS FOR LOW STOCK */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Button 1: View Low Stock List */}
              <button
                type="button"
                onClick={() => setIsLowStockModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white font-bold text-sm shadow-md shadow-rose-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Eye className="w-4 h-4 stroke-[2.5]" />
                <span>View Low Stock List</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-mono">
                  {lowStockItems.length}
                </span>
              </button>

              {/* Button 2: Download / Print Low Stock Report */}
              <button
                type="button"
                onClick={handleDownloadLowStockReport}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 hover:border-slate-300 shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-rose-600" />
                <span>Download / Print Low Stock Report</span>
              </button>
            </div>
          </div>

          {/* Low Stock Supporting Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-rose-700 tracking-wider">
                Out of Stock (0)
              </span>
              <div className="text-2xl font-black text-rose-900 flex items-center gap-1.5">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>{outOfStockCount}</span>
              </div>
              <p className="text-[10px] text-slate-500">Urgent restock needed</p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-amber-700 tracking-wider">
                Critical (1–3 Units)
              </span>
              <div className="text-2xl font-black text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span>{criticalLowStockCount}</span>
              </div>
              <p className="text-[10px] text-slate-500">Running out very fast</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Units to Reorder
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Boxes className="w-5 h-5 text-slate-600" />
                <span>{totalReorderUnitsNeeded}</span>
              </div>
              <p className="text-[10px] text-slate-500">Total units to purchase</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Est. Restock Value
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <span>{formatINR(estReorderCost)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Inventory investment</p>
            </div>
          </div>
        </div>

        {/* ── QUICK ACCESS TO BILLING MODULES (Instant Bill | Mobile Bill | Bill History) ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Instant Bill */}
          <Link
            to="/kirana/instant-bill"
            className="group p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-emerald-300 transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 group-hover:scale-105 transition-transform">
                <Zap className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Instant Bill
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Select items manually from database, configure custom GST, enter customer phone, and generate bill instantly.
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>Open Terminal</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>

          {/* Card 2: Mobile Bill */}
          <Link
            to="/kirana/mobile-bill"
            className="group p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 group-hover:scale-105 transition-transform">
                  <Smartphone className="w-6 h-6 stroke-[2.5]" />
                </div>
                {pendingMobileOrdersCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-100 text-blue-700 animate-pulse">
                    {pendingMobileOrdersCount} New
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 group-hover:text-blue-700 transition-colors">
                  Mobile Bill
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Incoming order requests sent by customers through the mobile app. Review items and confirm bills.
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-700">
              <span>View App Orders</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>

          {/* Card 3: Bill History */}
          <Link
            to="/kirana/bill-history"
            className="group p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-purple-300 transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100 group-hover:scale-105 transition-transform">
                  <History className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700">
                  {totalConfirmedBillsCount} Bills
                </span>
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 group-hover:text-purple-700 transition-colors">
                  Bill History
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Archive of all past confirmed Instant and Mobile bills with date filters, search, and reprint options.
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-purple-700">
              <span>Browse All Bills</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>
        </div>

        {/* ── 1. PRIMARY SECTION: TODAY'S SALE ── */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  Today's Sale
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  (Resets daily at 12:00 AM midnight)
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
                  {formatINR(todaysSalesTotal)}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Total revenue today
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                Transactions for{' '}
                <span className="font-semibold text-slate-700">
                  {currentDateTime.toLocaleDateString('en-IN', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsTodayReportModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Eye className="w-4 h-4 stroke-[2.5]" />
                <span>View Report</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-mono">
                  {todaysBills.length}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTodaysReport}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 hover:border-slate-300 shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-emerald-600" />
                <span>Download / Print Today's Report</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Bills Created Today
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <span>{todaysBills.length}</span>
              </div>
              <p className="text-[10px] text-slate-500">Confirmed bills today</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Items Sold
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Package className="w-5 h-5 text-teal-600" />
                <span>{todaysItemsSold}</span>
              </div>
              <p className="text-[10px] text-slate-500">Total units checked out</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                GST / Tax Collected
              </span>
              <div className="text-2xl font-black text-emerald-700 flex items-center gap-1.5">
                <span>{formatINR(todaysTaxCollected)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Tax accounted for today</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Avg. Bill Value
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <span>{formatINR(avgTodayBillValue)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Per bill ticket size</p>
            </div>
          </div>
        </div>

        {/* ── 2. TOTAL MONTH'S SALES SECTION ── */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                  <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                  Total Month's Sale
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  (Resets automatically on 1st of every month)
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
                  {formatINR(monthsSalesTotal)}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Total revenue this month
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                Aggregated sales for{' '}
                <span className="font-semibold text-slate-700">{currentMonthName}</span>
                <span className="text-slate-400">• Day-by-day reports included</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMonthReportModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Eye className="w-4 h-4 stroke-[2.5]" />
                <span>View Month Report</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-mono">
                  {monthsBills.length}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadMonthsReport}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 hover:border-slate-300 shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-blue-600" />
                <span>Download / Print Month's Report</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Bills This Month
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Receipt className="w-5 h-5 text-blue-600" />
                <span>{monthsBills.length}</span>
              </div>
              <p className="text-[10px] text-slate-500">Total bills in {currentMonthName.split(' ')[0]}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Items Sold
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Package className="w-5 h-5 text-indigo-600" />
                <span>{monthsItemsSold}</span>
              </div>
              <p className="text-[10px] text-slate-500">Total units checked out</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                GST / Tax Collected
              </span>
              <div className="text-2xl font-black text-blue-700 flex items-center gap-1.5">
                <span>{formatINR(monthsTaxCollected)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Monthly tax accumulated</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Avg. Bill Value
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <span>{formatINR(avgMonthBillValue)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Per bill ticket size this month</p>
            </div>
          </div>
        </div>

        {/* ── 3. CUSTOMERS SECTION ── */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  Store Customers Base
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  (Auto-updated as new customers transact)
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
                  {totalCustomersCount}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {totalCustomersCount === 1 ? 'Unique customer' : 'Unique customers recorded'}
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                Real customers from database orders & mobile app •{' '}
                <span className="font-semibold text-slate-700">{repeatCustomersCount} repeat buyers</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-bold text-sm shadow-md shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Users className="w-4 h-4 stroke-[2.5]" />
                <span>View Customer Directory</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-mono">
                  {totalCustomersCount}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCustomerReport}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 hover:border-slate-300 shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-purple-600" />
                <span>Download / Print Customer List</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Total Customers
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Users className="w-5 h-5 text-purple-600" />
                <span>{totalCustomersCount}</span>
              </div>
              <p className="text-[10px] text-slate-500">Transacted at counter or app</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Repeat Buyers
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <UserCheck className="w-5 h-5 text-emerald-600" />
                <span>{repeatCustomersCount}</span>
              </div>
              <p className="text-[10px] text-slate-500">Placed 2+ orders</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                New This Month
              </span>
              <div className="text-2xl font-black text-indigo-700 flex items-center gap-1.5">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                <span>{newCustomersThisMonthCount}</span>
              </div>
              <p className="text-[10px] text-slate-500">First order in {currentMonthName.split(' ')[0]}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Avg. Customer Spend
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <span>{formatINR(avgCustomerSpend)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Lifetime value per customer</p>
            </div>
          </div>
        </div>

        {/* ── 4. SUPPLIERS & VENDORS SECTION ── */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          {/* Top highlight bar in Teal / Cyan */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-teal-600 via-cyan-600 to-emerald-600" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            {/* Total Suppliers Count Block */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-200">
                  <Truck className="w-3.5 h-3.5 text-teal-600" />
                  Kirana Suppliers & Distributors
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  (Direct FMCG vendors, grain mandis & logistics)
                </span>
              </div>

              {/* Huge attractive supplier count */}
              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900">
                  {suppliersList.length}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {suppliersList.length === 1 ? 'Registered supplier' : 'Registered suppliers'}
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-teal-600" />
                Active supply chain partners connected to store inventory •{' '}
                <span className="font-semibold text-slate-700">{formatINR(totalSuppliersOutstandingDue)} pending due</span>
              </p>
            </div>

            {/* ACTION BUTTONS FOR SUPPLIERS */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Button 1: View Suppliers Directory */}
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Truck className="w-4 h-4 stroke-[2.5]" />
                <span>View Suppliers List</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-mono">
                  {suppliersList.length}
                </span>
              </button>

              {/* Button 2: Download / Print Suppliers Report */}
              <button
                type="button"
                onClick={handleDownloadSuppliersReport}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 hover:border-slate-300 shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-teal-600" />
                <span>Download / Print Suppliers Directory</span>
              </button>
            </div>
          </div>

          {/* Supplier Supporting Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Total Suppliers
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-5 h-5 text-teal-600" />
                <span>{suppliersList.length}</span>
              </div>
              <p className="text-[10px] text-slate-500">Verified supply partners</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Total Purchases
              </span>
              <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                <span>{formatINR(totalSuppliersPurchases)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Stock procurement cost</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Outstanding Due
              </span>
              <div className="text-2xl font-black text-rose-700 flex items-center gap-1.5">
                <span>{formatINR(totalSuppliersOutstandingDue)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Balance payable to vendors</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">
                Total Paid
              </span>
              <div className="text-2xl font-black text-emerald-700 flex items-center gap-1.5">
                <span>{formatINR(totalSuppliersPaid)}</span>
              </div>
              <p className="text-[10px] text-slate-500">Payments cleared to vendors</p>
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-xs transition-colors"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Month PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMonthReportModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-blue-50/70 border-b border-blue-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-blue-700 tracking-wider">
                    Total Month's Revenue
                  </span>
                  <p className="text-xl font-black text-blue-950">
                    {formatINR(monthsSalesTotal)}
                  </p>
                </div>
                <div className="h-8 w-px bg-blue-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-blue-700 tracking-wider">
                    Bills Generated
                  </span>
                  <p className="text-xl font-black text-blue-950">{monthsBills.length}</p>
                </div>
                <div className="h-8 w-px bg-blue-200 hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-blue-700 tracking-wider">
                    Cash vs UPI
                  </span>
                  <p className="text-xs font-bold text-blue-950">
                    Cash: {formatINR(monthsPaymentBreakdown.cash)} | UPI: {formatINR(monthsPaymentBreakdown.upi)}
                  </p>
                </div>
              </div>

              <div className="flex items-center bg-white p-1 rounded-xl border border-blue-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setMonthReportTab('DAYS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    monthReportTab === 'DAYS'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Day-by-Day Reports ({monthlyDayWiseBreakdown.length} days)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMonthReportTab('BILLS')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    monthReportTab === 'BILLS'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
                            className="p-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50/80 hover:border-blue-300 transition-all cursor-pointer shadow-2xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                <Receipt className="w-5 h-5" />
                              </div>

                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-sm text-slate-900">
                                    {billNo}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                      isMobile
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    }`}
                                  >
                                    {isMobile ? 'Mobile Bill' : 'Instant Bill'}
                                  </span>
                                  <span className="text-xs text-slate-400 font-mono">• {dateStr}</span>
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
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 group-hover:bg-blue-600 group-hover:text-white text-slate-700 text-xs font-bold transition-colors"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-xs transition-colors"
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
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-purple-50/70 border-b border-purple-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-purple-700 tracking-wider">
                    Total Unique Customers
                  </span>
                  <p className="text-xl font-black text-purple-950">{totalCustomersCount}</p>
                </div>
                <div className="h-8 w-px bg-purple-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-purple-700 tracking-wider">
                    Repeat Buyers
                  </span>
                  <p className="text-xl font-black text-purple-950">{repeatCustomersCount}</p>
                </div>
                <div className="h-8 w-px bg-purple-200 hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-purple-700 tracking-wider">
                    Total Customer Spend
                  </span>
                  <p className="text-xs font-bold text-purple-950">
                    {formatINR(totalCustomerLifetimeSpend)}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, phone..."
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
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
                              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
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
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                  isExpanded
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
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
                            <div className="bg-slate-50 p-4 border-t border-slate-100 space-y-2.5">
                              <p className="text-[11px] font-bold text-purple-900 uppercase tracking-wider">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Directory PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-teal-50/70 border-b border-teal-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] font-bold uppercase text-teal-700 tracking-wider">
                    Total Suppliers
                  </span>
                  <p className="text-xl font-black text-teal-950">{suppliersList.length}</p>
                </div>
                <div className="h-8 w-px bg-teal-200" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-teal-700 tracking-wider">
                    Total Purchases
                  </span>
                  <p className="text-xl font-black text-teal-950">{formatINR(totalSuppliersPurchases)}</p>
                </div>
                <div className="h-8 w-px bg-teal-200 hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">
                    Total Outstanding Due
                  </span>
                  <p className="text-xs font-bold text-rose-700">
                    {formatINR(totalSuppliersOutstandingDue)}
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter supplier, contact..."
                  value={supplierSearchQuery}
                  onChange={(e) => setSupplierSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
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
