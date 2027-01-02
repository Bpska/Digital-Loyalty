import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Toast from '@/shared/components/Toast';
import { categoryIcon } from '../utils/categoryIcon';
import { ArrowLeft, BellRing, ChefHat, CheckCircle2, Minus, Plus, ReceiptIndianRupee as Receipt, Search, Users } from 'lucide-react';
import { httpClient, safeErrorMessage } from '@/core/api/httpClient';
import { useRestaurantContext } from '../hooks/useRestaurantContext';
import { useFloor } from '../hooks/useFloor';
import { useMenuItems } from '../hooks/useMenuItems';
import { useKitchenBoard } from '../hooks/useKitchenBoard';
import { placeKitchenOrder, orderBlocker } from '../utils/placeKitchenOrder';
import TableGlyph from '../components/TableGlyph';
import SeatGroupDialog, { canShareTable } from '../components/SeatGroupDialog';
import { useAuthStore } from '@/shared/store/authStore';
import { confirmDiscard, useUnsavedWarning } from '@/shared/hooks/useUnsavedWarning';

const card = 'rounded-2xl border border-slate-200 bg-white p-3 shadow-sm';
const accent = { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' };
const slim = 'inline-flex h-10 !min-h-0 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 disabled:opacity-50';
const POLL_MS = 5000;
const statusTone = { NEW: 'bg-sky-50 text-sky-800', ACCEPTED: 'bg-sky-50 text-sky-800', PREPARING: 'bg-amber-50 text-amber-800', READY: 'bg-emerald-100 text-emerald-800', SERVED: 'bg-slate-100 text-slate-600' };
const statusText = { NEW: 'Sent', ACCEPTED: 'Accepted', PREPARING: 'Cooking', READY: 'Ready to serve', SERVED: 'Served' };

/** Tables with their live state, including whether the bill was requested. */
function useTableStates(branchId) {
  const [rows, setRows] = useState([]);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!branchId) return undefined;
    let alive = true;
    const load = () => httpClient.get('/business/restaurant/tables', { params: { branchId } })
      .then((response) => { const data = response.data?.data ?? response.data; if (alive && Array.isArray(data)) setRows(data); })
      .catch(() => {});
    load();
    const timer = setInterval(load, POLL_MS);
    return () => { alive = false; clearInterval(timer); };
  }, [branchId, version]);
  return { rows, reload: () => setVersion((value) => value + 1) };
}

