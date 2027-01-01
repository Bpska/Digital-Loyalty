import React, { useCallback, useEffect, useRef, useState } from 'react';
import SoldOutDialog from '../components/SoldOutDialog';
import { Link } from 'react-router-dom';
import { Ban, Check, ChefHat, Clock, Maximize2, Minimize2 } from 'lucide-react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

// The chef's screen: what to make next, oldest first. No prices or customer details.
const STEPS = {
  NEW: { next: 'ACCEPTED', button: 'Accept order', label: 'New' },
  ACCEPTED: { next: 'PREPARING', button: 'Start cooking', label: 'Accepted' },
  PREPARING: { next: 'READY', button: 'Mark ready', label: 'Cooking' },
};
const LATE_AFTER = 10;
const VERY_LATE_AFTER = 20;

export default function KitchenDisplayPage() {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <KitchenScreen key={`${businessId}:${branchId}`} branchId={branchId} />;
}

function KitchenScreen({ branchId }) {
  // Staff logins only see the steps the server will accept from them.
  const staffItems = useAuthStore((s) => s.user?.staffPanel?.allowedItems);
  const can = (...ids) => !staffItems || ids.some((id) => staffItems.includes(id));
  const canCook = can('kds') || (can('live-orders') && !can('tables-floor', 'waiter-floor'));
  const canCancelCooking = can('act-cancel-cooking');
  const [tickets, setTickets] = useState(null);
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState('');
  const [soldOutOpen, setSoldOutOpen] = useState(false);
  const closeSoldOut = useCallback(() => setSoldOutOpen(false), []);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const alive = useRef(true);

  const load = async () => {
    if (!branchId) return;
    try {
      const result = await restaurantApi.getKitchenTickets({ branchId });
      const rows = result?.data ?? result;
      if (alive.current) { setTickets(Array.isArray(rows) ? rows : []); setError(''); }
    } catch (err) {
      if (alive.current) setError(err?.message || 'Could not load kitchen orders');
    }
  };

  useEffect(() => {
    alive.current = true;
    load();
    const timer = setInterval(load, 3000);
    if (branchId) restaurantApi.getFloorPlan(branchId).then((r) => alive.current && setStations((r?.data ?? r)?.stations || [])).catch(() => {});
    return () => { alive.current = false; clearInterval(timer); };
  }, [branchId]);

  const move = async (ticket, status) => {
    setBusyId(ticket.id);
    try {
      await restaurantApi.updateTicketStationStatus(ticket.id, status);
      await load();
    } catch (err) {
      setError(err?.message || 'Could not update the order');
    } finally {
      setBusyId('');
    }
  };

  const queue = (tickets || [])
    .filter((t) => STEPS[t.status] && (!stationId || t.stationId === stationId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto bg-[#F6F7F8] p-4 space-y-4' : 'w-full pb-12 space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center"><ChefHat className="w-6 h-6" /></span>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Kitchen Display (KDS)</h1>
            <p className="text-sm text-slate-500">{queue.length} to make, oldest first</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {stations.length > 1 && (
            <select aria-label="Kitchen station" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={stationId} onChange={(e) => setStationId(e.target.value)}>
              <option value="">All stations</option>
              {stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
            </select>
          )}
          <button type="button" onClick={() => setSoldOutOpen(true)} className="h-10 inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-700"><Ban className="w-4 h-4" />Sold out</button>
          {can('live-orders') && <Link to="/restaurant/live-orders" className="h-10 inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">Live Orders</Link>}
          <button type="button" onClick={() => setIsFullscreen((v) => !v)} className="h-10 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}{isFullscreen ? 'Exit full screen' : 'Full screen'}
          </button>
        </div>
      </div>

      {soldOutOpen && <SoldOutDialog onClose={closeSoldOut} />}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
      {tickets === null && !error && <p className="py-16 text-center text-slate-500">Loading orders…</p>}
      {tickets !== null && !queue.length && <p className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-lg font-semibold text-slate-500">Nothing to make right now.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {queue.map((ticket) => {
          const minutes = Math.max(0, Math.floor((Date.now() - new Date(ticket.createdAt)) / 60000));
          const tone = minutes >= VERY_LATE_AFTER ? 'border-rose-500 bg-rose-50' : minutes >= LATE_AFTER ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white';
          const step = STEPS[ticket.status];
          return (
            <article key={ticket.id} className={`flex flex-col rounded-2xl border-2 p-4 ${tone}`}>
              <header className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h2 className="text-xl font-black text-slate-900">{ticket.tableNumber || 'Takeaway'}</h2>
                  <p className="text-xs font-semibold text-slate-500">{step.label}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-lg font-black text-slate-800"><Clock className="w-4 h-4" />{minutes} min</span>
              </header>
              <ul className="flex-1 space-y-2 py-3">
                {(ticket.lines || []).map((line) => (
                  <li key={line.id} className="flex gap-3 text-lg font-bold text-slate-900">
                    <span className="min-w-[2.5rem]">{Number(line.quantity)}×</span>
                    <span>
                      {line.itemName}
                      {Array.isArray(line.modifiers) && line.modifiers.length > 0 && <span className="block text-sm font-semibold text-slate-600">{line.modifiers.map((m) => m.name).join(', ')}</span>}
                      {line.note && <span className="block text-sm font-semibold text-amber-800">Note: {line.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                {canCook && (
                  <button type="button" disabled={Boolean(busyId)} onClick={() => move(ticket, step.next)} className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white font-bold disabled:opacity-50">
                    <Check className="w-5 h-5" />{step.button}
                  </button>
                )}
                {(ticket.status !== 'PREPARING' || canCancelCooking) && (
                  <button type="button" disabled={Boolean(busyId)} onClick={() => window.confirm('Cancel this order?') && move(ticket, 'CANCELLED')} aria-label="Cancel order" className="h-12 px-3 rounded-xl border border-rose-200 bg-white text-rose-700 disabled:opacity-50">
                    <Ban className="w-5 h-5" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
