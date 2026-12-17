import React from 'react';

export default function HotelRatePlans({ propertyId, plans, loading, error, onRetry }) {
  return <section aria-label="Rate plans" aria-busy={loading} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
    <h3 className="text-sm font-bold text-slate-900">Rate plans</h3>
    {!propertyId ? <p className="text-sm text-slate-500">Choose a property to view rate plans.</p>
      : loading ? <p role="status" className="text-sm text-slate-500">Loading rate plans…</p>
      : error ? <div role="alert" className="text-sm text-rose-700"><p>{error}</p><button type="button" className="mt-2 font-semibold underline" onClick={onRetry}>Retry rate plans</button></div>
      : plans.length === 0 ? <p className="text-sm text-slate-500">No rate plans yet.</p>
      : <ul className="grid gap-3 sm:grid-cols-2">{plans.map(plan => <li key={plan.id} className="rounded-xl border border-slate-200 p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>{plan.name}</strong><span className="text-xs text-slate-500">{plan.isActive === false ? 'Inactive' : 'Active'}</span></div>
        <p className="mt-1 text-xs text-slate-600">{plan.mealPlan} · {plan.refundable ? 'Refundable' : 'Non-refundable'}</p>
      </li>)}</ul>}
  </section>;
}
