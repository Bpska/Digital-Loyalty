import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';

// Shared look for the stock, vendor and recipe tabs.
export const card = 'rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm';
export const field = 'h-10 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 shadow-inner placeholder:text-slate-400 lg:h-9';
/** One text field holding a number and its unit. */
export const fieldGroup = 'flex h-10 w-full min-w-0 overflow-hidden rounded-md border border-slate-300 bg-white shadow-inner focus-within:border-slate-900 lg:h-9';
export const bare = 'h-full min-w-0 border-0 bg-transparent px-2.5 text-sm text-slate-900 placeholder:text-slate-400';
export const row = 'rounded-xl border border-slate-200 bg-white';
export const primary = 'inline-flex h-10 !min-h-0 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold disabled:opacity-50 lg:h-9';
export const accent = { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' };
export const secondary = 'inline-flex h-10 !min-h-0 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-50 lg:h-9';
export const rupees = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export const panel = 'overflow-hidden rounded-2xl border border-slate-200 bg-white';
export const small = 'inline-flex h-9 !min-h-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 lg:h-8';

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

// Every stock tab fills the laptop screen and lets only its list scroll.
export const fill = 'lg:flex lg:min-h-0 lg:flex-1 lg:flex-col';
export const list = 'space-y-1.5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto';
export const heading = 'hidden shrink-0 gap-3 px-4 text-[11px] font-semibold uppercase tracking-wide text-slate-500';

/** Figures and actions on the left, the section switch on the right (first on phones). */
export const TopRow = ({ nav, children }) => (
  <div className="flex shrink-0 flex-wrap items-center gap-2">
    {children}
    <div className="ml-auto min-w-0 max-w-full max-lg:order-first">{nav}</div>
  </div>
);
