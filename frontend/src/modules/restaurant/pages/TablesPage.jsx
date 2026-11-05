import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  UtensilsCrossed,
  Users,
  Plus,
  Minus,
  QrCode,
  LayoutGrid,
  Download,
  Printer,
  X,
  Check,
  Trash2,
  RefreshCw,
  Sparkles,
  Layers,
  Search,
  ChefHat,
  Clock,
  Receipt,
  Coffee,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  FileText
} from 'lucide-react';
import QRCode from 'qrcode';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { inventoryApi } from '@/modules/inventory/api/inventoryApi';

// Initial default tables matching Image 1
const DEFAULT_TABLES = [
  { id: 'tbl-1', code: '1', name: 'Table 1', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-2', code: '2', name: 'Table 2', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-3', code: '3', name: 'Table 3', seats: 6, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-4', code: '4', name: 'Table 4', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-5', code: '5', name: 'Table 5', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-6', code: '6', name: 'Table 6', seats: 6, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-7', code: '7', name: 'Table 7', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
  { id: 'tbl-8', code: '8', name: 'Table 8', seats: 4, area: 'Main Floor', status: 'AVAILABLE', activeOrder: null },
];

// Rich Café Menu items for immediate live ordering
const DEFAULT_CAFE_MENU = [
  { id: 'm-1', name: 'Espresso Double Shot', category: 'Hot Coffee', price: 120, isVeg: true, desc: 'Rich 100% Arabica extracted with thick crema' },
  { id: 'm-2', name: 'Cappuccino Classic', category: 'Hot Coffee', price: 160, isVeg: true, desc: 'Espresso with textured silky microfoam' },
  { id: 'm-3', name: 'Hazelnut Latte', category: 'Hot Coffee', price: 190, isVeg: true, desc: 'Espresso, steamed milk and roasted hazelnut syrup' },
  { id: 'm-4', name: 'Hot Belgian Chocolate', category: 'Hot Coffee', price: 180, isVeg: true, desc: 'Velvety dark cocoa melted with whole milk' },
  { id: 'm-5', name: 'Classic Cold Brew', category: 'Cold Brews & Frappes', price: 180, isVeg: true, desc: 'Steeped for 18 hours, smooth and chocolatey notes' },
  { id: 'm-6', name: 'Caramel Crunch Frappe', category: 'Cold Brews & Frappes', price: 210, isVeg: true, desc: 'Blended ice coffee topped with whipped cream and caramel' },
  { id: 'm-7', name: 'Iced Spanish Latte', category: 'Cold Brews & Frappes', price: 220, isVeg: true, desc: 'Condensed sweet milk with espresso over iced milk' },
  { id: 'm-8', name: 'Peach Passion Iced Tea', category: 'Beverages', price: 150, isVeg: true, desc: 'Black tea infused with ripe peach extract and mint' },
  { id: 'm-9', name: 'Avocado Sourdough Toast', category: 'Snacks & Bites', price: 280, isVeg: true, desc: 'Hass avocado puree on toasted artisan sourdough' },
  { id: 'm-10', name: 'Paneer Tikka Panini', category: 'Snacks & Bites', price: 240, isVeg: true, desc: 'Grilled cottage cheese, mint mayo, bell peppers' },
  { id: 'm-11', name: 'Three Cheese Grilled Sandwich', category: 'Snacks & Bites', price: 210, isVeg: true, desc: 'Cheddar, mozzarella, and gouda with garlic butter' },
  { id: 'm-12', name: 'Truffle Mushroom Penne', category: 'Main Meals', price: 340, isVeg: true, desc: 'Creamy mushroom sauce with white truffle oil' },
  { id: 'm-13', name: 'Classic Margherita Pizza (8")', category: 'Main Meals', price: 320, isVeg: true, desc: 'San Marzano tomato base, fresh basil and mozzarella' },
  { id: 'm-14', name: 'Blueberry Baked Cheesecake', category: 'Bakery & Desserts', price: 220, isVeg: true, desc: 'Classic Philadelphia cream cheese topped with berry compote' },
  { id: 'm-15', name: 'Warm Choco Lava Cake', category: 'Bakery & Desserts', price: 170, isVeg: true, desc: 'Warm chocolate molten center served with vanilla gelato' },
  { id: 'm-16', name: 'Butter Croissant', category: 'Bakery & Desserts', price: 140, isVeg: true, desc: 'Flaky French golden butter pastry' }
];

// Clean White / Light Theme Configurations
const STATUS_CONFIG = {
  AVAILABLE: {
    label: 'Available',
    cardBorder: 'border-emerald-500/40 hover:border-emerald-600',
    cardBg: 'bg-emerald-50/90 hover:bg-emerald-100/70',
    textColor: 'text-emerald-900',
    seatColor: 'text-emerald-700',
    iconColor: '#059669',
    badgeBg: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
    dotColor: 'bg-emerald-500'
  },
  OCCUPIED: {
    label: 'Occupied',
    cardBorder: 'border-amber-500/50 hover:border-amber-600',
    cardBg: 'bg-amber-50/90 hover:bg-amber-100/80',
    textColor: 'text-amber-950',
    seatColor: 'text-amber-700',
    iconColor: '#d97706',
    badgeBg: 'bg-amber-100 text-amber-800 border border-amber-300',
    dotColor: 'bg-amber-500'
  },
  RESERVED: {
    label: 'Reserved',
    cardBorder: 'border-purple-500/40 hover:border-purple-600',
    cardBg: 'bg-purple-50/90 hover:bg-purple-100/70',
    textColor: 'text-purple-950',
    seatColor: 'text-purple-700',
    iconColor: '#9333ea',
    badgeBg: 'bg-purple-100 text-purple-800 border border-purple-300',
    dotColor: 'bg-purple-500'
  },
  CLEANING: {
    label: 'Cleaning',
    cardBorder: 'border-sky-500/40 hover:border-sky-600',
    cardBg: 'bg-sky-50/90 hover:bg-sky-100/70',
    textColor: 'text-sky-950',
    seatColor: 'text-sky-700',
    iconColor: '#0284c7',
    badgeBg: 'bg-sky-100 text-sky-800 border border-sky-300',
    dotColor: 'bg-sky-500'
  },
  OUT_OF_SERVICE: {
    label: 'Out of service',
    cardBorder: 'border-slate-300 hover:border-slate-400',
    cardBg: 'bg-slate-100 hover:bg-slate-200/80',
    textColor: 'text-slate-800',
    seatColor: 'text-slate-600',
    iconColor: '#64748b',
    badgeBg: 'bg-slate-200 text-slate-700 border border-slate-300',
    dotColor: 'bg-slate-500'
  }
};

const ALL_STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING', 'OUT_OF_SERVICE'];

/**
 * Top-down Table with Chairs SVG Graphic
 */
function TableGraphic({ seats = 4, stroke = '#059669', className = 'w-10 h-10' }) {
  const isSixOrMore = Number(seats) >= 6;
  return (
    <svg viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Top chair(s) */}
      {!isSixOrMore ? (
        <rect x="20" y="4" width="12" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
      ) : (
        <>
          <rect x="14" y="4" width="10" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
          <rect x="28" y="4" width="10" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
        </>
      )}

      {/* Bottom chair(s) */}
      {!isSixOrMore ? (
        <rect x="20" y="43" width="12" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
      ) : (
        <>
          <rect x="14" y="43" width="10" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
          <rect x="28" y="43" width="10" height="5" rx="2.5" stroke={stroke} strokeWidth="2.5" />
        </>
      )}

      {/* Left chair */}
      <rect x="4" y="20" width="5" height="12" rx="2.5" stroke={stroke} strokeWidth="2.5" />

      {/* Right chair */}
      <rect x="43" y="20" width="5" height="12" rx="2.5" stroke={stroke} strokeWidth="2.5" />

      {/* Center Table Surface */}
      <rect x="13" y="13" width="26" height="26" rx="8" stroke={stroke} strokeWidth="2.5" />
    </svg>
  );
}

