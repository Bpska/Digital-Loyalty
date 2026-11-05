import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  AlertCircle,
  Volume2,
  VolumeX,
  RotateCcw,
  Maximize2,
  Minimize2,
  Check,
  Timer,
  UtensilsCrossed,
  Coffee,
  ArrowLeft,
  Sparkles,
  Layers,
  Filter,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Flame,
  FileText
} from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

// Pleasant two-tone kitchen chime using browser Web Audio API
const playKitchenChime = () => {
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

export default function KitchenDisplayPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  );
  const [tickets, setTickets] = useState([]);
  const [completedTickets, setCompletedTickets] = useState([]);
  const [selectedStation, setSelectedStation] = useState('ALL');
  const [activeTab, setActiveTab] = useState('ACTIVE'); // 'ACTIVE' | 'COMPLETED'
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [recalledTicket, setRecalledTicket] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const prevTicketCountRef = useRef(0);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ── LOAD TICKETS (FILTER OUT UNRELATED DUMMY MOCKS, SHOW REAL TABLE ORDERS) ──
  const refreshTicketsFromStorage = () => {
    try {
      const raw = localStorage.getItem('heylane_kds_tickets');
      const parsed = raw ? JSON.parse(raw) : [];

      // Filter out legacy dummy mocks (KOT-1038 to KOT-1043) if real table orders exist
      const cleanList = Array.isArray(parsed)
        ? parsed.filter((t) => {
            // Keep genuine table orders or user created ones
            return !t.id?.match(/^KOT-10(38|39|40|41|42|43)$/);
          })
        : [];

      // Update timestamps/elapsed
      const now = Date.now();
      const updated = cleanList.map((t) => {
        const ticketTime = t.timestamp ? new Date(t.timestamp).getTime() : now;
        const elapsedSecs = Math.max(0, Math.floor((now - ticketTime) / 1000));
        return {
          ...t,
          elapsedSeconds: elapsedSecs,
          timeElapsed: Math.floor(elapsedSecs / 60)
        };
      });

      // Play chime if new order arrived
      if (chimeEnabled && updated.length > prevTicketCountRef.current && prevTicketCountRef.current > 0) {
        playKitchenChime();
        showToast('🔔 New order received from dining table!');
      }
      prevTicketCountRef.current = updated.length;

      setTickets(updated);

      // Load completed tickets
      const completedRaw = localStorage.getItem('heylane_kds_completed_tickets');
      if (completedRaw) {
        setCompletedTickets(JSON.parse(completedRaw));
      }
    } catch (e) {
      console.warn('Failed to parse kds tickets:', e);
    }
  };

  // Initial load & real-time sync listeners
  useEffect(() => {
    refreshTicketsFromStorage();

    // Listen for storage events (cross-tab sync with Table & Orders)
    const handleStorageChange = (e) => {
      if (e.key === 'heylane_kds_tickets' || e.key === 'heylane_kds_completed_tickets') {
        refreshTicketsFromStorage();
      }
    };

    // Custom event listener from Table & Orders
    const handleCustomKdsUpdate = () => {
      refreshTicketsFromStorage();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('heylane_kds_updated', handleCustomKdsUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('heylane_kds_updated', handleCustomKdsUpdate);
    };
  }, [chimeEnabled]);

  // Live seconds timer ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
      );

      // Increment elapsed seconds dynamically on all active tickets
      setTickets((prev) =>
        prev.map((t) => {
          const now = Date.now();
          const ticketTime = t.timestamp ? new Date(t.timestamp).getTime() : now;
          const elapsedSecs = Math.max(0, Math.floor((now - ticketTime) / 1000));
          return {
            ...t,
            elapsedSeconds: elapsedSecs,
            timeElapsed: Math.floor(elapsedSecs / 60)
          };
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcut: Press 'R' to recall last bumped ticket
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.key === 'r' || e.key === 'R') && recalledTicket) {
        handleRecallTicket();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [recalledTicket, tickets]);

  // Toggle individual item done
  const handleToggleItemDone = (ticketId, lineId) => {
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        const lines = t.lines.map((l) => (l.id === lineId ? { ...l, done: !l.done } : l));
        return { ...t, lines };
      }
      return t;
    });

    setTickets(updated);
    localStorage.setItem('heylane_kds_tickets', JSON.stringify(updated));
  };

  // Bump Ticket (Mark Ready & Remove from queue)
  const handleBumpTicket = (ticketId) => {
    const ticketToBump = tickets.find((t) => t.id === ticketId);
    if (!ticketToBump) return;

    if (chimeEnabled) playKitchenChime();

    const bumpedRecord = {
      ...ticketToBump,
      status: 'READY',
      bumpedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      bumpedTimestamp: Date.now()
    };

    const remaining = tickets.filter((t) => t.id !== ticketId);
    const updatedCompleted = [bumpedRecord, ...completedTickets.slice(0, 49)];

    setTickets(remaining);
    setCompletedTickets(updatedCompleted);
    setRecalledTicket(bumpedRecord);

    localStorage.setItem('heylane_kds_tickets', JSON.stringify(remaining));
    localStorage.setItem('heylane_kds_completed_tickets', JSON.stringify(updatedCompleted));

    // Also update Kanban live order status if matching
    try {
      const liveOrders = JSON.parse(localStorage.getItem('heylane_live_orders') || '[]');
      const updatedLive = liveOrders.map((lo) => (lo.kotId === ticketId ? { ...lo, status: 'READY' } : lo));
      localStorage.setItem('heylane_live_orders', JSON.stringify(updatedLive));
    } catch {}

    showToast(`✓ ${ticketToBump.id} (${ticketToBump.table}) marked ready and served!`);
  };

  // Recall bumped ticket
  const handleRecallTicket = () => {
    if (!recalledTicket) return;

    const restored = { ...recalledTicket, status: 'COOKING' };
    const updatedTickets = [restored, ...tickets];
    const updatedCompleted = completedTickets.filter((t) => t.id !== recalledTicket.id);

    setTickets(updatedTickets);
    setCompletedTickets(updatedCompleted);
    setRecalledTicket(null);

    localStorage.setItem('heylane_kds_tickets', JSON.stringify(updatedTickets));
    localStorage.setItem('heylane_kds_completed_tickets', JSON.stringify(updatedCompleted));

    showToast(`↶ Recalled ${restored.id} back to active kitchen queue.`);
  };

  // Restore from completed list
  const handleRestoreCompleted = (item) => {
    const restored = { ...item, status: 'COOKING' };
    const updatedTickets = [restored, ...tickets];
    const updatedCompleted = completedTickets.filter((t) => t.id !== item.id);

    setTickets(updatedTickets);
    setCompletedTickets(updatedCompleted);

    localStorage.setItem('heylane_kds_tickets', JSON.stringify(updatedTickets));
    localStorage.setItem('heylane_kds_completed_tickets', JSON.stringify(updatedCompleted));

    showToast(`Restored ${item.id} (${item.table}) to active queue.`);
  };

  // Clear completed history
  const handleClearCompleted = () => {
    setCompletedTickets([]);
    localStorage.removeItem('heylane_kds_completed_tickets');
    showToast('Completed history cleared.');
  };

  // Add demo order (convenience test tool for user)
  const handleAddDemoOrder = () => {
    const randomNum = Math.floor(1 + Math.random() * 8);
    const demoKot = `KOT-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTicket = {
      id: demoKot,
      orderRef: `ORD-${Date.now().toString().slice(-4)}`,
      table: `Table ${randomNum}`,
      channel: 'Main Dining Hall',
      server: 'Owner / Server',
      timestamp: new Date().toISOString(),
      status: 'COOKING',
      notes: 'Serve hot & fresh with extra tissues',
      lines: [
        { id: `d1-${Date.now()}`, name: 'Cappuccino Classic', qty: 2, done: false, category: 'Beverages' },
        { id: `d2-${Date.now()}`, name: 'Avocado Sourdough Toast', qty: 1, done: false, category: 'Food' }
      ]
    };

    const updated = [newTicket, ...tickets];
    setTickets(updated);
    localStorage.setItem('heylane_kds_tickets', JSON.stringify(updated));
    if (chimeEnabled) playKitchenChime();
    showToast(`Added test order ${demoKot} for Table ${randomNum}`);
  };

  // Fullscreen toggle
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Station filtering
  const filteredTickets = tickets.filter((ticket) => {
    if (selectedStation === 'ALL') return true;
    if (selectedStation === 'BEVERAGES') {
      return ticket.lines.some((l) =>
        /coffee|latte|brew|tea|frappe|drink|shake|lassi|mojito/i.test(l.name)
      );
    }
    if (selectedStation === 'BAKERY') {
      return ticket.lines.some((l) =>
        /croissant|cake|pastry|dessert|cheesecake|lava|brownie/i.test(l.name)
      );
    }
    if (selectedStation === 'FOOD') {
      return ticket.lines.some((l) =>
        !/coffee|latte|brew|tea|frappe|drink|shake|croissant|cake|pastry|cheesecake/i.test(l.name)
      );
    }
    return true;
  });

  // KPI Calculations
  const totalActive = tickets.length;
  const totalPendingItems = tickets.reduce(
    (sum, t) => sum + t.lines.filter((l) => !l.done).reduce((s, l) => s + l.qty, 0),
    0
  );
  const totalCompleted = completedTickets.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans select-none antialiased">
      {/* ── TOP UNIFIED HEADER (CLEAN WHITE THEME) ── */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs">
        {/* Left: Exit/Back to Tables & Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/restaurant/tables')}
            className="flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl border border-slate-200/80 transition-colors shadow-2xs"
            title="Return to Table & Orders floor layout"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span>Table & Orders</span>
          </button>

          <div className="h-6 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <ChefHat className="w-4.5 h-4.5 stroke-[2.3]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight leading-tight">
                  Kitchen Order Display (KDS)
                </h1>
                <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-extrabold uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Feed
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {activeBranch?.name || 'HeyLane Café'} • Real-time orders sent from dining tables
              </p>
            </div>
          </div>
        </div>

        {/* Center: Active vs Completed Tabs */}
        <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold">
          <button
            onClick={() => setActiveTab('ACTIVE')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'ACTIVE'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Active Orders</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800 font-black' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {totalActive}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('COMPLETED')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'COMPLETED'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Completed Today</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === 'COMPLETED' ? 'bg-slate-900 text-white font-black' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {totalCompleted}
            </span>
          </button>
        </div>

        {/* Right: Clock, Chime, Recall, Fullscreen */}
        <div className="flex items-center gap-2">
          {/* Live Clock */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{currentTime}</span>
          </div>

          {/* Audio Chime Button */}
          <button
            onClick={() => {
              setChimeEnabled(!chimeEnabled);
              if (!chimeEnabled) playKitchenChime();
            }}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
              chimeEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                : 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200'
            }`}
            title={chimeEnabled ? 'Kitchen chime sound is ON' : 'Kitchen chime sound is MUTED'}
          >
            {chimeEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          {/* Recall Button */}
          {recalledTicket && (
            <button
              onClick={handleRecallTicket}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-all shadow-2xs animate-in fade-in"
              title="Recall last bumped ticket [Press R]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
              <span>Recall {recalledTicket.id}</span>
            </button>
          )}

          {/* Fullscreen Button */}
          <button
            onClick={handleToggleFullscreen}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="bg-emerald-600 text-white px-4 py-2 text-center text-xs font-bold shadow-md flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── SUB-HEADER: KPI STRIP & STATION FILTER (CLEAN LIGHT THEME) ── */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* KPI Mini-cards */}
        <div className="flex items-center gap-3 sm:gap-6 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
            <span className="text-slate-500 font-medium">Active KOTs:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{totalActive}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-200" />
            <span className="text-slate-500 font-medium">Pending Items:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{totalPendingItems}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-2 ring-blue-200" />
            <span className="text-slate-500 font-medium">Served Today:</span>
            <span className="font-extrabold text-slate-900 font-mono text-sm">{totalCompleted}</span>
          </div>
        </div>

        {/* Station Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'ALL', label: 'All Stations' },
            { id: 'FOOD', label: 'Hot Kitchen & Food' },
            { id: 'BEVERAGES', label: 'Coffee & Drinks' },
            { id: 'BAKERY', label: 'Bakery & Dessert' }
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStation(st.id)}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                selectedStation === st.id
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {st.label}
            </button>
          ))}

          {/* Quick Helper to add test demo order */}
          <button
            onClick={handleAddDemoOrder}
            className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold rounded-lg transition-colors ml-1"
            title="Create a test dine-in order"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Test Order</span>
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ── */}
      <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
        {/* VIEW: ACTIVE ORDERS */}
        {activeTab === 'ACTIVE' && (
          <div>
            {filteredTickets.length === 0 ? (
              /* CLEAN EMPTY STATE */
              <div className="max-w-md mx-auto my-16 bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-xs">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4 text-emerald-600">
                  <ChefHat className="w-8 h-8 stroke-[2]" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">Kitchen Queue is Clear!</h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  No pending kitchen tickets right now. When an order is taken from any dining table under{' '}
                  <strong className="text-slate-800">Table & Orders</strong>, it will appear here in real time.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 mt-6">
                  <button
                    onClick={() => navigate('/restaurant/tables')}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
                  >
                    <UtensilsCrossed className="w-4 h-4" />
                    <span>Go to Table & Orders</span>
                  </button>

                  <button
                    onClick={handleAddDemoOrder}
                    className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                  >
                    + Add Demo Order
                  </button>
                </div>
              </div>
            ) : (
              /* CLEAN ATTRACTIVE KDS CARDS GRID */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-start">
                {filteredTickets.map((ticket) => {
                  const elapsedMins = ticket.timeElapsed || 0;
                  const elapsedSecs = ticket.elapsedSeconds || 0;
                  const minsPart = Math.floor(elapsedSecs / 60);
                  const secsPart = (elapsedSecs % 60).toString().padStart(2, '0');

                  const isUrgent = elapsedMins >= 15;
                  const isCooking = elapsedMins >= 6 && elapsedMins < 15;
                  const isFresh = elapsedMins < 6;

                  // Age status styling
                  const statusBorder = isUrgent
                    ? 'border-rose-400 bg-rose-50/20'
                    : isCooking
                    ? 'border-amber-400 bg-amber-50/20'
                    : 'border-emerald-300 bg-emerald-50/15';

                  const timerBadge = isUrgent
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : isCooking
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300';

                  const allItemsDone = ticket.lines.length > 0 && ticket.lines.every((l) => l.done);

                  return (
                    <div
                      key={ticket.id}
                      className={`bg-white border-2 ${statusBorder} rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between`}
                    >
                      <div>
                        {/* ── CARD TOP HEADER ── */}
                        <div className="p-3.5 bg-slate-50 border-b border-slate-200/90 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-800 font-extrabold shadow-2xs">
                              <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-base font-black text-slate-900 tracking-tight">
                                  {ticket.table}
                                </span>
                                <span className="px-1.5 py-0.2 rounded-md bg-slate-200/80 text-[10px] font-extrabold text-slate-700">
                                  {ticket.channel || 'Dine-In'}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 font-bold mt-0.5">
                                {ticket.id}
                              </div>
                            </div>
                          </div>

                          {/* Dynamic Elapsed Timer */}
                          <div className="text-right">
                            <div
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-mono font-black ${timerBadge}`}
                              title="Time elapsed since order placed"
                            >
                              <Timer className="w-3.5 h-3.5" />
                              <span>{minsPart}:{secsPart}</span>
                            </div>
                            {isUrgent && (
                              <span className="text-[9px] font-black text-rose-600 uppercase tracking-wider block mt-0.5">
                                Overdue
                              </span>
                            )}
                          </div>
                        </div>

                        {/* ── CHEF SPECIAL INSTRUCTION (HIGHLIGHTED NOTE) ── */}
                        {ticket.notes && (
                          <div className="mx-3 mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-900 text-xs font-semibold flex items-start gap-2 shadow-2xs">
                            <ChefHat className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="text-[10px] uppercase font-bold text-amber-700 block tracking-wider">
                                Chef Note:
                              </span>
                              <span>{ticket.notes}</span>
                            </div>
                          </div>
                        )}

                        {/* ── ITEMS CHECKLIST ── */}
                        <div className="p-3.5 space-y-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                            Items to prepare ({ticket.lines.length})
                          </span>

                          {ticket.lines.map((line) => (
                            <div
                              key={line.id}
                              onClick={() => handleToggleItemDone(ticket.id, line.id)}
                              className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                                line.done
                                  ? 'bg-emerald-50/70 border-emerald-300 text-slate-500 line-through opacity-60'
                                  : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300 hover:bg-slate-50/60 shadow-2xs'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {/* Quantity Badge */}
                                <span
                                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                                    line.done
                                      ? 'bg-emerald-200 text-emerald-900'
                                      : 'bg-slate-900 text-white shadow-2xs'
                                  }`}
                                >
                                  {line.qty}×
                                </span>

                                <div className="truncate">
                                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug truncate">
                                    {line.name}
                                  </div>
                                  {line.note && (
                                    <div className="text-[10px] text-amber-700 font-semibold truncate">
                                      Note: {line.note}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Interactive checkmark button */}
                              <div
                                className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                                  line.done
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400'
                                }`}
                              >
                                {line.done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* ── CARD BUMP FOOTER BUTTON ── */}
                      <div className="p-3.5 pt-0">
                        <button
                          onClick={() => handleBumpTicket(ticket.id)}
                          className={`w-full py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all transform active:scale-98 shadow-sm ${
                            allItemsDone
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white ring-2 ring-emerald-300 ring-offset-1'
                              : 'bg-slate-900 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {allItemsDone ? 'Order Ready • Bump Ticket' : 'Mark Ready (Bump Ticket)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW: COMPLETED ORDERS */}
        {activeTab === 'COMPLETED' && (
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Completed Tickets Today</h3>
                <p className="text-xs text-slate-500">History of bumped orders served to dining tables</p>
              </div>

              {completedTickets.length > 0 && (
                <button
                  onClick={handleClearCompleted}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear History</span>
                </button>
              )}
            </div>

            {completedTickets.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-xs">
                <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-sm font-extrabold text-slate-800">No completed orders yet today</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Orders marked ready and bumped from active tickets will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {completedTickets.map((ticket, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">{ticket.table}</span>
                          <span className="font-mono text-xs font-bold text-slate-500">({ticket.id})</span>
                          <span className="px-2 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                            Served at {ticket.bumpedAt || 'Just now'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          {ticket.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRestoreCompleted(ticket)}
                      className="self-end sm:self-center flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                      <span>Restore to Queue</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
