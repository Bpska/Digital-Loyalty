import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/store/mockSessionStore';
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
  RotateCcw
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { posApi, inventoryApi } from '@/lib/api';

const DEFAULT_CATALOG_ITEMS = [
  { id: '101', name: 'Masala Chai', category: 'Hot Beverages', price: 30, gst: 5, stock: 48, veg: true },
  { id: '102', name: 'Special Filter Coffee', category: 'Hot Beverages', price: 40, gst: 5, stock: 35, veg: true },
  { id: '103', name: 'Cold Coffee with Ice Cream', category: 'Cold Drinks', price: 120, gst: 5, stock: 24, veg: true },
  { id: '105', name: 'Paneer Butter Masala', category: 'Main Course', price: 260, gst: 5, stock: 18, veg: true }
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
  const { getActiveBranch, isOnline } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [catalogItems, setCatalogItems] = useState(DEFAULT_CATALOG_ITEMS);
  const searchInputRef = useRef(null);

  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await inventoryApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category?.name || item.kind || 'Main Course',
            price: Number(item.mrp || item.price || 50),
            gst: 5,
            stock: item.stockBalances?.reduce((sum, b) => sum + Number(b.quantity || 0), 0) || 50,
            veg: item.isVeg !== undefined ? item.isVeg : true
          }));
          setCatalogItems(mapped);
        }
      } catch (e) {
        console.warn('Could not load catalog for counter billing:', e);
      }
    }
    loadCatalog();
  }, []);

  // Cart starts clean and empty
  const [cart, setCart] = useState([]);
  const [heldBills, setHeldBills] = useState([
    { id: 'HOLD-01', time: '14:15', items: 3, total: 340, customer: 'Walk-in Table' }
  ]);

  // Customer Loyalty
  const [customerPhone, setCustomerPhone] = useState('9876543210');
  const [customerInfo, setCustomerInfo] = useState({ name: 'Rajesh Kumar', points: 240, tier: 'Gold' });
  const [pointsRedeemed, setPointsRedeemed] = useState(0);

  // Payment Tender
  const [tenderMethod, setTenderMethod] = useState('UPI'); // CASH, UPI, CARD, SPLIT
  const [cashReceived, setCashReceived] = useState(200);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [lastInvoice, setLastInvoice] = useState(null);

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
        if (cart.length > 0) handleSettleBill();
      } else if (e.key === 'Escape') {
        setSearchQuery('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, cashReceived, tenderMethod]);

  // Cart operations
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

  const handleSettleBill = async () => {
    const invoiceNum = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const billData = {
      docNo: invoiceNum,
      time: new Date().toLocaleTimeString(),
      items: cart,
      grandTotal,
      method: tenderMethod,
      customer: customerInfo?.name || 'Walk-in Guest'
    };
    try {
      await posApi.createInvoice({
        type: 'TAX_INVOICE',
        customerName: customerInfo?.name || 'Walk-in Counter Guest',
        grandTotal,
        paymentMethod: tenderMethod,
        lines: cart.map(c => ({ itemId: c.id, quantity: c.qty, unitPrice: c.price, totalPrice: c.price * c.qty }))
      });
    } catch (err) {
      console.warn('Could not persist counter bill to database:', err);
    }
    setLastInvoice(billData);
    setShowPaymentSuccess(true);
    setCart([]);
    setPointsRedeemed(0);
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
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Top Quick Status Bar */}
      <div className="h-10 bg-slate-950/70 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 text-xs">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-teal-400 font-semibold">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            Live Register #01
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 font-mono">GSTIN: {activeBranch?.gstin || '21AAACK1429B1Z8'}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <span>Orders Today: <strong className="text-white">142</strong></span>
            <span>•</span>
            <span>Shift Sales: <strong className="text-teal-300">₹48,920</strong></span>
          </div>

          {heldBills.length > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded border border-amber-500/20">
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Held Bills ({heldBills.length})</span>
              <KeyHint combo="F7" />
            </div>
          )}
        </div>
      </div>

      {/* Main Split Layout: 62% Catalog / 38% Bill Register */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= LEFT SECTION (62%): CATALOG & SEARCH ================= */}
        <section className="flex-1 flex flex-col border-r border-slate-800 p-3 overflow-hidden bg-slate-900/60">
          {/* Search & Barcode Scan Input Bar */}
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Barcode className="w-5 h-5 text-teal-400 absolute left-3 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item or scan barcode (F2)..."
                className="w-full h-10 pl-10 pr-20 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 font-medium"
              />
              <div className="absolute right-2.5 top-2 flex items-center gap-1">
                <KeyHint combo="F2" />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center bg-slate-950 rounded-lg border border-slate-800 p-0.5 text-xs">
              <button className="px-3 py-1.5 rounded-md bg-teal-600 text-white font-medium flex items-center gap-1.5">
                <Barcode className="w-3.5 h-3.5" />
                <span>Barcode</span>
              </button>
              <button className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white font-medium flex items-center gap-1.5">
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
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-950/80 text-slate-300 hover:bg-slate-800 border border-slate-800/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1 rounded ${isSelected ? 'bg-black/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
                    {cat.shortcut}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Speed Keys Strip */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2 mb-3 shrink-0">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 px-1 font-semibold uppercase tracking-wider">
              <span className="flex items-center gap-1 text-teal-400">
                <Sparkles className="w-3 h-3" /> Frequent Tap Speed Keys
              </span>
              <span>1-click punch</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {catalogItems.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="bg-slate-800/90 hover:bg-teal-900/40 hover:border-teal-500/50 border border-slate-700/60 rounded-md p-1.5 text-left transition-all active:scale-95 flex flex-col justify-between h-14"
                >
                  <div className="text-[11px] font-semibold text-slate-200 truncate">{item.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-teal-300 font-mono font-bold">₹{item.price}</span>
                    <span className="text-[9px] text-slate-400">#{item.id}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Catalog Item Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="group bg-slate-950 border border-slate-800 hover:border-teal-500/60 rounded-xl p-2.5 flex flex-col justify-between cursor-pointer transition-all hover:shadow-lg hover:shadow-teal-950/20 active:scale-[0.98]"
                >
                  <div>
                    <div className="h-24 w-full rounded-lg bg-slate-800 mb-2 overflow-hidden relative">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                        <span className={`w-2.5 h-2.5 rounded-full ${item.veg ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span className="text-[10px] font-mono px-1 py-0.2 bg-black/70 text-white rounded">
                          #{item.id}
                        </span>
                      </div>
                      <span className="absolute bottom-1 right-1 text-[10px] bg-slate-900/80 text-slate-300 px-1.5 py-0.5 rounded">
                        {item.stock} left
                      </span>
                    </div>

                    <h4 className="text-xs font-semibold text-white group-hover:text-teal-300 line-clamp-1 transition-colors">
                      {item.name}
                    </h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">{item.category} • {item.gst}% GST</p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-sm font-bold text-teal-300 font-mono">₹{item.price}.00</span>
                    <button className="w-6 h-6 rounded bg-teal-600/30 text-teal-300 hover:bg-teal-600 hover:text-white flex items-center justify-center transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION (38%): ACTIVE BILL REGISTER ================= */}
        <aside className="w-[380px] lg:w-[420px] flex flex-col bg-slate-950 border-l border-slate-800 p-3 shrink-0">
          {/* Register Header & Customer Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 mb-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-teal-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Active Register</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleHoldBill}
                  disabled={cart.length === 0}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center gap-1 disabled:opacity-40"
                  title="Hold current bill (F7)"
                >
                  <PauseCircle className="w-3 h-3 text-amber-400" />
                  <span>Hold</span>
                </button>
                <button
                  onClick={clearCart}
                  disabled={cart.length === 0}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-red-950 hover:text-red-300 text-slate-300 text-[11px] font-medium flex items-center gap-1 disabled:opacity-40"
                  title="Clear bill (Esc)"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Customer loyalty strip */}
            <div className="flex items-center gap-2 bg-slate-950 p-2 rounded-lg border border-slate-800">
              <User className="w-4 h-4 text-slate-400" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white truncate">{customerInfo.name}</span>
                  <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                    {customerInfo.tier} • {customerInfo.points} Pts
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono">+91 {customerPhone}</div>
              </div>
              {customerInfo.points > 0 && pointsRedeemed === 0 && (
                <button
                  onClick={() => setPointsRedeemed(Math.min(customerInfo.points, 50))}
                  className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-black text-[10px] font-bold border border-amber-500/30 transition-colors"
                >
                  Redeem 50
                </button>
              )}
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mb-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center py-12">
                <ShoppingCart className="w-10 h-10 stroke-[1.2] mb-2 opacity-50" />
                <p className="text-xs font-medium">Cart is empty</p>
                <p className="text-[11px] text-slate-600 mt-0.5">Scan barcode or click items to add</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs hover:border-slate-700 transition-colors"
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="font-medium text-slate-200 truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      ₹{item.price} x {item.qty} = <span className="text-teal-300 font-bold">₹{item.price * item.qty}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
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
                      onClick={() => removeFromCart(item.id)}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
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
            <div className="bg-amber-950/20 border border-amber-900/40 rounded-lg p-2 mb-2">
              <div className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider mb-1">
                Paused Bills ({heldBills.length})
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {heldBills.map((held) => (
                  <button
                    key={held.id}
                    onClick={() => restoreHeldBill(held)}
                    className="px-2 py-1 bg-amber-900/40 hover:bg-amber-800/60 rounded text-[10px] text-amber-200 font-medium whitespace-nowrap flex items-center gap-1 border border-amber-800/50"
                  >
                    <PlayCircle className="w-3 h-3 text-amber-400" />
                    <span>{held.id}: ₹{held.total}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bill Summary Calculations */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Item Subtotal ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
              <span className="font-mono text-slate-300">₹{subtotal.toFixed(2)}</span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-amber-400">
                <span>Loyalty Discount ({pointsRedeemed} pts)</span>
                <span className="font-mono">-₹{discount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-400">
              <span>GST (2.5% CGST + 2.5% SGST)</span>
              <span className="font-mono text-slate-300">₹{tax.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-800 pt-1.5 flex justify-between items-baseline">
              <span className="text-sm font-bold text-white">Grand Total</span>
              <span className="text-xl font-bold text-teal-300 font-mono">₹{grandTotal}.00</span>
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
                  className={`py-2 px-1 rounded-lg text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-md shadow-teal-900/30'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-850 hover:text-white border border-slate-800'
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
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 mb-2 text-xs flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px]">Recd:</span>
                <input
                  type="number"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(Number(e.target.value))}
                  className="w-16 h-7 px-1.5 bg-slate-950 border border-slate-700 rounded text-right font-mono font-bold text-white text-xs"
                />
              </div>

              <div className="flex gap-1">
                {[100, 200, 500].map((note) => (
                  <button
                    key={note}
                    onClick={() => setCashReceived(note)}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-300"
                  >
                    ₹{note}
                  </button>
                ))}
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Change:</span>
                <span className="font-mono font-bold text-teal-300">₹{changeDue}</span>
              </div>
            </div>
          )}

          {/* Settle & Print Final CTA */}
          <button
            onClick={handleSettleBill}
            disabled={cart.length === 0}
            className="w-full h-12 bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-950/40 transition-all active:scale-[0.99]"
          >
            <Printer className="w-4 h-4" />
            <span>Pay & Print Invoice</span>
            <KeyHint combo="F12" />
          </button>
        </aside>
      </div>

      {/* Payment Success Modal */}
      {showPaymentSuccess && lastInvoice && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Invoice Generated Successfully</h3>
            <p className="text-xs text-slate-400 mt-1 font-mono">{lastInvoice.docNo} • {lastInvoice.time}</p>

            <div className="my-4 p-3 bg-slate-950 rounded-xl border border-slate-800 text-left text-xs space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Guest:</span>
                <span className="text-white">{lastInvoice.customer}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Payment Mode:</span>
                <span className="text-teal-300 font-bold">{lastInvoice.method}</span>
              </div>
              <div className="border-t border-slate-800 pt-1.5 flex justify-between font-bold text-sm">
                <span className="text-white">Amount Paid:</span>
                <span className="text-teal-300">₹{lastInvoice.grandTotal}.00</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowPaymentSuccess(false)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                  setShowPaymentSuccess(false);
                }}
                className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Thermal Print</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
