import React, { useEffect, useState } from 'react';
import { money } from '../utils/money';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Combine, FileText, Info, MoreVertical, ShoppingCart, Users, X } from 'lucide-react';
import QRCode from 'qrcode';
import { safeErrorMessage } from '@/core/api/apiError';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { canShareTable } from '@/modules/restaurant/components/SeatGroupDialog';

const STATUSES = [['AVAILABLE', 'Free', 'bg-[#16A34A]'], ['OCCUPIED', 'Occupied', 'bg-[#F59E0B]'], ['RESERVED', 'Reserved', 'bg-[#7C3AED]']];
const row = 'flex h-9 w-full !min-h-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-40';

function Dialog({ title, onClose, children }) {
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-4 shadow-2xl" style={{ backgroundColor: '#fff' }} onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 !min-h-0 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * The table's three-dot menu on the billing screen: the same actions as Table Management,
 * except editing and deleting, which stay there.
 */
export default function TableActions({ table, tables, mayTakeOrder, onSeat, onChanged, onMessage }) {
  const navigate = useNavigate();
  const [position, setPosition] = useState(null);
  const [dialog, setDialog] = useState(null); // 'move' | 'merge' | 'order' | { image, name }
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const order = table.activeOrder?.items?.length ? table.activeOrder : null;

  useEffect(() => {
    if (!position) return undefined;
    const close = () => setPosition(null);
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    window.addEventListener('click', close);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('click', close); window.removeEventListener('resize', close); window.removeEventListener('keydown', onKey); };
  }, [position]);

  const open = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    // Kept on screen whichever card it was opened from.
    setPosition(position ? null : { left: Math.max(8, Math.min(box.left, window.innerWidth - 248)), top: Math.max(8, Math.min(box.bottom + 4, window.innerHeight - 372)) });
  };

  const run = async (action, done) => {
    setBusy(true);
    try {
      await action();
      onMessage(done);
      onChanged();
    } catch (error) {
      onMessage(safeErrorMessage(error, 'That did not work. Please try again.'));
    } finally { setBusy(false); setPosition(null); setDialog(null); setTarget(''); }
  };

  const showQr = async () => {
    setPosition(null);
    try {
      const response = await restaurantApi.getTableQr(table.id);
      const data = response?.data ?? response;
      setDialog({ image: await QRCode.toDataURL(data.qrPayload), name: data.tableName || table.name });
    } catch (error) { onMessage(safeErrorMessage(error, 'Could not make the QR code.')); }
  };

  const moving = dialog === 'move';
  const targets = tables.filter((other) => other.id !== table.id && (moving ? other.status === 'AVAILABLE' && !other.activeOrder : Boolean(other.activeOrder)));
  const act = (next) => { setPosition(null); setTarget(''); setDialog(next); };

  return (
    // Clicks in the menu or its dialogs must not also select the table card underneath.
    <div onClick={(event) => event.stopPropagation()}>
      <button type="button" aria-label={`Actions for ${table.name}`} aria-haspopup="menu" aria-expanded={Boolean(position)} onClick={open} className="grid h-8 w-8 !min-h-0 place-items-center rounded-lg border border-white bg-white/70 text-slate-700 hover:bg-white">
        <MoreVertical className="h-4 w-4" />
      </button>

      {position && createPortal(
        <div role="menu" onClick={(event) => event.stopPropagation()} className="fixed z-50 w-60 rounded-2xl border border-slate-200 p-1.5 shadow-xl" style={{ ...position, backgroundColor: '#fff' }}>
          {mayTakeOrder && <button type="button" role="menuitem" className={row} onClick={() => navigate(`/restaurant/tables/${table.id}/order`)}><ShoppingCart className="h-4 w-4" />Take Order</button>}
          <button type="button" role="menuitem" className={row} disabled={!order} onClick={() => act('order')}><FileText className="h-4 w-4" />View Order Details</button>
          <button type="button" role="menuitem" className={row} disabled={!order} onClick={() => act('move')}><ArrowLeftRight className="h-4 w-4" />Move Order</button>
          <button type="button" role="menuitem" className={row} disabled={!order} onClick={() => act('merge')}><Combine className="h-4 w-4" />Merge Order</button>
          {canShareTable(table) && <button type="button" role="menuitem" className={row} onClick={() => { setPosition(null); onSeat(table); }}><Users className="h-4 w-4" />Seat another group</button>}
          <button type="button" role="menuitem" className={row} onClick={showQr}><Info className="h-4 w-4" />Table Details & QR</button>
          <div className="mt-1 border-t border-slate-100 px-2.5 pt-1.5">
            <p className="text-[10px] font-bold uppercase text-slate-400">Change status</p>
            <div className="mt-1 flex gap-1">
              {STATUSES.map(([status, label, dot]) => (
                <button key={status} type="button" role="menuitemradio" aria-checked={table.status === status} disabled={busy} onClick={() => run(() => restaurantApi.updateTableStatus(table.id, status), `${table.name} is now ${label.toLowerCase()}.`)} className={`flex h-8 flex-1 !min-h-0 items-center justify-center gap-1 rounded-lg text-[10.5px] font-bold ${table.status === status ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1.5 border-t border-slate-100 px-2.5 pt-1.5 text-[10.5px] text-slate-500">
            To edit or delete this table, use <Link to="/restaurant/tables" className="font-bold text-slate-900 underline">Table Management</Link>.
          </p>
        </div>,
        document.body,
      )}

      {(dialog === 'move' || dialog === 'merge') && (
        <Dialog title={`${moving ? 'Move' : 'Merge'} ${table.name}'s order`} onClose={() => setDialog(null)}>
          {targets.length ? (
            <>
              <select aria-label="Table" value={target} onChange={(event) => setTarget(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900">
                <option value="">Choose a table</option>
                {targets.map((other) => <option key={other.id} value={other.id}>{other.name} · {other.area}</option>)}
              </select>
              <button type="button" disabled={!target || busy} onClick={() => run(() => (moving ? restaurantApi.moveTableOrder(table.id, target) : restaurantApi.mergeTableOrders(table.id, target)), moving ? 'Order moved.' : 'Orders merged.')} className="h-11 w-full rounded-xl bg-slate-900 text-sm font-bold text-white disabled:opacity-40">
                {busy ? 'Saving…' : moving ? 'Move order' : 'Merge orders'}
              </button>
            </>
          ) : <p className="text-xs text-slate-500">{moving ? 'No free table to move this order to.' : 'No other table has an order.'}</p>}
        </Dialog>
      )}

      {dialog === 'order' && order && (
        <Dialog title={`${table.name} · order`} onClose={() => setDialog(null)}>
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {order.items.map((item, index) => (
              <li key={index} className="flex justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900">
                <span className="min-w-0 truncate">{item.qty}× {item.name}</span><span className="font-mono">{money(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
        </Dialog>
      )}

      {dialog?.image && (
        <Dialog title={`${dialog.name} · order QR`} onClose={() => setDialog(null)}>
          <img src={dialog.image} alt={`Order QR for ${dialog.name}`} className="mx-auto h-48 w-48" />
          <a href={dialog.image} download={`table-${dialog.name}.png`} className="flex h-11 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">Download</a>
        </Dialog>
      )}
    </div>
  );
}
