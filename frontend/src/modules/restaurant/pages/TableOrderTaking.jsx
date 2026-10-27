import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  UtensilsCrossed,
  Search,
  Plus,
  Minus,
  Trash2,
  ChefHat,
  Printer,
  Clock,
  CheckCircle2,
  AlertCircle,
  Coffee,
  Wine,
  Sparkles,
  Flame,
  ArrowLeft,
  X,
  CreditCard,
  Banknote,
  QrCode
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

const RESTAURANT_MENU = [
  { id: '101', name: 'Masala Chai Kulhad', category: 'Hot Beverages', price: 30, veg: true, spice: 'Mild' },
  { id: '102', name: 'Special Filter Coffee', category: 'Hot Beverages', price: 40, veg: true, spice: 'Mild' },
  { id: '103', name: 'Cold Coffee with Ice Cream', category: 'Cold Drinks', price: 120, veg: true, spice: 'Mild' },
  { id: '104', name: 'Paneer Tikka Angara', category: 'Starters & Bites', price: 240, veg: true, spice: 'Spicy' }
];

export default function TableOrderTakingPage() {
  const { id = 'T-04' } = useParams();
  const navigate = useNavigate();

  // Diet & Filters
  const [pureVegOnly, setPureVegOnly] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [menu, setMenu] = useState([]);

  useEffect(() => {
    async function loadMenu() {
      try {
        const res = await restaurantApi.getItems();
        const list = Array.isArray(res) ? res : (res?.data || []);
        if (list && list.length > 0) {
          const mapped = list.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category?.name || item.kind || 'Main Course',
            price: Number(item.mrp || item.price || 100),
            veg: item.isVeg !== undefined ? item.isVeg : true,
            spice: 'Mild'
          }));
          setMenu(mapped);
        }
      } catch (e) {
        console.warn('Could not load menu items:', e);
      }
    }
    loadMenu();
  }, []);

  // Already fired KOT items (In Kitchen)
  const [firedKotItems, setFiredKotItems] = useState([]);

  // Unfired / New pending items for this order session
  const [newOrderItems, setNewOrderItems] = useState([]);

  // Modifiers Modal
  const [modifyingItem, setModifyingItem] = useState(null);
  const [selectedMod, setSelectedMod] = useState('Normal');

  // Success state
  const [kotFiredSuccess, setKotFiredSuccess] = useState(false);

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
  }, [newOrderItems]);

  const addToNewOrder = (dish) => {
    setNewOrderItems((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) => (i.id === dish.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...dish, qty: 1, modifier: null }];
    });
  };

  const updateNewItemQty = (dishId, delta) => {
    setNewOrderItems((prev) =>
      prev
        .map((i) => {
          if (i.id === dishId) {
            const next = i.qty + delta;
            return next > 0 ? { ...i, qty: next } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  const handleFireKot = () => {
    if (newOrderItems.length === 0) return;
    const kotBatchNumber = `KOT #${firedKotItems.length > 0 ? 2 : 1}`;
    const stampedItems = newOrderItems.map((i) => ({ ...i, kotNo: kotBatchNumber }));

    setFiredKotItems((prev) => [...prev, ...stampedItems]);
    setNewOrderItems([]);
    setKotFiredSuccess(true);
    setTimeout(() => setKotFiredSuccess(false), 3000);
  };

  // Calculations
  const firedTotal = firedKotItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const newTotal = newOrderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const runningSubtotal = firedTotal + newTotal;
  const runningGst = Math.round(runningSubtotal * 0.05);
  const grandTotal = runningSubtotal + runningGst;

  const categories = [
    { name: 'All Items', count: 64, shortcut: 'F3' },
    { name: 'Hot Beverages', count: 12, shortcut: '1' },
    { name: 'Cold Drinks', count: 8, shortcut: '2' },
    { name: 'Starters & Bites', count: 16, shortcut: '3' },
    { name: 'Main Course', count: 22, shortcut: '4' },
    { name: 'Breads & Rice', count: 14, shortcut: '5' },
    { name: 'Desserts', count: 8, shortcut: '6' }
  ];

  const filteredDishes = menu.filter((item) => {
    const matchCat = selectedCategory === 'All Items' || selectedCategory === 'All' || item.category === selectedCategory;
    const matchQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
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
            <span className="font-bold">Table {id}</span>
            <span className="text-slate-400 font-normal">(Ground AC · 4 Pax)</span>
          </div>

          <div className="flex items-center gap-2 text-slate-400">
            <span>Bill: <strong className="text-white font-mono">#OR-8921</strong></span>
            <span>•</span>
            <span>Server: <strong className="text-slate-200">Rajesh M.</strong></span>
            <span>•</span>
            <span className="flex items-center gap-1 text-amber-400">
              <Clock className="w-3 h-3" /> 42m elapsed
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleFireKot}
            disabled={newOrderItems.length === 0}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-black font-bold rounded-lg text-xs flex items-center gap-1.5 shadow"
          >
            <ChefHat className="w-4 h-4" />
            <span>Fire KOT</span>
            <KeyHint combo="F9" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= COLUMN 1 (18%): CATEGORIES & DIET ================= */}
        <aside className="w-52 border-r border-slate-800 p-3 bg-slate-950 flex flex-col gap-3 shrink-0">
          {/* Pure Veg Toggle Card */}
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
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Jain & Satvik friendly</span>
            </div>
          </div>

          {/* Categories Nav */}
          <div className="flex-1 overflow-y-auto space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block px-1 mb-1">
              Course Categories
            </span>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-teal-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className={`text-[10px] px-1 rounded ${isSelected ? 'bg-black/20 text-white' : 'bg-slate-800 text-slate-500'}`}>
                    {cat.shortcut}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ================= COLUMN 2 (48%): MENU ITEMS CATALOG ================= */}
        <section className="flex-1 flex flex-col p-3 overflow-hidden bg-slate-900/60 border-r border-slate-800">
          {/* Search bar */}
          <div className="relative mb-3 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes or punch code... (F2)"
              className="w-full h-9 pl-9 pr-3 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Dishes grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredDishes.map((dish) => (
                <div
                  key={dish.id}
                  onClick={() => addToNewOrder(dish)}
                  className="bg-slate-950 border border-slate-800 hover:border-teal-500/60 rounded-xl p-2.5 flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98] group"
                >
                  <div>
                    <div className="h-24 w-full rounded-lg bg-slate-800 mb-2 overflow-hidden relative">
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <span className="text-[10px] font-mono px-1 py-0.2 bg-black/70 text-white rounded">
                          #{dish.id}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-white group-hover:text-teal-300 line-clamp-1">
                      {dish.name}
                    </h4>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                      <Flame className="w-3 h-3 text-amber-500" />
                      <span>{dish.spice}</span>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-bold text-teal-300 font-mono">₹{dish.price}.00</span>
                    <button className="w-6 h-6 rounded bg-teal-600/30 text-teal-300 hover:bg-teal-600 hover:text-white flex items-center justify-center text-xs font-bold transition-colors">
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= COLUMN 3 (34%): TABLE TICKET & KOT LEDGER ================= */}
        <aside className="w-[370px] lg:w-[410px] flex flex-col bg-slate-950 p-3 shrink-0">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
            <span className="font-bold text-xs text-white uppercase tracking-wider flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-teal-400" />
              <span>Running Ticket • Table {id}</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">4 Pax</span>
          </div>

          {/* Success Banner */}
          {kotFiredSuccess && (
            <div className="p-2 mb-2 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs flex items-center gap-1.5 animate-pulse">
              <CheckCircle2 className="w-4 h-4" />
              <span>KOT #2 dispatched to Hot Kitchen display!</span>
            </div>
          )}

          {/* Items Container */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs mb-2">
            {/* 1. Already fired items in kitchen */}
            {firedKotItems.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">
                  Cooking in Kitchen ({firedKotItems.length} items)
                </span>
                {firedKotItems.map((item, idx) => (
                  <div
                    key={`fired-${idx}`}
                    className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-xs flex items-center justify-between opacity-80"
                  >
                    <div>
                      <div className="font-semibold text-slate-200">{item.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {item.kotNo} • {item.qty} × ₹{item.price} {item.modifier && `(${item.modifier})`}
                      </div>
                    </div>
                    <span className="font-mono text-slate-300 font-bold">₹{item.price * item.qty}</span>
                  </div>
                ))}
              </div>
            )}

            {/* 2. New unfired items pending KOT dispatch */}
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
                  <div
                    key={item.id}
                    className="p-2 rounded-lg bg-slate-900 border border-amber-900/40 text-xs flex items-center justify-between"
                  >
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-semibold text-white truncate">{item.name}</div>
                      <div className="text-[10px] text-amber-300 font-mono">
                        ₹{item.price} × {item.qty} = <strong>₹{item.price * item.qty}</strong>
                        {item.modifier && <span className="text-slate-400 ml-1">({item.modifier})</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <div className="flex items-center bg-slate-950 rounded border border-slate-800">
                        <button
                          onClick={() => updateNewItemQty(item.id, -1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono font-bold text-white">{item.qty}</span>
                        <button
                          onClick={() => updateNewItemQty(item.id, 1)}
                          className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white"
                        >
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

          {/* Running Totals Calculation */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1 text-xs mb-2.5">
            <div className="flex justify-between text-slate-400">
              <span>Running Subtotal</span>
              <span className="font-mono text-slate-200">₹{runningSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>GST (5% Restaurant)</span>
              <span className="font-mono text-slate-200">₹{runningGst.toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-800 pt-1 flex justify-between font-bold">
              <span className="text-white text-sm">Table Total</span>
              <span className="text-lg text-teal-300 font-mono">₹{grandTotal}.00</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleFireKot}
              disabled={newOrderItems.length === 0}
              className="py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-black font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <ChefHat className="w-4 h-4" />
              <span>Fire KOT (F9)</span>
            </button>

            <button
              onClick={() => {
                alert(`Final bill of ₹${grandTotal} for Table ${id} printed.`);
                navigate('/restaurant/tables');
              }}
              className="py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Bill & Settle</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
