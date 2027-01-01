import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Stamp, X } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { loyaltyApi } from '../api/loyaltyApi';
import { Card, Input, Segmented } from './Grouped';

const day = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const isOpen = (offer) => !offer.closedAt && new Date(offer.endsAt) > new Date();
// "Last date" means the whole of that day in India.
const endOfDay = (date) => new Date(`${date}T23:59:59+05:30`).toISOString();
const inDays = (days) => new Date(Date.now() + days * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const reward = (offer) => (offer.rewardType === 'ITEM' ? `Free: ${offer.rewardText}`
  : `${offer.rewardText} (${offer.rewardType === 'PERCENT' ? `${offer.rewardValue}%` : `₹${offer.rewardValue}`} off)`);
const blank = () => ({ title: '', stampsRequired: 6, rewardType: 'ITEM', rewardText: '', rewardValue: '', minBill: '', oncePerDay: true, claimLimit: '', endsOn: inDays(30), daysToComplete: 60 });

function NewOffer({ onClose, onSaved }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const publish = async () => {
    if (!form.title.trim() || !form.rewardText.trim()) { setError('Give the offer a name and say what the reward is.'); return; }
    setBusy(true); setError('');
    try {
      await loyaltyApi.createStampOffer({
        title: form.title.trim(), stampsRequired: Number(form.stampsRequired), rewardType: form.rewardType, rewardText: form.rewardText.trim(),
        rewardValue: form.rewardType === 'ITEM' ? undefined : Number(form.rewardValue), minBill: Number(form.minBill) || 0,
        oncePerDay: form.oncePerDay, claimLimit: Number(form.claimLimit) || undefined, endsAt: endOfDay(form.endsOn), daysToComplete: Number(form.daysToComplete),
      });
      onSaved();
    } catch (failure) { setError(safeErrorMessage(failure, 'Could not publish the offer.')); setBusy(false); }
  };

  // On the body, outside the points form, so its fields never submit that form.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="New stamp offer" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-3">
      <div className="max-h-[92vh] w-full max-w-lg space-y-2.5 overflow-y-auto rounded-2xl p-4 shadow-2xl" style={{ backgroundColor: '#fff' }} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900">New stamp offer</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 !min-h-0 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <Input label="Offer name" value={form.title} onChange={set('title')} placeholder="Coffee card" maxLength={120} autoFocus />
        <div className="grid grid-cols-2 gap-2">
          <Input label="Stamps to fill" type="number" min="2" max="20" value={form.stampsRequired} onChange={set('stampsRequired')} />
          <Input label="How many guests can claim" type="number" min="1" value={form.claimLimit} onChange={set('claimLimit')} placeholder="No limit" />
        </div>
        <div>
          <span className="mb-1 block text-[11px] font-bold text-slate-600">Reward</span>
          <Segmented label="Reward type" value={form.rewardType} onChange={(rewardType) => setForm((current) => ({ ...current, rewardType }))} options={[['ITEM', 'Free item'], ['AMOUNT', '₹ off'], ['PERCENT', '% off']]} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input className={form.rewardType === 'ITEM' ? 'col-span-2' : ''} label={form.rewardType === 'ITEM' ? 'Free item' : 'What to call it'} value={form.rewardText} onChange={set('rewardText')} placeholder={form.rewardType === 'ITEM' ? 'Cappuccino' : 'Coffee lover discount'} maxLength={120} />
          {form.rewardType !== 'ITEM' && <Input label={form.rewardType === 'AMOUNT' ? 'Rupees off' : 'Percent off'} type="number" min="1" max={form.rewardType === 'PERCENT' ? 100 : 100000} value={form.rewardValue} onChange={set('rewardValue')} />}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Last date to claim" type="date" min={inDays(0)} value={form.endsOn} onChange={set('endsOn')} />
          <Input label="Days to fill the card" type="number" min="1" max="730" value={form.daysToComplete} onChange={set('daysToComplete')} hint="Counted from the day of claiming" />
        </div>
        <div className="grid grid-cols-2 items-end gap-2">
          <Input label="Smallest bill (₹)" type="number" min="0" value={form.minBill} onChange={set('minBill')} placeholder="0" />
          <div>
            <span className="mb-1 block text-[11px] font-bold text-slate-600">Give a stamp</span>
            <Segmented label="Give a stamp" value={form.oncePerDay ? 'day' : 'bill'} onChange={(value) => setForm((current) => ({ ...current, oncePerDay: value === 'day' }))} options={[['day', 'Once a day'], ['bill', 'Every bill']]} />
          </div>
        </div>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-2.5 text-xs font-bold text-rose-700">{error}</p>}
        <button type="button" disabled={busy} onClick={publish} className="h-11 w-full rounded-xl bg-slate-900 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Publishing…' : 'Publish offer'}</button>
      </div>
    </div>,
    document.body,
  );
}

