import { inventoryApi } from '@/modules/inventory/api/inventoryApi';
import { kiranaOrderService } from '@/modules/kirana/services/kiranaOrderService';
import { salonServiceService } from '@/modules/salon/services/salonServiceService';
import { useAuthStore } from '@/shared/store/authStore';
import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Utensils,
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
import { CounterInvoiceReceiptModal } from '@/modules/pos/components/CounterInvoiceReceiptModal';
import { TenderMethodSelector } from '@/modules/pos/components/TenderMethodSelector';

const ALL_ITEMS = 'All Items';

const WALK_IN = { name: 'Walk-in Guest', points: 0, tier: '' };

const sumStock = (item) =>
  (item.variants || []).reduce(
    (total, variant) => total + (variant.balances || []).reduce((sum, balance) => sum + Number(balance.onHand || 0), 0),
    0,
  );

const mapCatalogItem = (item) => {
  const variant = item.variants?.[0];
  const price = Number(variant?.prices?.[0]?.price ?? item.mrp ?? 0);
  return {
    id: item.id,
    name: item.name,
    category: item.category?.name || 'Uncategorized',
    price,
    gst: item.taxRate?.isExempt ? 0 : Number(item.taxRate?.rate ?? 0),
    stock: item.tracksStock ? sumStock(item) : null,
    veg: item.isVeg !== false,
    image: item.image || null,
  };
};

