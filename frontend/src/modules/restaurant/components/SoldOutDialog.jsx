import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { restaurantApi } from '../api/restaurantApi';

/** One tap marks a dish sold out for today, or puts it back. */
export default function SoldOutDialog({ onClose, onChanged }) {
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    restaurantApi.getMenuStock()
      .then((response) => setRows(response?.data ?? response))
      .catch((failure) => { setRows([]); setError(safeErrorMessage(failure, 'Could not load the menu.')); });
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = async (row) => {
    setBusyId(row.itemId); setError('');
    try {
      await restaurantApi.setSoldOut(row.itemId, !row.soldOut);
      setRows((current) => current.map((entry) => (entry.itemId === row.itemId ? { ...entry, soldOut: !row.soldOut } : entry)));
      onChanged?.(row.itemId, !row.soldOut);
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not update this item.'));
    } finally { setBusyId(''); }
  };

  const query = search.trim().toLowerCase();
  const shown = (rows || []).filter((row) => `${row.name} ${row.category}`.toLowerCase().includes(query));
  const soldCount = (rows || []).filter((row) => row.soldOut).length;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Sold out today">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col gap-3 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Sold out today{soldCount > 0 && <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">{soldCount}</span>}</h2>
            <p className="text-xs text-slate-500">Nobody can order a sold-out item. It comes back by itself tomorrow.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input aria-label="Search menu" className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm" placeholder="Search menu" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {rows === null && <li className="py-6 text-center text-sm text-slate-500">Loading…</li>}
          {rows !== null && !shown.length && <li className="py-6 text-center text-sm text-slate-500">No menu items found.</li>}
          {[...shown].sort((a, b) => Number(b.soldOut) - Number(a.soldOut)).map((row) => (
            <li key={row.itemId} className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${row.soldOut ? 'border-rose-300 bg-rose-50' : 'border-slate-200'}`}>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{row.name}</span>
                <span className={`block truncate text-xs ${row.soldOut ? 'font-semibold text-rose-700' : 'text-slate-500'}`}>{row.soldOut ? 'Sold out today' : row.category || 'Available'}</span>
              </span>
              <button type="button" disabled={busyId === row.itemId} onClick={() => toggle(row)} className={`h-11 w-28 shrink-0 rounded-xl text-xs font-bold disabled:opacity-50 ${row.soldOut ? 'bg-emerald-600 text-white' : 'border border-rose-300 bg-white text-rose-700'}`}>
                {row.soldOut ? 'Back in stock' : 'Sold out'}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
