import React from 'react';

export default function HotelSeasonalPrices({ propertyId, rules, loading, error, onRetry, statusOnly = false }) {
  const status = !propertyId ? <p>Choose a property to view seasonal pricing.</p>
    : loading ? <p role="status">Loading seasonal pricing…</p>
    : error ? <div role="alert" className="text-rose-700"><p>{error}</p><button type="button" className="mt-2 font-semibold underline" onClick={onRetry}>Retry seasonal pricing</button></div>
    : !rules.length ? <p>No seasonal pricing yet.</p> : null;
  if (statusOnly) return status;
  return <section aria-label="Seasonal pricing" aria-busy={loading} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-sm text-slate-600">
    <h3 className="font-bold text-slate-900">Seasonal pricing</h3>
    {status || <ul className="grid gap-3 sm:grid-cols-2">{rules.map(rule => {
      const fixed = rule.adjustmentType === 'FIXED_PRICE' || rule.adjustmentType === 'FIXED_AMOUNT';
      return <li key={rule.id} className="rounded-xl border border-slate-200 p-3">
        <strong className="text-slate-900">{rule.name}</strong>
        <p className="mt-1 text-xs">{rule.roomTypeName || 'All Room Categories'} · {String(rule.startDate).slice(0, 10)} – {String(rule.endDate).slice(0, 10)}</p>
        <p className="mt-1 font-semibold">{fixed ? `₹${Number(rule.adjustmentValue).toLocaleString('en-IN')} / night` : rule.adjustmentType === 'MULTIPLIER' ? `${Number(rule.adjustmentValue)}×` : `+${Number(rule.adjustmentValue)}%`}{rule.isActive === false ? ' · Disabled' : ''}</p>
      </li>;
    })}</ul>}
  </section>;
}
