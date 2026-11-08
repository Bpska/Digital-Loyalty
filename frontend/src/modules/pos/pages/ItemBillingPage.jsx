import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  UtensilsCrossed,
  Receipt,
  Search,
  ArrowRight,
  Plus,
  Minus,
  Trash2,
  Coffee,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
  ChefHat,
  Filter,
  Check,
  RotateCcw,
  Tag,
  DollarSign,
  User,
  Phone
} from 'lucide-react';
import { inventoryApi } from '@/modules/inventory/api/inventoryApi';

// Rich default café menu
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

export default function ItemBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [menuItems, setMenuItems] = useState(DEFAULT_CAFE_MENU);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstruction, setSpecialInstruction] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  // Manual GST % Rate (Cashier can set custom percentage)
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

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load menu items from inventory API or custom items if available
  useEffect(() => {
    async function fetchInventoryItems() {
      try {
        const res = await inventoryApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item) => ({
            id: item.id || `inv-${Date.now()}`,
            name: item.name,
            category: item.category?.name || item.category || 'General',
            price: Number(item.price || item.sellingPrice || item.mrp || 150),
            isVeg: item.isVeg !== false,
            desc: item.description || ''
          }));

          // Merge without duplicate names
          const existingNames = new Set(DEFAULT_CAFE_MENU.map((m) => m.name.toLowerCase()));
          const extra = mapped.filter((m) => !existingNames.has(m.name.toLowerCase()));
          setMenuItems([...DEFAULT_CAFE_MENU, ...extra]);
        }
      } catch (err) {
        // Fallback to default menu
        setMenuItems(DEFAULT_CAFE_MENU);
      }
    }
    fetchInventoryItems();
  }, []);

  // Filter categories
  const categories = ['All', ...new Set(menuItems.map((m) => m.category))];

  // Filtered dishes
  const filteredDishes = menuItems.filter((dish) => {
    const matchesCategory = selectedCategory === 'All' || dish.category === selectedCategory;
    const cleanQ = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !cleanQ ||
      dish.name.toLowerCase().includes(cleanQ) ||
      dish.category.toLowerCase().includes(cleanQ);
    return matchesCategory && matchesSearch;
  });

  // Cart operations
  const handleAddToCart = (dish) => {
    const existing = cartItems.find((i) => i.id === dish.id);
    if (existing) {
      setCartItems(cartItems.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i)));
    } else {
      setCartItems([...cartItems, { ...dish, qty: 1 }]);
    }
  };

  const handleUpdateQty = (dishId, delta) => {
    const updated = cartItems
      .map((item) => {
        if (item.id === dishId) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : null;
        }
        return item;
      })
      .filter(Boolean);
    setCartItems(updated);
  };

  const handleRemoveFromCart = (dishId) => {
    setCartItems(cartItems.filter((i) => i.id !== dishId));
  };

  const handleClearCart = () => {
    setCartItems([]);
    setSpecialInstruction('');
    setCustomerPhone('');
  };

  // Billing calculations
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartTax = Math.round((cartSubtotal * (Number(gstRate) || 0)) / 100);
  const cartGrandTotal = cartSubtotal + cartTax;

  // Cashier clicks "Confirm Bill"
  const handleConfirmBill = () => {
    if (cartItems.length === 0) {
      alert('Cart is empty. Please select items first.');
      return;
    }

    const orderRef = `ORD-${Date.now().toString().slice(-4)}`;

    const pendingBillPayload = {
      tableId: 'COUNTER',
      tableName: 'Takeaway / Counter Sale',
      area: 'Counter Takeaway',
      guestCount: 1,
      orderRef,
      kotId: `KOT-${Math.floor(1000 + Math.random() * 9000)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: cartItems,
      subtotal: cartSubtotal,
      gstRate: Number(gstRate) || 0,
      tax: cartTax,
      total: cartGrandTotal,
      notes: specialInstruction || '',
      customerPhone: customerPhone || ''
    };

    // Store in localStorage for Subsection 3: "Bill"
    localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(pendingBillPayload));

    // Also update kanban if needed
    try {
      const liveOrders = JSON.parse(localStorage.getItem(tenantStorageKey('heylane_live_orders')) || '[]');
      const newLiveOrder = {
        id: orderRef,
        kotId: pendingBillPayload.kotId,
        source: 'counter',
        table: 'Counter Takeaway',
        guest: customerPhone ? `Phone: ${customerPhone}` : 'Walk-in Counter',
        items: cartItems.map((c) => ({ name: c.name, qty: c.qty })),
        total: cartGrandTotal,
        elapsed: 1,
        status: 'NEW'
      };
      localStorage.setItem(tenantStorageKey('heylane_live_orders'), JSON.stringify([newLiveOrder, ...liveOrders]));
    } catch {}

    // Navigate seamlessly to Subsection: "Bill"
    navigate('/pos/bill?tableId=COUNTER');
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>2. POS & Billing System</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Items</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Item Billing & Counter Menu
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Direct Counter POS
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Tap items to build a customer order and click <strong>Confirm Bill</strong> to proceed to final checkout.
          </p>
        </div>

        {/* Navigation Shortcuts */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/pos/tables')}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
            <span>Table Billing</span>
          </button>

          <button
            onClick={() => navigate('/pos/bill')}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-sm transition-all"
          >
            <Receipt className="w-4 h-4" />
            <span>Bill Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="mb-5 p-3.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 text-xs font-bold shadow-md animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TWO-COLUMN SPLIT ITEM BILLING LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════ LEFT COLUMN (7 COLS): SEARCH, CATEGORIES & ITEM TILES ════════ */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search Bar & Categories Filter */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search menu dishes, beverages, bakery (e.g. Latte, Panini, Croissant)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
              />
            </div>

            {/* Category Pills Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid (Clean, Modern, Interactive Tiles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {filteredDishes.map((dish) => {
              const inCart = cartItems.find((i) => i.id === dish.id);

              return (
                <div
                  key={dish.id}
                  className={`bg-white border-2 rounded-2xl p-3.5 flex flex-col justify-between transition-all min-h-[150px] shadow-2xs hover:shadow-xs ${
                    inCart
                      ? 'border-emerald-500 bg-emerald-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    {/* Category & Veg indicator */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        {dish.category}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200"
                        title="Vegetarian"
                      />
                    </div>

                    <h4 className="font-extrabold text-sm text-slate-900 line-clamp-1 leading-tight">
                      {dish.name}
                    </h4>
                    {dish.desc && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                        {dish.desc}
                      </p>
                    )}
                  </div>

                  {/* Price & Quantity Controls */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-2">
                    <span className="font-mono font-black text-sm sm:text-base text-slate-900">
                      ₹{dish.price}
                    </span>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 bg-emerald-600 text-white px-2 py-1 rounded-xl shadow-xs">
                        <button
                          onClick={() => handleUpdateQty(dish.id, -1)}
                          className="w-5 h-5 flex items-center justify-center font-bold hover:bg-emerald-700 rounded transition-colors"
                        >
                          -
                        </button>
                        <span className="font-mono font-black text-xs w-4 text-center">
                          {inCart.qty}
                        </span>
                        <button
                          onClick={() => handleUpdateQty(dish.id, 1)}
                          className="w-5 h-5 flex items-center justify-center font-bold hover:bg-emerald-700 rounded transition-colors"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAddToCart(dish)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1 shadow-2xs"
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

        {/* ════════ RIGHT COLUMN (5 COLS): LIVE CART & CONFIRM BILL TERMINAL ════════ */}
        <div className="lg:col-span-5">
          <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm sticky top-4 space-y-4">
            {/* Terminal Header */}
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Cashier Order Cart
                  </span>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">
                    Takeaway / Counter Bill
                  </h3>
                </div>
              </div>

              {cartItems.length > 0 && (
                <button
                  onClick={handleClearCart}
                  className="text-[11px] font-bold text-slate-400 hover:text-rose-600 transition-colors"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {/* Optional Customer Phone Input */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Customer Mobile (Optional)
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  placeholder="e.g. 98765 43210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                />
              </div>
            </div>

            {/* Cart Items List */}
            {cartItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Coffee className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                <h4 className="text-sm font-extrabold text-slate-800">Cart is Empty</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Click <strong>+ Add</strong> on any menu item from the left to start building this customer bill.
                </p>

                {/* Quick Popular Picks */}
                <div className="pt-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Quick Picks:
                  </span>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {DEFAULT_CAFE_MENU.slice(0, 4).map((dish) => (
                      <button
                        key={dish.id}
                        onClick={() => handleAddToCart(dish)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 transition-colors"
                      >
                        + {dish.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Scrollable Items List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Selected Items ({cartItems.length})
                  </span>

                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-semibold shadow-2xs"
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <span className="font-extrabold text-slate-900 truncate block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          ₹{item.price} each
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleUpdateQty(item.id, -1)}
                            className="w-5 h-5 rounded bg-white border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="font-mono font-black text-slate-900 w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => handleUpdateQty(item.id, 1)}
                            className="w-5 h-5 rounded bg-white border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-mono font-bold text-slate-900 w-12 text-right">
                          ₹{item.price * item.qty}
                        </span>

                        <button
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-slate-400 hover:text-rose-600 p-0.5"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Kitchen / Special Instruction input */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Special Note / Instructions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Extra hot, parcel packaging, less sweet..."
                    value={specialInstruction}
                    onChange={(e) => setSpecialInstruction(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                  />
                </div>

                {/* Manual GST Rate Configuration */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <span>GST Rate:</span>
                      <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {gstRate}%
                      </span>
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Select or enter manual %</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0, 5, 12, 18, 28].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleGstRateChange(rate)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          Number(gstRate) === rate
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {rate === 0 ? '0%' : `${rate}%`}
                      </button>
                    ))}

                    {/* Manual GST Input */}
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[11px] font-bold text-slate-500">Manual %:</span>
                      <div className="relative w-18">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={gstRate}
                          onChange={(e) => handleGstRateChange(e.target.value)}
                          className="w-full pr-5 pl-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 text-center focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
                        />
                        <span className="absolute right-1.5 top-1 text-[11px] font-bold text-slate-400">%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtotal, GST & Total */}
                <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal:</span>
                    <span className="font-mono font-bold text-slate-800">₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>GST ({gstRate}%):</span>
                    <span className="font-mono font-bold text-slate-800">₹{cartTax}</span>
                  </div>
                  <div className="flex justify-between text-lg font-black text-slate-900 pt-2 border-t border-slate-100">
                    <span>Total Amount:</span>
                    <span className="font-mono text-emerald-700 text-xl">₹{cartGrandTotal}</span>
                  </div>
                </div>

                {/* ── CONFIRM BILL BUTTON ── */}
                <button
                  onClick={handleConfirmBill}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase"
                >
                  <Receipt className="w-4 h-4 stroke-[2.5]" />
                  <span>Confirm Bill →</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

