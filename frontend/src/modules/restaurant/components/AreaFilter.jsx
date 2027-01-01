import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ListFilter, Plus } from 'lucide-react';

/** One button for the dining areas: pick one to show its tables, or add another. */
export default function AreaFilter({ areas, total, value, onChange, onAdd }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', onKey); };
  }, [open]);

  const all = value === 'ALL';
  const options = [{ key: 'ALL', label: 'All areas', count: total }, ...areas.map((area) => ({ key: area.name, label: area.name, count: area.count }))];
  const chosen = options.find((option) => option.key.toLowerCase() === value.toLowerCase());

  return (
    <div className="relative shrink-0" onClick={(event) => event.stopPropagation()}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Filter by area: ${chosen?.label ?? value}`} onClick={() => setOpen((current) => !current)} className={`inline-flex h-11 !min-h-0 max-w-[12rem] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold lg:h-9 ${all ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100' : 'border-slate-900 bg-slate-900 text-white'}`}>
        <ListFilter aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span className="truncate">{chosen?.label ?? value}</span>
        <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label="Dining areas" className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-2xl border border-slate-200 p-1.5 shadow-xl sm:left-0 sm:right-auto" style={{ backgroundColor: '#fff' }}>
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => {
              const active = option.key.toLowerCase() === value.toLowerCase();
              return (
                <button key={option.key} type="button" role="menuitemradio" aria-checked={active} onClick={() => { onChange(option.key); setOpen(false); }} className="flex h-9 w-full !min-h-0 items-center gap-2 rounded-lg px-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100">
                  <Check aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${active ? '' : 'invisible'}`} />
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  <span className="tabular-nums text-slate-400">{option.count}</span>
                </button>
              );
            })}
          </div>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onAdd(); }} className="mt-1 flex h-9 w-full !min-h-0 items-center gap-2 border-t border-slate-100 px-2.5 pt-1 text-left text-xs font-bold text-slate-600 hover:text-slate-900">
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />Add area
          </button>
        </div>
      )}
    </div>
  );
}
