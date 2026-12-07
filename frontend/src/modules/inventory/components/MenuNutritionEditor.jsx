import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState } from 'react';
import { NUTRIENTS } from '../utils/menuNutrition';

export default function MenuNutritionEditor({ value, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const rows = value.nutrients;
  const extraSelected = rows.filter(row => NUTRIENTS.slice(4).some(([key]) => key === row.key)).length;
  const setRows = nutrients => onChange({ ...value, nutrients });
  const update = (index, field, next) => setRows(rows.map((row, i) => i === index ? { ...row, [field]: next } : row));
  return <section className="item-dialog-section space-y-4 rounded-2xl border p-4" aria-label="Nutrition information">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><h3 className="text-xs font-bold uppercase tracking-wider">Nutrition information</h3><span className="text-[11px]">Optional · owner-provided values</span></div>
    <p className="text-xs leading-relaxed">Select the nutrients you want to display, then enter their amounts and units. Unselected nutrients will not appear in the customer app.</p>
    <label className="block text-xs font-semibold">Values are measured<select aria-label="Nutrition basis" className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" value={value.basis} onChange={event => onChange({ ...value, basis: event.target.value })}><option value="PER_SERVING">Per serving (uses the item serving size)</option><option value="PER_100_G">Per 100 g</option><option value="PER_100_ML">Per 100 ml</option></select></label>
    <datalist id="menu-nutrition-units">{['kcal', 'kJ', 'g', 'mg', 'µg', 'IU', '% DV'].map(unit => <option key={unit} value={unit} />)}</datalist>
    <div id="menu-nutrition-options" className="space-y-2">
      {NUTRIENTS.slice(0, expanded ? NUTRIENTS.length : 4).map(([key, label, unit]) => {
        const selected = rows.some(row => row.key === key);
        const named = ['vitamins', 'minerals'].includes(key);
        return <div key={key} className="nutrition-entry rounded-xl border p-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold"><input type="checkbox" aria-label={`Include ${label}`} checked={selected} onChange={event => setRows(event.target.checked ? [...rows, { key, amount: '', unit, ...(named ? { name: '' } : {}) }] : rows.filter(row => row.key !== key))} className="h-4 w-4 shrink-0" />{label}</label>
          {selected && <div className="mt-2 space-y-2">{rows.map((row, index) => row.key !== key ? null : <div key={index} className={`grid items-end gap-2 ${named ? 'sm:grid-cols-[1.5fr_1fr_1fr_auto]' : 'grid-cols-2'}`}>
            {named && <label className="min-w-0 text-[11px]">Name<input aria-label={`${label} name ${index + 1}`} value={row.name || ''} maxLength={60} onChange={event => update(index, 'name', event.target.value)} placeholder={key === 'vitamins' ? 'e.g. Vitamin C' : 'e.g. Calcium'} className="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" /></label>}
            <label className="min-w-0 text-[11px]">Amount<input aria-label={`${label} amount ${index + 1}`} type="number" min="0" max="10000000" step="0.0001" required value={row.amount} onChange={event => update(index, 'amount', event.target.value)} placeholder="0" className="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" /></label>
            <label className="min-w-0 text-[11px]">Unit<input aria-label={`${label} unit ${index + 1}`} list="menu-nutrition-units" required maxLength={16} value={row.unit} onChange={event => update(index, 'unit', event.target.value)} placeholder={unit} className="mt-1 w-full rounded-lg border px-2 py-1.5 text-xs" /></label>
            {named && <button type="button" aria-label={`Remove ${row.name || label} entry`} onClick={() => setRows(rows.filter((_, i) => i !== index))} className="rounded-lg border px-2 py-2 text-xs">Remove</button>}
          </div>)}{named && rows.length < 40 && <button type="button" onClick={() => setRows([...rows, { key, amount: '', unit, name: '' }])} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">+ Add {key === 'vitamins' ? 'vitamin' : 'mineral'}</button>}</div>}
        </div>;
      })}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" aria-expanded={expanded} aria-controls="menu-nutrition-options" onClick={() => setExpanded(current => !current)} className="rounded-lg border px-3 py-2 text-xs font-semibold">{expanded ? 'Show less' : `Show more ${countSuffix(NUTRIENTS.length - 4)}`}</button>
      {!expanded && extraSelected > 0 && <span className="text-[11px]">{extraSelected} additional {extraSelected === 1 ? 'entry' : 'entries'} selected</span>}
    </div>
  </section>;
}
