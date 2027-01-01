import React, { useState } from 'react';
import { useUnsavedWarning } from '@/shared/hooks/useUnsavedWarning';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Plus, Search, Trash2 } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { stockApi } from '../api/stockApi';
import { toBase, UNIT_LABELS, UNIT_OPTIONS } from '../utils/stockUnits';
import { accent, bare, card, Empty, field, fieldGroup, fill, list, Notice, primary, row as rowCard, rupees, secondary, TopRow } from './stockUi';

const toLines = (item, materials) => item.lines.map((line) => ({ materialId: line.materialId, quantity: String(line.quantity), unit: materials.find((material) => material.id === line.materialId)?.unit || 'G' }));

const BASE_UNIT = { G: 'G', KG: 'G', ML: 'ML', L: 'ML', PCS: 'PCS' };

/** Adds a raw material without leaving the recipe. */
function NewIngredient({ branchId, name, onAdded, onCancel }) {
  const [draft, setDraft] = useState(name);
  const [unit, setUnit] = useState('G');
  const save = useMutation({
    mutationFn: () => stockApi.createMaterial({ branchId, name: draft.trim(), unit }),
    // Stock is kept in g, ml or pieces; the recipe line starts in the unit that was picked.
    onSuccess: (created) => onAdded({ id: created.id, name: draft.trim(), unit: BASE_UNIT[unit], entryUnit: unit }),
  });
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-300 p-2.5">
      <input autoFocus aria-label="New ingredient name" className={`${field} sm:!w-48`} maxLength={120} value={draft} onChange={(event) => { save.reset(); setDraft(event.target.value); }} placeholder="Ingredient name" />
      <select aria-label="Measured in" className={`${field} sm:!w-36`} value={unit} onChange={(event) => setUnit(event.target.value)}><option value="G">Grams</option><option value="KG">Kilograms</option><option value="ML">Millilitres</option><option value="L">Litres</option><option value="PCS">Pieces</option></select>
      <button type="button" className={primary} style={accent} disabled={!draft.trim() || save.isPending} onClick={() => save.mutate()}>Create and add</button>
      <button type="button" className={secondary} onClick={onCancel}>Cancel</button>
      <Notice mutation={save} />
    </div>
  );
}

