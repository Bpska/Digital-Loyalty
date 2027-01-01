import React from 'react';
import { LayoutGrid, List } from 'lucide-react';

/** Segmented switch between a picture view and a list: equal halves, one sliding white thumb. */
export default function ViewSwitch({ value, onChange, gridLabel = 'Tables', gridValue = 'GRID', iconsOnNarrow = false }) {
  const options = [[gridValue, gridLabel, LayoutGrid], ['LIST', 'List', List]];
  return (
    <div role="group" aria-label="View" className={`relative grid h-11 w-44 shrink-0 grid-cols-2 rounded-xl bg-slate-200/70 p-1 lg:h-9 ${iconsOnNarrow ? 'lg:max-xl:w-24' : ''}`}>
      <span aria-hidden="true" className={`absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-lg shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none ${value === 'LIST' ? 'translate-x-full' : ''}`} style={{ backgroundColor: '#fff' }} />
      {options.map(([option, label, Icon]) => (
        <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={`relative inline-flex !min-h-0 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${value === option ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
          <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className={iconsOnNarrow ? 'lg:max-xl:sr-only' : ''}>{label}</span>
        </button>
      ))}
    </div>
  );
}
