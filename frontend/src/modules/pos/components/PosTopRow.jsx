import React from 'react';
import PosSwitch from './PosSwitch';
import { Skeleton } from '@/shared/components/ui/LoadingSkeleton';

/**
 * The top row of Tables, Takeaway and History. It has one height and keeps the switch in one
 * place, so nothing moves when the cashier goes from one to another.
 */
export default function PosTopRow({ children, actions }) {
  return (
    <div className="flex flex-wrap items-center gap-2 lg:h-[52px] lg:shrink-0 lg:flex-nowrap">
      <div className="order-last w-full min-w-0 lg:order-none lg:w-auto lg:flex-1">{children}</div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
        <PosSwitch />
      </div>
    </div>
  );
}

/** Small figures for the row. Until the data arrives, a bar holds the place of each value. */
export function PosStats({ items, loading, className = 'grid-cols-3' }) {
  return (
    <dl className={`grid gap-2 ${className}`}>
      {items.map(([label, value, tone = 'bg-white border-slate-200']) => (
        <div key={label} className={`min-w-0 rounded-xl border px-3 py-1.5 ${loading ? 'bg-white border-slate-200' : tone}`}>
          <dt className="truncate text-[11px] font-semibold text-slate-500">{label}</dt>
          <dd className="flex h-[22px] items-center truncate text-lg font-black leading-tight text-slate-900">
            {loading ? <Skeleton className="h-4 w-14 bg-slate-200" /> : <span className="truncate">{value}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
