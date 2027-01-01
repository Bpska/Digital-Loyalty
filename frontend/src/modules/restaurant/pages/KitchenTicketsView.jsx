import { countSuffix } from '@/shared/utils/countDisplay';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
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
  ReceiptIndianRupee as Receipt,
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
  Minimize2,
  Home,
  ChevronRight,
  ChevronDown,
  List,
  Radio,
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';

const NEXT_STATUS = {
  NEW: 'ACCEPTED',
  ACCEPTED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED'
};

const BOARD = [
  { label: 'New', statuses: ['NEW'] },
  { label: 'Cooking', statuses: ['ACCEPTED', 'PREPARING'] },
  { label: 'Ready', statuses: ['READY'] },
  { label: 'Served', statuses: ['SERVED', 'CANCELLED'] },
];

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

// Live Orders: where every order is, for the counter or manager. The chef's screen is KitchenDisplayPage.
function ScopedKitchenTicketsView({ title = 'Live Café & Restaurant Orders' }) {
  const navigate = useNavigate();
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  // Staff logins only see the steps the server will accept from them.
  const staffItems = useAuthStore((state) => state.user?.staffPanel?.allowedItems);
  const can = (...ids) => !staffItems || ids.some((id) => staffItems.includes(id));
  const canCook = can('kds') || (can('live-orders') && !can('tables-floor', 'waiter-floor'));
  const canCancelCooking = can('act-cancel-cooking');
  // Cooking steps live on the KDS. A staff login that may cook but has no KDS screen keeps them here.
  const cookHere = canCook && !can('kds');
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState('');
  useEffect(() => {
    if (!activeBranch?.id) return;
    restaurantApi.getFloorPlan(activeBranch.id).then((response) => setStations((response?.data ?? response)?.stations || [])).catch(() => {});
  }, [activeBranch?.id]);
  const businessCategory = useMockSessionStore((state) => state.businessCategory) || useAuthStore((state) => state.user?.businessCategory || state.user?.business?.category || '');
  const resolvedTitle = brandFoodPanelText(title, businessCategory);
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  useEffect(() => {
    if (!headerMenuOpen) return;
    const close = () => setHeaderMenuOpen(false);
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [headerMenuOpen]);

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
        includeCompleted: true
      });
      apiTickets = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];
      setError('');
    } catch (requestError) {
      apiTickets = [];
      setError(requestError?.message || 'Could not load kitchen tickets');
    }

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
  }, [activeBranch?.id]);

  const advance = async (ticket, status = NEXT_STATUS[ticket.status]) => {
    setBusyId(ticket.id);
    setError('');
    try {
      await restaurantApi.updateTicketStationStatus(ticket.id, status);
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
  const isToday = (t) => new Date(t.createdAt).toDateString() === new Date().toDateString();
  const completedTickets = tickets.filter((t) => t.status === 'SERVED' && isToday(t));

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Completed check
      // Served orders from today stay on the board; older and cancelled ones need the history switch.
      if (!includeCompleted && (ticket.status === 'CANCELLED' || (ticket.status === 'SERVED' && !isToday(ticket)))) {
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

      if (stationId && ticket.stationId !== stationId) return false;

      // Search filter
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchTable = ticket.tableNumber?.toLowerCase().includes(q) || ticket.tableCode?.toLowerCase().includes(q);
        const matchTicket = String(ticket.ticketNumber || ticket.id || '').toLowerCase().includes(q);
        const matchOrder = String(ticket.orderNumber || '').toLowerCase().includes(q);
        const matchCustomer =
          String(ticket.customerName || '').toLowerCase().includes(q) ||
          String(ticket.customerPhone || '').toLowerCase().includes(q);
        const matchItem = (ticket.lines || []).some((l) =>
          (l.itemName || l.name || '').toLowerCase().includes(q)
        );
        return matchTable || matchTicket || matchOrder || matchCustomer || matchItem;
      }

      return true;
    });
  }, [tickets, statusFilter, includeCompleted, searchQuery, stationId]);

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#FAF4EC] p-4 sm:p-6 overflow-y-auto'
          : 'w-full pb-12'
      } text-[#2B1409] font-sans select-none space-y-4`}
    >
      {/* ── ROW 1: BREADCRUMB & HERO ACTION HEADER ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-[#EFE2D3]/80 space-y-2.5">
        <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252]">
          <Link
            to="/restaurant/dashboard"
            className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-[#5A2912]" />
            <span>{brandFoodPanelText('Café Operations', businessCategory)}</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <Link
            to="/restaurant/tables"
            className="font-bold text-[#6F5444] hover:text-[#B84A14] transition-colors"
          >
            Table Management
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-extrabold text-[#2B1409]">
            Live Orders
          </span>
        </PageBreadcrumbTrail>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* Left Title + Outlet Badge */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)] flex items-center justify-center shrink-0">
              <Radio className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#4A1D0A] leading-tight">
                  {title.replace('Caf?', 'Café')}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  <span className="truncate max-w-[200px]">{activeBranch?.name || 'Café Floor'}</span>
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
                Every order and where it is: new, cooking, ready or served.
              </p>
            </div>
          </div>

          {/* Right Top Action Bar: Primary "Table Floor" + Compact "Menu" Button */}
          <div
            className="relative flex flex-wrap items-center gap-1.5 self-start xl:self-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              to="/restaurant/tables"
              className="h-8 px-3 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] text-white text-[11.5px] font-extrabold shadow-xs inline-flex items-center gap-1.5 transition-all"
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Table Floor</span>
            </Link>

            <button
              type="button"
              onClick={() => setHeaderMenuOpen((v) => !v)}
              className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                headerMenuOpen
                  ? 'bg-[#FFF3E4] border-[#C87941] text-[#6E2E0B] shadow-2xs'
                  : 'bg-[#FFFDFB] hover:bg-[#FFF3E6] border-[#E5D2C0] text-[#4A200D] shadow-2xs'
              }`}
              title="Open kitchen & POS menu"
            >
              <List className="w-3.5 h-3.5 text-[#8B3E12]" />
              <span>Menu</span>
              <ChevronDown
                className={`w-3 h-3 text-[#7D5E49] transition-transform duration-150 ${
                  headerMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {headerMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-2xl bg-[#FFFDFB] border border-[#E6D3C1] shadow-[0_14px_34px_rgba(45,20,7,0.16)] p-1.5 space-y-1">
                <Link
                  to="/pos/tables"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl bg-[#FDF2E6] hover:bg-[#F9E3CC] text-[#7A350E] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Table Billing Desk</span>
                </Link>

                <Link
                  to="/pos/items"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Counter POS</span>
                </Link>

                {can('kds') && (
                <Link
                  to="/restaurant/kds"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <ChefHat className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Kitchen KDS</span>
                </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    toggleFullscreen();
                  }}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  )}
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
                </button>

                <div className="px-2.5 py-1.5 border-t border-[#F2E5D7] flex items-center gap-1.5 text-[10.5px] font-bold text-[#7D6252]">
                  <RefreshCw className="w-3 h-3 text-[#16A34A] animate-spin shrink-0" />
                  <span>Auto-sync every 3s</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── ERROR ALERT ── */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs font-bold flex items-center justify-between shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-rose-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── ROW 2: 4 LIVE KPI SUMMARY CARDS (Matching Table Management) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Active KOTs */}
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FDF2E7] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'ALL' ? 'border-[#D98245] ring-1 ring-[#D98245]/25' : 'border-[#EFE0D0]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FCE5CE] text-[#B84A14] flex items-center justify-center shrink-0">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#6E4932]">Active KOTs</div>
              <div className="text-xl font-black text-[#3B1A0B] leading-tight">
                {activeTickets.length}
              </div>
            </div>
          </div>
        </button>

        {/* 2. Incoming / New */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'NEW' ? 'ALL' : 'NEW'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#EFF6FF] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'NEW' ? 'border-[#0284C7] ring-2 ring-[#0284C7]/20' : 'border-[#D4E6FA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#DCEEFF] text-[#0369A1] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#1E4B6E]">Incoming / New</div>
              <div className="text-xl font-black text-[#0F2940] leading-tight">
                {newTickets.length}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] animate-pulse shrink-0" />
        </button>

        {/* 3. Kitchen Preparing */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'PREPARING' ? 'ALL' : 'PREPARING'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#FFF6E5] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'PREPARING' ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20' : 'border-[#F5E1BA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FDE7C2] text-[#C2520A] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#6E4418]">Kitchen Preparing</div>
              <div className="text-xl font-black text-[#3B1A0B] leading-tight">
                {prepTickets.length}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C] shrink-0" />
        </button>

        {/* 4. Ready for Service */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'READY' ? 'ALL' : 'READY'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#ECFBF1] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'READY' ? 'border-[#16A34A] ring-2 ring-[#16A34A]/20' : 'border-[#D1EEDB]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D7F5E1] text-[#15803D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#1E4D31]">Ready for Service</div>
              <div className="text-xl font-black text-[#122B1C] leading-tight">
                {readyTickets.length}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0" />
        </button>
      </div>

      {/* ── ROW 3: UNIFIED TICKETS WORKSPACE ── */}
      <section className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-4">
        {/* Search + Status Tabs + History Toggle Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#F2E5D7]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by table, ticket #, or dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-7 rounded-xl bg-[#FAF6F0] border border-[#E6D5C4] text-[11.5px] font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6D5B] hover:text-[#2B1409]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                { id: 'ALL', label: `All Active ${countSuffix(activeTickets.length)}` },
                { id: 'NEW', label: `New ${countSuffix(newTickets.length)}` },
                { id: 'PREPARING', label: `Cooking ${countSuffix(prepTickets.length)}` },
                { id: 'READY', label: `Ready ${countSuffix(readyTickets.length)}` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`h-8 px-2.5 rounded-xl text-[11.5px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                      : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] text-[#4A200D] border border-[#EAD7C4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Show Completed Toggle */}
            <label className="h-8 px-2.5 rounded-xl bg-[#FAF6F0] border border-[#E6D5C4] flex items-center gap-1.5 text-[11px] font-bold text-[#5A3419] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeCompleted}
                onChange={(e) => setIncludeCompleted(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-[#8B3E12]"
              />
              <span>Show Served/History</span>
            </label>
          </div>
        </div>

        {/* ── TICKETS GRID ── */}
        {stations.length > 1 && (
          <label className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-600">
            Station
            <select aria-label="Kitchen station" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={stationId} onChange={(event) => setStationId(event.target.value)}>
              <option value="">All stations</option>
              {stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
            </select>
          </label>
        )}
        {filteredTickets.length === 0 ? (
          <div className="py-16 text-center bg-[#FAF4EC]/55 border border-dashed border-[#E5D3C1] rounded-2xl p-6">
            <div className="w-12 h-12 rounded-2xl bg-[#F7E6D5] text-[#8B3E12] flex items-center justify-center mx-auto mb-3">
              <ChefHat className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-extrabold text-[#3B1A0B]">No active kitchen tickets</h4>
            <p className="text-xs text-[#7D6252] max-w-sm mx-auto mt-1 mb-5">
              {searchQuery || statusFilter !== 'ALL'
                ? 'No tickets match your filter criteria. Try clearing search or switching status tabs.'
                : 'The kitchen queue is currently clear. New orders placed from Table Floor or Counter POS will appear here instantly.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/restaurant/tables"
                className="h-8 px-3.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] text-white text-[11.5px] font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-all"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>Take Order at Table</span>
              </Link>

              <Link
                to="/pos/items"
                className="h-8 px-3.5 rounded-xl bg-[#FAF3EB] hover:bg-[#F3E3D2] border border-[#E5D2C0] text-[#4A200D] text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#8B3E12]" />
                <span>Direct Counter Sale</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-start">
          {BOARD.map((column) => {
            const inColumn = filteredTickets.filter((ticket) => column.statuses.includes(ticket.status));
            return (
            <div key={column.label} className="rounded-2xl bg-slate-50 border border-slate-200 p-2.5 space-y-2.5">
              <h3 className="flex justify-between px-1 text-xs font-extrabold uppercase tracking-wider text-slate-600"><span>{column.label}</span><span>{inColumn.length}</span></h3>
              {!inColumn.length && <p className="px-1 py-4 text-center text-xs text-slate-400">Nothing here</p>}
          {inColumn.map((ticket) => {
            const isNew = ticket.status === 'NEW';
            const isPrep = ticket.status === 'ACCEPTED' || ticket.status === 'PREPARING';
            const isReady = ticket.status === 'READY';
            const isServed = ticket.status === 'SERVED';
            const isCancelled = ticket.status === 'CANCELLED';

            return (
              <div
                key={ticket.id}
                className={`bg-white border-2 rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-150 !p-3.5 !rounded-2xl shadow-2xs hover:shadow-md ${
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
                        <span className="font-black text-base text-slate-900">{ticket.tableNumber || 'Takeaway'}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-900">
                          {ticket.tableNumber || 'Table Order'}
                          {ticket.tableCode && !String(ticket.tableNumber || '').includes(ticket.tableCode) ? ` (${ticket.tableCode})` : ''}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">{new Date(ticket.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                        {ticket.orderSource === 'QR_TABLE' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase tracking-wide">
                            QR Order
                          </span>
                        )}
                      </div>
                      {(ticket.customerName || ticket.customerPhone) && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[11px] text-slate-600 font-semibold">
                          <span className="text-slate-800 font-bold">{ticket.customerName || 'Dine-in Guest'}</span>
                          {ticket.customerPhone && (
                            <span className="font-mono text-slate-500">· {ticket.customerPhone}</span>
                          )}
                        </div>
                      )}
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
                            × {Number(line.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer & Actions */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  {ticket.total !== undefined && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Order Total:</span>
                    <span className="font-mono font-black text-sm text-slate-900">
                      ₹{Number(ticket.total || 0).toFixed(2)}
                    </span>
                  </div>
                  )}

                  <div className="flex items-center gap-2">
                    {NEXT_STATUS[ticket.status] && (ticket.status === 'READY' || cookHere) && (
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

                    {(['NEW', 'ACCEPTED'].includes(ticket.status) || (ticket.status === 'PREPARING' && canCancelCooking)) && (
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
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
}
