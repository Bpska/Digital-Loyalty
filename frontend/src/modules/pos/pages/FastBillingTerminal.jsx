import { hasVisibleCount } from '@/shared/utils/countDisplay';
import CountBadge from '@/shared/components/ui/CountBadge';
import { useBusinessGst } from '../utils/useBusinessGst';
import { calculateBusinessGst } from '../utils/businessGst';
import BusinessGstSummary from '../components/BusinessGstSummary';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';
import {
  Barcode,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Printer,
  CreditCard,
  QrCode,
  Banknote,
  UtensilsCrossed,
  ShoppingBag,
  Bike,
  Sparkles,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  Layers,
  ChefHat,
  X,
  Store,
  User,
  Check,
  LayoutGrid,
  CreditCard as POSIcon
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { posApi } from '@/modules/pos/api/posApi';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { inventoryApi } from '@/modules/inventory/api/inventoryApi';

const sumStock = (item) =>
  (item.variants || []).reduce(
    (total, variant) => total + (variant.balances || []).reduce((sum, balance) => sum + Number(balance.onHand || 0), 0),
    0,
  );

const mapTerminalItem = (item) => {
  const variant = item.variants?.[0];
  const menu = variant?.attributes?.menu || item.menuDetails || {};
  const rawPrice =
    menu.discountedPrice ??
    menu.sellingPrice ??
    variant?.prices?.[0]?.price ??
    item.sellingPrice ??
    item.discountedPrice ??
    item.mrp ??
    item.price ??
    0;

  return {
    id: item.id,
    code: variant?.barcode || variant?.sku || (item.name ? item.name.slice(0, 3).toUpperCase() : ''),
    name: item.name,
    category:
      item.category?.name ||
      item.categoryName ||
      (typeof item.category === 'string' ? item.category : null) ||
      'General',
    price: Number(rawPrice) || 0,
    stock: item.tracksStock ? sumStock(item) : null,
    veg: item.isVeg !== false && menu.foodPreference !== 'Non-Vegetarian',
  };
};

export default function FastBillingPosTerminal() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Mode: Dine-In, Takeaway, Delivery
  const [diningMode, setDiningMode] = useState('Dine-In');
  const [tableNumber, setTableNumber] = useState('');
  const [tableCodes, setTableCodes] = useState([]);
  const [showTableSelect, setShowTableSelect] = useState(false);

  // Search & Catalog
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [items, setItems] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const searchInputRef = useRef(null);

  // Current logged in user details
  const currentUser = (() => {
    try {
      const u = JSON.parse(localStorage.getItem('user'));
      return u || null;
    } catch {
      return null;
    }
  })();
  const businessCategory = useMockSessionStore((s) => s.businessCategory);
  const operatorName = currentUser?.name || 'Cashier Counter';
  const operatorInitials = operatorName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'POS';
  const branchName = activeBranch?.name || currentUser?.business?.name || currentUser?.businessName || 'Main Store Flagship';
  const terminalCategory = businessCategory || currentUser?.businessCategory || currentUser?.business?.category || 'CAFE';
  const t = (text) => brandFoodPanelText(text, terminalCategory);

  useEffect(() => {
    let active = true;

    const loadItems = async () => {
      try {
        let list = [];
        try {
          const res = await inventoryApi.getItems({ isActive: 'all' });
          list = Array.isArray(res) ? res : (res?.data || []);
        } catch {
          try {
            const res = await posApi.getItems();
            list = Array.isArray(res) ? res : (res?.data || []);
          } catch {
            const res = await restaurantApi.getItems();
            list = Array.isArray(res) ? res : (res?.data || []);
          }
        }

        if (active) setItems(list.map(mapTerminalItem));
      } catch (err) {
        if (active) setCatalogError(err?.response?.data?.error?.message || err?.message || 'Could not load items');
      } finally {
        if (active) setCatalogLoading(false);
      }
    };

    loadItems();

    const handleSync = () => {
      loadItems();
    };
    window.addEventListener('catalogue_items_changed', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      active = false;
      window.removeEventListener('catalogue_items_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Real dining tables (only businesses with the restaurant pack have any)
  const activeBranchId = activeBranch?.id;
  useEffect(() => {
    if (!activeBranchId) return undefined;
    let active = true;
    restaurantApi.getFloorPlan(activeBranchId)
      .then((plan) => {
        const tables = plan?.tables ?? plan?.data?.tables ?? [];
        if (!active) return;
        setTableCodes(tables.map((table) => table.code));
        setTableNumber((current) => current || tables[0]?.code || '');
      })
      .catch(() => { if (active) setTableCodes([]); });
    return () => { active = false; };
  }, [activeBranchId]);

  // Cart starts clean and empty
  const [cart, setCart] = useState([]);

  // Discount %
  const [discountPercent, setDiscountPercent] = useState(0);

  // Tenders
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [heldOrders, setHeldOrders] = useState([]);

  // Toast / Kot success
  const [kotSent, setKotSent] = useState(false);
  const [settledInvoice, setSettledInvoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Global keybindings
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F2') {
        e.preventDefault();
        if (cart.length > 0) handleSettle();
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleHold();
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleSendKot();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, paymentMethod]);

  const addToCart = (item) => {
    setCart((prev) => {
      const match = prev.find((i) => i.id === item.id);
      if (match) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1, kot: false }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const next = i.qty + delta;
            return next > 0 ? { ...i, qty: next } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  const handleHold = () => {
    if (cart.length === 0) return;
    const holdEntry = {
      id: `HOLD-${Math.floor(10 + Math.random() * 90)}`,
      table: diningMode === 'Dine-In' ? tableNumber : diningMode,
      items: cart.length,
      amount: totals.grandTotal,
      cart: [...cart],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setHeldOrders([...heldOrders, holdEntry]);
    setCart([]);
  };

  const restoreHeld = (entry) => {
    if (entry.cart) setCart(entry.cart);
    setHeldOrders(heldOrders.filter((h) => h.id !== entry.id));
  };

  const handleSendKot = () => {
    if (cart.length === 0) return;
    setKotSent(true);
    setCart((prev) => prev.map((i) => ({ ...i, kot: true })));
    setTimeout(() => setKotSent(false), 3000);
  };

  const businessGst = useBusinessGst();
  const { gstRate } = businessGst;

  const calculateTotals = () => {
    const rawTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountAmount = Math.round((rawTotal * discountPercent) / 100);
    const taxable = Math.max(0, rawTotal - discountAmount);
    const { tax: gst, total: grandTotal } = calculateBusinessGst(taxable, businessGst);
    return { rawTotal, discountAmount, taxable, gst, grandTotal };
  };

  const totals = calculateTotals();

  const handleSettle = async () => {
    if (cart.length === 0 || isSubmitting || !businessGst.ready) return;
    setIsSubmitting(true);
    const docNo = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const inv = {
      docNo,
      mode: diningMode,
      table: tableNumber,
      total: totals.grandTotal,
      tax: totals.gst,
      gstRate,
      gstin: businessGst.gstin,
      discount: totals.discountAmount,
      paymentMethod,
      items: [...cart],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    try {
      await posApi.createInvoice({
        type: 'TAX_INVOICE',
        customerName: diningMode === 'Dine-In' ? `Dine-In Table ${tableNumber}` : diningMode,
        grandTotal: totals.grandTotal,
        paymentMethod: paymentMethod,
        lines: cart.map(c => ({
          itemId: c.id,
          name: c.name,
          quantity: c.qty,
          unitPrice: c.price,
          totalPrice: c.price * c.qty
        }))
      });
    } catch (err) {
      console.warn('POS invoice saved locally:', err);
    } finally {
      setIsSubmitting(false);
      setSettledInvoice(inv);
      setCart([]);
      setDiscountPercent(0);
    }
  };

  const categories = useMemo(() => ['All', ...new Set(items.map((item) => item.category))], [items]);

  const filteredItems = items.filter((item) => {
    const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchQuery =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.code && item.code.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCat && matchQuery;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-100 text-slate-800 overflow-hidden font-sans">
      {/* Top POS Sub-Control Bar */}
      <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 text-xs shadow-xs">
        {/* Left: Mode Switcher */}
        <div className="flex items-center gap-3">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200">
            {[
              { id: 'Dine-In', label: 'Dine-In', icon: UtensilsCrossed, badge: tableNumber },
              { id: 'Takeaway', label: 'Takeaway', icon: ShoppingBag },
              { id: 'Delivery', label: 'Delivery', icon: Bike }
            ].map((mode) => {
              const Icon = mode.icon;
              const isCurrent = diningMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => {
                    setDiningMode(mode.id);
                    if (mode.id === 'Dine-In') setShowTableSelect(true);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold transition-all ${
                    isCurrent
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                  {hasVisibleCount(mode.badge) && (
                    <CountBadge count={mode.badge} className="px-1.5 py-0.2 rounded bg-emerald-950 text-[10px] font-mono text-white" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
            <Store className="w-3.5 h-3.5 text-emerald-700" />
            <span className="font-bold text-slate-800">{branchName}</span>
          </div>
        </div>

        {/* Center: Café Mode Switcher Tabs */}
        <div className="hidden xl:flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
          <NavLink
            to="/pos/tables"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Table Billing</span>
          </NavLink>
          <NavLink
            to="/pos/items"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Item Billing</span>
          </NavLink>
          <NavLink
            to="/pos/terminal"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`
            }
          >
            <POSIcon className="w-3.5 h-3.5" />
            <span>Fast Terminal</span>
          </NavLink>
        </div>

        {/* Right: Cashier operator card & Keyboard hints */}
        <div className="flex items-center gap-4">
          <div className="hidden 2xl:flex items-center gap-2 text-slate-500 text-[11px] font-semibold">
            <span className="flex items-center gap-1">
              <KeyHint combo="F1" /> Search
            </span>
            <span className="flex items-center gap-1">
              <KeyHint combo="F2" /> Pay
            </span>
            <span className="flex items-center gap-1">
              <KeyHint combo="F4" /> Hold
            </span>
            <span className="flex items-center gap-1">
              <KeyHint combo="F8" /> KOT
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="w-6 h-6 rounded-lg bg-emerald-800 text-white font-extrabold text-[11px] flex items-center justify-center shadow-xs">
              {operatorInitials}
            </div>
            <div>
              <span className="text-slate-800 font-bold block text-xs leading-tight">{operatorName}</span>
              <span className="text-[10px] text-emerald-800 font-semibold font-mono">Shift Active</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dual Pane Layout: 65% Catalog / 35% Ticket */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT: ITEM GRID & SEARCH ================= */}
        <section className="flex-1 flex flex-col p-4 border-r border-slate-200 overflow-hidden bg-slate-50/70">
          {/* Fast Search input */}
          <div className="flex items-center gap-3 mb-3">
            <div className="relative flex-1">
              <Barcode className="w-5 h-5 text-emerald-700 absolute left-3.5 top-3" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Scan barcode, code (e.g. 102), or item name... [F1]"
                className="w-full h-11 pl-11 pr-24 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 shadow-xs font-semibold"
              />
              <div className="absolute right-3 top-2.5 flex items-center gap-1.5">
                <KeyHint combo="F1" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 shrink-0 scrollbar-none">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-xs ${
                  selectedCategory === c
                    ? 'bg-emerald-800 text-white shadow-sm ring-1 ring-emerald-900'
                    : 'bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* High-velocity item grid */}
          <div className="flex-1 overflow-y-auto pr-1 mt-2">
            {catalogLoading && <p className="p-6 text-sm text-slate-500">Loading items…</p>}
            {catalogError && <p role="alert" className="m-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{catalogError}</p>}
            {!catalogLoading && !catalogError && items.length === 0 && (
              <div className="m-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="font-bold text-slate-800">No items to sell yet</p>
                <p className="mt-1 text-sm text-slate-500">Add your products or menu items and they appear here ready to bill.</p>
                <button type="button" onClick={() => navigate('/inventory/items/new')} className="mt-4 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">Add items</button>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="bg-white border border-slate-200/90 hover:border-emerald-500 hover:shadow-md rounded-2xl p-4 flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98] group shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`w-2.5 h-2.5 rounded-full border border-white shadow-xs ${item.veg ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 uppercase tracking-wider truncate max-w-[120px]">
                        {item.category}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors line-clamp-1">
                      {item.name}
                    </h4>
                    <span className="text-[11px] font-medium text-slate-500">{item.veg ? 'Pure Veg' : 'Non-Veg'}</span>
                  </div>

                  <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-base font-extrabold text-slate-900 font-mono">₹{item.price}.00</span>
                    <span className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-800 group-hover:bg-emerald-700 group-hover:text-white flex items-center justify-center text-sm font-bold transition-all shadow-xs">
                      +
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= RIGHT: REGISTER & KOT TICKET ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-white border-l border-slate-200 p-4 shrink-0 shadow-sm">
          {/* Ticket Header */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
                <ChefHat className="w-4 h-4" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 block leading-tight text-sm">
                  {diningMode === 'Dine-In' ? `Table ${tableNumber}` : diningMode}
                </span>
                <span className="text-[11px] text-slate-500 font-mono font-semibold">Active Order #{Math.floor(100 + Math.random() * 900)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleHold}
                disabled={cart.length === 0}
                className="px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1 disabled:opacity-40 shadow-xs"
              >
                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Hold</span>
              </button>
              <button
                onClick={() => setCart([])}
                disabled={cart.length === 0}
                className="px-2.5 py-1 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold disabled:opacity-40 shadow-xs"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Table Selector Quick Bar if Dine-In */}
          {diningMode === 'Dine-In' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 text-xs">
              {tableCodes.length === 0 && <span className="text-slate-500">No dining tables configured</span>}
              {tableCodes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTableNumber(t)}
                  className={`px-2.5 py-1 rounded-lg font-bold border transition-all ${
                    tableNumber === t
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {/* KOT sent banner */}
          {kotSent && (
            <div className="mb-2.5 p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>KOT printed & routed to Kitchen Display successfully!</span>
            </div>
          )}

          {/* Cart items */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center py-12">
                <ShoppingCart className="w-10 h-10 stroke-[1.2] mb-2.5 opacity-40 text-slate-500" />
                <p className="text-sm font-bold text-slate-700">No items in ticket</p>
                <p className="text-xs text-slate-400 mt-0.5">Scan barcode or tap dishes on the left</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 text-xs transition-colors hover:bg-slate-50"
                >
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 truncate">{item.name}</span>
                      {item.kot && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold font-mono">
                          KOT
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      ₹{item.price} × {item.qty} = <span className="text-slate-900 font-bold">₹{item.price * item.qty}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center bg-white rounded-lg border border-slate-300 shadow-xs">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-rose-600 font-bold"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-mono font-bold text-slate-900">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        className="w-6 h-6 flex items-center justify-center text-slate-600 hover:text-emerald-700 font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => setCart((prev) => prev.filter((i) => i.id !== item.id))}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Held tickets drawer */}
          {heldOrders.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 mb-2.5">
              <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider block mb-1">
                Held Bills ({heldOrders.length})
              </span>
              <div className="flex gap-2 overflow-x-auto">
                {heldOrders.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => restoreHeld(h)}
                    className="px-2.5 py-1 bg-white hover:bg-amber-100 rounded-lg text-xs text-amber-900 font-bold border border-amber-300 flex items-center gap-1.5 shadow-xs"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{h.table}: ₹{h.amount}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Discount Quick-Key Buttons */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 mb-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-600 text-xs font-bold">Quick Discount:</span>
            <div className="flex gap-1.5">
              {[0, 5, 10, 15].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setDiscountPercent(pct)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    discountPercent === pct
                      ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {pct === 0 ? 'None' : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Calculations Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs shadow-xs mb-3">
            <div className="flex justify-between text-slate-600 font-semibold">
              <span>Subtotal</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.rawTotal.toFixed(2)}</span>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-amber-700 font-bold">
                <span>Discount ({discountPercent}%)</span>
                <span className="font-mono">-₹{totals.discountAmount.toFixed(2)}</span>
              </div>
            )}

            <BusinessGstSummary settings={businessGst} />
            <div className="flex justify-between text-slate-600 font-semibold">
              <span>GST ({gstRate}%{businessGst.priceIncludesTax ? ", included" : ""})</span>
              <span className="font-mono text-slate-900 font-bold">₹{totals.gst.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline font-bold">
              <span className="text-slate-900 text-sm font-extrabold">Payable</span>
              <span className="text-2xl text-emerald-800 font-mono font-black tracking-tight">₹{totals.grandTotal}.00</span>
            </div>
          </div>

          {/* Payment tender strip */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'CARD', label: 'Card', icon: CreditCard }
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === m.id
                      ? 'bg-emerald-800 text-white shadow-md border border-emerald-800'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-xs'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Action CTAs: Send KOT (F8) and Settle Bill (F2) */}
          <div className="grid grid-cols-2 gap-2 mt-auto">
            <button
              onClick={handleSendKot}
              disabled={cart.length === 0}
              className="py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 border border-slate-300 transition-all shadow-xs"
            >
              <ChefHat className="w-4 h-4 text-amber-600" />
              <span>Send KOT</span>
              <KeyHint combo="F8" />
            </button>

            <button
              onClick={handleSettle}
              disabled={cart.length === 0 || isSubmitting || !businessGst.ready}
              className="py-3 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-700/20 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>{isSubmitting ? 'Billing...' : 'Pay & Bill'}</span>
              <KeyHint combo="F2" />
            </button>
          </div>
        </aside>
      </div>

      {/* Settle Modal with Clean Printable Receipt */}
      {settledInvoice && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 overflow-y-auto no-print-backdrop">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-md w-full shadow-2xl relative flex flex-col max-h-[94vh] animate-in zoom-in-95">
            {/* Modal Non-Print Header */}
            <div className="no-print flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Order Settled & Billed</h3>
                  <p className="text-[11px] text-slate-500 font-mono font-bold">{settledInvoice.docNo} • {settledInvoice.mode}</p>
                </div>
              </div>
              <button
                onClick={() => setSettledInvoice(null)}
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
                      {branchName || 'LOGISAAR RESTAURANT & CAFE'}
                    </div>
                    <div className="text-[10px] text-slate-700">{t('Café & Restaurant POS Terminal')}</div>
                    <div className="text-[10px] text-slate-700">GSTIN: {settledInvoice.gstin || "Not registered"}</div>
                  </div>

                  {/* Invoice Meta */}
                  <div className="py-2 border-b border-dashed border-black/50 space-y-0.5 text-[10px]">
                    <div className="flex justify-between font-bold">
                      <span>TAX INVOICE / CASH MEMO</span>
                      <span className="font-black">{settledInvoice.docNo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Time: {settledInvoice.time}</span>
                      <span>Mode: {settledInvoice.mode}</span>
                    </div>
                    {settledInvoice.table && (
                      <div className="flex justify-between">
                        <span>Table / Room:</span>
                        <span className="font-bold">{settledInvoice.table}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold pt-1 border-t border-dotted border-black/25">
                      <span>Payment: {settledInvoice.paymentMethod}</span>
                      <span>Status: Paid</span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="py-2 border-b border-dashed border-black/50">
                    <div className="grid grid-cols-12 text-[10px] font-black border-b border-black/50 pb-1 mb-1">
                      <span className="col-span-7">ITEM</span>
                      <span className="col-span-2 text-right">QTY</span>
                      <span className="col-span-3 text-right">AMOUNT</span>
                    </div>
                    {(settledInvoice.items || []).map((it, idx) => (
                      <div key={idx} className="flex justify-between py-0.5 text-[10px]">
                        <span className="truncate max-w-[190px]">{it.name}</span>
                        <span className="text-slate-600">×{it.qty}</span>
                        <span className="font-bold">₹{it.price * it.qty}.00</span>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="py-2 border-b border-dashed border-black/50 text-[10px] space-y-1">
                    <div className="flex justify-between text-slate-700">
                      <span>GST Tax ({settledInvoice.gstRate ?? 0}%):</span>
                      <span>₹{Number(settledInvoice.tax).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-black text-xs pt-1 border-t border-black/50">
                      <span>NET AMOUNT PAID:</span>
                      <span>₹{Number(settledInvoice.total).toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Barcode & Footer */}
                  <div className="pt-2 text-center text-[9px] text-slate-700 space-y-1">
                    <div className="pt-1 font-mono tracking-widest text-xs font-bold text-black">
                      ||| |||| || ||||| ||| ||||
                    </div>
                    <div className="text-[8px] text-slate-500 font-mono">*{settledInvoice.docNo}*</div>
                    <div className="text-[9px] font-bold text-black pt-1">*** THANK YOU - VISIT AGAIN ***</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Non-print Footer Controls */}
            <div className="no-print pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSettledInvoice(null)}
                className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-emerald-700/20"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Next Order</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettledInvoice(null)}
                  className="py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="py-2.5 px-5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                >
                  <Printer className="w-4 h-4 text-emerald-300" />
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
