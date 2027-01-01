import React, { useState } from 'react';
import { Minus, Plus, Users, X } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { restaurantApi } from '../api/restaurantApi';

/** A second group can join a table that is occupied, is not itself a shared group, and seats two or more. */
export const canShareTable = (table) => Boolean(table?.activeSession && !table.parentTableId && Number(table.capacity) > 1);

function Stepper({ label, value, min, max, onChange }) {
  const button = 'grid h-11 w-11 place-items-center rounded-xl border border-slate-300 bg-white disabled:opacity-40';
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Fewer: ${label}`} className={button} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" /></button>
        <span className="w-8 text-center text-lg font-bold">{value}</span>
        <button type="button" aria-label={`More: ${label}`} className={button} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function SeatGroupDialog({ table, onClose, onSeated }) {
  const capacity = Number(table.capacity) || 2;
  const [seated, setSeated] = useState(Math.min(Math.max(1, Number(table.activeSession?.guestCount) || 1), capacity - 1));
  const [joining, setJoining] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const free = capacity - seated;

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const response = await restaurantApi.shareTable(table.id, seated, Math.min(joining, free));
      onSeated(response?.data ?? response);
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not seat the new group.'));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={`Seat another group at ${table.name}`}>
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold"><Users className="h-4 w-4" />Seat another group at {table.name}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <Stepper label="People already sitting" value={seated} min={1} max={capacity - 1} onChange={(value) => { setSeated(value); setJoining((current) => Math.min(current, capacity - value)); }} />
        <Stepper label="New group" value={Math.min(joining, free)} min={1} max={free} onChange={setJoining} />
        <p className="text-xs text-slate-500">{capacity} seats, {free} free. The new group gets its own order and bill.</p>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button type="button" disabled={busy} onClick={submit} className="min-h-12 w-full rounded-xl bg-slate-900 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Seating…' : 'Seat group and take order'}</button>
      </div>
    </div>
  );
}