/** The business's stamp offers: one runs at a time; earlier ones stay listed. */
export default function StampOffers() {
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [extendTo, setExtendTo] = useState('');

  const load = useCallback(() => loyaltyApi.listStampOffers()
    .then((response) => { const list = response?.data ?? response; setOffers(Array.isArray(list) ? list : []); setError(''); })
    .catch((failure) => setError(safeErrorMessage(failure, 'Could not load stamp offers.'))), []);
  useEffect(() => { load(); }, [load]);

  const act = async (action) => {
    try { await action(); setExtendTo(''); await load(); }
    catch (failure) { setError(safeErrorMessage(failure, 'That did not work. Please try again.')); }
  };

  const running = offers?.find(isOpen);
  const past = offers?.filter((offer) => !isOpen(offer)) ?? [];

  return (
    <Card
      icon={Stamp}
      tint="indigo"
      title="Stamp offer"
      note={running ? `${running.stampsRequired} stamps → ${running.rewardText}` : 'None running'}
      action={offers && !running && <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-bold text-teal-700 hover:bg-teal-50"><Plus className="h-4 w-4" />New offer</button>}
    >
      {error && <p role="alert" className="mt-2 text-xs font-bold text-rose-700">{error}</p>}
      {running && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-extrabold text-slate-900">{running.title}</p>
          <p className="text-xs text-slate-600">{reward(running)} · claim by <strong>{day(running.endsAt)}</strong> · {running.daysToComplete} days to fill</p>
          <p className="text-xs font-bold text-slate-900">{running.claimed}{running.claimLimit ? ` of ${running.claimLimit}` : ''} claimed · {running.used} rewarded</p>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label="New last date to claim" min={new Date(running.endsAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })} value={extendTo} onChange={(event) => setExtendTo(event.target.value)} className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs" />
            <button type="button" disabled={!extendTo} onClick={() => act(() => loyaltyApi.extendStampOffer(running.id, endOfDay(extendTo)))} className="h-9 !min-h-0 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold disabled:opacity-40">Extend</button>
            <button type="button" onClick={() => { if (window.confirm('Stop new claims now? Cards already claimed carry on to their own deadline.')) act(() => loyaltyApi.closeStampOffer(running.id)); }} className="h-9 !min-h-0 rounded-lg px-3 text-xs font-bold text-rose-700 hover:bg-rose-50">Close offer</button>
          </div>
        </div>
      )}
      {past.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-bold text-slate-500">Earlier offers ({past.length})</summary>
          <ul className="mt-1 space-y-1">
            {past.map((offer) => <li key={offer.id} className="text-[11px] text-slate-600">{offer.title} · {offer.stampsRequired} stamps · {offer.claimed} claimed, {offer.used} rewarded · ended {day(offer.closedAt || offer.endsAt)}</li>)}
          </ul>
        </details>
      )}
      {adding && <NewOffer onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
    </Card>
  );
}
