import React, { useState } from 'react';
import { useUnsavedWarning } from '@/shared/hooks/useUnsavedWarning';
import { NavLink, useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ClipboardCheck, History, Package, Plus, Trash2, Truck, UtensilsCrossed } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { createSecureId } from '@/shared/utils/secureId';
import { stockApi } from '../api/stockApi';
import { formatQty, toBase, UNIT_LABELS, UNIT_OPTIONS } from '../utils/stockUnits';
import { accent, card, Empty, field, Notice, panel, primary, rupees, secondary, small, VendorSelect } from '../components/stockUi';
import VendorsTab from '../components/VendorsTab';
import RecipesTab from '../components/RecipesTab';

const statusTone = { OK: 'bg-emerald-50 text-emerald-700', LOW: 'bg-amber-50 text-amber-800', OUT: 'bg-rose-50 text-rose-700' };
const statusText = { OK: 'In stock', LOW: 'Low', OUT: 'Out of stock' };

// Ordered from most used to least used.
const TABS = [
  { id: 'count', label: 'Stock count', icon: ClipboardCheck },
  { id: 'items', label: 'Stock in hand', icon: Package },
  { id: 'recipes', label: 'Recipes', icon: UtensilsCrossed },
  { id: 'vendors', label: 'Vendors', icon: Truck },
  { id: 'history', label: 'Count history', icon: History },
];

const ABOUT = {
  count: 'Type what you find. Anything left empty is not changed.',
  items: 'What you have now. Orders sent to the kitchen reduce it.',
  recipes: 'What goes into each item, so stock reduces by itself.',
  vendors: 'Who you buy from, what you paid and what you owe.',
  history: 'Past counts and their differences.',
};

const UnitSelect = ({ base, value, onChange, label }) => (
  <select aria-label={label} className={`${field} !w-20 shrink-0`} value={value} onChange={(event) => onChange(event.target.value)}>
    {(UNIT_OPTIONS[base] || [base]).map((unit) => <option key={unit} value={unit}>{UNIT_LABELS[unit]}</option>)}
  </select>
);

