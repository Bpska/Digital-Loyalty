import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  UtensilsCrossed,
  Receipt,
  Search,
  Filter,
  Layers,
  ArrowRight,
  Eye,
  Check,
  Ban,
  ShoppingBag,
  Bell,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';
import { tenantStorageKey } from '@/shared/api/tenantStorage';

const NEXT_STATUS = {
  NEW: 'ACCEPTED',
  ACCEPTED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED'
};

const STATUS_LABELS = {
  NEW: 'New Order',
  ACCEPTED: 'Accepted',
  PREPARING: 'In Kitchen Prep',
  READY: 'Ready for Service',
  SERVED: 'Served / Closed',
  CANCELLED: 'Cancelled'
};

export default function KitchenTicketsView(props) {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <ScopedKitchenTicketsView key={`${businessId}:${branchId}`} {...props} />;
}

function ScopedKitchenTicketsView({ title = 'Live Café & Restaurant Orders', isKds = false }) {
  const navigate = useNavigate();
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const load = async () => {
    if (!activeBranch?.id) {
      setTickets([]);
      return;
    }

    let apiTickets = [];
    try {
      const result = await restaurantApi.getKitchenTickets({
        branchId: activeBranch.id,
        includeCompleted
      });
      apiTickets = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];
      setError('');
    } catch (requestError) {
      apiTickets = [];
      setError(requestError?.message || 'Could not load kitchen tickets');
    }

    // Merge with any local live orders (e.g. from counter POS)
    try {
      const localOrders = JSON.parse(
        localStorage.getItem(tenantStorageKey('heylane_live_orders')) || '[]'
      );
      if (Array.isArray(localOrders) && localOrders.length > 0) {
        const localMapped = localOrders.map((lo) => ({
          id: lo.id || lo.kotId,
          ticketNumber: lo.kotId || lo.id,
          orderNumber: lo.id,
          tableNumber: lo.table || 'Counter Takeaway',
          status: lo.status || 'NEW',
          total: lo.total || 0,
          createdAt: lo.createdAt || new Date().toISOString(),
          isLocal: true,
          lines: (lo.items || []).map((i, idx) => ({
            id: `line-${idx}`,
            name: i.name,
            itemName: i.name,
            quantity: i.qty || 1,
            note: i.notes || ''
          }))
        }));

        // Combine deduplicating by ID
        const existingIds = new Set(apiTickets.map((t) => t.id || t.ticketNumber));
        const nonDupLocal = localMapped.filter((t) => !existingIds.has(t.id));
        apiTickets = [...nonDupLocal, ...apiTickets];
      }
    } catch {}

    setTickets(apiTickets);
    setLastSyncTime(new Date());
  };

  useEffect(() => {
    let alive = true;
    setTickets([]);
    const refresh = () =>
      load().catch((requestError) => alive && setError(requestError?.message || 'Could not load kitchen tickets'));

    refresh();
    const timer = setInterval(refresh, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [activeBranch?.id, includeCompleted]);

  const advance = async (ticket, status = NEXT_STATUS[ticket.status]) => {
    setBusyId(ticket.id);
    setError('');
    try {
      if (ticket.isLocal) {
        // Update local order
        try {
          const localOrders = JSON.parse(
            localStorage.getItem(tenantStorageKey('heylane_live_orders')) || '[]'
          );
          const updated = localOrders.map((o) =>
            o.id === ticket.id || o.kotId === ticket.id ? { ...o, status } : o
          );
          localStorage.setItem(tenantStorageKey('heylane_live_orders'), JSON.stringify(updated));
        } catch {}
      } else {
        await restaurantApi.updateTicketStationStatus(ticket.id, status);
      }
      await load();
    } catch (requestError) {
      setError(requestError?.message || 'Could not update ticket');
    } finally {
      setBusyId('');
    }
  };

  // Stats
  const activeTickets = tickets.filter((t) => t.status !== 'SERVED' && t.status !== 'CANCELLED');
  const newTickets = tickets.filter((t) => t.status === 'NEW');
  const prepTickets = tickets.filter((t) => t.status === 'ACCEPTED' || t.status === 'PREPARING');
  const readyTickets = tickets.filter((t) => t.status === 'READY');
  const completedTickets = tickets.filter((t) => t.status === 'SERVED');

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Completed check
      if (!includeCompleted && (ticket.status === 'SERVED' || ticket.status === 'CANCELLED')) {
        return false;
      }

      // Status tab filter
      if (statusFilter === 'NEW' && ticket.status !== 'NEW') return false;
      if (
        statusFilter === 'PREPARING' &&
        ticket.status !== 'ACCEPTED' &&
        ticket.status !== 'PREPARING'
      )
        return false;
      if (statusFilter === 'READY' && ticket.status !== 'READY') return false;
      if (statusFilter === 'SERVED' && ticket.status !== 'SERVED') return false;

      // Search filter
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchTable = ticket.tableNumber?.toLowerCase().includes(q);
        const matchTicket = String(ticket.ticketNumber || ticket.id || '').toLowerCase().includes(q);
        const matchOrder = String(ticket.orderNumber || '').toLowerCase().includes(q);
        const matchItem = (ticket.lines || []).some((l) =>
          (l.itemName || l.name || '').toLowerCase().includes(q)
        );
        return matchTable || matchTicket || matchOrder || matchItem;
      }

      return true;
    });
  }, [tickets, statusFilter, includeCompleted, searchQuery]);

  return (
    <main className="w-full min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 pb-28 font-sans select-none antialiased overflow-y-auto">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-emerald-800 font-bold">☕ Café Operations</span>
            <span>/</span>
            <span>4. Table Management</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">{isKds ? 'Kitchen KDS' : 'Live Orders'}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {title.replace('Caf?', 'Café')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              {activeBranch?.name || 'Main Branch'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time kitchen order ticket (KOT) board, preparation station tracker, and chef dispatch queue.
          </p>
        </div>

        {/* Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-500 shadow-2xs">
            <RefreshCw className="w-3 h-3 text-emerald-600 animate-spin" />
            <span>Auto-sync (3s)</span>
          </span>

          <Link
            to="/restaurant/tables"
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors"
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Table & Orders Floor</span>
          </Link>

          <Link
            to="/pos/tables"
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-700" />
            <span>Table Billing</span>
          </Link>

          <Link
            to="/pos/items"
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
            <span>Counter POS</span>
          </Link>

          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-emerald-700" />
            )}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* ── ERROR ALERT ── */}
      {error && (
        <div role="alert" className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between text-xs font-bold shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── METRIC TILES ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Active KOTs
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900 font-mono">{activeTickets.length}</span>
            <ChefHat className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs bg-sky-50/20">
          <span className="text-[10px] font-extrabold text-sky-800 uppercase tracking-wider block">
            Incoming / New
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-sky-700 font-mono">{newTickets.length}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-sky-200 animate-pulse" />
          </div>
        </div>

        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs bg-amber-50/20">
          <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider block">
            Kitchen Preparing
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-700 font-mono">{prepTickets.length}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-200" />
          </div>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs bg-emerald-50/20">
          <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block">
            Ready for Service
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-700 font-mono">{readyTickets.length}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
          </div>
        </div>
      </div>

      {/* ── FILTER & SEARCH TOOLBAR ── */}
      <div className="bg-white border border-emerald-950/10 rounded-2xl p-4 shadow-2xs mb-6 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by table, ticket #, or dish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 w-full md:w-auto">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 md:pb-0">
            {[
              { id: 'ALL', label: `All Active (${activeTickets.length})` },
              { id: 'NEW', label: `New (${newTickets.length})` },
              { id: 'PREPARING', label: `Cooking (${prepTickets.length})` },
              { id: 'READY', label: `Ready (${readyTickets.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  statusFilter === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs font-extrabold ring-1 ring-emerald-900'
                    : 'bg-emerald-50/70 hover:bg-emerald-100/90 text-emerald-900 border border-emerald-200/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Show Completed Toggle */}
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCompleted}
              onChange={(e) => setIncludeCompleted(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
            />
            <span className="text-[11px]">Show Served/History</span>
          </label>
        </div>
      </div>

      {/* ── TICKETS GRID ── */}
      {filteredTickets.length === 0 ? (
        <div className="py-20 text-center bg-white border-2 border-dashed border-emerald-200 rounded-3xl p-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs mb-3">
            <ChefHat className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h4 className="text-base font-black text-slate-800">No active kitchen tickets</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-5">
            {searchQuery || statusFilter !== 'ALL'
              ? 'No tickets match your filter criteria. Try clearing search or switching status tabs.'
              : 'The kitchen queue is currently clear. New orders placed from Table Floor or Counter POS will appear here instantly.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/restaurant/tables"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Take Order at Table</span>
            </Link>

            <Link
              to="/pos/items"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl shadow-2xs transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-700" />
              <span>Direct Counter Sale</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTickets.map((ticket) => {
            const isNew = ticket.status === 'NEW';
            const isPrep = ticket.status === 'ACCEPTED' || ticket.status === 'PREPARING';
            const isReady = ticket.status === 'READY';
            const isServed = ticket.status === 'SERVED';
            const isCancelled = ticket.status === 'CANCELLED';

            return (
              <div
                key={ticket.id}
                className={`bg-white border-2 rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-150 shadow-2xs hover:shadow-md ${
                  isNew
                    ? 'border-sky-300 ring-2 ring-sky-100 bg-sky-50/10'
                    : isPrep
                    ? 'border-amber-300 ring-2 ring-amber-100 bg-amber-50/10'
                    : isReady
                    ? 'border-emerald-400 ring-2 ring-emerald-100 bg-emerald-50/15'
                    : isCancelled
                    ? 'border-rose-200 bg-rose-50/20 opacity-75'
                    : 'border-slate-200 bg-slate-50/40 opacity-80'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-base text-slate-900">
                          #{ticket.ticketNumber || ticket.id}
                        </span>
                        {ticket.orderNumber && (
                          <span className="text-[10px] font-bold text-slate-400 font-mono">
                            ({ticket.orderNumber})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs font-black text-emerald-900">
                          {ticket.tableNumber || 'Table Order'}
                        </span>
                      </div>
                    </div>

                    {/* Status Pill */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border shadow-2xs ${
                        isNew
                          ? 'bg-sky-50 text-sky-800 border-sky-300'
                          : isPrep
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : isReady
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 animate-pulse'
                          : isCancelled
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isNew
                            ? 'bg-sky-500'
                            : isPrep
                            ? 'bg-amber-500'
                            : isReady
                            ? 'bg-emerald-500'
                            : isCancelled
                            ? 'bg-rose-500'
                            : 'bg-slate-400'
                        }`}
                      />
                      {STATUS_LABELS[ticket.status] || ticket.status}
                    </span>
                  </div>

                  {/* Ordered Dish Lines */}
                  <div className="space-y-2 mb-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Kitchen Items ({ticket.lines?.length || 0})
                    </span>

                    <ul className="divide-y divide-slate-100 bg-slate-50/70 border border-slate-100 rounded-2xl p-2.5 space-y-1.5">
                      {(ticket.lines || []).map((line, idx) => (
                        <li
                          key={line.id || idx}
                          className="flex items-start justify-between text-xs py-1 first:pt-0 last:pb-0"
                        >
                          <div className="flex-1 pr-2">
                            <span className="font-extrabold text-slate-900">
                              {line.itemName || line.name || line.itemId || 'Menu Item'}
                            </span>
                            {line.note && (
                              <p className="text-[10px] text-amber-700 font-semibold italic mt-0.5">
                                Note: {line.note}
                              </p>
                            )}
                          </div>
                          <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 shrink-0">
                            × {line.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer & Actions */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Order Total:</span>
                    <span className="font-mono font-black text-sm text-slate-900">
                      ₹{Number(ticket.total || 0).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {NEXT_STATUS[ticket.status] && (
                      <button
                        disabled={Boolean(busyId)}
                        onClick={() => advance(ticket)}
                        className={`flex-1 py-2.5 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs active:scale-95 disabled:opacity-50 ${
                          isNew
                            ? 'bg-sky-600 hover:bg-sky-700'
                            : isPrep
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-emerald-700 hover:bg-emerald-800'
                        }`}
                      >
                        {busyId === ticket.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        )}
                        <span>
                          {ticket.status === 'NEW'
                            ? 'Accept Order'
                            : ticket.status === 'ACCEPTED'
                            ? 'Start Cooking'
                            : ticket.status === 'PREPARING'
                            ? 'Mark as Ready'
                            : 'Mark as Served'}
                        </span>
                      </button>
                    )}

                    {['NEW', 'ACCEPTED', 'PREPARING'].includes(ticket.status) && (
                      <button
                        disabled={Boolean(busyId)}
                        onClick={() => advance(ticket, 'CANCELLED')}
                        className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs disabled:opacity-50"
                        title="Cancel this order ticket"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
