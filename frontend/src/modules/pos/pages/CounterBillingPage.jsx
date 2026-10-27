import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Search,
  Barcode,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  PauseCircle,
  PlayCircle,
  Printer,
  CreditCard,
  QrCode,
  Banknote,
  Split,
  User,
  Phone,
  Sparkles,
  CheckCircle2,
  X,
  AlertCircle,
  Coffee,
  Wine,
  Utensils,
  Wheat,
  Cookie,
  Cake,
  Pill,
  RotateCcw,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Stethoscope,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { posApi } from '@/modules/pos/api/posApi';

const DEFAULT_CATALOG_ITEMS = [
  { id: '101', name: 'Masala Chai', category: 'Hot Beverages', price: 30, gst: 5, stock: 48, veg: true },
  { id: '102', name: 'South Filter Coffee', category: 'Hot Beverages', price: 40, gst: 5, stock: 35, veg: true },
  { id: '103', name: 'Cold Coffee Frappe', category: 'Cold Drinks', price: 120, gst: 5, stock: 24, veg: true },
  { id: '104', name: 'Fresh Lime Soda', category: 'Cold Drinks', price: 80, gst: 5, stock: 40, veg: true },
  { id: '105', name: 'Paneer Butter Masala', category: 'Main Course', price: 260, gst: 5, stock: 18, veg: true },
  { id: '106', name: 'Dal Makhani Dum Pukht', category: 'Main Course', price: 220, gst: 5, stock: 25, veg: true },
  { id: '107', name: 'Butter Tandoori Naan', category: 'Breads & Rice', price: 50, gst: 5, stock: 65, veg: true },
  { id: '108', name: 'Steamed Basmati Rice', category: 'Breads & Rice', price: 120, gst: 5, stock: 45, veg: true },
  { id: '109', name: 'Crispy Veg Spring Rolls', category: 'Snacks & Bites', price: 150, gst: 5, stock: 30, veg: true },
  { id: '110', name: 'Paneer Tikka Roll', category: 'Snacks & Bites', price: 160, gst: 5, stock: 20, veg: true },
  { id: '111', name: 'Chocolate Fudge Brownie', category: 'Desserts', price: 140, gst: 18, stock: 25, veg: true },
  { id: '112', name: 'Warm Gulab Jamun (2 pcs)', category: 'Desserts', price: 80, gst: 5, stock: 30, veg: true },
  { id: '113', name: 'Paracetamol 650mg Strips', category: 'OTC Healthcare', price: 35, gst: 12, stock: 100, veg: true },
  { id: '114', name: 'Vitamin C Chewable Tabs', category: 'OTC Healthcare', price: 95, gst: 12, stock: 60, veg: true },
  { id: '115', name: 'Executive Lunch Thali', category: 'Main Course', price: 299, gst: 5, stock: 15, veg: true }
];

const CATEGORIES = [
  { name: 'All Items', icon: Utensils, shortcut: 'F3' },
  { name: 'Hot Beverages', icon: Coffee, shortcut: '1' },
  { name: 'Cold Drinks', icon: Wine, shortcut: '2' },
  { name: 'Main Course', icon: Utensils, shortcut: '3' },
  { name: 'Breads & Rice', icon: Wheat, shortcut: '4' },
  { name: 'Snacks & Bites', icon: Cookie, shortcut: '5' },
  { name: 'Desserts', icon: Cake, shortcut: '6' },
  { name: 'OTC Healthcare', icon: Pill, shortcut: '7' }
];

