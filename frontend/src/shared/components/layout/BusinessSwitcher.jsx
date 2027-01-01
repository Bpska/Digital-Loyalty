import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Plus, X } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
import { getSwitchTargetPanelLabel } from './SwitchAccountSection';

// The same pictures and "coming soon" marks as the registration screen.
const icon = (name) => `/assets/icons/duotone/cat-${name}.svg`;
const TYPES = [
  ['CAFE', 'Café', icon('cafe')],
  ['RESTRO_CAFE', 'Restaurant', icon('restaurant')],
  ['HOTEL', 'Stay', icon('stay')],
  ['KIRANA', 'Grocery', icon('grocery'), true],
  ['PHARMACY', 'Pharmacy', icon('pharmacy'), true],
  ['SALON', 'Salon', icon('salon'), true],
];

const typeOf = (category) => {
  const value = String(category || '').toUpperCase();
  const key = /HOTEL|STAY|RESORT/.test(value) && !/RESTRO[_ -]?CAF/.test(value) ? 'HOTEL'
    : /RESTRO|RESTAURANT/.test(value) ? 'RESTRO_CAFE'
      : TYPES.find(([id]) => value.includes(id))?.[0] ?? 'CAFE';
  return TYPES.find(([id]) => id === key);
};

const rupees = (value) => `₹${Number(value).toLocaleString('en-IN')}`;
// Plan features are stored as short codes (inventory_basic) or as text typed in the super admin panel.
const featureText = (value) => (/^[a-z0-9]+(_[a-z0-9]+)+$/.test(value)
  ? value.replace(/_/g, ' ').replace(/\b(pos|qr|api|fnb|gst)\b/g, (word) => (word === 'fnb' ? 'F&B' : word.toUpperCase())).replace(/^./, (c) => c.toUpperCase())
  : value);

function Badge({ category, size = 'h-8 w-8' }) {
  return <img src={typeOf(category)[2]} alt="" aria-hidden="true" className={`${size} shrink-0`} />;
}

