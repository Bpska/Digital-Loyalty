import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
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
  Hotel,
  Bike,
  Sparkles,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  Layers,
  ChefHat,
  X
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { posApi, inventoryApi } from '@/lib/api';

const DEFAULT_TERMINAL_ITEMS = [
  { id: '101', code: '101', name: 'Masala Chai', category: 'Hot Beverages', price: 30, stock: 48, veg: true },
  { id: '102', code: '102', name: 'South Filter Coffee', category: 'Hot Beverages', price: 40, stock: 35, veg: true },
  { id: '103', code: '103', name: 'Cold Coffee Frappe', category: 'Cold Beverages', price: 120, stock: 18, veg: true },
  { id: '105', code: '105', name: 'Paneer Butter Masala', category: 'Main Course', price: 260, stock: 15, veg: true },
  { id: '107', code: '107', name: 'Butter Tandoori Naan', category: 'Breads & Rice', price: 50, stock: 65, veg: true }
];

export default function FastBillingPosTerminal() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Mode: Dine-In, Takeaway, Room Service, Delivery
  const [diningMode, setDiningMode] = useState('Dine-In');
  const [tableNumber, setTableNumber] = useState('T-01');

  // Search & Catalog
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [items, setItems] = useState(DEFAULT_TERMINAL_ITEMS);
  const searchInputRef = useRef(null);

  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await inventoryApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item, idx) => ({
            id: item.id,
            code: String(idx + 101),
            name: item.name,
            category: item.category?.name || item.kind || 'Main Course',
            price: Number(item.mrp || item.price || 100),
            stock: item.stockBalances?.reduce((sum, b) => sum + Number(b.quantity || 0), 0) || 50,
            veg: item.isVeg !== undefined ? item.isVeg : true
          }));
          setItems(mapped);
        }
      } catch (err) {
        console.warn('Could not load inventory items for POS terminal:', err);
      }
    }
    loadCatalog();
  }, []);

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

  const calculateTotals = () => {
    const rawTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountAmount = Math.round((rawTotal * discountPercent) / 100);
    const taxable = Math.max(0, rawTotal - discountAmount);
    const gst = Math.round(taxable * 0.05); // 5% GST on Restaurant
    const grandTotal = taxable + gst;
    return { rawTotal, discountAmount, taxable, gst, grandTotal };
  };

  const totals = calculateTotals();

  const handleSettle = async () => {
    const inv = {
      docNo: `FAST-${Math.floor(1000 + Math.random() * 9000)}`,
      mode: diningMode,
      table: tableNumber,
      total: totals.grandTotal,
      paymentMethod,
      time: new Date().toLocaleTimeString()
    };
    try {
      await posApi.createInvoice({
        type: 'TAX_INVOICE',
        customerName: `${diningMode} - ${tableNumber}`,
        grandTotal: totals.grandTotal,
        paymentMethod: paymentMethod,
        lines: cart.map(c => ({ itemId: c.id, quantity: c.qty, unitPrice: c.price, totalPrice: c.price * c.qty }))
      });
    } catch (err) {
      console.warn('Could not persist invoice to database:', err);
    }
    setSettledInvoice(inv);
    setCart([]);
    setDiscountPercent(0);
  };

  const filteredItems = items.filter((item) => {
    const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchQuery =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.code && item.code.includes(searchQuery));
    return matchCat && matchQuery;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Top POS Control Bar */}
      <header className="h-12 bg-slate-950 border-b border-slate-800 px-3 flex items-center justify-between shrink-0 text-xs">
        {/* Left: Mode Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800">
            {[
              { id: 'Dine-In', label: 'Dine-In', icon: UtensilsCrossed, badge: tableNumber },
              { id: 'Takeaway', label: 'Takeaway', icon: ShoppingBag },
              { id: 'Room Service', label: 'Room Service', icon: Hotel },
              { id: 'Delivery', label: 'Delivery', icon: Bike }
            ].map((mode) => {
              const Icon = mode.icon;
              const isCurrent = diningMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setDiningMode(mode.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-all ${
                    isCurrent
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                  {mode.badge && (
                    <span className="px-1 py-0.2 rounded bg-black/30 text-[10px] font-mono">
                      {mode.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-400">
            <span className="text-white font-medium">{activeBranch.name}</span>
          </div>
        </div>

        {/* Right: Cashier operator card & Keyboard hints */}
        <div className="flex items-center gap-3">
          <div className="hidden 2xl:flex items-center gap-2 text-slate-400 text-[11px]">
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

          <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="w-5 h-5 rounded-full bg-teal-500/20 text-teal-300 font-bold text-[10px] flex items-center justify-center">
              AM
            </div>
            <div>
              <span className="text-slate-200 font-semibold block text-[11px] leading-tight">Amit (Shift #4)</span>
              <span className="text-[10px] text-slate-400 font-mono">Drawer: ₹18,450</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dual Pane Layout: 65% Catalog / 35% Ticket */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT: ITEM GRID & SEARCH ================= */}
        <section className="flex-1 flex flex-col p-3 border-r border-slate-800 overflow-hidden bg-slate-900/60">
          {/* Fast Search input */}
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Barcode className="w-5 h-5 text-teal-400 absolute left-3 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Scan barcode, code (e.g. 102), or item name... [F1]"
                className="w-full h-10 pl-10 pr-24 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 font-medium"
              />
              <div className="absolute right-2.5 top-2 flex items-center gap-1">
                <KeyHint combo="F1" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
              <button className="px-3 py-1.5 rounded bg-teal-600 text-white font-semibold">Kitchen POS</button>
              <button className="px-3 py-1.5 rounded text-slate-400 hover:text-white">Retail / Care</button>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 shrink-0 scrollbar-none">
            {['All', 'Hot Beverages', 'Cold Beverages', 'Main Course', 'Breads & Rice', 'Quick Snacks', 'Combos'].map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === c
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* High-velocity item grid */}
          <div className="flex-1 overflow-y-auto pr-1 mt-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="bg-slate-950 border border-slate-800 hover:border-teal-500/70 rounded-xl p-3 flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98] group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${item.veg ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        #{item.code}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white group-hover:text-teal-300 line-clamp-1">
                      {item.name}
                    </h4>
                    <span className="text-[10px] text-slate-400">{item.category}</span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-sm font-bold text-teal-300 font-mono">₹{item.price}.00</span>
                    <span className="w-5 h-5 rounded bg-teal-600/20 text-teal-400 group-hover:bg-teal-600 group-hover:text-white flex items-center justify-center text-xs font-bold transition-colors">
                      +
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= RIGHT: REGISTER & KOT TICKET ================= */}
        <aside className="w-[370px] lg:w-[410px] flex flex-col bg-slate-950 border-l border-slate-800 p-3 shrink-0">
          {/* Ticket Header */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 mb-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-teal-400" />
              <div>
                <span className="font-bold text-white block leading-tight">
                  {diningMode === 'Dine-In' ? `Table ${tableNumber}` : diningMode}
                </span>
                <span className="text-[10px] text-slate-400">Order #KOT-0914</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleHold}
                disabled={cart.length === 0}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center gap-1 disabled:opacity-40"
              >
                <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                <span>Hold</span>
              </button>
              <button
                onClick={() => setCart([])}
                disabled={cart.length === 0}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-red-950 hover:text-red-300 text-slate-300 text-[11px] font-medium disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          {/* KOT sent banner */}
          {kotSent && (
            <div className="mb-2 p-2 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4" />
              <span>KOT printed to Kitchen Display successfully!</span>
            </div>
          )}

          {/* Cart items */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center py-12">
                <ShoppingCart className="w-9 h-9 stroke-[1.2] mb-2 opacity-50" />
                <p className="text-xs font-semibold">No items in ticket</p>
                <p className="text-[11px] text-slate-600">Scan barcode or tap dishes</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-white truncate">{item.name}</span>
                      {item.kot && (
                        <span className="text-[9px] px-1 py-0.2 bg-teal-500/20 text-teal-300 rounded font-mono">
                          KOT
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      ₹{item.price} × {item.qty} = <span className="text-teal-300 font-bold">₹{item.price * item.qty}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <div className="flex items-center bg-slate-950 rounded border border-slate-800">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono font-bold text-white">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      onClick={() => setCart((prev) => prev.filter((i) => i.id !== item.id))}
                      className="p-1 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Held tickets drawer */}
          {heldOrders.length > 0 && (
            <div className="bg-amber-950/20 border border-amber-900/40 rounded-lg p-2 mb-2">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
                Held Bills ({heldOrders.length})
              </span>
              <div className="flex gap-1.5 overflow-x-auto">
                {heldOrders.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => restoreHeld(h)}
                    className="px-2 py-1 bg-amber-900/40 hover:bg-amber-800/60 rounded text-[10px] text-amber-200 font-semibold border border-amber-800/40 flex items-center gap-1"
                  >
                    <PlayCircle className="w-3 h-3 text-amber-400" />
                    <span>{h.table}: ₹{h.amount}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Discount Quick-Key Buttons */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 mb-2 flex items-center justify-between text-xs">
            <span className="text-slate-400 text-[11px] font-medium">Quick Discount:</span>
            <div className="flex gap-1">
              {[0, 5, 10, 15].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setDiscountPercent(pct)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                    discountPercent === pct
                      ? 'bg-amber-500 text-black'
                      : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {pct === 0 ? 'None' : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Calculations Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal</span>
              <span className="font-mono text-slate-200">₹{totals.rawTotal.toFixed(2)}</span>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-amber-400 font-semibold">
                <span>Discount ({discountPercent}%)</span>
                <span className="font-mono">-₹{totals.discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-400">
              <span>GST (5% Restaurant)</span>
              <span className="font-mono text-slate-200">₹{totals.gst.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-800 pt-1 flex justify-between items-baseline font-bold">
              <span className="text-white text-sm">Payable</span>
              <span className="text-xl text-teal-300 font-mono">₹{totals.grandTotal}.00</span>
            </div>
          </div>

          {/* Payment tender strip */}
          <div className="grid grid-cols-3 gap-1.5 my-2">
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
                  className={`py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === m.id
                      ? 'bg-teal-600 text-white shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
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
              className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <ChefHat className="w-4 h-4 text-amber-400" />
              <span>Send KOT</span>
              <KeyHint combo="F8" />
            </button>

            <button
              onClick={handleSettle}
              disabled={cart.length === 0}
              className="py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-teal-950/40 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Pay & Bill</span>
              <KeyHint combo="F2" />
            </button>
          </div>
        </aside>
      </div>

      {/* Settle Modal */}
      {settledInvoice && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center">
            <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Bill Settled</h3>
            <p className="text-xs text-slate-400 mt-1 font-mono">{settledInvoice.docNo} • {settledInvoice.mode}</p>
            <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Method:</span>
                <span className="text-teal-300 font-bold">{settledInvoice.paymentMethod}</span>
              </div>
              <div className="flex justify-between font-bold text-white text-sm pt-1 border-t border-slate-800">
                <span>Total:</span>
                <span className="text-teal-300">₹{settledInvoice.total}.00</span>
              </div>
            </div>
            <button
              onClick={() => setSettledInvoice(null)}
              className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-xs"
            >
              Done (New Order)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
