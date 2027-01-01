import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Search, Plus, Minus, Trash2, ChefHat, Clock, CheckCircle2, ArrowLeft } from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { useRestaurantContext } from '../hooks/useRestaurantContext';
import { useFloor } from '../hooks/useFloor';
import { useMenuItems } from '../hooks/useMenuItems';
import { useKitchenBoard } from '../hooks/useKitchenBoard';
import { placeKitchenOrder, orderBlocker } from '../utils/placeKitchenOrder';
import EmptyNotice from '../components/EmptyNotice';

export default function TableOrderTakingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const ctx = useRestaurantContext();
  const { tables, sessions, reload: reloadFloor } = useFloor(ctx.branchId);
  const { items: menu, loading: menuLoading, error: menuError } = useMenuItems(ctx.branchId);
  const { tickets, error: kitchenError } = useKitchenBoard(ctx.branchId);

  const [pureVegOnly, setPureVegOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [searchQuery, setSearchQuery] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const [newOrderItems, setNewOrderItems] = useState([]);
  const [kotFiredSuccess, setKotFiredSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendingRecovery, setPendingRecovery] = useState(null);

  const table = tables.find((t) => t.id === id) || null;
  const session = sessions.find((s) => s.tableId === id) || null;
  const firedLines = session
    ? tickets
        .filter((t) => t.sessionId === session.id && t.status !== 'CANCELLED')
        .flatMap((t) => t.lines.map((l) => ({ ...l, kot: t.label, ticketStatus: t.status })))
    : [];
  const elapsed = session ? Math.max(0, Math.floor((Date.now() - new Date(session.openedAt).getTime()) / 60000)) : 0;
  const blocker = orderBlocker(ctx);

  const addToNewOrder = (dish) => {
    if (dish.price === null || !dish.unitId) {
      setError(`${dish.name} has no price or unit configured and cannot be ordered.`);
      return;
    }
    setError('');
    setNewOrderItems((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) return prev.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...dish, qty: 1 }];
    });
  };

  const updateNewItemQty = (dishId, delta) => {
    setNewOrderItems((prev) =>
      prev
        .map((i) => (i.id === dishId ? (i.qty + delta > 0 ? { ...i, qty: i.qty + delta } : null) : i))
        .filter(Boolean)
    );
  };

  const handleFireKot = async () => {
    if (newOrderItems.length === 0 || busy || blocker || !table) return;
    setBusy(true);
    setError('');
    try {
      const activeSessId = session?.id || pendingRecovery?.sessionId;
      await placeKitchenOrder({
        ctx,
        tableId: table.id,
        sessionId: activeSessId,
        existingDocumentId: pendingRecovery?.documentId || null,
        guestCount,
        lines: newOrderItems,
      });
      setPendingRecovery(null);
      setNewOrderItems([]);
      await reloadFloor();
      setKotFiredSuccess(true);
      setTimeout(() => setKotFiredSuccess(false), 3000);
    } catch (e) {
      if (e?.recovery) {
        setPendingRecovery(e.recovery);
        await reloadFloor().catch(() => {});
      }
      setError(e?.error?.message || e?.message || 'Could not send the order to the kitchen');
    } finally {
      setBusy(false);
    }
  };

  // Global keybindings
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F9') {
        e.preventDefault();
        handleFireKot();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const newTotal = newOrderItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const categoryNames = ['All Items', ...new Set(menu.map((m) => m.category))];
  const filteredDishes = menu.filter((item) => {
    const matchCat = selectedCategory === 'All Items' || item.category === selectedCategory;
    const matchQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchVeg = !pureVegOnly || item.isVeg;
    return matchCat && matchQuery && matchVeg;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      {/* Sub-Header Operational Context Strip */}
      <header className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/restaurant/tables')}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Floor Plan</span>
          </button>

          <div className="flex items-center gap-2 bg-teal-500/10 text-teal-300 px-2.5 py-1 rounded-lg border border-teal-500/20 font-semibold">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span className="font-bold">{table ? table.name : 'Table'}</span>
            {table && (
              <span className="text-slate-400 font-normal">
                ({table.area || 'Main'} · {table.capacity} Pax)
              </span>
            )}
          </div>

          {session && (
            <span className="flex items-center gap-1 text-amber-400">
              <Clock className="w-3 h-3" /> {elapsed}m elapsed
            </span>
          )}
        </div>

        <button
          onClick={handleFireKot}
          disabled={newOrderItems.length === 0 || busy || Boolean(blocker)}
          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-black font-bold rounded-lg text-xs flex items-center gap-1.5 shadow"
        >
          <ChefHat className="w-4 h-4" />
          <span>Fire KOT</span>
          <KeyHint combo="F9" />
        </button>
      </header>

      {(blocker || error || menuError || kitchenError) && (
        <p role="alert" className="m-3 rounded bg-rose-900 p-3 text-xs text-white">
          {blocker || error || menuError || kitchenError}
        </p>
      )}

      {/* Main 3-Column Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUMN 1: CATEGORIES & DIET */}
        <aside className="w-52 border-r border-slate-800 p-3 bg-slate-950 flex flex-col gap-3 shrink-0">
          <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Pure Veg Only</span>
              <input
                type="checkbox"
                checked={pureVegOnly}
                onChange={(e) => setPureVegOnly(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block px-1 mb-1">Course Categories</span>
            {categoryNames.map((name) => {
              const isSelected = selectedCategory === name;
              return (
                <button
                  key={name}
                  onClick={() => setSelectedCategory(name)}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-medium transition-all ${
                    isSelected ? 'bg-teal-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className="truncate">{name}</span>
                  <CountBadge count={name === 'All Items' ? menu.length : menu.filter((m) => m.category === name).length} className={`text-[10px] px-1 rounded ${isSelected ? 'bg-black/20 text-white' : 'bg-slate-800 text-slate-500'}`} />
                </button>
              );
            })}
          </div>
        </aside>

        {/* COLUMN 2: MENU ITEMS CATALOG */}
        <section className="flex-1 flex flex-col p-3 overflow-hidden bg-slate-900/60 border-r border-slate-800">
          <div className="relative mb-3 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              className="w-full h-9 pl-9 pr-3 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            {!menuLoading && menu.length === 0 && !menuError ? (
              <EmptyNotice
                title="No menu items yet"
                message="Add dishes to your catalogue to start taking orders."
                to="/inventory/items/new"
                linkLabel="Add menu item"
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish.id}
                    onClick={() => !dish.soldOut && addToNewOrder(dish)}
                    aria-disabled={dish.soldOut}
                    className={`${dish.soldOut ? 'opacity-50 ' : ''}bg-slate-950 border border-slate-800 hover:border-teal-500/60 rounded-xl p-2.5 flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98] group`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${dish.isVeg ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <span className="text-[10px] text-slate-500 truncate">{dish.category}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-teal-300 line-clamp-2">{dish.name}</h4>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-sm font-bold text-teal-300 font-mono">
                        {dish.soldOut ? 'Sold out' : dish.price === null ? 'No price' : `₹${dish.price.toFixed(2)}`}
                      </span>
                      <span className="w-6 h-6 rounded bg-teal-600/30 text-teal-300 group-hover:bg-teal-600 group-hover:text-white flex items-center justify-center text-xs font-bold transition-colors">
                        +
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* COLUMN 3: TABLE TICKET & KOT LEDGER */}
        <aside className="w-[370px] lg:w-[410px] flex flex-col bg-slate-950 p-3 shrink-0">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
            <span className="font-bold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-teal-400" />
              <span>Running Ticket • {table ? table.name : 'Table'}</span>
            </span>
            {session ? (
              <span className="text-[10px] font-mono text-slate-400">{session.guestCount} Pax</span>
            ) : (
              <label className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                Guests
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={guestCount}
                  onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-12 bg-slate-900 border border-slate-700 rounded text-center text-white"
                />
              </label>
            )}
          </div>

          {kotFiredSuccess && (
            <div className="p-2 mb-2 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4" />
              <span>KOT dispatched to the kitchen display.</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs mb-2">
            {firedLines.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">
                  In Kitchen ({firedLines.length} items)
                </span>
                {firedLines.map((item) => (
                  <div key={item.id} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-200">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {item.kot} • {item.qty} qty
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.ticketStatus === 'SERVED' ? 'bg-emerald-500/20 text-emerald-300' : item.ticketStatus === 'READY' ? 'bg-teal-500/20 text-teal-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {item.ticketStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                Pending Fire KOT ({newOrderItems.length} new items)
              </span>
              {newOrderItems.length === 0 ? (
                <div className="p-4 text-center text-slate-600 text-xs border border-dashed border-slate-800 rounded-lg">
                  Tap dishes from menu to add new items
                </div>
              ) : (
                newOrderItems.map((item) => (
                  <div key={item.id} className="p-2 rounded-lg bg-slate-900 border border-amber-900/40 text-xs flex items-center justify-between">
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-semibold text-white truncate">{item.name}</div>
                      <div className="text-[10px] text-amber-300 font-mono">
                        ₹{item.price} × {item.qty} = <strong>₹{(item.price * item.qty).toFixed(2)}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <div className="flex items-center bg-slate-950 rounded border border-slate-800">
                        <button onClick={() => updateNewItemQty(item.id, -1)} className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono font-bold text-white">{item.qty}</span>
                        <button onClick={() => updateNewItemQty(item.id, 1)} className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => setNewOrderItems(newOrderItems.filter((i) => i.id !== item.id))}
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1 text-xs mb-2.5">
            <div className="flex justify-between font-bold">
              <span className="text-white text-sm">New Items Subtotal</span>
              <span className="text-lg text-teal-300 font-mono">₹{newTotal.toFixed(2)}</span>
            </div>
            <p className="text-[10px] text-slate-500">Taxes and the final bill are calculated by the server when the order is placed.</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleFireKot}
              disabled={newOrderItems.length === 0 || busy || Boolean(blocker)}
              className="py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-black font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <ChefHat className="w-4 h-4" />
              <span>{busy ? 'Sending...' : 'Fire KOT (F9)'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/pos/tables')}
              disabled={firedLines.length === 0 && !session}
              className="py-2.5 bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold rounded-xl text-xs transition-colors"
            >
              Bill & Settle →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
