import React, { useEffect, useMemo, useState } from 'react';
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
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:opacity-50';
const accent = { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' };
const secondary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-50';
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
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState(null);
  const [sharing, setSharing] = useState(false);
  const staffItems = useAuthStore((store) => store.user?.staffPanel?.allowedItems);
  const maySeat = !staffItems || staffItems.includes('billing-tables') || staffItems.includes('billing-bill') || (staffItems.includes('tables-floor') && staffItems.includes('act-manage-tables'));
  useUnsavedWarning(cart.length > 0);
  const blocker = orderBlocker(ctx);
  const sent = tickets.filter((ticket) => session && ticket.sessionId === session.id && ticket.status !== 'CANCELLED');
  const dishes = menu.filter((dish) => dish.name.toLowerCase().includes(search.trim().toLowerCase()));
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
      setNotice('The cashier has been told this table wants the bill.');
      await onSaved();
    } catch (failure) { setError(safeErrorMessage(failure, 'Could not request the bill.')); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-3 pb-28">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className={secondary} onClick={() => confirmDiscard(cart.length > 0) && onBack()}><ArrowLeft className="h-4 w-4" />Tables</button>
        <p className="min-w-0 flex-1 truncate text-right text-lg font-bold">{table.name}</p>
        {maySeat && canShareTable({ ...table, activeSession: session }) && <button type="button" className={secondary} onClick={() => setSharing(true)}><Users className="h-4 w-4" /><span className="sm:hidden">Add group</span><span className="hidden sm:inline">Seat another group</span></button>}
      </div>
      {sharing && <SeatGroupDialog table={{ ...table, activeSession: session }} onClose={() => setSharing(false)} onSeated={(share) => { setSharing(false); onShared(share); }} />}
      {(blocker || error) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{blocker || error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {sent.length > 0 && (
        <section className={`${card} space-y-2`} aria-label="Sent to kitchen">
          {sent.map((ticket) => (
            <div key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
              <div className="min-w-0">
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusTone[ticket.status] || ''}`}>{statusText[ticket.status] || ticket.status}</span>
                <p className="mt-1 text-sm">{ticket.lines.map((line) => `${line.qty} × ${line.name}`).join(', ')}</p>
              </div>
              {ticket.status === 'READY' && <button type="button" className={primary} style={accent} onClick={() => setStatus(ticket.id, 'SERVED')}><CheckCircle2 className="h-4 w-4" />Served</button>}
            </div>
          ))}
          <button type="button" className={`${secondary} w-full`} disabled={busy || Boolean(state?.billRequestedAt)} onClick={requestBill}><Receipt className="h-4 w-4" />{state?.billRequestedAt ? 'Bill requested' : 'Request bill'}</button>
        </section>
      )}

      {!session && (
        <label className={`${card} flex items-center justify-between gap-3 text-sm font-semibold`}>
          <span className="inline-flex items-center gap-2"><Users className="h-4 w-4" />Guests</span>
          <input type="number" inputMode="numeric" min="1" max="50" className="h-11 w-20 rounded-lg border border-slate-200 text-center" value={guests} onChange={(event) => setGuests(Math.max(1, Number(event.target.value) || 1))} />
        </label>
      )}

      <div className="relative"><Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" /><input aria-label="Search menu" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-base" placeholder="Search menu" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {!menu.length && <p className={`${card} text-sm text-slate-500`}>No menu items yet. Ask the owner or manager to add them.</p>}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {dishes.map((dish) => {
          const quantity = cart.find((line) => line.id === dish.id)?.qty || 0;
          return (
            <li key={dish.id} className={`${card} flex items-center justify-between gap-2`}>
              <div className="min-w-0"><p className="truncate font-semibold">{dish.name}</p><p className={`text-xs ${dish.soldOut ? 'font-bold text-rose-600' : 'text-slate-500'}`}>{dish.soldOut ? 'Sold out today' : dish.price === null ? 'No price set' : `₹${dish.price.toFixed(2)}`}</p></div>
              <div className="flex shrink-0 items-center gap-1">
                {quantity > 0 && <><button type="button" aria-label={`Remove one ${dish.name}`} className={`${secondary} !w-12 !px-0`} onClick={() => change(dish, -1)}><Minus className="h-4 w-4" /></button><span className="w-6 text-center font-bold">{quantity}</span></>}
                <button type="button" aria-label={`Add ${dish.name}`} className={`${primary} !w-12 !px-0`} style={accent} disabled={dish.soldOut || dish.price === null || !dish.unitId} onClick={() => change(dish, 1)}><Plus className="h-4 w-4" /></button>
              </div>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white p-3 xl:bottom-0">
          <button type="button" className={`${primary} w-full`} style={accent} disabled={busy || Boolean(blocker)} onClick={send}><ChefHat className="h-4 w-4" />{busy ? 'Sending…' : `Send ${count} item${count > 1 ? 's' : ''} to kitchen`}</button>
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
  const [tableId, setTableId] = useState(null);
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
        <OrderScreen key={table.id} table={table} state={table} ctx={ctx} menu={menu} tickets={board.tickets} session={sessionFor(table.id)} onBack={() => setTableId(null)} onSaved={saved} setStatus={board.setStatus} onShared={async (share) => { await saved(); setTableId(share.id); }} />
      ) : (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto" role="group" aria-label="Show tables">
            {[['all', 'All', rows.length], ...Object.entries(STATES).map(([key, value]) => [key, value.label, countOf(key)])]
              .filter(([key, , count]) => key === 'all' || key === 'free' || count > 0)
              .map(([key, label, count]) => (
                <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-bold ${filter === key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>
                  {key === 'ready' && <BellRing className="h-4 w-4" />}{label}<span className="tabular-nums opacity-70">{count}</span>
                </button>
              ))}
          </div>
          {!tables.length && <p className={`${card} text-sm text-slate-500`}>No tables yet. Ask the owner or manager to add them.</p>}
          {Boolean(tables.length) && !shown.length && <p className={`${card} text-sm text-slate-500`}>No tables here right now.</p>}
          {areas.map((area) => (
            <section key={area} aria-label={area}>
              <h2 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">{area}</h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {shown.filter((row) => (row.entry.area || 'Tables') === area).map(({ entry, state }) => (
                  <li key={entry.id}>
                    <button type="button" className={`flex w-full items-center gap-2 rounded-2xl border-2 p-2 text-left shadow-sm ${STATES[state].card}`} onClick={() => setTableId(entry.id)}>
                      <TableGlyph seats={entry.capacity} className={`h-14 w-14 shrink-0 ${STATES[state].tone}`} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{entry.name}</span>
                        <span className="block text-xs font-semibold text-slate-600">{STATES[state].label}</span>
                        {entry.activeOrder && <span className="block text-xs tabular-nums text-slate-500">₹{Number(entry.activeOrder.total).toFixed(0)}</span>}
                      </span>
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