export default function CounterBillingPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch, isOnline, modules, businessCategory } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const resolvedCat = String(
    businessCategory ||
      user?.businessCategory ||
      user?.business?.category ||
      (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
      '',
  ).toUpperCase();
  const isSalonPos =
    resolvedCat.includes('SALON') ||
    resolvedCat.includes('SPA') ||
    resolvedCat.includes('PARLOUR') ||
    resolvedCat.includes('BEAUTY');
  const isPharmacyPos =
    resolvedCat.includes('PHARM') ||
    resolvedCat.includes('CHEMIST') ||
    resolvedCat.includes('CLINIC');

  // Incoming Customer Mobile Orders
  const [appOrders, setAppOrders] = useState([]);
  const [loadingAppOrders, setLoadingAppOrders] = useState(false);
  const [isAppOrdersModalOpen, setIsAppOrdersModalOpen] = useState(false);
  const [activeAppOrder, setActiveAppOrder] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(ALL_ITEMS);
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [receiptBusiness, setReceiptBusiness] = useState(null);
  const [catalogError, setCatalogError] = useState('');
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
    let active = true;
    posApi.getSetupStatus()
      .then((setup) => {
        if (!active || !setup) return;
        const branch = setup.branch;
        setReceiptBusiness({
          name: setup.business?.name,
          address: [branch?.addressLine1, branch?.city, branch?.postalCode].filter(Boolean).join(', '),
          gstin: setup.taxProfile?.gstin,
          terminal: setup.terminal?.name,
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      try {
        let list = [];
        try {
          const res = await inventoryApi.getItems({ isActive: 'all' });
          list = Array.isArray(res) ? res : (res?.data || []);
        } catch {
          const res = await posApi.getItems();
          list = Array.isArray(res) ? res : (res?.data || []);
        }

        let mapped = list.map(mapCatalogItem);
        if (isSalonPos) {
          const salonSrvs = (await salonServiceService.fetchLiveServices()) || salonServiceService.getServices() || [];
          const mappedSalon = salonSrvs
            .filter((s) => s.status !== 'UNAVAILABLE')
            .map((s) => ({
              id: s.id,
              name: s.name,
              category: s.category || 'Salon Service',
              price: Number(s.offerPrice || s.price || 0),
              gst: 0,
              stock: null,
              veg: true,
              image: null,
            }));
          const existingIds = new Set(mapped.map((m) => String(m.id)));
          mapped = [...mappedSalon.filter((s) => !existingIds.has(String(s.id))), ...mapped];
        }
        if (active) setCatalogItems(mapped);
      } catch (e) {
        if (active) setCatalogError(e?.response?.data?.error?.message || e?.message || 'Could not load items');
      } finally {
        if (active) setCatalogLoading(false);
      }
    };

    loadCatalog();

    const handleSync = () => {
      loadCatalog();
    };
    window.addEventListener('catalogue_items_changed', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      active = false;
      window.removeEventListener('catalogue_items_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const categoryTabs = useMemo(() => {
    const counts = new Map();
    catalogItems.forEach((item) => counts.set(item.category, (counts.get(item.category) || 0) + 1));
    return [{ name: ALL_ITEMS, count: catalogItems.length }, ...[...counts].map(([name, count]) => ({ name, count }))];
  }, [catalogItems]);

  // Cart starts clean and empty
  const [cart, setCart] = useState([]);
  const [heldBills, setHeldBills] = useState([]);

  // Customer Loyalty
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerInfo, setCustomerInfo] = useState(WALK_IN);
  const [pointsRedeemed, setPointsRedeemed] = useState(0);
  const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false);

  const lookupCustomerLoyalty = async (phone) => {
    const cleaned = (phone || '').trim().replace(/\D/g, '');
    if (!cleaned || cleaned.length < 10) {
      setCustomerInfo(WALK_IN);
      return;
    }
    setIsLookingUpCustomer(true);
    try {
      const res = await posApi.getCustomerLoyalty(cleaned);
      const data = res?.data?.data || res?.data || res;
      if (data && (data.name || data.points !== undefined)) {
        setCustomerInfo(data);
      } else {
        setCustomerInfo({
          ...WALK_IN,
          name: `Guest (${cleaned.slice(-4)})`,
          points: 0,
          tier: 'New Guest',
          timesVisited: 0,
        });
      }
    } catch (err) {
      console.warn('Customer loyalty lookup failed:', err);
      setCustomerInfo({
        ...WALK_IN,
        name: `Guest (${cleaned.slice(-4)})`,
        points: 0,
        tier: 'New Guest',
        timesVisited: 0,
      });
    } finally {
      setIsLookingUpCustomer(false);
    }
  };
  const [gstRate, setGstRate] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_pos_default_gst');
      return saved !== null ? Number(saved) : 5;
    } catch {
      return 5;
    }
  });

  const handleGstRateChange = (val) => {
    const rate = Math.max(0, Number(val) || 0);
    setGstRate(rate);
    try {
      localStorage.setItem('heylane_pos_default_gst', String(rate));
    } catch {}
  };

  // Fetch incoming Kirana orders placed from customer mobile app
  const fetchAppOrders = async () => {
    try {
      setLoadingAppOrders(true);
      const bizId = user?.business?.id || activeBranch?.businessId;
      const orders = await kiranaOrderService.getOrders(bizId);
      if (Array.isArray(orders)) {
        setAppOrders(orders);
      }
    } catch (err) {
      console.warn('Failed to fetch incoming mobile orders in counter POS:', err);
    } finally {
      setLoadingAppOrders(false);
    }
  };

  useEffect(() => {
    fetchAppOrders();
    const interval = setInterval(() => {
      fetchAppOrders();
    }, 4500);
    return () => clearInterval(interval);
  }, [user?.business?.id, activeBranch?.businessId]);

  const pendingAppOrders = useMemo(() => {
    return appOrders.filter((o) => (o.status || '').toUpperCase() === 'PENDING');
  }, [appOrders]);

  const handleLoadAppOrder = (order) => {
    const orderItems = Array.isArray(order.items) ? order.items : [];
    const mapped = orderItems.map((it, idx) => ({
      id: it.id || it.productId || `app-item-${idx}`,
      name: it.name || it.productName || 'Kirana Item',
      price: Number(it.price || it.unitPrice || 0),
      qty: Number(it.quantity || it.qty || 1),
      category: it.category || 'Mobile Order',
      gst: Number(it.gst || gstRate || 0),
    }));

    setCart(mapped);
    setActiveAppOrder(order);

    if (order.customerPhone) {
      setCustomerPhone(order.customerPhone);
      lookupCustomerLoyalty(order.customerPhone);
    }
    if (order.customerName) {
      setCustomerInfo((prev) => ({
        ...prev,
        name: order.customerName,
      }));
    }
    if (order.gstRate !== undefined && Number(order.gstRate) >= 0) {
      setGstRate(Number(order.gstRate));
    }
    setIsAppOrdersModalOpen(false);
  };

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
    setActiveAppOrder(null);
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
    const tax = (taxable * (Number(gstRate) || 0)) / 100;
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

      // Sync with customer mobile app:
      // 1. If loaded from an incoming mobile app order -> mark as BILLED with GST & updated totals
      if (activeAppOrder?.id) {
        try {
          await kiranaOrderService.createBill(activeAppOrder.id, user?.business?.id || activeBranch?.businessId, {
            billNumber: doc.docNo || invoiceNum,
            gstRate: Number(gstRate) || 0,
            taxAmount: tax,
            subtotal,
            totalAmount: grandTotal,
            paymentMethod: tenderMethod,
            items: cart.map(c => ({
              id: c.id,
              name: c.name,
              quantity: c.qty,
              price: c.price,
              lineTotal: c.price * c.qty
            }))
          });
        } catch (syncErr) {
          console.warn('Sync kirana app order bill error:', syncErr);
        }
        setActiveAppOrder(null);
        fetchAppOrders();
      } else if (customerPhone && customerPhone.trim().replace(/\D/g, '').length >= 10) {
        // 2. If manually created at counter and customer phone was entered -> record manual bill & push to customer app
        try {
          await kiranaOrderService.recordManualBill({
            businessId: user?.business?.id || activeBranch?.businessId,
            customerPhone: customerPhone.trim().replace(/\D/g, ''),
            customerName: customerInfo?.name || 'Walk-in Guest',
            billNumber: doc.docNo || invoiceNum,
            items: cart.map(c => ({
              id: c.id,
              name: c.name,
              quantity: c.qty,
              price: c.price,
              lineTotal: c.price * c.qty
            })),
            subtotal,
            gstRate: Number(gstRate) || 0,
            taxAmount: tax,
            totalAmount: grandTotal,
            paymentMethod: tenderMethod
          });
        } catch (syncErr) {
          console.warn('Sync kirana manual bill error:', syncErr);
        }
        fetchAppOrders();
      }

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
    <div className="flex-1 min-h-0 flex flex-col h-full bg-slate-50 text-slate-900 overflow-hidden font-sans">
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
          {!isSalonPos && (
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
          )}
          {isPharmacyPos && (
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
          )}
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
          <button
            type="button"
            onClick={() => setIsAppOrdersModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shadow-2xs ${
              pendingAppOrders.length > 0
                ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 animate-pulse'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
            }`}
            title="Incoming customer orders from mobile app"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>App Orders</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                pendingAppOrders.length > 0 ? 'bg-white text-amber-900' : 'bg-emerald-200 text-emerald-950'
              }`}
            >
              {pendingAppOrders.length}
            </span>
          </button>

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
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* ================= LEFT SECTION (62%): CATALOG & SEARCH ================= */}
        <section className="flex-1 min-h-0 flex flex-col border-r border-slate-200 p-4 overflow-hidden bg-slate-50/70">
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
            {categoryTabs.map((cat) => {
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
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${isSelected ? 'bg-black/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {cat.count}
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
            {catalogLoading && <p className="p-6 text-sm text-slate-500">Loading items…</p>}
            {catalogError && <p role="alert" className="m-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{catalogError}</p>}
            {!catalogLoading && !catalogError && catalogItems.length === 0 && (
              <div className="m-2 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="font-semibold text-slate-800">
                  {isSalonPos ? 'No salon services or items added yet' : 'No items to sell yet'}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {isSalonPos
                    ? 'Add your salon services or retail products, then they appear here ready to bill.'
                    : 'Add your products or menu items, then they appear here ready to bill.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(isSalonPos ? '/salon/services/new' : '/inventory/items/new')}
                  className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer"
                >
                  {isSalonPos ? '+ Add Salon Service' : 'Add items'}
                </button>
              </div>
            )}
            {!catalogLoading && catalogItems.length > 0 && filteredItems.length === 0 && (
              <p className="p-6 text-sm text-slate-500">No items match your search.</p>
            )}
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
                        {item.stock === null ? 'In stock' : `${item.stock} left`}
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
        <aside className="w-[380px] lg:w-[420px] min-h-0 flex flex-col bg-white border-l border-slate-200 px-3.5 pt-3 pb-3.5 shrink-0 shadow-2xs overflow-hidden">
          {/* Register Header & Customer Selector */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 mb-2 shrink-0 shadow-2xs">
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
            <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    placeholder="Customer Mobile (10 digits)..."
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setCustomerPhone(val);
                      if (val.length === 10) {
                        lookupCustomerLoyalty(val);
                      } else if (val.length === 0) {
                        setCustomerInfo(WALK_IN);
                        setPointsRedeemed(0);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customerPhone.length >= 10) {
                        lookupCustomerLoyalty(customerPhone);
                      }
                    }}
                    className="w-full pl-8 pr-7 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono"
                  />
                  {customerPhone && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerPhone('');
                        setCustomerInfo(WALK_IN);
                        setPointsRedeemed(0);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => lookupCustomerLoyalty(customerPhone)}
                  disabled={isLookingUpCustomer || customerPhone.length < 10}
                  className="px-2.5 py-1 text-xs font-semibold bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-lg transition-colors flex items-center gap-1 shrink-0"
                >
                  {isLookingUpCustomer ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                  <span>Find</span>
                </button>
              </div>

              {/* Customer summary card */}
              <div className="flex items-center gap-2.5 pt-1 border-t border-slate-100">
                <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 truncate">{customerInfo.name}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-teal-800 font-bold bg-teal-50 px-1.5 py-0.5 rounded-md border border-teal-200">
                        {customerInfo.timesVisited !== undefined ? `${customerInfo.timesVisited} visits` : '1st visit'}
                      </span>
                      <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
                        {customerInfo.tier ? `${customerInfo.tier} • ` : ''}{customerInfo.points || 0} Pts
                      </span>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {customerPhone ? `+91 ${customerPhone}` : 'Walk-in guest (Enter phone to link loyalty)'}
                  </div>
                </div>
                {customerInfo.points > 0 && pointsRedeemed === 0 && (
                  <button
                    onClick={() => setPointsRedeemed(Math.min(customerInfo.points, 50))}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold border border-amber-300 transition-colors shadow-2xs shrink-0"
                  >
                    Redeem 50
                  </button>
                )}
                {pointsRedeemed > 0 && (
                  <button
                    onClick={() => setPointsRedeemed(0)}
                    className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold border border-red-200 transition-colors shadow-2xs shrink-0"
                  >
                    Cancel ({pointsRedeemed} pts)
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Loaded Mobile App Order Alert Banner */}
          {activeAppOrder && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 mb-2 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  📱
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-xs text-emerald-950 truncate">
                    Loaded App Order #{activeAppOrder.orderNumber || activeAppOrder.id?.slice(0, 8)}
                  </div>
                  <div className="text-[10px] text-emerald-800 font-medium truncate">
                    Customer: {activeAppOrder.customerName} ({activeAppOrder.customerPhone})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveAppOrder(null)}
                className="px-2 py-0.5 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold transition-colors shrink-0"
                title="Unlink from this mobile order"
              >
                Unlink
              </button>
            </div>
          )}

          {/* Cart Items List */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full min-h-[96px] flex flex-col items-center justify-center text-slate-400 text-center py-4">
                <ShoppingCart className="w-8 h-8 stroke-[1.3] mb-1.5 opacity-40 text-slate-400" />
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

          {/* Bottom Checkout Footer (Summary + Tender Selector + Pay & Print CTA) */}
          <div className="shrink-0 space-y-2.5 pt-1">
            {/* Bill Summary Calculations */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5 text-xs shadow-2xs">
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

              <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">Manual GST %:</span>
                <div className="flex items-center gap-1">
                  {[0, 5, 12, 18].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleGstRateChange(r)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        Number(gstRate) === r ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {r}%
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={gstRate}
                    onChange={(e) => handleGstRateChange(e.target.value)}
                    className="w-12 px-1 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-mono font-bold text-center"
                  />
                  <span className="text-slate-400 text-xs">%</span>
                </div>
              </div>

              <div className="flex justify-between text-slate-600 font-medium">
                <span>GST ({gstRate}%)</span>
                <span className="font-mono text-slate-900 font-bold">₹{tax.toFixed(2)}</span>
              </div>

              <div className="border-t border-slate-200 pt-1.5 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">Grand Total</span>
                <span
                  style={{ color: 'var(--cafe-accent, #0F766E)' }}
                  className="text-xl font-black font-mono tracking-tight"
                >
                  ₹{grandTotal}.00
                </span>
              </div>
            </div>

            {/* Tender Mode & Cash Calculator Drawer */}
            <div className="[&>div]:mb-0">
              <TenderMethodSelector
                tenderMethod={tenderMethod}
                setTenderMethod={setTenderMethod}
                cashReceived={cashReceived}
                setCashReceived={setCashReceived}
                changeDue={changeDue}
              />
            </div>

            {/* Operation Status & Failure Feedback Banner */}
            {submissionState === 'FAILURE' && errorMessage && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-2.5 text-xs shadow-2xs">
                <div className="flex items-start gap-2 text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-red-900">Payment Authorization Failed</div>
                    <div className="text-[11px] text-red-700 mt-0.5 break-words">{errorMessage}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-red-200">
                  <button
                    type="button"
                    onClick={() => handleSettleBill(operationId)}
                    className="flex-1 py-1 px-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[11px] flex items-center justify-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Settle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => reconcilePendingBill(operationId)}
                    className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold"
                  >
                    Check Status
                  </button>
                  <button
                    type="button"
                    onClick={rollbackOptimisticCart}
                    className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold"
                  >
                    Edit Cart
                  </button>
                </div>
              </div>
            )}

            {submissionState === 'PENDING_CONFIRMATION' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-2.5 text-xs animate-pulse shadow-2xs">
                <div className="flex items-center gap-2 text-amber-800">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                  <div className="flex-1">
                    <div className="font-bold text-amber-900">Pending Server Confirmation</div>
                    <div className="text-[11px] text-amber-700">Verifying transaction idempotency...</div>
                  </div>
                </div>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => reconcilePendingBill(operationId)}
                    className="py-1 px-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-[11px]"
                  >
                    Reconcile Now
                  </button>
                </div>
              </div>
            )}

            {/* Settle & Print Final CTA */}
            <button
              type="button"
              onClick={() => handleSettleBill()}
              disabled={cart.length === 0 || submissionState === 'SUBMITTING' || submissionState === 'RECONCILING'}
              className={`w-full h-11 shrink-0 text-white font-extrabold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all select-none cursor-pointer disabled:cursor-not-allowed ${
                submissionState === 'SUBMITTING' || submissionState === 'RECONCILING'
                  ? 'bg-slate-400 opacity-80'
                  : submissionState === 'FAILURE'
                  ? 'bg-amber-600 hover:bg-amber-700 active:scale-[0.99]'
                  : 'bg-teal-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-45'
              }`}
            >
              {submissionState === 'SUBMITTING' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Authorizing & Settle...</span>
                </>
              ) : submissionState === 'RECONCILING' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  <span>Reconciling with Server...</span>
                </>
              ) : submissionState === 'FAILURE' ? (
                <>
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span>Retry Settle (Same Op ID)</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4 shrink-0" />
                  <span>Pay & Print Invoice</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-md bg-white/20 border border-white/25 text-[10px] font-mono font-bold leading-none">
                    F12
                  </span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>

      {/* Customer Mobile App Orders Slide-over / Modal */}
      {isAppOrdersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-teal-800 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-teal-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">
                    Customer Mobile App Orders
                  </h3>
                  <p className="text-[11px] text-teal-200 font-medium">
                    {pendingAppOrders.length} pending • Click &quot;Load into Bill&quot; to review items & add GST
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchAppOrders}
                  disabled={loadingAppOrders}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs transition-colors"
                  title="Refresh orders"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAppOrders ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAppOrdersModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Orders List */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {appOrders.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <ShoppingBag className="w-10 h-10 mx-auto stroke-[1.2] opacity-40 mb-2" />
                  <p className="font-bold text-sm text-slate-700">No Mobile App Orders Yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    When customers place orders from the mobile app, they will appear here in real-time.
                  </p>
                </div>
              ) : (
                appOrders.map((ord) => {
                  const isPending = (ord.status || '').toUpperCase() === 'PENDING';
                  const ordItems = Array.isArray(ord.items) ? ord.items : [];

                  return (
                    <div
                      key={ord.id}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        isPending
                          ? 'bg-amber-50/50 border-amber-300 shadow-xs'
                          : 'bg-white border-slate-200 opacity-90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-xs text-slate-900">
                              {ord.orderNumber || `Order #${ord.id?.slice(0, 8)}`}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isPending
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              }`}
                            >
                              {ord.status || 'PENDING'}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-800 mt-0.5">
                            {ord.customerName} • <span className="font-mono text-slate-600">{ord.customerPhone}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-sm font-black text-teal-800 font-mono">
                            ₹{Number(ord.totalAmount || 0).toFixed(0)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(ord.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>

                      {/* Items Preview */}
                      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 mb-2.5 space-y-1">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Items Ordered ({ordItems.length}):
                        </div>
                        {ordItems.map((it, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs text-slate-700">
                            <span className="font-medium truncate pr-2">
                              {it.name || it.productName} <span className="text-slate-400">× {it.quantity || it.qty || 1}</span>
                            </span>
                            <span className="font-mono font-bold text-slate-900 shrink-0">
                              ₹{Number(it.lineTotal || (it.price * (it.quantity || it.qty || 1)) || 0).toFixed(0)}
                            </span>
                          </div>
                        ))}
                        {ord.notes && (
                          <div className="text-[10px] text-amber-800 font-medium italic pt-1 border-t border-slate-100">
                            Customer Note: &quot;{ord.notes}&quot;
                          </div>
                        )}
                      </div>

                      {/* Load Action Button */}
                      <div className="flex items-center justify-between pt-1">
                        {isPending ? (
                          <button
                            type="button"
                            onClick={() => handleLoadAppOrder(ord)}
                            className="w-full py-2 px-3 bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-98"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>📥 Load into Bill Register (Add GST & Settle)</span>
                          </button>
                        ) : (
                          <div className="w-full py-1.5 px-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold text-center">
                            ✅ Billed (Invoice #{ord.billNumber || 'Issued'})
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>Auto-refreshing live customer order queue</span>
              <button
                type="button"
                onClick={() => setIsAppOrdersModalOpen(false)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modular Payment Success & Printable Invoice Slip Modal */}
      <CounterInvoiceReceiptModal
        business={receiptBusiness}
        isOpen={showPaymentSuccess}
        onClose={() => setShowPaymentSuccess(false)}
        lastInvoice={lastInvoice}
        onNextBill={() => {
          setShowPaymentSuccess(false);
          setCart([]);
          searchInputRef.current?.focus();
        }}
      />
    </div>
  );
}