function RecipeEditor({ item, items, materials, branchId, onSaved, onNext, onBack }) {
  const [lines, setLines] = useState(() => toLines(item, materials));
  const [find, setFind] = useState('');
  const [creating, setCreating] = useState(false);
  // Ingredients created here are usable before the stock list reloads.
  const [created, setCreated] = useState([]);
  const all = [...materials, ...created.filter((extra) => !materials.some((material) => material.id === extra.id))];
  const materialOf = (id) => all.find((material) => material.id === id);
  const save = useMutation({
    mutationFn: (goNext) => stockApi.saveRecipe(item.itemId, lines.map((line) => ({ ...line, quantity: Number(line.quantity) }))).then(() => goNext),
    onSuccess: (goNext) => { onSaved(); if (goNext) onNext(); },
  });
  const change = (next) => { save.reset(); setLines(next); };
  const [initial] = useState(() => JSON.stringify(lines));
  useUnsavedWarning(!save.isSuccess && JSON.stringify(lines) !== initial);
  const add = (material) => { change([...lines, { materialId: material.id, quantity: '', unit: material.entryUnit || material.unit }]); setFind(''); };
  const unused = all.filter((material) => !lines.some((line) => line.materialId === material.id));
  const matches = unused.filter((material) => material.name.toLowerCase().includes(find.trim().toLowerCase()));
  const cost = lines.reduce((sum, line) => sum + toBase(line.quantity || 0, line.unit) * (materialOf(line.materialId)?.avgCost || 0), 0);
  const ready = lines.every((line) => Number(line.quantity) > 0);
  const others = items.filter((other) => other.itemId !== item.itemId && other.lines.length);

  return (
    <form className={`${card} space-y-4 lg:min-h-0 lg:overflow-y-auto`} onSubmit={(event) => { event.preventDefault(); save.mutate(false); }}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <button type="button" className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 lg:hidden" onClick={onBack}><ArrowLeft className="h-4 w-4" />All items</button>
          <h2 className="text-lg font-bold">{item.name}</h2>
          <p className="text-sm text-slate-500">What goes into one serving. Stock reduces by this when it is ordered.</p>
        </div>
        {others.length > 0 && (
          <select aria-label="Copy recipe from another item" className={`${field} sm:!w-56`} value="" onChange={(event) => { const source = others.find((other) => other.itemId === event.target.value); if (source) change(toLines(source, all)); }}>
            <option value="">Copy from another item…</option>
            {others.map((other) => <option key={other.itemId} value={other.itemId}>{other.name}</option>)}
          </select>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">1. Tap the ingredients</h3>
        {all.length > 8 && <input aria-label="Find ingredient" className={`${field} sm:!w-64`} placeholder="Find an ingredient" value={find} onChange={(event) => setFind(event.target.value)} />}
        <div className="flex flex-wrap gap-2">
          {matches.map((material) => <button key={material.id} type="button" className={secondary} onClick={() => add(material)}><Plus className="h-3.5 w-3.5" />{material.name}</button>)}
          {!creating && <button type="button" className={`${secondary} !border-dashed`} onClick={() => setCreating(true)}><Plus className="h-3.5 w-3.5" />New ingredient</button>}
        </div>
        {creating && <NewIngredient branchId={branchId} name={find} onCancel={() => setCreating(false)} onAdded={(material) => { setCreated((current) => [...current, material]); add(material); setCreating(false); onSaved(); }} />}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">2. Type how much</h3>
        {!lines.length && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No ingredients yet. Selling this item will not reduce any stock.</p>}
        {lines.map((line, index) => {
          const material = materialOf(line.materialId);
          return (
            <div key={line.materialId} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{material?.name || 'Removed material'}</span>
              <div className={`${fieldGroup} !w-40 shrink-0`}>
                <input aria-label={`Quantity of ${material?.name}`} className={`${bare} w-full flex-1`} type="number" inputMode="decimal" min="0.001" step="any" required placeholder="Qty" value={line.quantity} onChange={(event) => change(lines.map((entry, position) => (position === index ? { ...entry, quantity: event.target.value } : entry)))} />
                <select aria-label={`Unit of ${material?.name}`} className={`${bare} w-16 shrink-0 cursor-pointer !border-l !border-slate-200 !px-1.5 font-semibold`} value={line.unit} onChange={(event) => change(lines.map((entry, position) => (position === index ? { ...entry, unit: event.target.value } : entry)))}>
                  {(UNIT_OPTIONS[material?.unit] || [line.unit]).map((unit) => <option key={unit} value={unit}>{UNIT_LABELS[unit]}</option>)}
                </select>
              </div>
              <button type="button" className={secondary} aria-label={`Remove ${material?.name}`} onClick={() => change(lines.filter((_, position) => position !== index))}><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button className={primary} style={accent} disabled={!ready || save.isPending}><Check className="h-4 w-4" />Save recipe</button>
        <button type="button" className={secondary} disabled={!ready || !lines.length || save.isPending} onClick={() => save.mutate(true)}>Save and next item</button>
        {cost > 0 && <span className="text-sm text-slate-500">Ingredient cost about <strong className="text-slate-900">{rupees(cost)}</strong> per serving</span>}
        <Notice mutation={save} success="Recipe saved." />
      </div>
    </form>
  );
}

export default function RecipesTab({ materials, businessId, branchId, nav }) {
  const client = useQueryClient();
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState('');
  const [missingOnly, setMissingOnly] = useState(false);
  const query = useQuery({ queryKey: ['cafe-stock', 'recipes', businessId], queryFn: stockApi.recipes });
  if (query.isError) return <><TopRow nav={nav} /><Empty>{safeErrorMessage(query.error, 'Could not load recipes.')}</Empty></>;
  if (!query.data) return <><TopRow nav={nav} /><Empty>Loading menu…</Empty></>;
  if (!query.data.length) return <><TopRow nav={nav} /><Empty to="/inventory/items/new" action="Add menu item">Add menu items first, then give each one its recipe here.</Empty></>;

  const items = query.data;
  const done = items.filter((item) => item.lines.length).length;
  const shown = items.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()) && (!missingOnly || !item.lines.length));
  const selected = items.find((item) => item.itemId === openId);
  const next = () => {
    const after = [...items.slice(items.findIndex((item) => item.itemId === openId) + 1), ...items];
    setOpenId(after.find((item) => !item.lines.length && item.itemId !== openId)?.itemId ?? null);
  };

  return (
    <div className={`space-y-2 ${fill}`}>
      <TopRow nav={nav}>
        <Link to="/inventory/items/new" className={primary} style={accent}><Plus className="h-3.5 w-3.5" />Add menu item</Link>
        <p className="text-xs text-slate-500"><strong className="text-base text-slate-900">{done} of {items.length}</strong> have a recipe</p>
      </TopRow>
      <div className="grid items-start gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <div className={`space-y-2 lg:h-full lg:min-h-0 ${selected ? 'hidden lg:flex' : 'flex'} flex-col`}>
        <div className="relative shrink-0">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input aria-label="Search menu items" className={`${field} !pl-8`} placeholder="Search menu items" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <label className="flex shrink-0 items-center gap-2 px-1 text-xs text-slate-600"><input type="checkbox" checked={missingOnly} onChange={(event) => setMissingOnly(event.target.checked)} />Only items without a recipe</label>
        <ul className={list}>
          {shown.map((item) => (
            <li key={item.itemId} className={`${rowCard} ${openId === item.itemId ? '!border-slate-900' : ''}`}>
              <button type="button" aria-pressed={openId === item.itemId} onClick={() => setOpenId(item.itemId)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left">
                <span className="min-w-0"><span className="block truncate text-sm font-bold">{item.name}</span><span className="block truncate text-xs text-slate-500">{item.category || 'No category'}</span></span>
                <span className={`shrink-0 text-xs font-semibold ${item.lines.length ? 'text-emerald-700' : 'text-amber-800'}`}>{item.lines.length ? `${item.lines.length} ingredient${item.lines.length > 1 ? 's' : ''}` : 'Add recipe'}</span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="py-3 text-sm text-slate-500">Nothing to show.</li>}
        </ul>
      </div>
      {selected
        ? <RecipeEditor key={selected.itemId} item={selected} items={items} materials={materials} branchId={branchId} onSaved={() => client.invalidateQueries({ queryKey: ['cafe-stock'] })} onNext={next} onBack={() => setOpenId(null)} />
        : <div className={`${card} hidden py-12 text-center text-sm text-slate-500 lg:block`}>Pick an item on the left to write its recipe.</div>}
      </div>
    </div>
  );
}
