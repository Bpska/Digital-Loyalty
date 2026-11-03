import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  QrCode,
  Store,
  Bike,
  ChefHat,
  ArrowRight,
  ArrowLeft,
  X,
  BellRing,
  Check,
  UtensilsCrossed,
  RotateCcw,
  Plus,
  Flame,
  LayoutGrid,
  ChevronRight,
  ChevronLeft,
  Timer,
  Users
} from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

// Pleasant two-tone audio chime using Web Audio API
const playBoardChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.0, now + 0.12); // A5

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.2);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.55);
  } catch (err) {
    console.warn('Audio chime notice:', err);
  }
};

export default function LiveOrdersKanbanPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [orders, setOrders] = useState([]);
  const [selectedSource, setSelectedSource] = useState('ALL');
  const [audioChimeOn, setAudioChimeOn] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ── LOAD ORDERS FROM LOCALSTORAGE (SYNCED WITH TABLE & ORDERS) ──
  const refreshOrders = () => {
    try {
      const localOrders = JSON.parse(localStorage.getItem('heylane_live_orders') || '[]');
      if (Array.isArray(localOrders) && localOrders.length > 0) {
        // Clean out legacy dummy mock orders (ORD-2887 to ORD-2894) if real orders exist
        const hasRealOrders = localOrders.some((o) => !o.id?.match(/^ORD-28(87|89|90|91|93|94)$/));
        const finalOrders = hasRealOrders
          ? localOrders.filter((o) => !o.id?.match(/^ORD-28(87|89|90|91|93|94)$/))
          : localOrders;

        setOrders(finalOrders);
      } else {
        setOrders([]);
      }
    } catch (e) {
      console.warn('Failed to parse live orders:', e);
    }
  };

  useEffect(() => {
    refreshOrders();

    // Cross-tab real-time sync with Table & Orders and KDS
    const handleStorageChange = (e) => {
      if (e.key === 'heylane_live_orders' || e.key === 'heylane_kds_tickets') {
        refreshOrders();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('heylane_kds_updated', refreshOrders);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('heylane_kds_updated', refreshOrders);
    };
  }, []);

  // Save changes to localStorage and notify other tabs
  const syncAndPersistOrders = (updatedList) => {
    setOrders(updatedList);
    try {
      localStorage.setItem('heylane_live_orders', JSON.stringify(updatedList));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.warn('Failed to save live orders:', e);
    }
  };

  // ── ADVANCE ORDER STATUS (FORWARD) ──
  const advanceOrderStatus = (orderId) => {
    const orderToAdvance = orders.find((o) => o.id === orderId);
    if (!orderToAdvance) return;

    let nextStatus = 'PREPARING';
    if (orderToAdvance.status === 'NEW') nextStatus = 'PREPARING';
    else if (orderToAdvance.status === 'PREPARING') nextStatus = 'READY';
    else if (orderToAdvance.status === 'READY') nextStatus = 'SERVED';

    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
    syncAndPersistOrders(updated);

    if (audioChimeOn) playBoardChime();

    const stageNames = {
      PREPARING: 'In Kitchen',
      READY: 'Ready to Serve',
      SERVED: 'Served to Table'
    };
    showToast(`✓ ${orderToAdvance.table} moved to ${stageNames[nextStatus]}`);
  };

  // ── REWIND ORDER STATUS (UNDO / BACKWARD) ──
  const rewindOrderStatus = (orderId) => {
    const orderToRewind = orders.find((o) => o.id === orderId);
    if (!orderToRewind) return;

    let prevStatus = 'NEW';
    if (orderToRewind.status === 'SERVED') prevStatus = 'READY';
    else if (orderToRewind.status === 'READY') prevStatus = 'PREPARING';
    else if (orderToRewind.status === 'PREPARING') prevStatus = 'NEW';

    const updated = orders.map((o) => (o.id === orderId ? { ...o, status: prevStatus } : o));
    syncAndPersistOrders(updated);

    showToast(`↶ ${orderToRewind.table} returned to previous stage`);
  };

  // Add demo order for easy testing
  const handleAddDemoOrder = () => {
    const tableNum = Math.floor(1 + Math.random() * 8);
    const demoKot = `KOT-${Math.floor(1000 + Math.random() * 9000)}`;
    const demoRef = `ORD-${Date.now().toString().slice(-4)}`;

    const newOrder = {
      id: demoRef,
      kotId: demoKot,
      source: 'table',
      table: `Table ${tableNum}`,
      guest: '2 Guests (Dine-in)',
      items: [
        { name: 'Cappuccino Classic', qty: 2 },
        { name: 'Paneer Tikka Panini', qty: 1 }
      ],
      total: 560,
      elapsed: 1,
      status: 'NEW'
    };

    const updated = [newOrder, ...orders];
    syncAndPersistOrders(updated);
    if (audioChimeOn) playBoardChime();
    showToast(`+ New test order created for Table ${tableNum}`);
  };

  // Channel source icon
  const getSourceIcon = (source) => {
    switch (source) {
      case 'table-qr':
        return <QrCode className="w-4 h-4 text-emerald-600" />;
      case 'counter':
        return <Store className="w-4 h-4 text-blue-600" />;
      default:
        return <UtensilsCrossed className="w-4 h-4 text-emerald-600" />;
    }
  };

  // Filter orders by source
  const filteredOrders = orders.filter((o) => {
    if (selectedSource === 'ALL') return true;
    if (selectedSource === 'table') return o.source === 'table';
    if (selectedSource === 'table-qr') return o.source === 'table-qr';
    if (selectedSource === 'counter') return o.source === 'counter';
    return true;
  });

  const newOrders = filteredOrders.filter((o) => o.status === 'NEW');
  const preparingOrders = filteredOrders.filter((o) => o.status === 'PREPARING');
  const readyOrders = filteredOrders.filter((o) => o.status === 'READY');
  const servedOrders = filteredOrders.filter((o) => o.status === 'SERVED');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans select-none antialiased">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-amber-700 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>4. Table Management</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Live Orders Board</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Live Orders Board
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Sync
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time visual order stages — manage customer dining tickets from order placement, kitchen cooking, to table service.
          </p>
        </div>

        {/* Quick Action Navigation Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/restaurant/tables')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
            <span>Table & Orders</span>
          </button>

          <button
            onClick={() => navigate('/restaurant/kds')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <ChefHat className="w-4 h-4 text-amber-600" />
            <span>Kitchen Display (KDS)</span>
          </button>

          <button
            onClick={() => {
              setAudioChimeOn(!audioChimeOn);
              if (!audioChimeOn) playBoardChime();
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors shadow-2xs ${
              audioChimeOn
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
            }`}
            title="Toggle audio alerts"
          >
            {audioChimeOn ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>Chime {audioChimeOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={handleAddDemoOrder}
            className="flex items-center gap-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all"
            title="Create a test dine-in order"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Test Order</span>
          </button>
        </div>
      </div>

      {/* ── TOAST ALERT ── */}
      {toastMessage && (
        <div className="mb-5 p-3 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 text-xs font-bold shadow-md animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── SUMMARY STATS & CHANNEL FILTER BAR ── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        {/* Stage Metric Counters */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-8 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-200" />
            <span className="text-slate-500 font-medium">New Orders:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{newOrders.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-2 ring-blue-200" />
            <span className="text-slate-500 font-medium">In Kitchen:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{preparingOrders.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
            <span className="text-slate-500 font-medium">Ready to Serve:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{readyOrders.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 ring-2 ring-slate-200" />
            <span className="text-slate-500 font-medium">Served to Table:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{servedOrders.length}</span>
          </div>
        </div>

        {/* Source Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'ALL', label: 'All Orders', count: orders.length },
            { id: 'table', label: 'Dine-In Tables', count: orders.filter((o) => o.source === 'table').length },
            { id: 'table-qr', label: 'Table QR', count: orders.filter((o) => o.source === 'table-qr').length },
            { id: 'counter', label: 'Takeaway / Counter', count: orders.filter((o) => o.source === 'counter').length }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedSource(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                selectedSource === tab.id
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* ── 4-STAGE KANBAN BOARD ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
        {/* ════════ STAGE 1: NEW ORDERS ════════ */}
        <div className="bg-slate-100/70 border border-slate-200/90 rounded-3xl p-4 flex flex-col gap-3 min-h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-wide">
                1. New Orders
              </span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black font-mono">
              {newOrders.length}
            </span>
          </div>

          <div className="space-y-3">
            {newOrders.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">No new incoming orders</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Orders taken at tables appear here</p>
              </div>
            ) : (
              newOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border-2 border-amber-300 rounded-2xl p-4 space-y-3 text-xs shadow-xs hover:shadow-md transition-all"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 font-bold shrink-0">
                        {getSourceIcon(order.source)}
                      </div>
                      <div>
                        <span className="font-black text-sm text-slate-900 tracking-tight block">
                          {order.table}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 font-bold">
                          {order.kotId || order.id}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-mono font-black">
                      {order.elapsed || 1}m ago
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{order.guest}</span>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-1.5 py-2 border-t border-slate-100 text-xs">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 font-black text-[11px] text-slate-800">
                            {it.qty}×
                          </span>
                          <span className="font-bold text-slate-800 truncate">{it.name}</span>
                        </div>
                        {it.note && <span className="text-[10px] text-amber-700 font-semibold truncate ml-1">({it.note})</span>}
                      </div>
                    ))}
                  </div>

                  {/* Card Footer */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Total:</span>
                      <span className="font-mono font-black text-slate-900 text-sm">₹{order.total}</span>
                    </div>

                    <button
                      onClick={() => advanceOrderStatus(order.id)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                    >
                      <span>Send to Kitchen</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ════════ STAGE 2: IN KITCHEN ════════ */}
        <div className="bg-slate-100/70 border border-slate-200/90 rounded-3xl p-4 flex flex-col gap-3 min-h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-wide">
                2. In Kitchen
              </span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-black font-mono">
              {preparingOrders.length}
            </span>
          </div>

          <div className="space-y-3">
            {preparingOrders.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">No orders cooking</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Tickets active in kitchen display</p>
              </div>
            ) : (
              preparingOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border-2 border-blue-200 rounded-2xl p-4 space-y-3 text-xs shadow-xs hover:shadow-md transition-all"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold shrink-0">
                        <ChefHat className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-black text-sm text-slate-900 tracking-tight block">
                          {order.table}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 font-bold">
                          {order.kotId || order.id}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 font-mono font-black">
                      Cooking
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{order.guest}</span>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-1.5 py-2 border-t border-slate-100 text-xs">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 font-black text-[11px] text-slate-800">
                            {it.qty}×
                          </span>
                          <span className="font-bold text-slate-800 truncate">{it.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Card Footer */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Total:</span>
                      <span className="font-mono font-black text-slate-900 text-sm">₹{order.total}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => rewindOrderStatus(order.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Move back to New Orders"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => advanceOrderStatus(order.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Food Ready</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ════════ STAGE 3: READY TO SERVE ════════ */}
        <div className="bg-slate-100/70 border border-slate-200/90 rounded-3xl p-4 flex flex-col gap-3 min-h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-wide">
                3. Ready to Serve
              </span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black font-mono">
              {readyOrders.length}
            </span>
          </div>

          <div className="space-y-3">
            {readyOrders.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">No orders waiting</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Cooked food ready for table pickup</p>
              </div>
            ) : (
              readyOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border-2 border-emerald-300 rounded-2xl p-4 space-y-3 text-xs shadow-xs hover:shadow-md transition-all ring-1 ring-emerald-100"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-black text-sm text-slate-900 tracking-tight block">
                          {order.table}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 font-bold">
                          {order.kotId || order.id}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-800 font-black uppercase">
                      Ready!
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{order.guest}</span>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-1.5 py-2 border-t border-slate-100 text-xs">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 font-black text-[11px]">
                            {it.qty}×
                          </span>
                          <span className="font-bold text-slate-800 truncate">{it.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Card Footer */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Total:</span>
                      <span className="font-mono font-black text-slate-900 text-sm">₹{order.total}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => rewindOrderStatus(order.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Move back to Cooking"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => advanceOrderStatus(order.id)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-emerald-600 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                      >
                        <span>Mark Served</span>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ════════ STAGE 4: SERVED TO TABLE ════════ */}
        <div className="bg-slate-100/70 border border-slate-200/90 rounded-3xl p-4 flex flex-col gap-3 min-h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-wide">
                4. Served to Table
              </span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-black font-mono">
              {servedOrders.length}
            </span>
          </div>

          <div className="space-y-3">
            {servedOrders.length === 0 ? (
              <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">No served orders</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Orders delivered to diners</p>
              </div>
            ) : (
              servedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs shadow-2xs hover:shadow-xs transition-all opacity-85"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-extrabold text-sm text-slate-800 block">
                        {order.table}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {order.kotId || order.id}
                      </span>
                    </div>

                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Dining Active
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-medium">
                    {order.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">Bill Amount:</span>
                    <span className="font-mono font-black text-slate-900 text-sm">₹{order.total}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
