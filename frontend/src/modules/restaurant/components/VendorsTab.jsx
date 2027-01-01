import React, { useState } from 'react';
import { confirmDiscard, useUnsavedWarning } from '@/shared/hooks/useUnsavedWarning';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { createSecureId } from '@/shared/utils/secureId';
import { stockApi } from '../api/stockApi';
import { formatQty } from '../utils/stockUnits';
import { accent, card, Empty, field, fill, heading, list, Notice, primary, row as rowCard, rupees, secondary, TopRow } from './stockUi';

const vendorCols = 'sm:grid-cols-[minmax(0,2fr)_1fr_1fr_11rem]';
const label = 'text-xs font-semibold text-slate-600';
const METHODS = [['CASH', 'Cash'], ['UPI', 'UPI'], ['OTHER', 'Bank or other']];
const methodName = (value) => METHODS.find(([key]) => key === value)?.[1] || value;
const date = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function VendorForm({ vendor, onSaved, onCancel }) {
  const blank = { name: '', phone: '', supplies: '', gstin: '', address: '' };
  const [form, setForm] = useState(vendor ? Object.fromEntries(Object.keys(blank).map((key) => [key, vendor[key] || ''])) : blank);
  const save = useMutation({
    mutationFn: () => (vendor ? stockApi.updateVendor(vendor.id, form) : stockApi.createVendor(form)),
    onSuccess: () => { if (!vendor) setForm(blank); onSaved(); },
  });
  const set = (key, clean) => (event) => { save.reset(); setForm({ ...form, [key]: clean ? clean(event.target.value) : event.target.value }); };
  const [initial] = useState(form);
  const dirty = !save.isSuccess && JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedWarning(dirty);
  return (
    <form className={`${card} space-y-3`} onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
      <h2 className="font-bold">{vendor ? `Edit ${vendor.name}` : 'Add vendor'}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={label}>Name<input className={`${field} mt-1`} required minLength={2} maxLength={180} value={form.name} onChange={set('name')} placeholder="Sharma Dairy" /></label>
        <label className={label}>Mobile number<input className={`${field} mt-1`} inputMode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number" value={form.phone} onChange={set('phone', (value) => value.replace(/\D/g, '').slice(0, 10))} /></label>
        <label className={label}>What they supply<input className={`${field} mt-1`} maxLength={200} value={form.supplies} onChange={set('supplies')} placeholder="Milk, paneer" /></label>
        <label className={label}>GSTIN (optional)<input className={`${field} mt-1 uppercase`} maxLength={15} value={form.gstin} onChange={set('gstin', (value) => value.toUpperCase().replace(/\s/g, ''))} /></label>
        <label className={`${label} sm:col-span-2`}>Address (optional)<input className={`${field} mt-1`} maxLength={300} value={form.address} onChange={set('address')} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className={primary} style={accent} disabled={form.name.trim().length < 2 || save.isPending}>{vendor ? 'Save changes' : <><Plus className="h-4 w-4" />Save vendor</>}</button>
        {onCancel && <button type="button" className={secondary} onClick={() => confirmDiscard(dirty) && onCancel()}>Cancel</button>}
        <Notice mutation={save} success={vendor ? 'Saved.' : 'Vendor added.'} />
      </div>
    </form>
  );
}

function PaymentForm({ vendor, onSaved }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('CASH');
  const [reference, setReference] = useState('');
  const [requestId, setRequestId] = useState(createSecureId);
  const save = useMutation({
    mutationFn: () => stockApi.payVendor(vendor.id, { requestId, amount: Number(amount), method, ...(reference.trim() ? { reference: reference.trim() } : {}) }),
    onSuccess: () => { setAmount(''); setReference(''); setRequestId(createSecureId()); onSaved(); },
  });
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
      <input aria-label={`Amount paid to ${vendor.name}`} className={`${field} sm:!w-36`} type="number" inputMode="decimal" min="0.01" step="0.01" required placeholder="Amount ₹" value={amount} onChange={(event) => { save.reset(); setAmount(event.target.value); }} />
      <select aria-label="Payment method" className={`${field} sm:!w-40`} value={method} onChange={(event) => setMethod(event.target.value)}>{METHODS.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
      <input aria-label="Reference" className={`${field} sm:!w-48`} maxLength={160} placeholder="Reference (optional)" value={reference} onChange={(event) => setReference(event.target.value)} />
      <button className={primary} style={accent} disabled={!amount || save.isPending}>Record payment</button>
      <Notice mutation={save} success="Payment recorded." />
    </form>
  );
}

