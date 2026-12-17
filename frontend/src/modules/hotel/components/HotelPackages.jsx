import React from 'react';

export default function HotelPackages({ propertyId, packages, loading, error, onRetry, onToggle, onDelete, embedded = false }) {
  const status = !propertyId ? <p>Choose a property to view packages.</p>
    : loading ? <p role="status">Loading packages…</p>
    : error ? <div role="alert" className="text-rose-700"><p>{error}</p><button type="button" className="mt-2 font-semibold underline" onClick={onRetry}>Retry packages</button></div>
    : !packages.length ? <p>No packages yet.</p> : null;
  const content = status || <ul className={`grid gap-3 ${embedded ? '' : 'sm:grid-cols-2'}`}>{packages.map(pkg => {
    const services = Array.isArray(pkg.includedServices) ? pkg.includedServices.filter(value => typeof value === 'string') : [];
    const price = Number(pkg.price);
    return <li key={pkg.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2"><strong className="text-slate-900">{pkg.name}</strong><span className="font-bold text-slate-900">{Number.isFinite(price) ? `₹${price.toLocaleString('en-IN')} / package` : 'Price unavailable'}</span></div>
      {pkg.description && <p className="text-xs">{pkg.description}</p>}
      {services.length > 0 && <ul className="flex flex-wrap gap-2 text-xs">{services.map((service, index) => <li key={index} className="rounded-md bg-emerald-50 px-2 py-1 text-emerald-800">{service}</li>)}</ul>}
      <p className="text-xs">Duration: {pkg.durationNights ?? 1} night(s) · {pkg.isActive === false ? 'Disabled' : 'Active'}</p>
      {(pkg.validFrom || pkg.validTo) && <p className="text-xs">{pkg.validFrom ? `From ${String(pkg.validFrom).slice(0, 10)}` : ''}{pkg.validFrom && pkg.validTo ? ' · ' : ''}{pkg.validTo ? `Until ${String(pkg.validTo).slice(0, 10)}` : ''}</p>}
      {(onToggle || onDelete) && <div className="flex gap-3 text-xs font-semibold">
        {onToggle && <button type="button" className="text-emerald-700" onClick={() => onToggle(pkg.id, pkg.isActive)}>{pkg.isActive ? 'Disable package' : 'Enable package'}</button>}
        {onDelete && <button type="button" className="text-rose-700" onClick={() => onDelete(pkg.id)}>Delete package</button>}
      </div>}
    </li>;
  })}</ul>;
  return <section aria-label="Packages" aria-busy={loading} className={embedded ? 'text-sm text-slate-600' : 'rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-sm text-slate-600'}>
    {!embedded && <h3 className="font-bold text-slate-900">Packages</h3>}{content}
  </section>;
}
