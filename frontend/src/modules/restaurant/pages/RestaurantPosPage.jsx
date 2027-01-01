import React, { useState, useEffect, useMemo } from 'react';
import { UtensilsCrossed, Search, Plus, Minus, Trash2, CreditCard, Flame, CheckCircle2, User } from 'lucide-react';
import { useRestaurantContext } from '../hooks/useRestaurantContext';
import { useFloor } from '../hooks/useFloor';
import { useMenuItems } from '../hooks/useMenuItems';
import { placeKitchenOrder, orderBlocker } from '../utils/placeKitchenOrder';
import EmptyNotice from '../components/EmptyNotice';

export default function RestaurantPosPage() {
  const ctx = useRestaurantContext();
  const { tables, sessions, reload: reloadFloor, error: floorError } = useFloor(ctx.branchId);
  const { items, loading: menuLoading, error: menuError } = useMenuItems(ctx.branchId);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orderMode, setOrderMode] = useState('DINE_IN'); // DINE_IN | TAKEAWAY | DELIVERY
  const [selectedTableId, setSelectedTableId] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const [cart, setCart] = useState([]);
  const [kotSent, setKotSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const blocker = orderBlocker(ctx);
  const tableId = selectedTableId || tables[0]?.id || '';
  const selectedTable = tables.find((t) => t.id === tableId) || null;
  const session = sessions.find((s) => s.tableId === tableId) || null;
  const dineIn = orderMode === 'DINE_IN';

  const categories = useMemo(() => ['all', ...new Set(items.map((i) => i.category))], [items]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  // Sync to dual-monitor Customer Display via BroadcastChannel
  useEffect(() => {
    try {
      const channel = new BroadcastChannel('heylane_customer_display');
      channel.postMessage({
        type: 'CART_UPDATE',
        cart,
        subtotal: cart.reduce((sum, item) => sum + item.price * item.qty, 0),
        orderMode,
        table: selectedTable?.name || ''
      });
      return () => channel.close();
    } catch {
      return undefined;
    }
  }, [cart, orderMode, selectedTable?.name]);

  const filteredMenu = useMemo(
    () =>
      items.filter((item) => {
        const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      }),
    [items, selectedCategory, searchQuery]
  );

  const handleAddToCart = (item) => {
    if (item.price === null || !item.unitId) {
      setError(`${item.name} has no price or unit configured and cannot be ordered.`);
      return;
    }
    setError('');
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) => prev.map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c)).filter((c) => c.qty > 0));
  };

  // Send to Kitchen (KOT): open table if needed, create order, fire KOT
  const handleFireKot = async () => {
    if (!dineIn || !selectedTable || cart.length === 0 || busy || blocker) return;
    setBusy(true);
    setError('');
    try {
      await placeKitchenOrder({ ctx, tableId: selectedTable.id, sessionId: session?.id, guestCount, lines: cart });
      setCart([]);
      await reloadFloor();
      setKotSent(true);
      setTimeout(() => setKotSent(false), 2500);
    } catch (e) {
      setError(e?.message || 'Could not send the order to the kitchen');
    } finally {
      setBusy(false);
    }
  };

  const modeButton = (mode, label) => (
    <button
      key={mode}
      onClick={() => setOrderMode(mode)}
      className={`px-3 py-1.5 rounded-lg transition-all ${
        orderMode === mode ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      {label}
    </button>
  );

  const message = blocker || error || menuError || floorError;

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-slate-900 text-slate-100 font-sans">
      {/* Left & Center: Menu & POS Catalog */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-slate-800">
        <div className="h-14 px-4 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-semibold">
            {modeButton('DINE_IN', 'Dine-In')}
            {modeButton('TAKEAWAY', 'Takeaway')}
            {modeButton('DELIVERY', 'Delivery')}
          </div>

          {dineIn && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Table:</span>
              <select
                value={tableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-orange-400 font-bold text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
              >
                {tables.length === 0 && <option value="">No tables</option>}
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.capacity}p)
                  </option>
                ))}
              </select>

              {!session && (
                <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={guestCount}
                    onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-8 bg-transparent text-center font-bold text-slate-200 focus:outline-none"
                  />
                  <span className="text-slate-500 text-[10px]">pax</span>
                </div>
              )}
            </div>
          )}

          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search menu items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Categories Scroller */}
        <div className="px-4 py-2 bg-slate-950/30 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-950/40'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/50'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>{cat === 'all' ? 'All Items' : cat}</span>
            </button>
          ))}
        </div>

        {message && (
          <p role="alert" className="m-4 mb-0 rounded bg-rose-900 p-3 text-xs text-white">
            {message}
          </p>
        )}

        {/* Item Cards Grid */}
        <div className="flex-1 p-4 overflow-y-auto">
          {!menuLoading && items.length === 0 && !menuError ? (
            <EmptyNotice
              title="No menu items yet"
              message="Add dishes to your catalogue to start billing."
              to="/inventory/items/new"
              linkLabel="Add menu item"
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredMenu.map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.soldOut && handleAddToCart(item)}
                  aria-disabled={item.soldOut}
                  style={item.soldOut ? { opacity: 0.5 } : undefined}
                  className="group relative bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 hover:border-orange-500/60 rounded-2xl p-3.5 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40 select-none"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full border ${
                          item.isVeg ? 'border-emerald-500 bg-emerald-500/20' : 'border-rose-500 bg-rose-500/20'
                        }`}
                      />
                      <span className="text-[11px] text-slate-500 truncate">{item.category}</span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-100 group-hover:text-orange-400 transition-colors line-clamp-2">
                      {item.name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex items-center justify-between">
                    <span className="text-base font-extrabold text-orange-400">
                      {item.soldOut ? 'Sold out' : item.price === null ? 'No price' : `₹${item.price}`}
                    </span>
                    <span className="p-1.5 rounded-xl bg-slate-700/60 group-hover:bg-orange-500 text-slate-300 group-hover:text-white transition-all">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Order Drawer */}
      <div className="w-96 bg-slate-950 flex flex-col shrink-0 border-l border-slate-800">
        <div className="p-3.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Active Ticket</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                {orderMode}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {dineIn
                ? selectedTable
                  ? `${selectedTable.name} • ${session ? session.guestCount : guestCount} Guests`
                  : 'No table selected'
                : 'Not available yet'}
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

        {!dineIn && (
          <p className="m-3 rounded bg-slate-900 border border-slate-800 p-3 text-xs text-slate-400">
            Takeaway and delivery orders are not available yet: the restaurant order API only accepts orders on a table session.
          </p>
        )}
        {dineIn && tables.length === 0 && (
          <p className="m-3 rounded bg-slate-900 border border-slate-800 p-3 text-xs text-slate-400">
            No dining tables exist for this branch. Tables are created during business setup.
          </p>
        )}

        {/* Cart Item Lines */}
        <div className="flex-1 p-3 overflow-y-auto space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <UtensilsCrossed className="w-10 h-10 stroke-[1.5] mb-2 opacity-40 text-orange-500" />
              <p className="text-xs font-semibold text-slate-400">Your ticket is currently empty</p>
              <p className="text-[11px] text-slate-500 mt-1">Tap items from the left menu to start billing</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800/80 rounded-xl p-2.5 flex flex-col gap-1.5 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-xs text-slate-100 truncate">{item.name}</h4>
                  <span className="font-bold text-xs text-slate-100 shrink-0">₹{(item.price * item.qty).toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-end pt-1 border-t border-slate-800/60">
                  <div className="flex items-center gap-2 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60">
                    <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-slate-700 text-slate-300 rounded">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-white min-w-4 text-center">{item.qty}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-slate-700 text-slate-300 rounded">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Actions */}
        {cart.length > 0 && (
          <div className="p-3.5 bg-slate-900 border-t border-slate-800 space-y-2.5">
            <div className="flex justify-between text-sm font-extrabold text-white">
              <span>Subtotal</span>
              <span className="text-orange-400">₹{subtotal.toFixed(2)}</span>
            </div>
            <p className="text-[10px] text-slate-500">Taxes and the final bill are calculated by the server when the order is placed.</p>

            <button
              onClick={handleFireKot}
              disabled={busy || kotSent || !dineIn || !selectedTable || Boolean(blocker)}
              className="w-full py-2.5 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              {kotSent ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>KOT Fired!</span>
                </>
              ) : (
                <>
                  <Flame className="w-3.5 h-3.5" />
                  <span>{busy ? 'Sending...' : 'Place Order & Send KOT'}</span>
                </>
              )}
            </button>

            <button
              disabled
              title="No endpoint exists yet to bill and settle an open table order"
              className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-500 font-bold text-xs flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              <span>Settle Bill (not available yet)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
