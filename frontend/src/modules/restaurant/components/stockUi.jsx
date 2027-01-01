import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';

// Shared look for the stock, vendor and recipe tabs.
export const card = 'rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm';
export const field = 'h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900';
export const primary = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50';
export const accent = { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' };
export const secondary = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-50';
export const rupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const panel = 'overflow-hidden rounded-2xl border border-slate-200 bg-white';
export const small = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';

/** Who a purchase came from. Always shown, so it is clear where vendors are added. */
export const VendorSelect = ({ vendors, value, onChange, root, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <select aria-label="Vendor" className={field} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">No vendor</option>
      {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
    </select>
    {!vendors.length && <Link to={`${root}/vendors`} className="mt-1 inline-block text-xs font-semibold text-slate-600 underline">Add a vendor first</Link>}
  </div>
);

export const Notice = ({ mutation, success }) => (
  <>
    {mutation.isError && <p role="alert" className="text-sm text-rose-700">{safeErrorMessage(mutation.error, 'Could not save. Check your entry and try again.')}</p>}
    {mutation.isSuccess && success && <p role="status" className="inline-flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" />{success}</p>}
  </>
);

export const Empty = ({ children, to, action }) => (
  <div className={`${card} flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500`}>
    <p>{children}</p>
    {to && <Link to={to} className={secondary}><Plus className="h-4 w-4" />{action}</Link>}
  </div>
);