export default function TablesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // State
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenuTableId, setOpenMenuTableId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  // Order Taking State for Selected Table
  const [orderingTable, setOrderingTable] = useState(null);
  const [menuList, setMenuList] = useState(DEFAULT_CAFE_MENU);
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [selectedMenuCategory, setSelectedMenuCategory] = useState('All');
  const [cartItems, setCartItems] = useState([]);
  const [specialInstruction, setSpecialInstruction] = useState('');
  const [tableGuestCount, setTableGuestCount] = useState(4);
  const [isFiringKot, setIsFiringKot] = useState(false);

  // Active Occupied Table Detail Modal
  const [inspectingTable, setInspectingTable] = useState(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [qrModalTable, setQrModalTable] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Notification Toast
  const [toastMessage, setToastMessage] = useState('');

  // Form states for table creation
  const [newTableNo, setNewTableNo] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newTableArea, setNewTableArea] = useState('Main Floor');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Popover menu container reference to detect outside clicks
  const menuRef = useRef(null);

  // Load tables on mount
  useEffect(() => {
    loadTables();
    loadMenuItems();
  }, [activeBranch?.id]);

  // If navigated specifically to /cafe/tables with action=create
  useEffect(() => {
    if (location.pathname === '/cafe/tables' && location.search.includes('action=create')) {
      setShowCreateModal(true);
    }
  }, [location]);

  // Close popup menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenuTableId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function loadTables() {
    setLoading(true);
    try {
      // 1. Try fetching from backend API
      const res = await restaurantApi.getTables({ branchId: activeBranch?.id });
      if (Array.isArray(res) && res.length > 0) {
        const formatted = res.map((t) => ({
          id: t.id,
          code: t.code,
          name: t.name || `Table ${t.code}`,
          seats: t.capacity || 4,
          area: t.area || 'Main Floor',
          status: t.status || 'AVAILABLE',
          activeSession: t.activeSession || null,
          activeOrder: t.activeOrder || null
        }));
        setTables(formatted);
        localStorage.setItem('heylane_cafe_tables', JSON.stringify(formatted));
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Backend fetch failed, falling back to local storage cache:', err);
    }

    // 2. Fallback to localStorage or default seed
    const cached = localStorage.getItem('heylane_cafe_tables');
    if (cached) {
      try {
        setTables(JSON.parse(cached));
        setLoading(false);
        return;
      } catch (e) {
        console.error(e);
      }
    }

    setTables(DEFAULT_TABLES);
    localStorage.setItem('heylane_cafe_tables', JSON.stringify(DEFAULT_TABLES));
    setLoading(false);
  }

  // Load Menu Items dynamically from Catalogue / Inventory
  async function loadMenuItems() {
    try {
      const items = await inventoryApi.getItems();
      if (Array.isArray(items) && items.length > 0) {
        const custom = items.map((it) => ({
          id: it.id,
          name: it.name,
          category: it.category?.name || it.categoryName || 'Catalogue Menu',
          price: Number(it.mrp || it.price || 150),
          isVeg: it.isVeg !== undefined ? it.isVeg : true,
          desc: it.description || ''
        }));
        // Merge with defaults
        const map = new Map();
        custom.forEach((c) => map.set(c.name.toLowerCase(), c));
        DEFAULT_CAFE_MENU.forEach((d) => {
          if (!map.has(d.name.toLowerCase())) map.set(d.name.toLowerCase(), d);
        });
        setMenuList(Array.from(map.values()));
      }
    } catch (err) {
      console.warn('Could not load inventory items, using default café catalogue:', err);
    }
  }

  // Show Toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  // Save changes to localStorage & backend
  const syncTables = (updatedList) => {
    setTables(updatedList);
    localStorage.setItem('heylane_cafe_tables', JSON.stringify(updatedList));
  };

  // Open popover directly under the clicked table card
  const handleTableClick = (table, event) => {
    event.stopPropagation();
    // If the table is available, directly open the order taking menu as requested by user!
    if (table.status === 'AVAILABLE') {
      openOrderTaking(table);
      return;
    }

    // If table is occupied, open the active order view
    if (table.status === 'OCCUPIED') {
      setInspectingTable(table);
      return;
    }

    // Otherwise show the status popover
    const rect = event.currentTarget.getBoundingClientRect();
    setMenuPosition({
      top: rect.bottom + window.scrollY + 8,
      left: Math.max(12, rect.left + window.scrollX),
      width: Math.max(rect.width, 215)
    });
    setOpenMenuTableId(table.id);
  };

  // Open Order Taking for a Table
  const openOrderTaking = (table) => {
    setOpenMenuTableId(null);
    setOrderingTable(table);
    setTableGuestCount(table.seats || 4);
    setCartItems([]);
    setSpecialInstruction('');
  };

  // Cart Management
  const handleAddToCart = (dish) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...dish, qty: 1 }];
    });
  };

  const handleUpdateCartQty = (dishId, delta) => {
    setCartItems((prev) =>
      prev
        .map((i) => {
          if (i.id === dishId) {
            const next = i.qty + delta;
            return next > 0 ? { ...i, qty: next } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  // Calculations for Order Cart
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartTax = Math.round(cartSubtotal * 0.05); // 5% GST
  const cartGrandTotal = cartSubtotal + cartTax;

  // Send Order to Kitchen & Book Table
  const handleSendToKitchenAndBook = async () => {
    if (!orderingTable || cartItems.length === 0) return;
    setIsFiringKot(true);

    const kotId = `KOT-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderRef = `ORD-${Date.now().toString().slice(-4)}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. Create KDS Ticket for Kitchen Display
    const kdsTicket = {
      id: kotId,
      orderRef,
      table: orderingTable.name,
      channel: orderingTable.area || 'Dine-In',
      server: 'Owner / Server',
      timeElapsed: 0,
      timestamp: new Date().toISOString(),
      status: 'COOKING',
      notes: specialInstruction || null,
      lines: cartItems.map((c, idx) => ({
        id: `line-${idx}-${Date.now()}`,
        name: c.name,
        qty: c.qty,
        note: specialInstruction || null,
        done: false
      }))
    };

    // 2. Create Live Orders Kanban entry
    const kanbanOrder = {
      id: orderRef,
      kotId,
      source: 'table',
      table: orderingTable.name,
      guest: `${tableGuestCount} Guests (Dine-in)`,
      items: cartItems.map((c) => ({ name: c.name, qty: c.qty })),
      total: cartGrandTotal,
      elapsed: 1,
      status: 'PREPARING'
    };

    // Persist to Kitchen Display (KDS) and Kanban in localStorage
    const currentKds = JSON.parse(localStorage.getItem('heylane_kds_tickets') || '[]');
    localStorage.setItem('heylane_kds_tickets', JSON.stringify([kdsTicket, ...currentKds]));

    const currentLiveOrders = JSON.parse(localStorage.getItem('heylane_live_orders') || '[]');
    localStorage.setItem('heylane_live_orders', JSON.stringify([kanbanOrder, ...currentLiveOrders]));

    // Real-time notify open KDS pages/tabs
    try {
      window.dispatchEvent(new CustomEvent('heylane_kds_updated', { detail: kdsTicket }));
      window.dispatchEvent(new Event('storage'));
    } catch {}

    // 3. Mark the Table as OCCUPIED (Booked) and store order details
    const orderPayload = {
      kotId,
      orderRef,
      time: nowTime,
      guestCount: tableGuestCount,
      items: cartItems,
      subtotal: cartSubtotal,
      tax: cartTax,
      total: cartGrandTotal,
      notes: specialInstruction
    };

    const updatedTables = tables.map((t) =>
      t.id === orderingTable.id
        ? {
            ...t,
            status: 'OCCUPIED',
            activeOrder: orderPayload
          }
        : t
    );

    syncTables(updatedTables);

    // 4. Also call backend API to update status & register order if available
    try {
      await restaurantApi.updateTableStatus(orderingTable.id, 'OCCUPIED');
    } catch (err) {
      console.warn('API updateTableStatus failed, stored locally:', err);
    }

    setIsFiringKot(false);
    setOrderingTable(null);
    setCartItems([]);
    setSpecialInstruction('');

    showToast(`✅ Order ${kotId} sent to Kitchen Display! ${orderingTable.name} is now Booked & Occupied.`);
  };

  // Settle Bill and Free Table back to Available
  const handleSettleAndFreeTable = async (tableId) => {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    const updatedTables = tables.map((t) =>
      t.id === tableId
        ? {
            ...t,
            status: 'AVAILABLE',
            activeOrder: null
          }
        : t
    );

    syncTables(updatedTables);

    try {
      await restaurantApi.updateTableStatus(tableId, 'AVAILABLE');
    } catch (err) {
      console.warn('API update failed:', err);
    }

    setInspectingTable(null);
    setOpenMenuTableId(null);
    showToast(`Bill settled. ${table.name} is now Available.`);
  };

  // Change table status dynamically from popover
  const handleStatusChange = async (tableId, newStatus) => {
    setOpenMenuTableId(null);
    const updated = tables.map((t) => (t.id === tableId ? { ...t, status: newStatus } : t));
    syncTables(updated);

    try {
      await restaurantApi.updateTableStatus(tableId, newStatus);
    } catch (err) {
      console.warn('Status update API call failed, saved locally:', err);
    }
  };

  // Open QR Code dialog and generate code
  const handleOpenQrModal = async (table) => {
    setOpenMenuTableId(null);
    setQrModalTable(table);

    const baseUrl = window.location.origin;
    const orderUrl = `${baseUrl}/dine-in/order?table=${encodeURIComponent(table.code || table.name)}&branch=${activeBranch?.id || 'main'}`;

    try {
      const url = await QRCode.toDataURL(orderUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('Failed to generate QR code', err);
    }
  };

  // Download QR Code PNG
  const handleDownloadQr = () => {
    if (!qrDataUrl || !qrModalTable) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${qrModalTable.name.replace(/\s+/g, '_')}_QR.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Print Physical Table Stand
  const handlePrintStand = () => {
    window.print();
  };

  // Create new table
  const handleCreateTable = async (e) => {
    e.preventDefault();
    if (!newTableNo.trim()) return;
    setIsSubmitting(true);

    const cleanNo = newTableNo.trim();
    const cleanName = cleanNo.toLowerCase().startsWith('table') ? cleanNo : `Table ${cleanNo}`;
    const code = cleanNo.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || `${tables.length + 1}`;

    const newTable = {
      id: `tbl-${Date.now()}`,
      code,
      name: cleanName,
      seats: Number(newTableSeats) || 4,
      area: newTableArea || 'Main Floor',
      status: 'AVAILABLE',
      activeOrder: null
    };

    const updated = [...tables, newTable];
    syncTables(updated);

    try {
      const res = await restaurantApi.createTable({
        code: newTable.code,
        name: newTable.name,
        capacity: newTable.seats,
        area: newTable.area,
        branchId: activeBranch?.id
      });
      if (res?.id) {
        newTable.id = res.id;
        syncTables([...tables, newTable]);
      }
    } catch (err) {
      console.warn('Backend create table failed, saved locally:', err);
    }

    setIsSubmitting(false);
    setShowCreateModal(false);
    setNewTableNo('');
    setNewTableSeats(4);

    handleOpenQrModal(newTable);
  };

  // Delete table
  const handleDeleteTable = async (tableId) => {
    if (!window.confirm('Are you sure you want to delete this table?')) return;
    setOpenMenuTableId(null);
    const updated = tables.filter((t) => t.id !== tableId);
    syncTables(updated);

    try {
      await restaurantApi.deleteTable(tableId);
    } catch (err) {
      console.warn('Delete table failed on API, updated locally:', err);
    }
  };

  // Categories list for menu filter
  const menuCategories = ['All', ...new Set(menuList.map((m) => m.category))];

  // Filtered menu dishes
  const filteredDishes = menuList.filter((m) => {
    const matchCat = selectedMenuCategory === 'All' || m.category === selectedMenuCategory;
    const matchQuery =
      m.name.toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
      m.category.toLowerCase().includes(menuSearchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  // Filtered tables
  const displayedTables = tables.filter((t) => {
    if (filterStatus === 'ALL') return true;
    return t.status === filterStatus;
  });

  const activePopoverTable = tables.find((t) => t.id === openMenuTableId);

  return (
    <div className="min-h-screen bg-white text-slate-900 p-4 sm:p-6 lg:p-8 font-sans select-none">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Panel</span>
            <span>/</span>
            <span>4. Table Management</span>
            <span>/</span>
            <span className="text-slate-700">Table & Orders</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Table & Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live floor status & table ordering — tap any table to view menu, take orders, and fire tickets to kitchen.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setNewTableNo(`Table ${tables.length + 1}`);
              setNewTableSeats(4);
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all transform active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Table</span>
          </button>

          <button
            onClick={() => navigate('/restaurant/kds')}
            className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-sm font-semibold rounded-xl shadow-xs transition-colors"
          >
            <ChefHat className="w-4 h-4 text-amber-600" />
            <span>Kitchen Display (KDS)</span>
          </button>
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── MAIN FLOOR BOARD ── */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-3xl p-6 sm:p-8 min-h-[500px] shadow-xs">
        {/* Status filter quick bar */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-none text-xs">
          <button
            onClick={() => setFilterStatus('ALL')}
            className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all ${
              filterStatus === 'ALL'
                ? 'bg-white border border-slate-300 text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            All Tables ({tables.length})
          </button>
          {ALL_STATUSES.map((st) => {
            const cfg = STATUS_CONFIG[st];
            const count = tables.filter((t) => t.status === st).length;
            if (count === 0 && filterStatus !== st) return null;
            return (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold transition-all ${
                  filterStatus === st
                    ? 'bg-white border border-slate-300 text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dotColor}`} />
                <span>{cfg.label}</span>
                <span className="opacity-70 text-[11px]">({count})</span>
              </button>
            );
          })}
        </div>

        {/* TABLES GRID */}
        {displayedTables.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-4 shadow-xs">
              <UtensilsCrossed className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No tables found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              {filterStatus !== 'ALL'
                ? `No tables currently in "${STATUS_CONFIG[filterStatus]?.label}" status.`
                : 'Click "Create Table" above to add your first dining table with a unique QR code.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-5 sm:gap-6 items-start">
            {displayedTables.map((table) => {
              const cfg = STATUS_CONFIG[table.status] || STATUS_CONFIG.AVAILABLE;
              const isSelected = openMenuTableId === table.id;
              const isOccupied = table.status === 'OCCUPIED';

              return (
                <div
                  key={table.id}
                  onClick={(e) => handleTableClick(table, e)}
                  className={`w-28 sm:w-32 h-28 sm:h-32 rounded-[28px] border-2 flex flex-col items-center justify-center p-3 relative cursor-pointer transition-all duration-200 transform hover:scale-[1.04] active:scale-98 shadow-sm group ${
                    cfg.cardBorder
                  } ${cfg.cardBg} ${isSelected ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-slate-50' : ''}`}
                  title={
                    table.status === 'AVAILABLE'
                      ? 'Click to take order & book this table'
                      : 'Click to view running order & table control'
                  }
                >
                  {/* Table Graphic Icon */}
                  <TableGraphic seats={table.seats} stroke={cfg.iconColor} className="w-8 h-8 sm:w-9 sm:h-9" />

                  {/* Table Name */}
                  <span className={`font-extrabold text-sm sm:text-base mt-2 tracking-tight ${cfg.textColor}`}>
                    {table.name}
                  </span>

                  {/* Seat Count / Active Order summary */}
                  {isOccupied && table.activeOrder ? (
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-800 mt-0.5">
                      <span>₹{table.activeOrder.total}</span>
                    </div>
                  ) : (
                    <div className={`flex items-center gap-1.5 text-xs font-bold mt-0.5 ${cfg.seatColor}`}>
                      <Users className="w-3.5 h-3.5" />
                      <span>{table.seats}</span>
                    </div>
                  )}

                  {/* Hover action prompt for Available tables */}
                  {table.status === 'AVAILABLE' && (
                    <div className="absolute inset-x-2 bottom-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-emerald-600 text-white text-[9px] font-bold py-0.5 rounded-full text-center shadow-xs">
                      Take Order
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── TABLE CONTROL POPOVER MENU (IMAGE 2 DESIGN) ── */}
      {openMenuTableId && activePopoverTable && (
        <div
          ref={menuRef}
          style={{
            position: 'absolute',
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            width: `${menuPosition.width}px`
          }}
          className="bg-white border border-slate-200 rounded-2xl shadow-xl py-2 px-1 z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-800 ring-1 ring-black/5 select-none"
        >
          {/* Header Summary (Image 2: "Available · 4 guests") */}
          <div className="px-3 py-1.5 text-xs font-bold text-slate-500 border-b border-slate-100 mb-1">
            {STATUS_CONFIG[activePopoverTable.status]?.label} · {activePopoverTable.seats} guests
          </div>

          {/* Status Options List (Image 2: Available, Occupied, Reserved, Cleaning, Out of service) */}
          <div className="space-y-0.5">
            {ALL_STATUSES.map((st) => {
              const cfg = STATUS_CONFIG[st];
              const isCurrent = activePopoverTable.status === st;

              return (
                <button
                  key={st}
                  onClick={() => handleStatusChange(activePopoverTable.id, st)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between text-xs sm:text-sm font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-900 font-bold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${cfg.dotColor}`} />
                    <span>{cfg.label}</span>
                  </div>
                  {isCurrent && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />}
                </button>
              );
            })}
          </div>

          {/* Divider line */}
          <div className="border-t border-slate-100 my-1.5" />

          {/* Take Order / New order (Image 2) */}
          <button
            onClick={() => openOrderTaking(activePopoverTable)}
            className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 transition-colors"
          >
            <ChefHat className="w-4 h-4 text-emerald-600" />
            <span>Take Order & Menu</span>
          </button>

          {/* View QR code (Image 2) */}
          <button
            onClick={() => handleOpenQrModal(activePopoverTable)}
            className="w-full text-left px-3 py-1.5 rounded-lg flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors"
          >
            <QrCode className="w-4 h-4 text-slate-500" />
            <span>View QR code</span>
          </button>

          {/* Delete table */}
          <button
            onClick={() => handleDeleteTable(activePopoverTable.id)}
            className="w-full text-left px-3 py-1.5 rounded-lg flex items-center gap-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors mt-0.5"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            <span>Delete table</span>
          </button>
        </div>
      )}

      {/* ── FULL MENU SELECTION & ORDER TAKING DRAWER / MODAL ── */}
      {orderingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl h-[92vh] max-h-[850px] shadow-2xl flex flex-col overflow-hidden text-slate-900">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold">
                  <TableGraphic seats={orderingTable.seats} stroke="#059669" className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900">{orderingTable.name}</h2>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase border border-emerald-200">
                      Available for Dine-in
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {orderingTable.area || 'Main Dining Hall'} • Select customer items to book table and fire to kitchen
                  </p>
                </div>
              </div>

              {/* Guest counter & Close */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
                  <span className="text-xs font-bold text-slate-600">Guests:</span>
                  <button
                    onClick={() => setTableGuestCount(Math.max(1, tableGuestCount - 1))}
                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 font-bold"
                  >
                    -
                  </button>
                  <span className="text-sm font-extrabold text-slate-900 w-4 text-center">{tableGuestCount}</span>
                  <button
                    onClick={() => setTableGuestCount(tableGuestCount + 1)}
                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 font-bold"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => setOrderingTable(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Left = Menu Selection, Right = Current Table Cart */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              {/* ── LEFT: MENU BROWSER (65%) ── */}
              <div className="flex-1 flex flex-col border-r border-slate-200 p-4 sm:p-5 overflow-hidden bg-white">
                {/* Search & Categories Bar */}
                <div className="space-y-3 shrink-0 mb-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Search dishes or drinks (e.g. Latte, Croissant, Pasta)..."
                      value={menuSearchQuery}
                      onChange={(e) => setMenuSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
                    />
                  </div>

                  {/* Category Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                    {menuCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedMenuCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                          selectedMenuCategory === cat
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dishes Cards Grid */}
                <div className="flex-1 overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredDishes.map((dish) => {
                      const inCart = cartItems.find((i) => i.id === dish.id);
                      return (
                        <div
                          key={dish.id}
                          className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                            inCart
                              ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                {dish.category}
                              </span>
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" title="Pure Veg" />
                            </div>
                            <h4 className="font-extrabold text-sm text-slate-900 line-clamp-1">{dish.name}</h4>
                            {dish.desc && (
                              <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{dish.desc}</p>
                            )}
                          </div>

                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                            <span className="font-extrabold text-sm text-slate-900">₹{dish.price}</span>

                            {inCart ? (
                              <div className="flex items-center gap-2 bg-emerald-600 text-white px-2 py-1 rounded-xl shadow-xs">
                                <button
                                  onClick={() => handleUpdateCartQty(dish.id, -1)}
                                  className="w-5 h-5 flex items-center justify-center font-bold hover:bg-emerald-700 rounded"
                                >
                                  -
                                </button>
                                <span className="font-extrabold text-xs">{inCart.qty}</span>
                                <button
                                  onClick={() => handleUpdateCartQty(dish.id, 1)}
                                  className="w-5 h-5 flex items-center justify-center font-bold hover:bg-emerald-700 rounded"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleAddToCart(dish)}
                                className="px-3 py-1 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shadow-xs"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ── RIGHT: TABLE ORDER CART & KOT DISPATCH (35%) ── */}
              <div className="w-full md:w-80 lg:w-96 bg-slate-50 p-4 sm:p-5 flex flex-col justify-between shrink-0">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                    <div className="flex items-center gap-2">
                      <ChefHat className="w-4 h-4 text-emerald-700" />
                      <span className="text-sm font-extrabold text-slate-900">Current Table Order</span>
                    </div>
                    <span className="text-xs font-bold text-slate-500">{cartItems.length} items</span>
                  </div>

                  {/* Cart Item List */}
                  {cartItems.length === 0 ? (
                    <div className="py-16 text-center text-slate-400">
                      <Coffee className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-bold text-slate-600">No items added yet</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Click + Add on any dish to build this table's order</p>
                    </div>
                  ) : (
                    <div className="max-h-[280px] overflow-y-auto space-y-2 pr-1">
                      {cartItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-2xs"
                        >
                          <div className="flex-1 min-w-0 pr-2">
                            <p className="text-xs font-extrabold text-slate-900 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-500 font-semibold">
                              ₹{item.price} × {item.qty} = <span className="text-slate-800 font-bold">₹{item.price * item.qty}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleUpdateCartQty(item.id, -1)}
                              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700"
                            >
                              -
                            </button>
                            <span className="text-xs font-black text-slate-900 w-4 text-center">{item.qty}</span>
                            <button
                              onClick={() => handleUpdateCartQty(item.id, 1)}
                              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Special preparation note for Chef */}
                  <div className="mt-4">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Kitchen Note / Special Instructions
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Less sugar, extra hot, serve coffee first..."
                      value={specialInstruction}
                      onChange={(e) => setSpecialInstruction(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                {/* Cart Billing & Fire KOT Button */}
                <div className="pt-4 border-t border-slate-200 mt-4 space-y-3">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Subtotal</span>
                      <span className="font-bold text-slate-800">₹{cartSubtotal}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Taxes (5% GST)</span>
                      <span className="font-bold text-slate-800">₹{cartTax}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                      <span>Grand Total</span>
                      <span className="text-emerald-700 font-mono text-base">₹{cartGrandTotal}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleSendToKitchenAndBook}
                    disabled={cartItems.length === 0 || isFiringKot}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 text-white text-sm font-extrabold rounded-2xl shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all"
                  >
                    <ChefHat className="w-5 h-5" />
                    <span>{isFiringKot ? 'Sending to Kitchen...' : 'Send to Kitchen & Book Table'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── INSPECT OCCUPIED TABLE MODAL (RUNNING BILL & SETTLE) ── */}
      {inspectingTable && inspectingTable.activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl relative text-slate-900">
            <button
              onClick={() => setInspectingTable(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{inspectingTable.name}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase border border-amber-200">
                    Occupied
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {inspectingTable.activeOrder.kotId} • Seated at {inspectingTable.activeOrder.time}
                </p>
              </div>
            </div>

            {/* Active Items */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 max-h-48 overflow-y-auto mb-4 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Dispatched Items in Kitchen
              </span>
              {inspectingTable.activeOrder.items.map((it, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-800">
                    {it.qty} × {it.name}
                  </span>
                  <span className="font-mono text-slate-900">₹{it.price * it.qty}</span>
                </div>
              ))}
            </div>

            {/* Bill Summary */}
            <div className="border-t border-slate-200 pt-3 space-y-1 text-xs mb-5">
              <div className="flex items-center justify-between text-slate-500">
                <span>Subtotal:</span>
                <span className="font-bold text-slate-800">₹{inspectingTable.activeOrder.subtotal}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>GST (5%):</span>
                <span className="font-bold text-slate-800">₹{inspectingTable.activeOrder.tax}</span>
              </div>
              <div className="flex items-center justify-between text-base font-black text-slate-900 pt-1 border-t border-slate-100">
                <span>Total Amount Due:</span>
                <span className="font-mono text-emerald-700">₹{inspectingTable.activeOrder.total}</span>
              </div>
            </div>

            {/* Actions: Add More / Settle Bill */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setInspectingTable(null);
                  openOrderTaking(inspectingTable);
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors"
              >
                + Add Items (KOT)
              </button>

              <button
                onClick={() => handleSettleAndFreeTable(inspectingTable.id)}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                ✓ Settle Bill & Free
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE NEW TABLE MODAL (WHITE THEME) ── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl relative text-slate-900">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <Plus className="w-5 h-5 text-emerald-600 stroke-[2.5]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Create New Table</h2>
                <p className="text-xs text-slate-500">Add a table and instantly generate its physical QR code</p>
              </div>
            </div>

            <form onSubmit={handleCreateTable} className="space-y-4">
              {/* Table No / Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Table Number / Name <span className="text-emerald-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9 or Table 9"
                  value={newTableNo}
                  onChange={(e) => setNewTableNo(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
                />
              </div>

              {/* Number of Seats */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Number of Seats <span className="text-emerald-600">*</span>
                </label>
                <div className="flex items-center gap-2 mb-2">
                  {[2, 4, 6, 8, 10].map((num) => (
                    <button
                      type="button"
                      key={num}
                      onClick={() => setNewTableSeats(num)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        newTableSeats === num
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={newTableSeats}
                  onChange={(e) => setNewTableSeats(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                />
              </div>

              {/* Area / Section */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Dining Area / Section</label>
                <select
                  value={newTableArea}
                  onChange={(e) => setNewTableArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors font-medium"
                >
                  <option value="Main Floor">Main Floor</option>
                  <option value="Ground Floor AC">Ground Floor AC</option>
                  <option value="Rooftop Terrace">Rooftop Terrace</option>
                  <option value="Balcony">Balcony</option>
                  <option value="Outdoor Patio">Outdoor Patio</option>
                </select>
              </div>

              {/* Live Preview Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between mt-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Card Preview
                  </span>
                  <span className="text-xs text-slate-400">Will appear in live floor status</span>
                </div>

                <div className="w-20 h-20 rounded-2xl border-2 border-emerald-500/50 bg-emerald-50 flex flex-col items-center justify-center p-2 text-emerald-900 shadow-sm">
                  <TableGraphic seats={newTableSeats} stroke="#059669" className="w-6 h-6" />
                  <span className="font-extrabold text-xs mt-1 truncate max-w-[70px]">
                    {newTableNo.trim() || 'Table ?'}
                  </span>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                    <Users className="w-3 h-3" />
                    <span>{newTableSeats}</span>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create & View QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIEW QR CODE & PHYSICAL STAND MODAL (WHITE THEME) ── */}
      {qrModalTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl relative text-center text-slate-900">
            <button
              onClick={() => setQrModalTable(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Stand Header */}
            <div className="mb-4">
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider inline-block mb-1.5">
                Physical Table QR Stand
              </span>
              <h2 className="text-2xl font-black text-slate-900">{qrModalTable.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {qrModalTable.seats} Seater · {qrModalTable.area || 'Main Dining Hall'}
              </p>
            </div>

            {/* Printable Table Stand Card Preview */}
            <div
              id="printable-table-qr"
              className="bg-white text-slate-900 rounded-2xl p-5 border-2 border-slate-200 shadow-sm mx-auto max-w-[280px] flex flex-col items-center"
            >
              <div className="text-center mb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  {activeBranch?.name || 'HeyLane Café'}
                </span>
                <span className="text-xl font-black text-slate-900 tracking-tight block">
                  {qrModalTable.name}
                </span>
              </div>

              {/* QR Image */}
              {qrDataUrl ? (
                <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-inner">
                  <img
                    src={qrDataUrl}
                    alt={`QR Code for ${qrModalTable.name}`}
                    className="w-44 h-44 object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="w-44 h-44 flex items-center justify-center bg-slate-100 rounded-xl">
                  <RefreshCw className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              )}

              <div className="mt-3 text-center">
                <p className="text-xs font-extrabold text-slate-900 tracking-tight">Scan to View Menu & Order</p>
                <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Pay at table • Fast & Contactless</p>
              </div>
            </div>

            {/* Action buttons: Download & Print Stand */}
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={handleDownloadQr}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>

              <button
                onClick={handlePrintStand}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-sm transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Print Stand Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print-specific Stylesheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-table-qr, #printable-table-qr * {
            visibility: visible;
          }
          #printable-table-qr {
            position: fixed;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%) scale(1.4);
            box-shadow: none;
            border: 2px solid #000;
          }
        }
      `}</style>
    </div>
  );
}