function CountSheet({ materials, branchId, onSaved }) {
  const [values, setValues] = useState({});
  const [requestId, setRequestId] = useState(createSecureId);
  const rows = materials.map((material) => {
    const entry = values[material.id] || {};
    const unit = entry.unit || material.unit;
    const filled = entry.counted !== undefined && entry.counted !== '';
    return { ...material, entry, entryUnit: unit, filled, difference: filled ? toBase(entry.counted, unit) - material.onHand : null };
  });
  const filled = rows.filter((row) => row.filled);
  const save = useMutation({
    mutationFn: () => stockApi.submitCount({ requestId, branchId, lines: filled.map((row) => ({ materialId: row.id, counted: Number(row.entry.counted), unit: row.entryUnit, reason: row.entry.reason || undefined })) }),
    onSuccess: () => { setValues({}); setRequestId(createSecureId()); onSaved(); },
  });
  const set = (id, patch) => { save.reset(); setValues((current) => ({ ...current, [id]: { ...current[id], ...patch } })); };
  useUnsavedWarning(filled.length > 0);

  if (!materials.length) return <Empty to="/cafe/stock/items" action="Add raw materials">Add your raw materials under “Stock in hand” first. Then count them here every evening.</Empty>;
  return (
    <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="space-y-3">
      <ul className={`${panel} divide-y divide-slate-100`}>
        {rows.map((row) => (
          <li key={row.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[1.5fr_1fr_1.3fr_1fr] sm:items-center">
            <div className="min-w-0"><p className="truncate font-semibold">{row.name}</p><p className="text-xs text-slate-500">System: {formatQty(row.onHand, row.unit)}</p></div>
            <div className="flex gap-1.5">
              <input aria-label={`Counted ${row.name}`} className={field} type="number" inputMode="decimal" min="0" step="any" placeholder="Found" value={row.entry.counted ?? ''} onChange={(event) => set(row.id, { counted: event.target.value })} />
              <UnitSelect base={row.unit} value={row.entryUnit} label={`Unit for ${row.name}`} onChange={(unit) => set(row.id, { unit })} />
            </div>
            <input aria-label={`Reason for ${row.name}`} className={field} maxLength={500} placeholder="Reason (optional)" value={row.entry.reason ?? ''} onChange={(event) => set(row.id, { reason: event.target.value })} />
            <p className={`text-sm font-semibold sm:text-right ${row.difference < 0 ? 'text-rose-700' : row.difference > 0 ? 'text-emerald-700' : 'text-slate-500'}`}>
              {row.difference === null ? '—' : row.difference === 0 ? 'Matches' : `${row.difference > 0 ? '+' : ''}${formatQty(row.difference, row.unit)}`}
            </p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primary} style={accent} disabled={!filled.length || save.isPending}>{save.isPending ? 'Saving…' : `Save count (${filled.length})`}</button>
        <Notice mutation={save} success="Count saved. Stock now matches what you found." />
      </div>
    </form>
  );
}

function AddMaterial({ branchId, vendors, root, onSaved, onClose }) {
  const blank = { name: '', unit: 'G', openingQty: '', minQty: '', totalCost: '', supplierId: '' };
  const [form, setForm] = useState(blank);
  const save = useMutation({
    mutationFn: () => stockApi.createMaterial({ branchId, name: form.name.trim(), unit: form.unit, ...Object.fromEntries(['openingQty', 'minQty', 'totalCost'].filter((key) => form[key] !== '').map((key) => [key, Number(form[key])])), ...(form.supplierId ? { supplierId: form.supplierId } : {}) }),
    onSuccess: () => { setForm(blank); onSaved(); },
  });
  const set = (key) => (event) => { save.reset(); setForm({ ...form, [key]: event.target.value }); };
  useUnsavedWarning(JSON.stringify(form) !== JSON.stringify(blank));
  const label = 'text-xs font-semibold text-slate-600';
  return (
    <form className={`${card} space-y-3`} onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
      <h2 className="font-bold">Add raw material</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <label className={label}>Name<input className={`${field} mt-1`} required maxLength={120} value={form.name} onChange={set('name')} placeholder="Milk, coffee beans…" /></label>
        <label className={label}>Measured in<select className={`${field} mt-1`} value={form.unit} onChange={set('unit')}><option value="G">Grams</option><option value="KG">Kilograms</option><option value="ML">Millilitres</option><option value="L">Litres</option><option value="PCS">Pieces</option></select></label>
        <label className={label}>Stock now<input className={`${field} mt-1`} required={Boolean(form.supplierId)} type="number" min="0" step="any" value={form.openingQty} onChange={set('openingQty')} /></label>
        <label className={label}>Alert when below<input className={`${field} mt-1`} type="number" min="0" step="any" value={form.minQty} onChange={set('minQty')} /></label>
        <label className={label}>Amount (₹)<input className={`${field} mt-1`} required={Boolean(form.supplierId)} type="number" min="0" step="any" value={form.totalCost} onChange={set('totalCost')} /></label>
        <div className={label}>Bought from<VendorSelect className="mt-1" root={root} vendors={vendors} value={form.supplierId} onChange={(supplierId) => setForm({ ...form, supplierId })} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-3"><button className={primary} style={accent} disabled={!form.name.trim() || save.isPending}><Plus className="h-4 w-4" />Add material</button><button type="button" className={secondary} onClick={onClose}>Close</button><Notice mutation={save} success="Material added." /></div>
    </form>
  );
}

function MaterialRow({ material, branchId, vendors, root, onSaved }) {
  const [supplierId, setSupplierId] = useState('');
  const [mode, setMode] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState(material.unit);
  const [cost, setCost] = useState('');
  const [requestId, setRequestId] = useState(createSecureId);
  const close = () => { setMode(null); setQuantity(''); setCost(''); setSupplierId(''); setRequestId(createSecureId()); };
  const save = useMutation({
    mutationFn: () => mode === 'MIN'
      ? stockApi.updateMaterial(material.id, { branchId, minQty: toBase(quantity, unit) })
      : stockApi.addEntry(material.id, { branchId, requestId, type: mode, quantity: Number(quantity), unit, ...(mode === 'PURCHASE' && cost !== '' ? { totalCost: Number(cost) } : {}), ...(mode === 'PURCHASE' && supplierId ? { supplierId } : {}) }),
    onSuccess: () => { close(); onSaved(); },
  });
  const remove = useMutation({ mutationFn: () => stockApi.updateMaterial(material.id, { branchId, isActive: false }), onSuccess: onSaved });
  const open = (next) => { save.reset(); close(); setMode(next); };
  return (
    <li className="space-y-2 px-4 py-3">
      <div className="grid items-center gap-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]">
        <p className="flex min-w-0 items-center gap-2 font-semibold"><span className="truncate">{material.name}</span><span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${statusTone[material.status]}`}>{statusText[material.status]}</span></p>
        <p className="text-sm"><span className="text-slate-500 lg:hidden">In hand: </span><strong>{formatQty(material.onHand, material.unit)}</strong></p>
        <p className="text-sm text-slate-600"><span className="text-slate-500 lg:hidden">Alert below: </span>{material.minQty ? formatQty(material.minQty, material.unit) : 'Not set'}</p>
        <p className="text-sm text-slate-600"><span className="text-slate-500 lg:hidden">Worth: </span>{rupees(material.value)}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={small} onClick={() => open('PURCHASE')}><Plus className="h-3.5 w-3.5" />Add stock</button>
          <button type="button" className={small} onClick={() => open('WASTAGE')}>Wastage</button>
          <button type="button" className={small} onClick={() => open('MIN')}>Set alert</button>
          <button type="button" className={small} aria-label={`Remove ${material.name}`} disabled={remove.isPending} onClick={() => { if (window.confirm(`Remove ${material.name} from stock?`)) remove.mutate(); }}><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      {mode && (
        <form className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
          <span className="text-sm font-semibold">{mode === 'PURCHASE' ? 'Bought' : mode === 'WASTAGE' ? 'Wasted' : 'Alert below'}</span>
          <div className="flex w-full gap-1.5 sm:w-56">
            <input autoFocus aria-label="Quantity" className={field} type="number" inputMode="decimal" min={mode === 'MIN' ? 0 : 0.001} step="any" required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            <UnitSelect base={material.unit} value={unit} label="Unit" onChange={setUnit} />
          </div>
          {mode === 'PURCHASE' && <input aria-label="Purchase amount" className={`${field} sm:!w-36`} type="number" min={supplierId ? 0.01 : 0} step="any" required={Boolean(supplierId)} placeholder="Amount ₹" value={cost} onChange={(event) => setCost(event.target.value)} />}
          {mode === 'PURCHASE' && <VendorSelect className="w-full sm:w-52" root={root} vendors={vendors} value={supplierId} onChange={setSupplierId} />}
          <button className={primary} style={accent} disabled={quantity === '' || save.isPending}>Save</button>
          <button type="button" className={secondary} onClick={close}>Cancel</button>
        </form>
      )}
      <Notice mutation={save} />
      <Notice mutation={remove} />
    </li>
  );
}

function StockInHand({ overview, branchId, root, onSaved }) {
  const vendors = useQuery({ queryKey: ['cafe-stock', 'vendors'], queryFn: stockApi.vendors }).data || [];
  const [lowOnly, setLowOnly] = useState(false);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const shown = overview.materials.filter((material) => (!lowOnly || material.status !== 'OK') && material.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label="Search materials" className={`${field} sm:!w-64`} placeholder="Search materials" value={search} onChange={(event) => setSearch(event.target.value)} />
        <button type="button" aria-pressed={lowOnly} className={lowOnly ? primary : secondary} style={lowOnly ? accent : undefined} onClick={() => setLowOnly(!lowOnly)}><AlertTriangle className="h-4 w-4" />Low or out ({overview.lowCount})</button>
        <p className="text-sm text-slate-500">Stock value <strong className="text-slate-900">{rupees(overview.totalValue)}</strong></p>
        <button type="button" className={`${primary} sm:ml-auto`} style={accent} onClick={() => setAdding(!adding)}><Plus className="h-4 w-4" />New material</button>
      </div>
      {(adding || !overview.materials.length) && <AddMaterial branchId={branchId} root={root} vendors={vendors} onSaved={onSaved} onClose={() => setAdding(false)} />}
      {shown.length > 0 && (
        <div className={panel}>
          <div aria-hidden="true" className="hidden gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500 lg:grid lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]"><span>Material</span><span>In hand</span><span>Alert below</span><span>Worth</span><span className="w-[19.5rem]">Actions</span></div>
          <ul className="divide-y divide-slate-100">{shown.map((material) => <MaterialRow key={material.id} material={material} branchId={branchId} vendors={vendors} root={root} onSaved={onSaved} />)}</ul>
        </div>
      )}
      {!shown.length && overview.materials.length > 0 && <Empty>Nothing matches.</Empty>}
    </div>
  );
}

function CountHistory({ businessId, branchId }) {
  const query = useQuery({ queryKey: ['cafe-stock', 'counts', businessId, branchId], queryFn: () => stockApi.counts(branchId) });
  if (query.isError) return <Empty>{safeErrorMessage(query.error, 'Could not load count history.')}</Empty>;
  if (!query.data) return <Empty>Loading history…</Empty>;
  if (!query.data.length) return <Empty>No counts saved yet.</Empty>;
  return (
    <div className="space-y-2">
      {query.data.map((count) => {
        const different = count.lines.filter((line) => line.variance !== 0);
        return (
          <details key={count.id} className={card}>
            <summary className="cursor-pointer text-sm font-semibold">{new Date(count.createdAt).toLocaleString('en-IN')} · {count.countedBy} · {different.length ? `${different.length} difference${different.length > 1 ? 's' : ''}` : 'all matched'}</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead className="text-xs text-slate-500"><tr><th className="py-1">Material</th><th>System</th><th>Found</th><th>Difference</th><th>Reason</th></tr></thead>
                <tbody>{count.lines.map((line) => <tr key={line.materialId} className="border-t border-slate-100"><td className="py-1.5 font-medium">{line.name}</td><td>{formatQty(line.system, line.unit)}</td><td>{formatQty(line.counted, line.unit)}</td><td className={line.variance < 0 ? 'font-semibold text-rose-700' : line.variance > 0 ? 'font-semibold text-emerald-700' : ''}>{line.variance > 0 ? '+' : ''}{formatQty(line.variance, line.unit)}</td><td className="text-slate-500">{line.reason}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        );
      })}
    </div>
  );
}

export default function CafeStockPage() {
  const { tab } = useParams();
  const { pathname } = useLocation();
  const client = useQueryClient();
  const active = TABS.some((entry) => entry.id === tab) ? tab : 'count';
  const root = pathname.startsWith('/restaurant') ? '/restaurant/stock' : '/cafe/stock';
  const businessId = useAuthStore((state) => state.user?.businessId || state.user?.business?.id);
  const branchId = useMockSessionStore((state) => state.getActiveBranch()?.id);
  // The server falls back to the primary branch when the stored id is a placeholder.
  const scope = /^[0-9a-f-]{36}$/i.test(branchId || '') ? branchId : undefined;
  const query = useQuery({ queryKey: ['cafe-stock', 'overview', businessId, scope], queryFn: () => stockApi.overview(scope), enabled: Boolean(businessId), refetchInterval: 15000 });
  const refresh = () => client.invalidateQueries({ queryKey: ['cafe-stock'] });
  const overview = query.data;

  return (
    <div className="owner-page-container space-y-3 pb-6 text-slate-900">
      <div className="flex flex-col gap-3 pt-2 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Stock management</h1>
          <p className="mt-0.5 text-sm text-slate-500">{ABOUT[active]}</p>
        </div>
        <nav aria-label="Stock sections" className="flex max-w-full shrink-0 gap-1 self-start overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <NavLink key={id} to={`${root}/${id}`} aria-current={active === id ? 'page' : undefined} className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold ${active === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              <Icon className="h-4 w-4" />{label}
              {id === 'items' && overview?.lowCount > 0 && <span className="rounded-full bg-rose-600 px-1.5 text-[11px] leading-4 text-white">{overview.lowCount}</span>}
            </NavLink>
          ))}
        </nav>
      </div>
      {query.isError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{safeErrorMessage(query.error, 'Could not load stock.')} <button type="button" className="font-semibold underline" onClick={() => query.refetch()}>Try again</button></div>}
      {!overview && !query.isError && <Empty>Loading stock…</Empty>}
      {overview && active === 'count' && <CountSheet materials={overview.materials} branchId={overview.branchId} onSaved={refresh} />}
      {overview && active === 'items' && <StockInHand overview={overview} branchId={overview.branchId} root={root} onSaved={refresh} />}
      {overview && active === 'recipes' && <RecipesTab materials={overview.materials} businessId={businessId} branchId={overview.branchId} />}
      {active === 'vendors' && <VendorsTab businessId={businessId} />}
      {overview && active === 'history' && <CountHistory businessId={businessId} branchId={overview.branchId} />}
    </div>
  );
}
