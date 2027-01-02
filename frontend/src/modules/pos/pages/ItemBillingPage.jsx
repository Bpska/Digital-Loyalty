import { useBusinessGst } from '../utils/useBusinessGst';
import { money } from '../utils/money';
import Toast from '@/shared/components/Toast';
import { categoryIcon } from '@/modules/restaurant/utils/categoryIcon';
import { Skeleton } from '@/shared/components/ui/LoadingSkeleton';
import { readCheckoutDraft } from '../utils/checkoutDraft';
import { isSoldOutToday } from '@/modules/restaurant/utils/soldOut';
import { getImageUrl } from '@/core/api/httpClient';
import { calculateBusinessGst } from '../utils/businessGst';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import { createSecureId } from '@/shared/utils/secureId';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, isHybridFoodDiningCategory } from '@/shared/utils/businessPanel';
import PosTopRow from '../components/PosTopRow';
import { staffCanNavigate } from '@/shared/auth/staffAccess';
import {
  ReceiptIndianRupee as Receipt,
  Search,
  Plus,
  Minus,
  Coffee,
  CheckCircle2,
  Sparkles,
  ChefHat,
  Filter,
  Check,
  RotateCcw,
  Tag,
  IndianRupee as DollarSign,
  User,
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
    itemId: item.id || null,
    variantId: variant?.id || item.variantId || null,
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
  const { getActiveBranch, businessCategory } = useMockSessionStore();
  const userCategory = useAuthStore((s) => s.user?.businessCategory || s.user?.business?.category);
  const staffPanel = useAuthStore((s) => s.user?.staffPanel);
  const resolvedCat = businessCategory || userCategory || 'CAFE';
  const isHybridDining = isHybridFoodDiningCategory(resolvedCat);
  const t = (text) => brandFoodPanelText(text, resolvedCat);
  const activeBranch = getActiveBranch();

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  // An unpaid takeaway bill comes back when the cashier returns from checkout.
  const [pending] = useState(() => readCheckoutDraft(localStorage, tenantStorageKey('heylane_pending_bill'), 'COUNTER'));
  const [cartItems, setCartItems] = useState(() => pending?.items ?? []);
  const [toastMessage, setToastMessage] = useState(null);

  // GST comes from the saved business profile.
  const businessGst = useBusinessGst();
  const { gstRate } = businessGst;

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

        const mapped = (list || []).map((item) => ({ ...mapDatabaseItem(item), soldOut: isSoldOutToday(item) }));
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
    if (dish.soldOut) { showToast(`${dish.name} is sold out today`); return; }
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
    if (pending?.checkoutId) {
      localStorage.removeItem(tenantStorageKey('heylane_pending_bill'));
      restaurantApi.removeBillDraft(pending.checkoutId).catch(() => {});
    }
  };

  // Billing calculations
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const { tax: cartTax, total: cartGrandTotal } = calculateBusinessGst(cartSubtotal, businessGst);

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
      gstRate,
      priceIncludesTax: businessGst.priceIncludesTax,
      tax: cartTax,
      total: cartGrandTotal,
      customerPhone: pending?.customerPhone || '',
      customerName: pending?.customerName || '',
      orderType: pending?.orderType || 'TAKEAWAY',
      deliveryApp: pending?.deliveryApp || '',
      source: 'ITEMS',
      checkoutId: pending?.checkoutId || createSecureId()
    };

    // Store in localStorage for Subsection 3: "Bill"
    localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(pendingBillPayload));

    // Navigate seamlessly to Subsection: "Bill"
    navigate('/pos/bill?tableId=COUNTER');
  };

  return (
    <div className="owner-page-container w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:pt-3 lg:pb-3">
      <div>
        <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252]">
          <button
            type="button"
            onClick={() => navigate('/restaurant/dashboard')}
            className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#5A2912]" />
            <span>{t('Café Operations')}</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-bold text-[#6F5444]">POS & Billing System</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-extrabold text-[#2B1409]">Item Billing & Counter Menu</span>
        </PageBreadcrumbTrail>
        <h1 className="sr-only">Takeaway billing</h1>
      </div>


      <PosTopRow>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search menu"
                placeholder="Search menu"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-xl text-[13px] font-medium text-slate-900 focus:outline-none focus:border-slate-400"
              />
            </div>
            {staffCanNavigate(staffPanel, '/inventory/items/new') && (
              <Link to="/inventory/items/new" className="inline-flex h-11 lg:h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-[12.5px] font-bold text-slate-700 hover:bg-slate-100"><Plus aria-hidden="true" className="h-4 w-4" />Add dish</Link>
            )}
          </div>
      </PosTopRow>

      <Toast message={toastMessage} tone="info" raised />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start lg:min-h-[220px] lg:flex-1 lg:grid-rows-1 lg:items-stretch">
        {/* Menu: search and filters stay put, only the dishes scroll. */}
        <div className="space-y-2.5 lg:col-span-12 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <div role="group" aria-label="Filter by category" className="flex shrink-0 gap-1.5 overflow-x-auto pb-0.5">
            {loading && [64, 112, 104, 88].map((width) => <Skeleton key={width} className="h-10 shrink-0 rounded-xl bg-slate-200/70" style={{ width }} />)}
            {!loading && categories.map((cat) => {
              const Icon = categoryIcon(cat);
              const active = selectedCategory === cat;
              return (
                <button key={cat} type="button" aria-pressed={active} onClick={() => setSelectedCategory(cat)} className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold ${active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}`}>
                  <Icon aria-hidden="true" className="h-4 w-4" />{cat}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div role="status" aria-label="Loading menu" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2">
              {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-[74px] rounded-2xl bg-slate-200/70" />)}
            </div>
          ) : filteredDishes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <Coffee className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-bold text-slate-900">No dishes found</p>
              <p className="text-xs text-slate-500">{searchQuery || selectedCategory !== 'All' ? 'Try another search or category.' : 'Add your first dish to start billing.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 content-start gap-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pr-1" style={{ scrollbarWidth: 'thin' }}>
              {filteredDishes.map((dish) => {
                const inCart = cartItems.find((i) => i.id === dish.id);
                return (
                  <div key={dish.id} style={dish.soldOut ? { opacity: 0.55 } : undefined} className={`flex items-center gap-2.5 rounded-2xl border p-2 shadow-2xs ${inCart ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'}`}>
                    {dish.image ? (
                      <img src={getImageUrl(dish.image)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500">
                        {React.createElement(categoryIcon(dish.category), { className: 'h-6 w-6', 'aria-hidden': true })}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="line-clamp-2 text-[13px] font-extrabold leading-tight text-slate-900">
                        <span aria-hidden="true" title={dish.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} className={`mr-1 inline-block h-2 w-2 rounded-full ${dish.isVeg ? 'bg-[#16A34A]' : 'bg-[#E11D48]'}`} />
                        {dish.name}
                      </h4>
                      {(dish.soldOut || dish.servingSize) && <p className="truncate text-[11px] font-medium text-slate-500">{dish.soldOut ? 'Sold out today' : dish.servingSize}</p>}
                      <p className="font-mono text-sm font-black text-slate-900">{money(dish.price)}</p>
                    </div>
                    {inCart ? (
                      <div className="flex shrink-0 flex-col items-center rounded-xl bg-slate-900 text-white">
                        <button type="button" aria-label={`Add one ${dish.name}`} onClick={() => handleUpdateQty(dish.id, 1)} className="h-6 w-8 !min-h-0 font-bold">+</button>
                        <span className="font-mono text-xs font-black leading-none">{inCart.qty}</span>
                        <button type="button" aria-label={`Remove one ${dish.name}`} onClick={() => handleUpdateQty(dish.id, -1)} className="h-6 w-8 !min-h-0 font-bold">−</button>
                      </div>
                    ) : (
                      <button type="button" aria-label={`Add ${dish.name}`} onClick={() => handleAddToCart(dish)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-900 text-white hover:bg-slate-700 active:scale-95">
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {cartItems.length > 0 && (
        <div className="sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 pl-4 shadow-md">
          <p className="min-w-0 flex-1 truncate text-sm font-extrabold text-slate-900">
            {cartCount} item{cartCount === 1 ? '' : 's'}
            <span className="ml-2 text-xs font-semibold text-slate-500">{cartItems.map((item) => `${item.qty}× ${item.name}`).join(', ')}</span>
          </p>
          <button type="button" onClick={handleClearCart} className="h-11 rounded-xl px-3 text-xs font-bold text-slate-500 hover:bg-slate-100">Clear</button>
          <span className="font-mono text-xl font-black text-slate-900">{money(cartGrandTotal)}</span>
          <button type="button" onClick={handleConfirmBill} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-black uppercase tracking-wide text-white hover:bg-emerald-800 max-sm:w-full">
            <Receipt className="w-4 h-4 stroke-[2.5]" />Confirm Bill →
          </button>
        </div>
      )}
    </div>
  );
}