function VendorDetail({ vendor, onSaved }) {
  const [editing, setEditing] = useState(false);
  const history = useQuery({ queryKey: ['cafe-stock', 'vendor', vendor.id], queryFn: () => stockApi.vendorHistory(vendor.id) });
  const remove = useMutation({ mutationFn: () => stockApi.updateVendor(vendor.id, { isActive: false }), onSuccess: onSaved });
  if (editing) return <VendorForm vendor={vendor} onSaved={() => { setEditing(false); onSaved(); }} onCancel={() => setEditing(false)} />;
  const rows = history.data
    ? [...history.data.purchases.map((row) => ({ ...row, text: `Bought ${formatQty(row.quantity, row.unit)} ${row.name}`, paid: false })),
      ...history.data.payments.map((row) => ({ ...row, text: `Paid by ${methodName(row.method)}${row.reference ? ` · ${row.reference}` : ''}`, paid: true }))]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
    : [];
  return (
    <div className="space-y-3 border-t border-slate-100 pt-3">
      <p className="text-sm text-slate-500">{[vendor.phone, vendor.gstin, vendor.address].filter(Boolean).join(' · ') || 'No contact details yet.'}</p>
      <PaymentForm vendor={vendor} onSaved={onSaved} />
      {history.isError && <p role="alert" className="text-sm text-rose-700">{safeErrorMessage(history.error, 'Could not load history.')}</p>}
      {history.data && (rows.length
        ? <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-sm">{rows.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 px-3 py-2"><span className="min-w-0"><span className="block truncate">{row.text}</span><span className="text-xs text-slate-500">{date(row.date)}</span></span><span className={`shrink-0 font-semibold ${row.paid ? 'text-emerald-700' : ''}`}>{row.paid ? '−' : '+'}{rupees(row.amount)}</span></li>)}</ul>
        : <p className="text-sm text-slate-500">Nothing bought or paid yet. Choose this vendor when you add stock under “Stock in hand”.</p>)}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit details</button>
        <button type="button" className={secondary} disabled={remove.isPending} onClick={() => { if (window.confirm(`Remove ${vendor.name}? Past purchases and payments are kept.`)) remove.mutate(); }}><Trash2 className="h-4 w-4" />Remove</button>
        <Notice mutation={remove} />
      </div>
    </div>
  );
}

export default function VendorsTab({ businessId, nav }) {
  const client = useQueryClient();
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const query = useQuery({ queryKey: ['cafe-stock', 'vendors', businessId], queryFn: stockApi.vendors });
  const refresh = () => client.invalidateQueries({ queryKey: ['cafe-stock'] });
  if (query.isError) return <><TopRow nav={nav} /><Empty>{safeErrorMessage(query.error, 'Could not load vendors.')}</Empty></>;
  if (!query.data) return <><TopRow nav={nav} /><Empty>Loading vendors…</Empty></>;
  const owed = query.data.reduce((sum, vendor) => sum + Math.max(vendor.due, 0), 0);
  return (
    <div className={`space-y-2 ${fill}`}>
      <TopRow nav={nav}>
        <button type="button" className={primary} style={accent} onClick={() => setAdding((value) => !value)}><Plus className="h-3.5 w-3.5" />Add vendor</button>
        <p className="text-xs text-slate-500">You owe <strong className="text-base text-slate-900">{rupees(owed)}</strong></p>
      </TopRow>
      {query.data.length > 0 && <div aria-hidden="true" className={`${heading} sm:grid ${vendorCols}`}><span>Vendor</span><span>Bought</span><span>Paid</span><span className="pr-6 text-right">Balance</span></div>}
      <div className={list}>
        {(adding || !query.data.length) && <VendorForm onSaved={() => { setAdding(false); refresh(); }} onCancel={query.data.length ? () => setAdding(false) : undefined} />}
        {query.data.map((vendor) => (
          <div key={vendor.id} className={`${rowCard} space-y-2 px-4 py-2 ${vendor.due > 0 ? '!border-rose-200' : ''}`}>
            <button type="button" aria-expanded={openId === vendor.id} className={`grid w-full items-center gap-1 text-left sm:gap-3 ${vendorCols}`} onClick={() => setOpenId(openId === vendor.id ? null : vendor.id)}>
              <span className="min-w-0"><span className="block truncate text-sm font-bold">{vendor.name}</span><span className="block truncate text-xs text-slate-500">{vendor.supplies || 'Supplies not noted'}</span></span>
              <span className="text-sm text-slate-600"><span className="text-slate-500 sm:hidden">Bought: </span>{rupees(vendor.purchased)}</span>
              <span className="text-sm text-slate-600"><span className="text-slate-500 sm:hidden">Paid: </span>{rupees(vendor.paid)}</span>
              <span className="flex items-center gap-2 sm:justify-end">
                <span className={`text-sm font-bold ${vendor.due > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{vendor.due > 0 ? `Due ${rupees(vendor.due)}` : vendor.due < 0 ? `Advance ${rupees(-vendor.due)}` : 'Settled'}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${openId === vendor.id ? 'rotate-180' : ''}`} />
              </span>
            </button>
            {openId === vendor.id && <VendorDetail vendor={vendor} onSaved={refresh} />}
          </div>
        ))}
      </div>
    </div>
  );
}
