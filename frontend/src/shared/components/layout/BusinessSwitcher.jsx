import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Plus, X } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
import { getSwitchTargetPanelLabel } from './SwitchAccountSection';

const TYPES = [['CAFE', 'Café'], ['RESTRO_CAFE', 'Restaurant'], ['HOTEL', 'Stay / Hotel'], ['SALON', 'Salon'], ['KIRANA', 'Grocery & Kirana'], ['PHARMACY', 'Pharmacy']];
const field = 'mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900';

function AddBusinessDialog({ onClose, onAdded }) {
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({ businessName: '', category: 'HOTEL', planCode: '', address: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  useEffect(() => {
    apiClient.get('/public/pricing')
      .then((response) => {
        const list = (response?.data ?? response)?.plans;
        if (!Array.isArray(list)) return;
        setPlans(list);
        setForm((current) => ({ ...current, planCode: current.planCode || list[0]?.code || '' }));
      })
      .catch(() => setError('Could not load the plans. Close this and try again.'));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await apiClient.post('/auth/businesses', { ...form, businessName: form.businessName.trim(), address: form.address.trim() || undefined });
      await onAdded(response?.data ?? response);
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not add the business.'));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Add a business">
      <form onSubmit={submit} className="max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Add a business</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <label className="block text-xs font-semibold text-slate-600">Business name<input required minLength={2} maxLength={200} value={form.businessName} onChange={set('businessName')} className={field} /></label>
        <label className="block text-xs font-semibold text-slate-600">Type<select value={form.category} onChange={set('category')} className={field}>{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="block text-xs font-semibold text-slate-600">Plan<select required value={form.planCode} onChange={set('planCode')} className={field}>{plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name}</option>)}</select></label>
        <label className="block text-xs font-semibold text-slate-600">Address (optional)<input maxLength={240} value={form.address} onChange={set('address')} className={field} /></label>
        <p className="text-xs text-slate-500">It starts with a 14-day trial of the plan. Your current business is not changed.</p>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={busy || !form.planCode} className="min-h-12 w-full rounded-xl bg-slate-900 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Adding…' : 'Add and open it'}</button>
      </form>
    </div>,
    document.body,
  );
}

/** The arrow beside the business name: move between your businesses, or add one. */
export default function BusinessSwitcher({ color = '#FFFFFF' }) {
  const { user, switchBusiness } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const button = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  if (!user || user.staffPanel) return null;
  const businesses = [...new Map((user.businesses || []).filter((entry) => entry?.id).map((entry) => [entry.id, entry])).values()];
  const activeId = user.businessId || user.business?.id;
  const isOwner = user.membershipRole === 'OWNER';
  if (!isOwner && businesses.length < 2) return null;

  const openMenu = () => {
    const box = button.current.getBoundingClientRect();
    setPosition({ top: box.bottom + 8, left: Math.max(8, Math.min(box.left - 160, window.innerWidth - 296)) });
    setError('');
    setOpen((value) => !value);
  };

  const go = async (business) => {
    setBusyId(business.id); setError('');
    const result = await switchBusiness(business.id);
    if (!result?.ok) { setError(result?.error || 'Could not switch.'); setBusyId(''); return; }
    // A full load, so nothing from the other business stays on screen or in memory.
    window.location.assign(result.route || getCategoryLandingRoute(result.category || business.category));
  };

  return (
    <>
      <button ref={button} type="button" onClick={openMenu} aria-haspopup="menu" aria-expanded={open} aria-label="Switch or add business" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/15" style={{ color }}>
        <ChevronDown className="h-5 w-5" strokeWidth={2.4} />
      </button>
      {open && createPortal(
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-[60] cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" className="fixed z-[61] max-h-[70vh] w-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 text-slate-900 shadow-2xl" style={position}>
            <p className="px-2 py-1 text-[11px] font-bold uppercase text-slate-500">Your businesses</p>
            {businesses.map((business) => {
              const current = business.id === activeId;
              return (
                <button key={business.id} type="button" role="menuitem" disabled={current || Boolean(busyId)} onClick={() => go(business)} className={`flex min-h-12 w-full items-center gap-2 rounded-xl px-2 py-2 text-left ${current ? 'bg-slate-100' : 'hover:bg-slate-50'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{business.name}</span>
                    <span className="block text-[11px] text-slate-500">{getSwitchTargetPanelLabel(business.category)}</span>
                  </span>
                  {busyId === business.id ? <Loader2 className="h-4 w-4 animate-spin" /> : current ? <Check className="h-4 w-4 text-emerald-700" aria-label="Open now" /> : null}
                </button>
              );
            })}
            {isOwner && (
              <button type="button" role="menuitem" onClick={() => { setOpen(false); setAdding(true); }} className="mt-1 flex min-h-12 w-full items-center gap-2 rounded-xl border-t border-slate-100 px-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
                <Plus className="h-4 w-4" />Add a business
              </button>
            )}
            {error && <p role="alert" className="px-2 py-1 text-xs font-bold text-rose-700">{error}</p>}
          </div>
        </>,
        document.body,
      )}
      {adding && <AddBusinessDialog onClose={() => setAdding(false)} onAdded={go} />}
    </>
  );
}