export default function CounterBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch, isOnline, modules } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [catalogItems, setCatalogItems] = useState(DEFAULT_CATALOG_ITEMS);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const searchInputRef = useRef(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await posApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item) => ({
            id: String(item.id || item.code || Math.random()),
            name: item.name,
            category: item.category?.name || item.kind || 'Main Course',
            price: Number(item.mrp || item.price || 50),
            gst: 5,
            stock: item.stockBalances?.reduce((sum, b) => sum + Number(b.quantity || 0), 0) || 50,
            veg: item.isVeg !== undefined ? item.isVeg : true,
            image: item.image || null
          }));
          setCatalogItems(mapped);
        } else {
          setCatalogItems(DEFAULT_CATALOG_ITEMS);
        }
      } catch (e) {
        console.warn('Could not load catalog for counter billing, using defaults:', e);
        setCatalogItems(DEFAULT_CATALOG_ITEMS);
      }
    }
    loadCatalog();
  }, []);

  // Cart starts clean and empty
  const [cart, setCart] = useState([]);
  const [heldBills, setHeldBills] = useState([]);

  // Customer Loyalty
  const [customerPhone, setCustomerPhone] = useState('9876543210');
  const [customerInfo, setCustomerInfo] = useState({ name: 'Rajesh Kumar', points: 240, tier: 'Gold' });
  const [pointsRedeemed, setPointsRedeemed] = useState(0);

  // Payment Tender & Operation State Machine
  const [tenderMethod, setTenderMethod] = useState('UPI'); // CASH, UPI, CARD, SPLIT
  const [cashReceived, setCashReceived] = useState(200);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [lastInvoice, setLastInvoice] = useState(null);

  // States: 'IDLE' | 'SUBMITTING' | 'PENDING_CONFIRMATION' | 'SUCCESS' | 'FAILURE' | 'RECONCILING'
  const [submissionState, setSubmissionState] = useState('IDLE');
  const [operationId, setOperationId] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const snapshotRef = useRef(null);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F7') {
        e.preventDefault();
        handleHoldBill();
      } else if (e.key === 'F12') {
        e.preventDefault();
        if (cart.length > 0 && submissionState !== 'SUBMITTING' && submissionState !== 'RECONCILING') {
          handleSettleBill();
        }
      } else if (e.key === 'Escape') {
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, cashReceived, tenderMethod, submissionState, operationId]);

  // Cart operations (immediate optimistic local changes)
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const newQty = i.qty + delta;
            return newQty > 0 ? { ...i, qty: newQty } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setPointsRedeemed(0);
    setOperationId(null);
    setSubmissionState('IDLE');
    setErrorMessage(null);
  };

  const handleHoldBill = () => {
    if (cart.length === 0) return;
    const newHold = {
      id: `HOLD-0${heldBills.length + 1}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: cart.length,
      total: calculateTotals().grandTotal,
      cart: [...cart],
      customer: customerInfo?.name || 'Walk-in Guest'
    };
    setHeldBills([...heldBills, newHold]);
    clearCart();
  };

  const restoreHeldBill = (held) => {
    if (held.cart) {
      setCart(held.cart);
    }
    setHeldBills(heldBills.filter((h) => h.id !== held.id));
  };

  // Calculations
  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = pointsRedeemed * 1; // 1 point = ₹1
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxable * 0.05; // 5% GST (2.5% CGST + 2.5% SGST)
    const grandTotal = Math.round(taxable + tax);
    return { subtotal, discount, tax, grandTotal };
  };

  const { subtotal, discount, tax, grandTotal } = calculateTotals();
  const changeDue = Math.max(0, cashReceived - grandTotal);

  // Authoritative settlement with durable operation ID and reconciliation
  const handleSettleBill = async (forcedOpId = null) => {
    if (submissionState === 'SUBMITTING' || submissionState === 'RECONCILING' || cart.length === 0) return;

    // Durable operation ID: reuse existing or generate once for this billing action
    const activeOpId = forcedOpId || operationId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `pos-${Date.now()}`);
    if (!operationId) setOperationId(activeOpId);

    // Snapshot state for rollback if server rejects
    snapshotRef.current = {
      cart: JSON.parse(JSON.stringify(cart)),
      pointsRedeemed,
      customerInfo: { ...customerInfo }
    };

    setSubmissionState('SUBMITTING');
    setErrorMessage(null);

    const invoiceNum = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const res = await posApi.createInvoice({
        type: 'TAX_INVOICE',
        customerName: customerInfo?.name || 'Walk-in Counter Guest',
        customerPhone,
        pointsRedeemed,
        grandTotal,
        paymentMethod: tenderMethod,
        lines: cart.map(c => ({
          itemId: c.id,
          quantity: c.qty,
          unitPrice: c.price,
          totalPrice: c.price * c.qty
        }))
      }, activeOpId);

      const doc = res?.data || res;
      const billData = {
        docNo: doc.docNo || invoiceNum,
        documentId: doc.id || doc.documentId,
        time: new Date().toLocaleTimeString(),
        items: [...cart],
        grandTotal: doc.grandTotal ? Number(doc.grandTotal) : grandTotal,
        method: tenderMethod,
        customer: customerInfo?.name || 'Walk-in Guest'
      };

      // Authoritative confirmation: only show success once server confirms
      setLastInvoice(billData);
      setSubmissionState('SUCCESS');
      setShowPaymentSuccess(true);
      setCart([]);
      setPointsRedeemed(0);
      setOperationId(null); // Clear operation ID only on authoritative success
    } catch (err) {
      console.warn('Counter billing error:', err);
      const isNetworkTimeout = !err.response || err.code === 'ECONNABORTED' || err.message?.includes('timeout') || err.message?.includes('Network Error');

      if (isNetworkTimeout) {
        setSubmissionState('PENDING_CONFIRMATION');
        await reconcilePendingBill(activeOpId);
      } else {
        // Rollback / Server rejection
        setSubmissionState('FAILURE');
        const reason = err.response?.data?.message || err.message || 'Payment settlement rejected by server';
        setErrorMessage(reason);
      }
    }
  };

  const reconcilePendingBill = async (opId) => {
    setSubmissionState('RECONCILING');
    try {
      const res = await posApi.reconcileInvoice(opId);
      const status = res?.status || (res?.data && res.data.status);
      const doc = res?.document || (res?.data && res.data.document) || (res?.response || res?.data?.response);

      if (status === 'CONFIRMED' && doc) {
        setLastInvoice({
          docNo: doc.docNo || `INV-${opId.slice(0, 8)}`,
          documentId: doc.id || doc.documentId,
          time: new Date().toLocaleTimeString(),
          items: snapshotRef.current?.cart || cart,
          grandTotal: doc.grandTotal ? Number(doc.grandTotal) : grandTotal,
          method: tenderMethod,
          customer: customerInfo?.name || 'Walk-in Guest'
        });
        setSubmissionState('SUCCESS');
        setShowPaymentSuccess(true);
        setCart([]);
        setPointsRedeemed(0);
        setOperationId(null);
      } else if (status === 'IN_PROGRESS') {
        setSubmissionState('PENDING_CONFIRMATION');
        setErrorMessage('Transaction is currently being processed on the server. Please wait or re-check.');
      } else {
        setSubmissionState('FAILURE');
        setErrorMessage('Server connection timed out and order was not created yet. Safe to retry.');
      }
    } catch (reconcileErr) {
      setSubmissionState('FAILURE');
      setErrorMessage('Could not reconcile status with server. You can safely retry with the same operation ID.');
    }
  };

  const rollbackOptimisticCart = () => {
    if (snapshotRef.current) {
      setCart(snapshotRef.current.cart);
      setPointsRedeemed(snapshotRef.current.pointsRedeemed);
    }
    setSubmissionState('IDLE');
    setErrorMessage(null);
  };

  // Filter Catalog
  const filteredItems = catalogItems.filter((item) => {
    const matchCategory = selectedCategory === 'All Items' || item.category === selectedCategory;
    const matchQuery =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.id && item.id.includes(searchQuery));
    return matchCategory && matchQuery;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Top Quick Status Bar with POS Mode Switcher Tabs */}
      <div className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-teal-700 font-bold tracking-wide">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-xs" />
            Live Register #01
          </span>
          <span className="text-slate-300 hidden sm:inline">•</span>
          <span className="text-slate-500 font-mono text-[11px] hidden sm:inline">GSTIN: {activeBranch?.gstin || '21AAACK1429B1Z8'}</span>
        </div>

        {/* Center: Mode Switcher Tabs matching Application Header */}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
          <NavLink
            to="/pos/counter"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Counter POS</span>
          </NavLink>
          <NavLink
            to="/pos/terminal"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Fast Retail</span>
          </NavLink>
          <NavLink
            to="/pos/pharmacy"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <Pill className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Pharmacy (Rx)</span>
          </NavLink>
          {modules?.clinic && (
            <NavLink
              to="/pos/clinic"
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`
              }
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Clinic OPD</span>
            </NavLink>
          )}
        </div>

        {/* Right side stats & toggle */}
        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-2 text-slate-500 text-[11px]">
            <span>Orders Today: <strong className="text-slate-900 font-bold">142</strong></span>
            <span>•</span>
            <span>Shift Sales: <strong className="text-teal-700 font-mono font-bold">₹48,920</strong></span>
          </div>

          {heldBills.length > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-lg text-xs font-semibold">
              <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Held ({heldBills.length})</span>
              <KeyHint combo="F7" />
            </div>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Split Layout: 62% Catalog / 38% Bill Register */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION (62%): CATALOG & SEARCH ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-200 p-4 overflow-hidden bg-slate-50/70">
          {/* Search & Barcode Scan Input Bar */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="relative flex-1">
              <Barcode className="w-5 h-5 text-teal-600 absolute left-3.5 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item or scan barcode (F2)..."
                className="w-full h-10 pl-11 pr-20 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 font-medium shadow-xs"
              />
              <div className="absolute right-2.5 top-2 flex items-center gap-1">
                <KeyHint combo="F2" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center bg-slate-100 rounded-xl border border-slate-200 p-0.5 text-xs font-semibold">
              <button className="px-3 py-1.5 rounded-lg bg-white text-teal-700 font-bold flex items-center gap-1.5 shadow-2xs border border-slate-200/60">
                <Barcode className="w-3.5 h-3.5" />
                <span>Barcode</span>
              </button>
              <button className="px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" />
                <span>Name / SKU</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 shrink-0 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${isSelected ? 'bg-black/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {cat.shortcut}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Speed Keys Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl p-2.5 mb-3 shrink-0 shadow-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 px-1 font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-teal-700">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Frequent Tap Speed Keys
              </span>
              <span className="text-[10px] text-slate-400">1-click punch</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {catalogItems.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="bg-slate-50/80 hover:bg-teal-50/70 hover:border-teal-400 border border-slate-200/90 rounded-xl p-2 text-left transition-all active:scale-95 flex flex-col justify-between h-14 group shadow-2xs"
                >
                  <div className="text-[11px] font-bold text-slate-800 group-hover:text-teal-800 truncate">{item.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-teal-700 font-mono font-extrabold">₹{item.price}</span>
                    <span className="text-[9px] text-slate-400 font-mono">#{item.id}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Catalog Item Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="group bg-white border border-slate-200/90 hover:border-teal-500 hover:shadow-md rounded-2xl p-3 flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98] shadow-xs"
                >
                  <div>
                    <div className="h-24 w-full rounded-xl bg-slate-50 mb-2.5 overflow-hidden relative flex items-center justify-center border border-slate-100">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-teal-50/60 to-slate-100 group-hover:from-teal-100/60 group-hover:to-slate-150 transition-colors">
                          <Utensils className="w-7 h-7 text-teal-600/70 group-hover:text-teal-700 transition-colors stroke-[1.5]" />
                        </div>
                      )}
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                        <span className={`w-2.5 h-2.5 rounded-full border border-white shadow-2xs ${item.veg ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-900/80 text-white rounded font-bold">
                          #{item.id}
                        </span>
                      </div>
                      <span className="absolute bottom-1 right-1 text-[10px] bg-white/95 text-slate-700 border border-slate-200/80 px-1.5 py-0.5 rounded font-semibold shadow-2xs">
                        {item.stock} left
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700 line-clamp-1 transition-colors">
                      {item.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-medium">{item.category} • {item.gst}% GST</p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-teal-700 font-mono">₹{item.price}.00</span>
                    <button className="w-6 h-6 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-600 hover:text-white flex items-center justify-center transition-colors border border-teal-200/80 shadow-2xs">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION (38%): ACTIVE BILL REGISTER ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-white border-l border-slate-200 p-3.5 shrink-0 shadow-2xs">
          {/* Register Header & Customer Selector */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 mb-2.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Register</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleHoldBill}
                  disabled={cart.length === 0}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-800 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 border border-slate-200 shadow-2xs transition-colors"
                  title="Hold current bill (F7)"
                >
                  <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                  <span>Hold</span>
                </button>
                <button
                  onClick={clearCart}
                  disabled={cart.length === 0}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 border border-slate-200 shadow-2xs transition-colors"
                  title="Clear bill (Esc)"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-600" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Customer loyalty strip */}
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
              <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 truncate">{customerInfo.name}</span>
                  <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    {customerInfo.tier} • {customerInfo.points} Pts
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">+91 {customerPhone}</div>
              </div>
              {customerInfo.points > 0 && pointsRedeemed === 0 && (
                <button
                  onClick={() => setPointsRedeemed(Math.min(customerInfo.points, 50))}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold border border-amber-300 transition-colors shadow-2xs"
                >
                  Redeem 50
                </button>
              )}
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center py-12">
                <ShoppingCart className="w-10 h-10 stroke-[1.2] mb-2 opacity-40 text-slate-400" />
                <p className="text-xs font-bold text-slate-600">Cart is empty</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Scan barcode or tap items to add</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-xs transition-colors shadow-2xs"
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="font-bold text-slate-900 truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      ₹{item.price} x {item.qty} = <span className="text-teal-700 font-bold">₹{item.price * item.qty}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center bg-white rounded-lg border border-slate-300 shadow-2xs">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-l"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono font-bold text-slate-900">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-r"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Held Bills Quick Drawer */}
          {heldBills.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 mb-2 shadow-2xs">
              <div className="text-[10px] text-amber-800 font-bold uppercase tracking-wider mb-1">
                Paused Bills ({heldBills.length})
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {heldBills.map((held) => (
                  <button
                    key={held.id}
                    onClick={() => restoreHeldBill(held)}
                    className="px-2.5 py-1 bg-white hover:bg-amber-100 rounded-lg text-[10px] text-amber-900 font-bold whitespace-nowrap flex items-center gap-1 border border-amber-300 shadow-2xs"
                  >
                    <PlayCircle className="w-3 h-3 text-amber-600" />
                    <span>{held.id}: ₹{held.total}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bill Summary Calculations */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs shadow-2xs">
            <div className="flex justify-between text-slate-600 font-medium">
              <span>Item Subtotal ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
              <span className="font-mono text-slate-900 font-bold">₹{subtotal.toFixed(2)}</span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-amber-700 font-semibold">
                <span>Loyalty Discount ({pointsRedeemed} pts)</span>
                <span className="font-mono">-₹{discount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-600 font-medium">
              <span>GST (2.5% CGST + 2.5% SGST)</span>
              <span className="font-mono text-slate-900 font-bold">₹{tax.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline">
              <span className="text-sm font-bold text-slate-900">Grand Total</span>
              <span className="text-2xl font-black text-teal-700 font-mono tracking-tight">₹{grandTotal}.00</span>
            </div>
          </div>

          {/* Tender Mode Buttons */}
          <div className="grid grid-cols-4 gap-1.5 my-2.5">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card', icon: CreditCard },
              { id: 'SPLIT', label: 'Split', icon: Split }
            ].map((t) => {
              const Icon = t.icon;
              const isActive = tenderMethod === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTenderMethod(t.id)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px]">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cash Tender Calculator Strip (if Cash selected) */}
          {tenderMethod === 'CASH' && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 mb-2 text-xs flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-600 text-[11px] font-bold">Recd:</span>
                <input
                  type="number"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(Number(e.target.value))}
                  className="w-16 h-7 px-1.5 bg-white border border-slate-300 rounded-lg text-right font-mono font-bold text-slate-900 text-xs shadow-2xs"
                />
              </div>

              <div className="flex gap-1">
                {[100, 200, 500].map((note) => (
                  <button
                    key={note}
                    onClick={() => setCashReceived(note)}
                    className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-mono font-bold text-slate-700 shadow-2xs"
                  >
                    ₹{note}
                  </button>
                ))}
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-500 block font-medium">Change:</span>
                <span className="font-mono font-extrabold text-teal-700">₹{changeDue}</span>
              </div>
            </div>
          )}

          {/* Operation Status & Failure Feedback Banner */}
          {submissionState === 'FAILURE' && errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3 mb-2 text-xs shadow-2xs">
              <div className="flex items-start gap-2 text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-red-900">Payment Authorization Failed</div>
                  <div className="text-[11px] text-red-700 mt-0.5 break-words">{errorMessage}</div>
                  {operationId && (
                    <div className="text-[10px] text-red-500 font-mono mt-1">Operation ID: {operationId.slice(0, 18)}...</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-red-200">
                <button
                  type="button"
                  onClick={() => handleSettleBill(operationId)}
                  className="flex-1 py-1 px-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold rounded-lg text-[11px] transition-all flex items-center justify-center gap-1 shadow-2xs"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry Settle</span>
                </button>
                <button
                  type="button"
                  onClick={() => reconcilePendingBill(operationId)}
                  className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] transition-all font-semibold shadow-2xs"
                  title="Check if server already confirmed"
                >
                  Check Status
                </button>
                <button
                  type="button"
                  onClick={rollbackOptimisticCart}
                  className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] transition-all font-semibold shadow-2xs"
                >
                  Edit Cart
                </button>
              </div>
            </div>
          )}

          {submissionState === 'PENDING_CONFIRMATION' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-2 text-xs animate-pulse shadow-2xs">
              <div className="flex items-center gap-2 text-amber-800">
                <RefreshCw className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                <div className="flex-1">
                  <div className="font-bold text-amber-900">Pending Server Confirmation</div>
                  <div className="text-[11px] text-amber-700">Verifying transaction idempotency with server...</div>
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => reconcilePendingBill(operationId)}
                  className="py-1 px-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold rounded-lg text-[11px] transition-all shadow-2xs"
                >
                  Reconcile Now
                </button>
              </div>
            </div>
          )}

          {/* Settle & Print Final CTA */}
          <button
            onClick={() => handleSettleBill()}
            disabled={cart.length === 0 || submissionState === 'SUBMITTING' || submissionState === 'RECONCILING'}
            className={`w-full h-12 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2 shadow-md transition-all select-none ${
              submissionState === 'SUBMITTING' || submissionState === 'RECONCILING'
                ? 'bg-slate-400 cursor-not-allowed opacity-80'
                : submissionState === 'FAILURE'
                ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20 active:scale-[0.98]'
                : 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20 active:scale-[0.98] disabled:opacity-40'
            }`}
          >
            {submissionState === 'SUBMITTING' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-teal-200" />
                <span>Authorizing & Settle...</span>
              </>
            ) : submissionState === 'RECONCILING' ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-amber-200" />
                <span>Reconciling with Server...</span>
              </>
            ) : submissionState === 'FAILURE' ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Retry Settle (Same Op ID)</span>
              </>
            ) : (
              <>
                <Printer className="w-4 h-4" />
                <span>Pay & Print Invoice</span>
                <KeyHint combo="F12" />
              </>
            )}
          </button>
        </aside>
      </div>

      {/* Payment Success & Full Printable Invoice Modal */}
      {showPaymentSuccess && lastInvoice && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-md w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in zoom-in-95">
            {/* Modal Non-Print Header */}
            <div className="no-print flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Payment Succeeded & Invoiced</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{lastInvoice.docNo} • {lastInvoice.time}</p>
                </div>
              </div>
              <button
                onClick={() => setShowPaymentSuccess(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Printable Bill Slip */}
            <div className="flex-1 overflow-y-auto pr-1 pb-1">
              <div id="printable-bill" className="printable-bill-wrapper">
                <div className="font-mono text-[11px] leading-tight text-black max-w-[320px] mx-auto p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs print:border-none print:shadow-none print:p-0 print:max-w-none">
                  {/* Store Identity */}
                  <div className="text-center pb-2.5 border-b border-dashed border-black/50">
                    <div className="font-black text-sm uppercase tracking-wider text-black">
                      LOGISAAR RETAIL & FOODS
                    </div>
                    <div className="text-[10px] text-slate-700">Flagship Store • Unit 4, Bhubaneswar</div>
                    <div className="text-[10px] text-slate-700">GSTIN: 21AABCS9821K1Z2 | FSSAI: 12022019000142</div>
                  </div>

                  {/* Invoice Meta */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>TAX INVOICE / CASH MEMO</span>
                      <span className="font-black">{lastInvoice.docNo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Time: {lastInvoice.time}</span>
                      <span>Cashier: POS Counter #01</span>
                    </div>
                    <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                      <span>Customer: {lastInvoice.customer}</span>
                      <span>Mode: {lastInvoice.method}</span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="py-2 border-b border-dashed border-black/50">
                    <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1">
                      <span className="col-span-7">ITEM</span>
                      <span className="col-span-2 text-right">QTY</span>
                      <span className="col-span-3 text-right">AMOUNT</span>
                    </div>
                    {(lastInvoice.items || []).map((it, idx) => (
                      <div key={idx} className="flex justify-between py-0.5 text-[10px]">
                        <span className="truncate max-w-[190px]">{it.name}</span>
                        <span className="text-slate-600">×{it.qty}</span>
                        <span className="font-bold">₹{it.price * it.qty}.00</span>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="py-2 border-b border-dashed border-black/50 text-[10px] space-y-1">
                    <div className="flex justify-between font-black text-xs pt-1">
                      <span>NET AMOUNT PAID:</span>
                      <span>₹{lastInvoice.grandTotal}.00</span>
                    </div>
                  </div>

                  {/* Barcode & Footer */}
                  <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                    <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                      ||| |||| || ||||| ||| ||||
                    </div>
                    <div className="text-[8px] text-slate-500 font-mono">*{lastInvoice.docNo}*</div>
                    <div className="text-[9px] font-bold text-black pt-1">*** THANK YOU - VISIT AGAIN ***</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Non-print Footer Controls */}
            <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowPaymentSuccess(false);
                  setCart([]);
                  searchInputRef.current?.focus();
                }}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 text-teal-700" />
                <span>+ Next Bill (F4)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentSuccess(false)}
                  className="py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="py-2.5 px-5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-teal-600/30 transition-all active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
                  <KeyHint combo="Ctrl+P" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
