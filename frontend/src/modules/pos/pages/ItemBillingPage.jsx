import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect, useMemo } from 'react';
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
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { posApi } from '@/modules/pos/api/posApi';

function mapDatabaseItem(item) {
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
  const price = Number(rawPrice) || 0;

  const category =
    item.category?.name ||
    item.categoryName ||
    (typeof item.category === 'string' ? item.category : null) ||
    'General';

  const desc =
    menu.description ||
    item.description ||
    item.menuDetails?.description ||
    item.desc ||
    '';

  const image = menu.image || item.image || null;
  const isVeg = item.isVeg !== false && menu.foodPreference !== 'Non-Vegetarian';

  return {
    id: item.id || `inv-${Date.now()}`,
    name: item.name,
    category,
    price,
    isVeg,
    desc,
    image,
    servingSize: menu.servingSize || '',
    itemType: menu.itemType || 'Beverage',
    kind: item.kind
  };
}

export default function ItemBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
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

  // Load menu items strictly from database API (Cafe catalogue/inventory)
  useEffect(() => {
    async function fetchInventoryItems() {
      setLoading(true);
      try {
        let list = [];
        try {
          const res = await inventoryApi.getItems({ isActive: 'all' });
          list = Array.isArray(res) ? res : (res?.data || []);
        } catch {
          try {
            const res = await restaurantApi.getItems();
            list = Array.isArray(res) ? res : (res?.data || []);
          } catch {
            const res = await posApi.getItems();
            list = Array.isArray(res) ? res : (res?.data || []);
          }
        }

        const mapped = (list || []).map(mapDatabaseItem);
        setMenuItems(mapped);
      } catch (err) {
        setMenuItems([]);
      } finally {
        setLoading(false);
      }
    }
    fetchInventoryItems();

    const handleSync = () => {
      fetchInventoryItems();
    };
    window.addEventListener('catalogue_items_changed', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('catalogue_items_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Filter categories dynamically from user's created items
  const categories = useMemo(() => {
    const cats = Array.from(new Set(menuItems.map((m) => m.category).filter(Boolean)));
    return ['All', ...cats];
  }, [menuItems]);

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
            <span className="text-emerald-800 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>2. POS & Billing System</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Items</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Item Billing & Counter Menu
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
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
            onClick={() => navigate('/inventory/items/new')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>Add Dish to Inventory</span>
          </button>

          <button
            onClick={() => navigate('/pos/tables')}
            className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-700" />
            <span>Table Billing</span>
          </button>

          <button
            onClick={() => navigate('/pos/bill')}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white text-xs font-extrabold rounded-xl shadow-sm transition-all"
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
          <div className="bg-white border border-emerald-950/10 rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search menu dishes, beverages, bakery (e.g. Latte, Panini, Croissant)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
              />
            </div>

            {/* Category Pills Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-emerald-800 text-white shadow-xs font-extrabold ring-1 ring-emerald-900'
                      : 'bg-emerald-50/70 hover:bg-emerald-100/90 text-emerald-900 border border-emerald-200/60 font-bold'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid (Clean, Modern, Interactive Tiles) */}
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold">Loading items from database...</p>
            </div>
          ) : filteredDishes.length === 0 ? (
            <div className="py-16 text-center bg-white border-2 border-dashed border-emerald-200 rounded-3xl p-6">
              <Coffee className="w-12 h-12 mx-auto text-emerald-300 stroke-[1.5] mb-2" />
              <h4 className="text-sm font-extrabold text-slate-800">No dishes found</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                {searchQuery || selectedCategory !== 'All'
                  ? 'No items match your filter criteria.'
                  : 'Your database does not have any menu items yet. Add your first dish to start billing.'}
              </p>
              <button
                onClick={() => navigate('/inventory/items/new')}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Add New Dish
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredDishes.map((dish) => {
                const inCart = cartItems.find((i) => i.id === dish.id);

                return (
                  <div
                    key={dish.id}
                    className={`bg-white border-2 rounded-2xl p-4 flex flex-col justify-between transition-all duration-150 min-h-[165px] shadow-2xs hover:shadow-md ${
                      inCart
                        ? 'border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600/30'
                        : 'border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/10'
                    }`}
                  >
                    <div>
                      {/* Category & Veg indicator */}
                      <div className="flex items-center justify-between gap-1 mb-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/60 max-w-[85%] truncate">
                          {dish.category}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-offset-1 ${
                            dish.isVeg
                              ? 'bg-emerald-500 ring-emerald-200 ring-offset-white'
                              : 'bg-rose-500 ring-rose-200 ring-offset-white'
                          }`}
                          title={dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                      </div>

                      <div className="flex items-start gap-3">
                        {dish.image ? (
                          <img
                            src={dish.image}
                            alt={dish.name}
                            className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-emerald-100 shadow-2xs"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0 shadow-2xs">
                            <Coffee className="w-7 h-7 stroke-[1.5]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-black text-sm text-slate-900 line-clamp-1 leading-snug">
                            {dish.name}
                          </h4>
                          {dish.desc && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                              {dish.desc}
                            </p>
                          )}
                          {dish.servingSize && (
                            <span className="text-[10px] text-emerald-700/80 font-bold block mt-0.5">
                              {dish.servingSize}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Price & Quantity Controls */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-2.5">
                      <span className="font-mono font-black text-base text-emerald-900">
                        ₹{dish.price}
                      </span>

                      {inCart ? (
                        <div className="flex items-center gap-1.5 bg-emerald-800 text-white px-2.5 py-1 rounded-xl shadow-xs">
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
                          className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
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
          )}
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): LIVE CART & CONFIRM BILL TERMINAL ════════ */}
        <div className="lg:col-span-5">
          <div className="bg-white border-2 border-emerald-950/10 rounded-3xl p-5 sm:p-6 shadow-sm sticky top-4 space-y-4">
            {/* Terminal Header */}
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-800 font-bold shrink-0 shadow-2xs">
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
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
                />
              </div>
            </div>

            {/* Cart Items List */}
            {cartItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs mb-1">
                  <Coffee className="w-7 h-7 stroke-[1.75]" />
                </div>
                <h4 className="text-sm font-black text-slate-800">Cart is Empty</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Click <strong>+ Add</strong> on any menu item from the left to start building this customer bill.
                </p>

                {/* Quick Popular Picks from actual database items */}
                {menuItems.length > 0 && (
                  <div className="pt-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Quick Picks:
                    </span>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {menuItems.slice(0, 4).map((dish) => (
                        <button
                          key={dish.id}
                          onClick={() => handleAddToCart(dish)}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100/90 border border-emerald-200/80 rounded-xl text-xs font-extrabold text-emerald-800 transition-colors shadow-2xs"
                        >
                          + {dish.name.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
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
                      className="p-3 rounded-2xl bg-emerald-50/30 border border-emerald-100/80 flex items-center justify-between text-xs font-semibold shadow-2xs hover:border-emerald-200 transition-colors"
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
                            className="w-5 h-5 rounded bg-white border border-emerald-200 font-bold text-slate-700 hover:bg-emerald-50 flex items-center justify-center transition-colors"
                          >
                            -
                          </button>
                          <span className="font-mono font-black text-slate-900 w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => handleUpdateQty(item.id, 1)}
                            className="w-5 h-5 rounded bg-white border border-emerald-200 font-bold text-slate-700 hover:bg-emerald-50 flex items-center justify-center transition-colors"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-mono font-black text-emerald-900 w-12 text-right">
                          ₹{item.price * item.qty}
                        </span>

                        <button
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-slate-400 hover:text-rose-600 p-0.5 transition-colors"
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-colors"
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
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                          Number(gstRate) === rate
                            ? 'bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900'
                            : 'bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/70 text-emerald-900'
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
                    <span className="font-mono text-emerald-800 text-xl font-black">₹{cartGrandTotal}</span>
                  </div>
                </div>

                {/* ── CONFIRM BILL BUTTON ── */}
                <button
                  onClick={handleConfirmBill}
                  className="w-full py-4 bg-gradient-to-r from-emerald-700 via-emerald-800 to-emerald-900 hover:from-emerald-800 hover:to-emerald-950 active:scale-[0.99] text-white font-black text-sm rounded-2xl shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all tracking-wide uppercase"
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