function AddBusinessSheet({ onClose, onAdded }) {
  const [pricing, setPricing] = useState(null);
  const [form, setForm] = useState({ businessName: '', category: 'HOTEL', planCode: '', address: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  // Plans, prices and GST are the ones set in the super admin panel.
  useEffect(() => {
    apiClient.get('/public/pricing')
      .then((response) => {
        const data = response?.data ?? response;
        if (!Array.isArray(data?.plans)) throw new Error('No plans');
        setPricing(data);
        const first = data.plans.find((plan) => plan.highlighted) ?? data.plans[0];
        setForm((current) => ({ ...current, planCode: current.planCode || first?.code || '' }));
      })
      .catch(() => setError('Could not load the plans. Close this and try again.'));
  }, []);

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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

  const field = 'h-12 w-full bg-transparent px-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:bg-slate-50';
  const heading = 'mb-2 px-1 text-[13px] font-bold text-slate-500';

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/45 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Add a business">
      <form onSubmit={submit} className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] text-slate-900 shadow-2xl sm:rounded-[28px]" style={{ backgroundColor: '#f1f5f9' }}>
        <header className="relative border-b border-slate-200 bg-white px-4 py-4 text-center">
          <h2 className="text-[17px] font-bold">Add a business</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <div role="radiogroup" aria-label="Type of business">
            <p className={heading}>Type</p>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map(([id, label, , soon]) => (
                <button key={id} type="button" role="radio" disabled={soon} aria-checked={form.category === id} onClick={() => set('category', id)} className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 bg-white text-xs font-bold disabled:opacity-45 ${form.category === id ? 'border-slate-900' : 'border-transparent'}`}>
                  <Badge category={id} size="h-9 w-9" />
                  <span>{label}</span>
                  {soon && <span className="text-[10px] font-semibold text-slate-500">Coming soon</span>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={heading}>Details</p>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white">
              <input autoFocus required minLength={2} maxLength={200} aria-label="Business name" placeholder="Business name" value={form.businessName} onChange={(event) => set('businessName', event.target.value)} className={field} />
              <input maxLength={240} aria-label="Address (optional)" placeholder="Address (optional)" value={form.address} onChange={(event) => set('address', event.target.value)} className={field} />
            </div>
          </div>

          <div role="radiogroup" aria-label="Plan">
            <p className={heading}>Plan</p>
            {!pricing && !error && <p role="status" className="rounded-2xl bg-white p-4 text-sm text-slate-500">Loading plans…</p>}
            <div className="space-y-2">
              {pricing?.plans.map((plan) => {
                const chosen = form.planCode === plan.code;
                return (
                  <button key={plan.code} type="button" role="radio" aria-checked={chosen} onClick={() => set('planCode', plan.code)} className={`block w-full rounded-2xl border-2 bg-white p-4 text-left ${chosen ? 'border-slate-900' : 'border-transparent'}`}>
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold">{plan.name}</span>
                        {plan.badge && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{plan.badge}</span>}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[17px] font-black">{plan.annual > 0 ? rupees(plan.annual) : 'Free'}</span>
                        {plan.annual > 0 && <span className="block text-[11px] text-slate-500">a year{pricing.gstEnabled ? ` + ${pricing.defaultGstRate}% GST` : ''}</span>}
                      </span>
                    </span>
                    {chosen && plan.features?.length > 0 && (
                      <span className="mt-3 block space-y-1.5 border-t border-slate-100 pt-3">
                        {plan.features.slice(0, 6).map((feature) => (
                          <span key={feature} className="flex items-start gap-2 text-xs text-slate-600"><Check aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />{featureText(feature)}</span>
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="border-t border-slate-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {error && <p role="alert" className="mb-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <button type="submit" disabled={busy || !form.planCode || form.businessName.trim().length < 2} className="min-h-[50px] w-full rounded-2xl bg-slate-900 text-[15px] font-bold text-white disabled:opacity-40">{busy ? 'Adding…' : 'Start 14-day trial'}</button>
          <p className="mt-2 text-center text-[11px] text-slate-500">Nothing is charged today. Your other businesses are not changed.</p>
        </footer>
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

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!user || user.staffPanel) return null;
  const businesses = [...new Map((user.businesses || []).filter((entry) => entry?.id).map((entry) => [entry.id, entry])).values()];
  const activeId = user.businessId || user.business?.id;
  const isOwner = user.membershipRole === 'OWNER';
  if (!isOwner && businesses.length < 2) return null;

  const toggle = () => {
    const box = button.current.getBoundingClientRect();
    setPosition({ top: box.bottom + 8, left: Math.max(8, Math.min(box.left - 180, window.innerWidth - 248)) });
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
      <button ref={button} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label="Switch or add business" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/15" style={{ color }}>
        <ChevronDown aria-hidden="true" className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={2.6} />
      </button>
      {open && createPortal(
        <>
          <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 z-[60] cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" aria-label="Your businesses" className="fixed z-[61] w-60 max-w-[calc(100vw-16px)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl" style={position}>
            <div className="max-h-[55vh] overflow-y-auto p-1">
              {businesses.map((business) => {
                const current = business.id === activeId;
                return (
                  <button key={business.id} type="button" role="menuitemradio" aria-checked={current} disabled={Boolean(busyId)} onClick={() => (current ? setOpen(false) : go(business))} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 py-1 text-left hover:bg-slate-50">
                    <Badge category={business.category} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[13px] leading-tight ${current ? 'font-black' : 'font-semibold'}`}>{business.name}</span>
                      <span className="block text-[11px] leading-tight text-slate-500">{getSwitchTargetPanelLabel(business.category)}</span>
                    </span>
                    {busyId === business.id ? <Loader2 className="h-4 w-4 animate-spin text-slate-500" /> : current ? <Check aria-hidden="true" className="h-4 w-4 text-emerald-600" strokeWidth={3} /> : null}
                  </button>
                );
              })}
            </div>
            {isOwner && (
              <div className="border-t border-slate-100 p-1">
                <button type="button" role="menuitem" onClick={() => { setOpen(false); setAdding(true); }} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 text-left text-[13px] font-bold hover:bg-slate-50">
                  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-dashed border-slate-300 text-slate-700"><Plus className="h-4 w-4" /></span>
                  Add a business
                </button>
              </div>
            )}
            {error && <p role="alert" className="px-4 pb-3 text-xs font-bold text-rose-700">{error}</p>}
          </div>
        </>,
        document.body,
      )}
      {adding && <AddBusinessSheet onClose={() => setAdding(false)} onAdded={go} />}
    </>
  );
}
