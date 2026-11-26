import { tenantStorageKey } from '@/shared/api/tenantStorage';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import PosHeaderMenu from '../components/PosHeaderMenu';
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
  Phone,
  Home,
  ChevronRight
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
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-4">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252]">
          <button
            type="button"
            onClick={() => navigate('/restaurant/dashboard')}
            className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#5A2912]" />
            <span>Café Operations</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-bold text-[#6F5444]">POS & Billing System</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-extrabold text-[#2B1409]">Item Billing & Counter Menu</span>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#4A1D0A] leading-tight">
                  Item Billing & Counter Menu
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  <span>{activeBranch?.name || 'Direct Counter POS'}</span>
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
                Tap café items from your live inventory to build a customer order and click <strong>Confirm Bill</strong> to proceed to checkout.
              </p>
            </div>
          </div>

          {/* Navigation Menu */}
          <PosHeaderMenu
            items={[
              { label: 'Bill Checkout', to: '/pos/bill', icon: Receipt, highlight: true },
              { label: 'Table Billing', to: '/pos/tables', icon: UtensilsCrossed },
              { label: 'Bill History', to: '/pos/history', icon: ArrowRight },
              { label: 'Add Dish to Inventory', to: '/inventory/items/new', icon: Plus },
            ]}
          />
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
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search menu dishes, beverages, bakery (e.g. Latte, Panini, Croissant)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-4 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl text-xs font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
              />
            </div>

            {/* Category Pills Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11.5px] font-extrabold scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-8 px-3 rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                      : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] text-[#4A200D] border border-[#EAD7C4]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid (2-3 Rows Visible + Smooth Internal Scroll) */}
          {loading ? (
            <div className="py-16 text-center text-[#8C6D5B] bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl">
              <div className="w-8 h-8 border-3 border-[#8B3E12] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold">Loading items from database...</p>
            </div>
          ) : filteredDishes.length === 0 ? (
            <div className="py-16 text-center bg-[#FFFDFB] border border-dashed border-[#E5D3C1] rounded-2xl p-6">
              <Coffee className="w-12 h-12 mx-auto text-[#C89F7E] stroke-[1.5] mb-2" />
              <h4 className="text-sm font-extrabold text-[#3B1A0B]">No dishes found</h4>
              <p className="text-xs text-[#7D6252] max-w-sm mx-auto mt-1 mb-4">
                {searchQuery || selectedCategory !== 'All'
                  ? 'No items match your filter criteria.'
                  : 'Your database does not have any menu items yet. Add your first dish to start billing.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/inventory/items/new')}
                className="h-8 px-3.5 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add New Dish
              </button>
            </div>
          ) : (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 max-h-[470px] overflow-y-auto overscroll-contain scroll-smooth pr-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
            >
              {filteredDishes.map((dish) => {
                const inCart = cartItems.find((i) => i.id === dish.id);

                return (
                  <div
                    key={dish.id}
                    className={`bg-[#FFFDFB] border-2 rounded-2xl p-3.5 flex flex-col justify-between transition-all duration-150 min-h-[156px] shadow-2xs hover:shadow-md ${
                      inCart
                        ? 'border-[#D98245] bg-[#FFF8EE] ring-1 ring-[#D98245]/30'
                        : 'border-[#EFE2D3] hover:border-[#C89F7E]'
                    }`}
                  >
                    <div>
                      {/* Category & Veg indicator */}
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-[#FAF3EB] text-[#6E391B] border border-[#EAD7C4] max-w-[85%] truncate">
                          {dish.category}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-offset-1 ${
                            dish.isVeg
                              ? 'bg-[#16A34A] ring-[#BBF7D0] ring-offset-white'
                              : 'bg-[#E11D48] ring-[#FECDD3] ring-offset-white'
                          }`}
                          title={dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                      </div>

                      <div className="flex items-start gap-2.5">
                        {dish.image ? (
                          <img
                            src={dish.image}
                            alt={dish.name}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#EAD7C4] shadow-2xs"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-[#F7E6D5] border border-[#EAD7C4] flex items-center justify-center text-[#8B3E12] shrink-0 shadow-2xs">
                            <Coffee className="w-6 h-6 stroke-[1.5]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-[13px] text-[#2B1409] line-clamp-1 leading-snug">
                            {dish.name}
                          </h4>
                          {dish.desc && (
                            <p className="text-[11px] text-[#7D6252] line-clamp-2 mt-0.5 leading-snug">
                              {dish.desc}
                            </p>
                          )}
                          {dish.servingSize && (
                            <span className="text-[10px] text-[#8B3E12] font-bold block mt-0.5">
                              {dish.servingSize}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Price & Quantity Controls */}
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#F2E5D7] mt-2">
                      <span className="font-mono font-black text-sm text-[#4A1D0A]">
                        ₹{dish.price}
                      </span>

                      {inCart ? (
                        <div className="flex items-center gap-1.5 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white px-2.5 py-1 rounded-xl shadow-xs">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(dish.id, -1)}
                            className="w-5 h-5 flex items-center justify-center font-bold hover:bg-white/15 rounded transition-colors cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-black text-xs w-4 text-center">
                            {inCart.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(dish.id, 1)}
                            className="w-5 h-5 flex items-center justify-center font-bold hover:bg-white/15 rounded transition-colors cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddToCart(dish)}
                          className="h-8 px-3 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] text-white rounded-xl text-[11.5px] font-extrabold transition-all flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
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
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl overflow-hidden shadow-[0_6px_22px_rgba(74,35,15,0.06)] sticky top-4">
            {/* Dark Espresso Terminal Header */}
            <div className="bg-gradient-to-r from-[#5B270E] to-[#3B1707] px-4 py-3 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4 text-[#FDE68A]" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-white/75 uppercase tracking-wider block">
                    Cashier Order Cart
                  </span>
                  <h3 className="text-sm font-extrabold leading-tight">
                    Takeaway / Counter Bill
                  </h3>
                </div>
              </div>

              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearCart}
                  className="text-[11px] font-bold text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  Clear Cart
                </button>
              )}
            </div>

            <div className="p-4 space-y-3.5">
              {/* Optional Customer Phone Input */}
              <div>
                <label className="block text-[11px] font-bold text-[#5A3419] mb-1">
                  Customer Mobile (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    placeholder="e.g. 98765 43210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
                  />
                </div>
              </div>

              {/* Cart Items List */}
              {cartItems.length === 0 ? (
                <div className="py-10 text-center text-[#7D6252] space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-[#F7E6D5] border border-[#EAD7C4] text-[#8B3E12] flex items-center justify-center mx-auto shadow-2xs mb-1">
                    <Coffee className="w-6 h-6 stroke-[1.75]" />
                  </div>
                  <h4 className="text-sm font-extrabold text-[#3B1A0B]">Cart is Empty</h4>
                  <p className="text-xs text-[#7D6252] max-w-xs mx-auto">
                    Click <strong>+ Add</strong> on any menu item from the left to start building this customer bill.
                  </p>

                  {/* Quick Popular Picks from actual database items */}
                  {menuItems.length > 0 && (
                    <div className="pt-3">
                      <span className="text-[10px] font-bold text-[#8C6D5B] uppercase tracking-wider block mb-2">
                        Quick Picks:
                      </span>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {menuItems.slice(0, 4).map((dish) => (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => handleAddToCart(dish)}
                            className="px-2.5 py-1 bg-[#FAF3EB] hover:bg-[#F3E3D2] border border-[#EAD7C4] rounded-xl text-[11.5px] font-extrabold text-[#4A200D] transition-colors shadow-2xs cursor-pointer"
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
                  <span className="text-[10px] font-bold text-[#8C6D5B] uppercase tracking-wider block">
                    Selected Items ({cartItems.length})
                  </span>

                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-[#FAF3EB]/70 border border-[#EAD7C4] flex items-center justify-between text-xs font-semibold shadow-2xs hover:border-[#C89F7E] transition-colors"
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <span className="font-extrabold text-[#2B1409] truncate block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[#7D6252] font-mono">
                          ₹{item.price} each
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.id, -1)}
                            className="w-5 h-5 rounded bg-white border border-[#DFC8B0] font-bold text-[#4A200D] hover:bg-[#FAF1E6] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-black text-[#2B1409] w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.id, 1)}
                            className="w-5 h-5 rounded bg-white border border-[#DFC8B0] font-bold text-[#4A200D] hover:bg-[#FAF1E6] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-mono font-black text-[#4A1D0A] w-12 text-right">
                          ₹{item.price * item.qty}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-[#9C8171] hover:text-[#DC2626] p-0.5 transition-colors cursor-pointer"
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
                  <label className="block text-[11px] font-bold text-[#5A3419] mb-1">
                    Special Note / Instructions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Extra hot, parcel packaging, less sweet..."
                    value={specialInstruction}
                    onChange={(e) => setSpecialInstruction(e.target.value)}
                    className="w-full h-9 px-3 bg-[#FAF6F0] border border-[#E6D5C4] rounded-xl text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
                  />
                </div>

                {/* Manual GST Rate Configuration */}
                <div className="pt-3 border-t border-[#F2E5D7]">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-[#5A3419] flex items-center gap-1.5">
                      <span>GST Rate:</span>
                      <span className="text-[11px] font-extrabold text-[#6E2E0B] bg-[#FAF3EB] px-2 py-0.5 rounded-md border border-[#EAD7C4]">
                        {gstRate}%
                      </span>
                    </label>
                    <span className="text-[10px] text-[#8C6D5B] font-medium">Select or enter manual %</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0, 5, 12, 18, 28].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleGstRateChange(rate)}
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                          Number(gstRate) === rate
                            ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                            : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] border border-[#EAD7C4] text-[#4A200D]'
                        }`}
                      >
                        {rate === 0 ? '0%' : `${rate}%`}
                      </button>
                    ))}

                    {/* Manual GST Input */}
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[11px] font-bold text-[#6F5444]">Manual %:</span>
                      <div className="relative w-18">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={gstRate}
                          onChange={(e) => handleGstRateChange(e.target.value)}
                          className="w-full pr-5 pl-2 py-1 bg-[#FAF6F0] border border-[#E6D5C4] rounded-lg text-xs font-mono font-bold text-[#2B1409] text-center focus:outline-none focus:border-[#B85219] focus:bg-white transition-colors"
                        />
                        <span className="absolute right-1.5 top-1 text-[11px] font-bold text-[#8C6D5B]">%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtotal, GST & Total */}
                <div className="pt-3 border-t border-[#F2E5D7] space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#7D6252]">
                    <span>Subtotal:</span>
                    <span className="font-mono font-bold text-[#2B1409]">₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-[#7D6252]">
                    <span>GST ({gstRate}%):</span>
                    <span className="font-mono font-bold text-[#2B1409]">₹{cartTax}</span>
                  </div>
                  <div className="flex justify-between text-lg font-black text-[#2B1409] pt-2 border-t border-[#F2E5D7]">
                    <span>Total Amount:</span>
                    <span className="font-mono text-[#8B3E12] text-xl font-black">₹{cartGrandTotal}</span>
                  </div>
                </div>

                {/* ── CONFIRM BILL BUTTON ── */}
                <button
                  type="button"
                  onClick={handleConfirmBill}
                  className="w-full py-3.5 bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] active:scale-[0.99] text-white font-black text-sm rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all tracking-wide uppercase cursor-pointer"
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
    </div>
  );
}

