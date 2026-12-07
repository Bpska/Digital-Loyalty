import React from 'react';
import { Clock } from 'lucide-react';

export default function RecentActivityRow({ title, subtitle, detail, amount, status, statusClass = 'bg-emerald-50 text-emerald-800', onOpen, action }) {
  const initials = String(title || 'Guest').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50/30">
    <button type="button" onClick={onOpen} aria-label={`View ${title}`} className="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-800">{initials}</span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-slate-900">{title}</span><span className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3 shrink-0" /><span className="truncate" title={subtitle}>{subtitle}</span></span></span>
      <span className="shrink-0 text-sm font-extrabold text-slate-900">{amount}</span>
    </button>
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2"><span title={detail} className="min-w-0 truncate rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800">{detail}</span>{action || <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>{status}</span>}</div>
  </div>;
}
