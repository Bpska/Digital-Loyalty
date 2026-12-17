import { useState } from 'react';
import { safeErrorMessage } from '@/core/api/apiError';
import { hotelApi } from '../api/hotelApi';
import './hotelPanelTypography.css';

const displayRate = rate => rate > 0 ? `₹${rate.toLocaleString('en-IN')}` : 'Not set';

export default function HotelBulkRoomPrices({ propertyId, roomTypes, onSaved, onRefresh }) {
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const rows = roomTypes.map(type => {
    const saved = Number(type.baseRate ?? 0);
    const draft = drafts[type.id] ?? (saved > 0 ? String(saved) : '');
    return { type, saved, draft, modified: type.id in drafts && Number(draft) !== saved };
  });
  const changes = rows.filter(row => row.modified || (row.type.id in drafts && !row.draft.trim()));

  async function save(event) {
    event.preventDefault();
    if (saving || !changes.length) return;
    const items = changes.map(({ type, draft, saved }) => ({ roomTypeId: type.id, baseRate: Number(draft), expectedBaseRate: saved }));
    setSaving(true);
    setFeedback(null);
    try {
      const result = await hotelApi.updateRoomRates(propertyId, items);
      if (!Array.isArray(result)) throw new Error('Could not verify the saved base rates.');
      onSaved(result);
      setDrafts({});
      setFeedback({ message: 'Base rates saved.' });
    } catch (error) {
      setFeedback({ error: true, message: safeErrorMessage(error, 'Could not save the base rates.') });
    } finally {
      setSaving(false);
    }
  }

  if (rows.length === 0) return null;
  return (
    <details className="rounded-2xl border border-[#3D1C00] bg-[#1A1A1A] p-4 text-sm text-white">
      <summary className="hotel-panel-serif cursor-pointer font-semibold text-[#F59820]">Edit base rates in bulk</summary>
      <form className="mt-3 space-y-3" onSubmit={save}>
        <p className="text-slate-300">Each base rate applies to the rooms in its category. Existing date-specific rates remain in the Rates & Availability calendar.</p>
        {rows.map(({ type, saved, draft, modified }) => (
          <label key={type.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D1C00] py-2">
            <span><strong className="block">{type.name}</strong><small className="text-slate-300">Saved base rate <span className="hotel-panel-serif">{displayRate(saved)}</span></small></span>
            <span className="flex items-center gap-2">
              {modified && <span className="text-xs text-[#F59820]">Modified</span>}
              <input aria-label={`${type.name} nightly base rate in rupees`} type="number" min="0.01" max="9999999999.99" step="0.01" required={type.id in drafts} disabled={saving} value={draft} onChange={event => { const value = event.target.value; setDrafts(previous => ({ ...previous, [type.id]: value })); }} className="hotel-panel-serif w-32 rounded-lg border border-[#3D1C00] bg-[#0D0D0D] px-2 py-1.5 text-white" />
            </span>
          </label>
        ))}
        {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'text-rose-300' : 'text-emerald-300'}>{feedback.message}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving || !changes.length} className="rounded-lg bg-[#F59820] px-4 py-2 font-bold text-[#0D0D0D] disabled:opacity-50">{saving ? 'Saving…' : 'Save All Prices'}</button>
          {feedback?.error && <button type="button" disabled={saving} onClick={onRefresh} className="px-2 py-2 text-[#F59820] underline">Refresh saved prices</button>}
        </div>
      </form>
    </details>
  );
}
