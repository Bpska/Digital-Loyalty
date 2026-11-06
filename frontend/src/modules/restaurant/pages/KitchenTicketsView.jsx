import React, { useEffect, useState } from 'react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';

const NEXT_STATUS = { NEW: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY', READY: 'SERVED' };

export default function KitchenTicketsView(props) {
  const businessId = useAuthStore(s => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore(s => s.getActiveBranch()?.id);
  return <ScopedKitchenTicketsView key={`${businessId}:${branchId}`} {...props} />;
}

function ScopedKitchenTicketsView({ title }) {
  const activeBranch = useMockSessionStore((state) => state.getActiveBranch());
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [includeCompleted, setIncludeCompleted] = useState(false);

  const load = async () => {
    if (!activeBranch?.id) {
      setTickets([]);
      return;
    }
    const result = await restaurantApi.getKitchenTickets({ branchId: activeBranch.id, includeCompleted });
    setError('');
    setTickets(Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []);
  };

  useEffect(() => {
    let alive = true;
    setTickets([]);
    const refresh = () => load().catch((requestError) => alive && setError(requestError?.message || 'Could not load kitchen tickets'));
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => { alive = false; clearInterval(timer); };
  }, [activeBranch?.id, includeCompleted]);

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

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-white">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-slate-300">Branch: {activeBranch?.name || 'No branch selected'}</p>
      <label className="mt-3 block"><input type="checkbox" checked={includeCompleted} onChange={e => setIncludeCompleted(e.target.checked)} /> Show completed and cancelled tickets (latest 200)</label>
      {error && <p role="alert" className="mt-4 rounded bg-rose-900 p-3">{error}</p>}
      {tickets.length === 0 && <p className="mt-6 text-slate-400">No active kitchen tickets.</p>}
      <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tickets.map((ticket) => (
          <li key={ticket.id} className="rounded border border-slate-700 bg-slate-800 p-4">
            <div className="font-semibold">Ticket {ticket.ticketNumber || ticket.id}</div>
            <div className="mt-1 text-sm text-slate-300">{ticket.tableNumber} · {ticket.status} · ₹{Number(ticket.total || 0).toFixed(2)}</div>
            <div className="text-xs">Order {ticket.orderNumber}</div>
            <ul className="mt-3 space-y-1">{(ticket.lines || []).map((line) => (
              <li key={line.id}>{line.itemName || line.name || line.itemId || 'Item'} × {line.quantity}{line.note ? ` · ${line.note}` : ''}</li>
            ))}</ul>
            {NEXT_STATUS[ticket.status] && <button disabled={Boolean(busyId)} onClick={() => advance(ticket)}
              className="mt-4 rounded bg-teal-600 px-3 py-2 disabled:opacity-50">
              Mark {NEXT_STATUS[ticket.status].toLowerCase()}
            </button>}
            {['NEW', 'ACCEPTED', 'PREPARING'].includes(ticket.status) && <button disabled={Boolean(busyId)} onClick={() => advance(ticket, 'CANCELLED')}
              className="ml-3 rounded bg-rose-700 px-3 py-2 disabled:opacity-50">Cancel ticket</button>}
          </li>
        ))}
      </ul>
    </main>
  );
}