function OrderScreen({ table, state, ctx, menu, tickets, session, onBack, onSaved, setStatus, onShared }) {
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState(null);
  const [sharing, setSharing] = useState(false);
  const staffItems = useAuthStore((store) => store.user?.staffPanel?.allowedItems);
  const maySeat = !staffItems || staffItems.includes('billing-tables') || staffItems.includes('billing-bill') || (staffItems.includes('tables-floor') && staffItems.includes('act-manage-tables'));
  useUnsavedWarning(cart.length > 0);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  const blocker = orderBlocker(ctx);
  const sent = tickets.filter((ticket) => session && ticket.sessionId === session.id && ticket.status !== 'CANCELLED');
  const categories = ['All', ...new Set(menu.map((dish) => dish.category))];
  const dishes = menu.filter((dish) => (category === 'All' || dish.category === category) && dish.name.toLowerCase().includes(search.trim().toLowerCase()));
  const total = cart.reduce((sum, line) => sum + (line.price || 0) * line.qty, 0);
  const count = cart.reduce((total, line) => total + line.qty, 0);
  const change = (dish, delta) => {
    setNotice('');
    setCart((current) => {
      const found = current.find((line) => line.id === dish.id);
      if (!found) return delta > 0 ? [...current, { ...dish, qty: 1 }] : current;
      return current.map((line) => (line.id === dish.id ? { ...line, qty: line.qty + delta } : line)).filter((line) => line.qty > 0);
    });
  };

  const send = async () => {
    setBusy(true); setError('');
    try {
      await placeKitchenOrder({ ctx, tableId: table.id, sessionId: session?.id || recovery?.sessionId, existingDocumentId: recovery?.documentId || null, guestCount: guests, lines: cart });
      setRecovery(null); setCart([]); setNotice('Sent to the kitchen.');
      await onSaved();
    } catch (failure) {
      if (failure?.recovery) { setRecovery(failure.recovery); await onSaved(); }
      setError(safeErrorMessage(failure, 'Could not send the order. Tap send again.'));
    } finally { setBusy(false); }
  };

  const requestBill = async () => {
    setBusy(true); setError('');
    try {
      await httpClient.post(`/business/restaurant/tables/${table.id}/bill-request`, {});
      setNotice('Bill requested. It now shows on Table billing.');
      await onSaved();
    } catch (failure) { setError(safeErrorMessage(failure, 'Could not request the bill.')); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-2.5 pb-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={slim} onClick={() => confirmDiscard(cart.length > 0) && onBack()}><ArrowLeft className="h-4 w-4" />Tables</button>
        <p className="min-w-0 truncate text-base font-extrabold">{table.name}</p>
        {!session && (
          <div role="group" aria-label="Guests" className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-1">
            <Users aria-hidden="true" className="ml-2 h-4 w-4 text-slate-500" />
            <button type="button" aria-label="Fewer guests" disabled={guests <= 1} className="h-9 w-9 !min-h-0 font-bold disabled:opacity-30" onClick={() => setGuests(guests - 1)}>−</button>
            <span className="w-5 text-center text-sm font-black tabular-nums">{guests}</span>
            <button type="button" aria-label="More guests" disabled={guests >= 50} className="h-9 w-9 !min-h-0 font-bold disabled:opacity-30" onClick={() => setGuests(guests + 1)}>+</button>
          </div>
        )}
        <div className="relative order-last w-full sm:order-none sm:w-auto sm:flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input aria-label="Search menu" className="h-10 w-full rounded-full border border-slate-200 bg-white pl-9 pr-3 text-sm" placeholder="Search menu" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {maySeat && canShareTable({ ...table, activeSession: session }) && <button type="button" className={`${slim} ml-auto`} onClick={() => setSharing(true)}><Users className="h-4 w-4" />Add group</button>}
      </div>
      {sharing && <SeatGroupDialog table={{ ...table, activeSession: session }} onClose={() => setSharing(false)} onSeated={(share) => { setSharing(false); onShared(share); }} />}
      {blocker && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{blocker}</p>}
      <Toast message={error} tone="error" onClose={() => setError('')} raised />
      <Toast message={error ? '' : notice} onClose={() => setNotice('')} raised />

      {sent.length > 0 && (
        <section className={`${card} space-y-1.5`} aria-label="Sent to kitchen">
          {sent.map((ticket) => (
            <div key={ticket.id} className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusTone[ticket.status] || ''}`}>{statusText[ticket.status] || ticket.status}</span>
              <p className="min-w-0 flex-1 truncate text-xs">{ticket.lines.map((line) => `${line.qty} × ${line.name}`).join(', ')}</p>
              {ticket.status === 'READY' && <button type="button" className={`${slim} !border-transparent`} style={accent} onClick={() => setStatus(ticket.id, 'SERVED')}><CheckCircle2 className="h-4 w-4" />Served</button>}
            </div>
          ))}
          <button type="button" className={`${slim} w-full`} disabled={busy || Boolean(state?.billRequestedAt)} onClick={requestBill}><Receipt className="h-4 w-4" />{state?.billRequestedAt ? 'Bill requested' : 'Request bill'}</button>
        </section>
      )}

      {categories.length > 2 && (
        <div role="group" aria-label="Filter by category" className="flex gap-1.5 overflow-x-auto pb-0.5">
          {categories.map((name) => {
            const Icon = categoryIcon(name);
            return (
              <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)} className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-bold ${category === name ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                <Icon aria-hidden="true" className="h-4 w-4" />{name}
              </button>
            );
          })}
        </div>
      )}
      {!menu.length && <p className={`${card} text-sm text-slate-500`}>No menu items yet. Ask the owner or manager to add them.</p>}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        {dishes.map((dish) => {
          const quantity = cart.find((line) => line.id === dish.id)?.qty || 0;
          const Icon = categoryIcon(dish.category);
          return (
            <li key={dish.id} style={dish.soldOut ? { opacity: 0.55 } : undefined} className={`flex items-center gap-2.5 rounded-2xl border p-2 ${quantity ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Icon aria-hidden="true" className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px] font-bold leading-tight">{dish.name}</p>
                <p className={`text-xs font-bold ${dish.soldOut ? 'text-rose-600' : 'text-slate-500'}`}>{dish.soldOut ? 'Sold out today' : dish.price === null ? 'No price set' : `₹${dish.price.toFixed(2)}`}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {quantity > 0 && <><button type="button" aria-label={`Remove one ${dish.name}`} className="grid h-10 w-10 !min-h-0 place-items-center rounded-full border border-slate-200 bg-white" onClick={() => change(dish, -1)}><Minus className="h-4 w-4" /></button><span className="w-5 text-center text-sm font-black">{quantity}</span></>}
                <button type="button" aria-label={`Add ${dish.name}`} className="grid h-10 w-10 !min-h-0 place-items-center rounded-full disabled:opacity-40" style={accent} disabled={dish.soldOut || dish.price === null || !dish.unitId} onClick={() => change(dish, 1)}><Plus className="h-4 w-4" /></button>
              </div>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 pl-4 shadow-md">
          <p className="min-w-0 flex-1 truncate text-sm font-extrabold">{count} item{count > 1 ? 's' : ''}<span className="ml-2 text-xs font-semibold text-slate-500">{cart.map((line) => `${line.qty}× ${line.name}`).join(', ')}</span></p>
          <span className="font-mono text-lg font-black">₹{total.toFixed(2)}</span>
          <button type="button" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-black disabled:opacity-50 max-sm:w-full" style={accent} disabled={busy || Boolean(blocker)} onClick={send}><ChefHat className="h-4 w-4" />{busy ? 'Sending…' : 'Send to kitchen'}</button>
        </div>
      )}
    </div>
  );
}

/** One state per table, in the order a waiter should act on them. */
const STATES = {
  ready: { label: 'Food ready', card: 'border-emerald-500 bg-emerald-50', tone: 'text-emerald-600' },
  bill: { label: 'Bill asked', card: 'border-rose-400 bg-rose-50', tone: 'text-rose-600' },
  busy: { label: 'Occupied', card: 'border-amber-400 bg-amber-50', tone: 'text-amber-600' },
  reserved: { label: 'Reserved', card: 'border-violet-300 bg-violet-50', tone: 'text-violet-600' },
  free: { label: 'Free', card: 'border-slate-200 bg-white', tone: 'text-slate-400' },
};

export default function WaiterPage() {
  const ctx = useRestaurantContext();
  const floor = useFloor(ctx.branchId);
  const { items: menu } = useMenuItems(ctx.branchId);
  const board = useKitchenBoard(ctx.branchId);
  const states = useTableStates(ctx.branchId);
  const navigate = useNavigate();
  // Opened from Table billing or Table management for one table: Back returns there.
  const { id: linkedId } = useParams();
  const [tableId, setTableId] = useState(linkedId || null);
  const [filter, setFilter] = useState('all');

  const sessions = useMemo(() => new Map(states.rows.map((row) => [row.id, row.activeSession])), [states.rows]);
  const tables = states.rows.length ? states.rows : floor.tables;
  const sessionFor = (id) => sessions.get(id) || floor.sessions.find((session) => session.tableId === id) || null;
  const stateOf = (entry) => {
    const session = sessionFor(entry.id);
    if (board.tickets.some((ticket) => ticket.status === 'READY' && ticket.sessionId === session?.id)) return 'ready';
    if (entry.billRequestedAt) return 'bill';
    if (session) return 'busy';
    return entry.status === 'RESERVED' ? 'reserved' : 'free';
  };
  const rows = tables.map((entry) => ({ entry, state: stateOf(entry) }));
  const countOf = (key) => rows.filter((row) => row.state === key).length;
  const shown = rows.filter((row) => filter === 'all' || row.state === filter);
  const areas = [...new Set(shown.map((row) => row.entry.area || 'Tables'))];
  const table = tables.find((entry) => entry.id === tableId);
  const saved = async () => { states.reload(); await floor.reload(); };

  return (
    <div className="owner-page-container space-y-3 pb-6 text-slate-900">
      {(floor.error || board.error) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{floor.error || board.error}</p>}
      {table ? (
        <OrderScreen key={table.id} table={table} state={table} ctx={ctx} menu={menu} tickets={board.tickets} session={sessionFor(table.id)} onBack={() => (linkedId ? navigate(-1) : setTableId(null))} onSaved={saved} setStatus={board.setStatus} onShared={async (share) => { await saved(); setTableId(share.id); }} />
      ) : (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto" role="group" aria-label="Show tables">
            {[['all', 'All', rows.length], ...Object.entries(STATES).map(([key, value]) => [key, value.label, countOf(key)])]
              .filter(([key, , count]) => key === 'all' || key === 'free' || count > 0)
              .map(([key, label, count]) => (
                <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex h-9 !min-h-0 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold ${filter === key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                  {key === 'ready' && <BellRing className="h-4 w-4" />}{label}<span className="tabular-nums opacity-70">{count}</span>
                </button>
              ))}
          </div>
          {!tables.length && <p className={`${card} text-sm text-slate-500`}>No tables yet. Ask the owner or manager to add them.</p>}
          {Boolean(tables.length) && !shown.length && <p className={`${card} text-sm text-slate-500`}>No tables here right now.</p>}
          {areas.map((area) => (
            <section key={area} aria-label={area} className="rounded-2xl border border-slate-200 bg-white p-2.5">
              <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">{area}</h2>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7 xl:grid-cols-9">
                {shown.filter((row) => (row.entry.area || 'Tables') === area).map(({ entry, state }) => (
                  <li key={entry.id}>
                    <button type="button" className={`flex h-full w-full flex-col items-center gap-0.5 rounded-2xl border p-2 text-center shadow-xs transition-transform hover:-translate-y-0.5 ${STATES[state].card}`} onClick={() => setTableId(entry.id)}>
                      <TableGlyph seats={entry.capacity} className={`h-12 w-12 shrink-0 ${STATES[state].tone}`} />
                      <span className="w-full truncate text-[13px] font-extrabold leading-tight">{entry.name}</span>
                      <span className="text-[11px] font-semibold text-slate-600">{STATES[state].label}</span>
                      {entry.activeOrder && <span className="text-[11px] font-black tabular-nums">₹{Number(entry.activeOrder.total).toFixed(0)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
