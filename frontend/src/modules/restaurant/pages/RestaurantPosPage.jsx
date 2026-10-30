import React, { useState, useEffect, useMemo } from 'react';
import {
  UtensilsCrossed,
  Coffee,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  QrCode,
  CreditCard,
  Banknote,
  Split,
  ChevronRight,
  Flame,
  CheckCircle2,
  Clock,
  User,
  X,
  Layers,
  ArrowRight,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/store/authStore';

const CATEGORIES = [
  { id: 'all', label: 'All Items', icon: UtensilsCrossed },
  { id: 'coffee', label: 'Hot & Cold Coffee', icon: Coffee },
  { id: 'beverages', label: 'Teas & Shakes', icon: Coffee },
  { id: 'bakery', label: 'Pastries & Bakery', icon: UtensilsCrossed },
  { id: 'quick_bites', label: 'Quick Bites & Snacks', icon: UtensilsCrossed },
  { id: 'mains', label: 'Bowls & Mains', icon: UtensilsCrossed },
  { id: 'desserts', label: 'Desserts', icon: Sparkles }
];

const DEFAULT_MENU = [
  { id: 'item-1', name: 'Artisan Espresso', category: 'coffee', price: 160, isVeg: true, prepTime: '3 min', desc: 'Double shot 100% Arabica' },
  { id: 'item-2', name: 'Oat Milk Flat White', category: 'coffee', price: 240, isVeg: true, prepTime: '4 min', desc: 'Smooth microfoam with organic oat milk' },
  { id: 'item-3', name: 'Cold Brew Nitro Reserve', category: 'coffee', price: 260, isVeg: true, prepTime: '2 min', desc: '18-hour slow steep with velvety crema' },
  { id: 'item-4', name: 'Signature Cappuccino', category: 'coffee', price: 210, isVeg: true, prepTime: '4 min', desc: 'Espresso topped with dense textured milk' },
  { id: 'item-5', name: 'Matcha Green Tea Latte', category: 'beverages', price: 250, isVeg: true, prepTime: '5 min', desc: 'Uji ceremonial grade with steamed milk' },
  { id: 'item-6', name: 'Butter Croissant', category: 'bakery', price: 180, isVeg: true, prepTime: '2 min', desc: 'Flaky 100% French cultured butter' },
  { id: 'item-7', name: 'Avocado Sourdough Toast', category: 'quick_bites', price: 320, isVeg: true, prepTime: '8 min', desc: 'Hass avocado, chili flakes, feta crumbles' },
  { id: 'item-8', name: 'Truffle Mushroom Melt Panini', category: 'quick_bites', price: 380, isVeg: true, prepTime: '10 min', desc: 'Wild portobello, truffle butter, aged cheddar' },
  { id: 'item-9', name: 'Peri Peri Grilled Chicken Bowl', category: 'mains', price: 440, isVeg: false, prepTime: '14 min', desc: 'Herb quinoa, charred corn, tender chicken breast' },
  { id: 'item-10', name: 'Classic Tiramisu Cup', category: 'desserts', price: 280, isVeg: true, prepTime: '1 min', desc: 'Mascarpone, savoiardi soaked in espresso' }
];

const MODIFIERS = [
  { id: 'mod-1', name: 'Oat Milk Substitute', price: 40 },
  { id: 'mod-2', name: 'Almond Milk Substitute', price: 45 },
  { id: 'mod-3', name: 'Extra Espresso Shot', price: 50 },
  { id: 'mod-4', name: 'Madagascar Vanilla Syrup', price: 35 },
  { id: 'mod-5', name: 'Sugar Free Stevia', price: 0 }
];

export default function RestaurantPosPage() {
  const { user } = useAuthStore();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orderMode, setOrderMode] = useState('DINE_IN'); // DINE_IN | TAKEAWAY | DELIVERY
  const [selectedTable, setSelectedTable] = useState('T-04');
  const [guestCount, setGuestCount] = useState(2);
  const [cart, setCart] = useState([]);
  const [tables, setTables] = useState([]);
  const [isModifierOpen, setIsModifierOpen] = useState(false);
  const [activeItemForModifier, setActiveItemForModifier] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState([]);
  const [activeCourse, setActiveCourse] = useState('Main');
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [cashGiven, setCashGiven] = useState('');
  const [splitCount, setSplitCount] = useState(2);
  const [upiData, setUpiData] = useState(null);
  const [kotSent, setKotSent] = useState(false);

  // Load live dining tables
  useEffect(() => {
    restaurantApi.getFloorPlan().then((res) => {
      if (res?.tables && res.tables.length > 0) {
        setTables(res.tables);
      } else {
        setTables([
          { code: 'T-01', name: 'Window Booth 1', capacity: 4, status: 'AVAILABLE' },
          { code: 'T-02', name: 'Window Booth 2', capacity: 4, status: 'OCCUPIED' },
          { code: 'T-03', name: 'Patio Round 1', capacity: 2, status: 'AVAILABLE' },
          { code: 'T-04', name: 'Patio Round 2', capacity: 2, status: 'AVAILABLE' },
          { code: 'T-05', name: 'Center Community', capacity: 8, status: 'AVAILABLE' },
          { code: 'T-06', name: 'Bar Counter Stool 1', capacity: 1, status: 'AVAILABLE' }
        ]);
      }
    });
  }, []);

  // Sync to dual-monitor Customer Display via BroadcastChannel
  useEffect(() => {
    try {
      const channel = new BroadcastChannel('heylane_customer_display');
      const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
      const cgst = subtotal * 0.025;
      const sgst = subtotal * 0.025;
      const total = subtotal + cgst + sgst;

      channel.postMessage({
        type: 'CART_UPDATE',
        cart,
        subtotal,
        cgst,
        sgst,
        total,
        orderMode,
        table: selectedTable
      });
      return () => channel.close();
    } catch {}
  }, [cart, orderMode, selectedTable]);

  const filteredMenu = useMemo(() => {
    return DEFAULT_MENU.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Cart operations
  const handleAddToCart = (item) => {
    // If coffee, prompt modifier drawer
    if (item.category === 'coffee') {
      setActiveItemForModifier(item);
      setSelectedModifiers([]);
      setIsModifierOpen(true);
      return;
    }

    addToCartDirect(item, []);
  };

  const addToCartDirect = (item, modifiers = []) => {
    const modTotal = modifiers.reduce((acc, m) => acc + m.price, 0);
    const unitPrice = item.price + modTotal;
    const existingIndex = cart.findIndex(
      (c) => c.id === item.id && JSON.stringify(c.modifiers) === JSON.stringify(modifiers)
    );

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].qty += 1;
      setCart(updated);
    } else {
      setCart([
        ...cart,
        {
          id: item.id,
          name: item.name,
          basePrice: item.price,
          unitPrice,
          qty: 1,
          modifiers,
          course: activeCourse,
          isFired: true
        }
      ]);
    }
  };

  const handleConfirmModifier = () => {
    if (activeItemForModifier) {
      addToCartDirect(activeItemForModifier, selectedModifiers);
      setIsModifierOpen(false);
      setActiveItemForModifier(null);
      setSelectedModifiers([]);
    }
  };

  const updateQty = (index, delta) => {
    const updated = [...cart];
    const newQty = updated[index].qty + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index].qty = newQty;
    }
    setCart(updated);
  };

  const toggleCourseFire = (index) => {
    const updated = [...cart];
    updated[index].isFired = !updated[index].isFired;
    setCart(updated);
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const cgst = Math.round(subtotal * 0.025 * 100) / 100;
  const sgst = Math.round(subtotal * 0.025 * 100) / 100;
  const grandTotal = Math.round((subtotal + cgst + sgst) * 100) / 100;

  // Handle Send to Kitchen (KOT)
  const handleFireKot = async () => {
    setKotSent(true);
    setTimeout(() => setKotSent(false), 2500);
  };

  // Generate UPI QR
  const handleOpenUpi = async () => {
    const res = await restaurantApi.getUpiQr({
      amount: grandTotal.toFixed(2),
      tableCode: selectedTable,
      orderId: `HL-${Date.now().toString().slice(-6)}`
    });
    setUpiData(
      res || {
        upiUri: `upi://pay?pa=billing@heylane&pn=HeyLane+Cafe&am=${grandTotal.toFixed(2)}&cu=INR&tn=Table_${selectedTable}`,
        amount: grandTotal.toFixed(2),
        payeeVpa: 'billing@heylane'
      }
    );
    setShowUpiModal(true);
  };

  const handleCheckout = () => {
    setShowReceiptModal(true);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-slate-900 text-slate-100 font-sans">
      {/* ── Left & Center: Menu & POS Catalog ── */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-slate-800">
        {/* Top Control Bar */}
        <div className="h-14 px-4 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          {/* Order Channel Switcher */}
          <div className="flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-semibold">
            <button
              onClick={() => setOrderMode('DINE_IN')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                orderMode === 'DINE_IN'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dine-In
            </button>
            <button
              onClick={() => setOrderMode('TAKEAWAY')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                orderMode === 'TAKEAWAY'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Takeaway
            </button>
            <button
              onClick={() => setOrderMode('DELIVERY')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                orderMode === 'DELIVERY'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Delivery
            </button>
          </div>

          {/* Table / Diner Picker */}
          {orderMode === 'DINE_IN' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Table:</span>
              <select
                value={selectedTable}
                onChange={(e) => setSelectedTable(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-orange-400 font-bold text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
              >
                {tables.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code} - {t.name} ({t.capacity}p)
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-7 bg-transparent text-center font-bold text-slate-200 focus:outline-none"
                />
                <span className="text-slate-500 text-[10px]">pax</span>
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search cafe items (F3)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Categories Scroller */}
        <div className="px-4 py-2 bg-slate-950/30 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Item Cards Grid */}
        <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredMenu.map((item) => (
            <div
              key={item.id}
              onClick={() => handleAddToCart(item)}
              className="group relative bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 hover:border-orange-500/60 rounded-2xl p-3.5 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40 select-none"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full border ${
                      item.isVeg ? 'border-emerald-500 bg-emerald-500/20' : 'border-rose-500 bg-rose-500/20'
                    }`}
                  />
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{item.prepTime}</span>
                  </div>
                </div>

                <h3 className="font-bold text-sm text-slate-100 group-hover:text-orange-400 transition-colors line-clamp-1">
                  {item.name}
                </h3>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{item.desc}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex items-center justify-between">
                <span className="text-base font-extrabold text-orange-400">₹{item.price}</span>
                <span className="p-1.5 rounded-xl bg-slate-700/60 group-hover:bg-orange-500 text-slate-300 group-hover:text-white transition-all">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right Panel: Order Drawer & Check Out ── */}
      <div className="w-96 bg-slate-950 flex flex-col shrink-0 border-l border-slate-800">
        {/* Order Header */}
        <div className="p-3.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Active Ticket</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                {orderMode}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {orderMode === 'DINE_IN' ? `${selectedTable} • ${guestCount} Guests` : 'Quick Takeaway Ticket'}
            </p>
          </div>

          {cart.length > 0 && (
            <button
              onClick={() => setCart([])}
              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
              title="Clear Cart"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Course Paging Bar */}
        <div className="px-3 py-1.5 bg-slate-900/50 border-b border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-400 font-medium">Tag New Items To:</span>
          <div className="flex items-center gap-1 font-semibold text-[11px]">
            {['Starter', 'Main', 'Dessert', 'Drink'].map((course) => (
              <button
                key={course}
                onClick={() => setActiveCourse(course)}
                className={`px-2 py-0.5 rounded-md transition-all ${
                  activeCourse === course
                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {course}
              </button>
            ))}
          </div>
        </div>

        {/* Cart Item Lines */}
        <div className="flex-1 p-3 overflow-y-auto space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <Coffee className="w-10 h-10 stroke-[1.5] mb-2 opacity-40 text-orange-500" />
              <p className="text-xs font-semibold text-slate-400">Your ticket is currently empty</p>
              <p className="text-[11px] text-slate-500 mt-1">Tap items from the left menu to start billing</p>
            </div>
          ) : (
            cart.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="bg-slate-900 border border-slate-800/80 rounded-xl p-2.5 flex flex-col gap-1.5 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                        {item.course}
                      </span>
                      <h4 className="font-semibold text-xs text-slate-100 truncate">{item.name}</h4>
                    </div>

                    {item.modifiers && item.modifiers.length > 0 && (
                      <p className="text-[10px] text-orange-400/90 mt-0.5 truncate">
                        + {item.modifiers.map((m) => m.name).join(', ')}
                      </p>
                    )}
                  </div>

                  <span className="font-bold text-xs text-slate-100 shrink-0">
                    ₹{item.unitPrice * item.qty}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                  <button
                    onClick={() => toggleCourseFire(index)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 transition-all ${
                      item.isFired
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    <Flame className="w-2.5 h-2.5" />
                    {item.isFired ? 'Fire Now' : 'On Hold'}
                  </button>

                  <div className="flex items-center gap-2 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60">
                    <button
                      onClick={() => updateQty(index, -1)}
                      className="p-1 hover:bg-slate-700 text-slate-300 rounded"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-white min-w-4 text-center">{item.qty}</span>
                    <button
                      onClick={() => updateQty(index, 1)}
                      className="p-1 hover:bg-slate-700 text-slate-300 rounded"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bill Summary & Actions */}
        {cart.length > 0 && (
          <div className="p-3.5 bg-slate-900 border-t border-slate-800 space-y-2.5">
            {/* Calculation rows */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>CGST (2.5%)</span>
                <span>₹{cgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>SGST (2.5%)</span>
                <span>₹{sgst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-white pt-1.5 border-t border-slate-800">
                <span>Grand Total</span>
                <span className="text-orange-400">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={handleFireKot}
                disabled={kotSent}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                {kotSent ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">KOT Fired!</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    <span>Print & Send KOT</span>
                  </>
                )}
              </button>

              <button
                onClick={handleOpenUpi}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <QrCode className="w-3.5 h-3.5 text-teal-400" />
                <span>UPI QR Pay</span>
              </button>
            </div>

            {/* Primary Settle & Pay Button */}
            <button
              onClick={handleCheckout}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-950/50 transition-all"
            >
              <CreditCard className="w-4 h-4" />
              <span>Settle Bill & Print Invoice (₹{grandTotal.toFixed(2)})</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Modal 1: Modifier Choice Drawer ── */}
      {isModifierOpen && activeItemForModifier && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-base text-white">{activeItemForModifier.name}</h3>
                <p className="text-xs text-slate-400">Select customizations & milk alternatives</p>
              </div>
              <button
                onClick={() => setIsModifierOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-2 max-h-64 overflow-y-auto">
              {MODIFIERS.map((mod) => {
                const isChecked = selectedModifiers.some((m) => m.id === mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-orange-500/10 border-orange-500 text-orange-300'
                        : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedModifiers(selectedModifiers.filter((m) => m.id !== mod.id));
                          } else {
                            setSelectedModifiers([...selectedModifiers, mod]);
                          }
                        }}
                        className="rounded border-slate-700 text-orange-500 focus:ring-orange-500"
                      />
                      <span>{mod.name}</span>
                    </div>
                    <span className="text-xs font-bold text-orange-400">
                      {mod.price > 0 ? `+₹${mod.price}` : 'Free'}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsModifierOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Skip
              </button>
              <button
                onClick={handleConfirmModifier}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 font-bold text-xs text-white shadow-md shadow-orange-950/40"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal 2: Dynamic UPI QR Code Modal ── */}
      {showUpiModal && upiData && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-2xl p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-white">Scan & Pay via UPI</h3>
            <p className="text-xs text-slate-400 mt-0.5">NPCI Compliant Dynamic QR for Table {selectedTable}</p>

            <div className="my-5 p-4 bg-white rounded-2xl inline-block shadow-inner">
              {/* Simulated QR block with visual pattern */}
              <div className="w-48 h-48 bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-center text-center text-white">
                <QrCode className="w-24 h-24 text-teal-400 mb-2" />
                <span className="text-[10px] font-mono text-slate-300">₹{upiData.amount}</span>
                <span className="text-[8px] font-mono text-slate-400 mt-0.5 truncate max-w-full">
                  {upiData.payeeVpa}
                </span>
              </div>
            </div>

            <p className="text-xs text-orange-400 font-bold mb-4">Amount to Pay: ₹{upiData.amount}</p>

            <div className="flex gap-2">
              <button
                onClick={() => setShowUpiModal(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowUpiModal(false);
                  setShowReceiptModal(true);
                }}
                className="flex-1 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold text-xs"
              >
                Mark Paid
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal 3: Receipt & Tender Modal ── */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-orange-400" />
                <h3 className="font-bold text-base text-white">Settlement & Tax Invoice</h3>
              </div>
              <button
                onClick={() => setShowReceiptModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Preview Slip */}
            <div className="my-4 p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 space-y-2">
              <div className="text-center pb-2 border-b border-dashed border-slate-700">
                <p className="font-bold text-sm text-white">HEYLANE CAFE & RESTRO</p>
                <p className="text-[10px] text-slate-400">GSTIN: 29AAAAA0000A1Z5 • FSSAI: 11223344556677</p>
                <p className="text-[10px] text-slate-400">Order: #{Math.floor(1000 + Math.random() * 9000)} • Table: {selectedTable}</p>
              </div>

              <div className="space-y-1 py-1">
                {cart.map((c, i) => (
                  <div key={i} className="flex justify-between text-[11px]">
                    <span>
                      {c.qty}x {c.name}
                    </span>
                    <span>₹{c.unitPrice * c.qty}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-dashed border-slate-700 space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>CGST (2.5%)</span>
                  <span>₹{cgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>SGST (2.5%)</span>
                  <span>₹{sgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-white text-xs pt-1 border-t border-slate-800">
                  <span>Net Payable</span>
                  <span className="text-orange-400">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  window.print();
                  setShowReceiptModal(false);
                  setCart([]);
                }}
                className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-950/40"
              >
                <Printer className="w-4 h-4" />
                <span>Print Thermal Receipt & Complete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

