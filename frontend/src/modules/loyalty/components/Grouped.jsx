import React from 'react';

// Compact building blocks for the loyalty settings: a titled card, small value tiles and
// labelled inputs that sit side by side, so the whole programme fits on one screen.

const TINTS = {
  amber: 'bg-amber-50 text-amber-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  teal: 'bg-teal-50 text-teal-700',
  emerald: 'bg-emerald-50 text-emerald-700',
};

export function Icon({ icon: Glyph, tint = 'teal', size = 'h-9 w-9' }) {
  return <span aria-hidden="true" className={`grid ${size} shrink-0 place-items-center rounded-xl ${TINTS[tint]}`}><Glyph className="h-[18px] w-[18px]" strokeWidth={2.3} /></span>;
}

export function Card({ icon, tint, title, note, action, className = '', children }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs ${className}`}>
      <header className="flex flex-wrap items-center gap-2.5">
        <Icon icon={icon} tint={tint} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-black leading-tight text-slate-900">{title}</h2>
          {note && <p className="text-[11px] text-slate-500">{note}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** One saved value. The number carries the weight; its label stays quiet. */
export function Tile({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <dt className="text-[11px] font-semibold text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-lg font-black leading-tight text-slate-900">{value}</dd>
    </div>
  );
}

export function Input({ label, suffix, hint, className = '', ...input }) {
  return (
    <label className={`block min-w-0 text-[11px] font-bold text-slate-600 ${className}`}>
      {label}
      <span className="mt-1 flex items-center gap-1.5">
        <input className="h-10 w-full min-w-0 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100 disabled:text-slate-500" {...input} />
        {suffix && <span aria-hidden="true" className="shrink-0 text-[11px] font-semibold text-slate-400">{suffix}</span>}
      </span>
      {hint && <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{hint}</span>}
    </label>
  );
}

export function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="grid h-10 w-12 shrink-0 place-items-center">
      <span className={`relative block h-6 w-11 rounded-full transition-colors ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`}>
        <span className={`absolute left-0.5 top-0.5 block h-5 w-5 rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} style={{ backgroundColor: '#fff' }} />
      </span>
    </button>
  );
}

export function Segmented({ label, value, options, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl bg-slate-100 p-0.5">
      {options.map(([option, text]) => (
        <button key={option} type="button" role="radio" aria-checked={value === option} onClick={() => onChange(option)} className={`min-h-9 rounded-[10px] px-2.5 text-[11px] font-bold ${value === option ? 'text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`} style={value === option ? { backgroundColor: '#fff' } : undefined}>
          {text}
        </button>
      ))}
    </div>
  );
}
