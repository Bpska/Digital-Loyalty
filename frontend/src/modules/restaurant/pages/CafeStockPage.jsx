import React, { useState } from 'react';
import { useUnsavedWarning } from '@/shared/hooks/useUnsavedWarning';
import { useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronDown, ClipboardCheck, History, Package, Plus, Trash2, Truck, UtensilsCrossed } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { createSecureId } from '@/shared/utils/secureId';
import { stockApi } from '../api/stockApi';
import { formatQty, toBase, UNIT_LABELS, UNIT_OPTIONS } from '../utils/stockUnits';
import { accent, bare, card, Empty, field, fieldGroup, fill, heading, list, Notice, primary, row as rowCard, rupees, secondary, small, TopRow, VendorSelect } from '../components/stockUi';
import PosSwitch from '@/modules/pos/components/PosSwitch';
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

const countCols = 'sm:grid-cols-[minmax(0,1.3fr)_11rem_minmax(0,2fr)_6rem]';
const stockCols = 'lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_20rem]';
const historyCols = 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem]';

const UnitSelect = ({ base, value, onChange, label }) => (
  <select aria-label={label} className={`${bare} w-16 shrink-0 cursor-pointer !border-l !border-slate-200 !px-1.5 font-semibold`} value={value} onChange={(event) => onChange(event.target.value)}>
    {(UNIT_OPTIONS[base] || [base]).map((unit) => <option key={unit} value={unit}>{UNIT_LABELS[unit]}</option>)}
  </select>
);

function CountSheet({ materials, branchId, onSaved, nav }) {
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

  if (!materials.length) return <><TopRow nav={nav} /><Empty to="/cafe/stock/items" action="Add raw materials">Add your raw materials under “Stock in hand” first. Then count them here every evening.</Empty></>;
  return (
    <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className={`space-y-2 ${fill}`}>
      <TopRow nav={nav}>
        <button type="submit" className={primary} style={accent} disabled={!filled.length || save.isPending}>{save.isPending ? 'Saving…' : `Save count (${filled.length})`}</button>
        <p className="text-xs text-slate-500">Empty rows are not changed.</p>
        <Notice mutation={save} success="Count saved. Stock now matches what you found." />
      </TopRow>
      <div aria-hidden="true" className={`${heading} sm:grid ${countCols}`}><span>Material</span><span>Found</span><span>Reason (optional)</span><span className="text-right">Difference</span></div>
      <ul className={list}>
        {rows.map((row) => (
          <li key={row.id} className={`${rowCard} grid gap-2 px-4 py-2 sm:items-center sm:gap-3 ${countCols}`}>
            <div className="min-w-0"><p className="truncate text-sm font-bold">{row.name}</p><p className="text-xs text-slate-500">System: {formatQty(row.onHand, row.unit)}</p></div>
            <div className={fieldGroup}>
              <input aria-label={`Counted ${row.name}`} className={`${bare} w-full flex-1`} type="number" inputMode="decimal" min="0" step="any" placeholder="0" value={row.entry.counted ?? ''} onChange={(event) => set(row.id, { counted: event.target.value })} />
              <UnitSelect base={row.unit} value={row.entryUnit} label={`Unit for ${row.name}`} onChange={(unit) => set(row.id, { unit })} />
            </div>
            <input aria-label={`Reason for ${row.name}`} className={field} maxLength={500} placeholder="Reason (optional)" value={row.entry.reason ?? ''} onChange={(event) => set(row.id, { reason: event.target.value })} />
            <p className={`text-sm font-bold sm:text-right ${row.difference < 0 ? 'text-rose-700' : row.difference > 0 ? 'text-emerald-700' : 'text-slate-500'}`}>
              {row.difference === null ? '—' : row.difference === 0 ? 'Matches' : `${row.difference > 0 ? '+' : ''}${formatQty(row.difference, row.unit)}`}
            </p>
          </li>
        ))}
      </ul>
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
    <li className={`${rowCard} space-y-2 px-4 py-2 ${material.status === 'OK' ? '' : '!border-amber-300'}`}>
      <div className={`grid items-center gap-2 lg:gap-3 ${stockCols}`}>
        <p className="flex min-w-0 items-center gap-2 text-sm font-bold"><span className="truncate">{material.name}</span><span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${statusTone[material.status]}`}>{statusText[material.status]}</span></p>
        <p className="text-sm"><span className="text-slate-500 lg:hidden">In hand: </span><strong>{formatQty(material.onHand, material.unit)}</strong></p>
        <p className="text-sm text-slate-600"><span className="text-slate-500 lg:hidden">Alert below: </span>{material.minQty ? formatQty(material.minQty, material.unit) : 'Not set'}</p>
        <p className="text-sm text-slate-600"><span className="text-slate-500 lg:hidden">Worth: </span>{rupees(material.value)}</p>
        <div className="flex flex-wrap gap-1.5 lg:justify-end">
          <button type="button" className={small} onClick={() => open('PURCHASE')}><Plus className="h-3.5 w-3.5" />Add stock</button>
          <button type="button" className={small} onClick={() => open('WASTAGE')}>Wastage</button>
          <button type="button" className={small} onClick={() => open('MIN')}>Set alert</button>
          <button type="button" className={small} aria-label={`Remove ${material.name}`} disabled={remove.isPending} onClick={() => { if (window.confirm(`Remove ${material.name} from stock?`)) remove.mutate(); }}><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      {mode && (
        <form className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
          <span className="text-sm font-semibold">{mode === 'PURCHASE' ? 'Bought' : mode === 'WASTAGE' ? 'Wasted' : 'Alert below'}</span>
          <div className={`${fieldGroup} sm:!w-56`}>
            <input autoFocus aria-label="Quantity" className={`${bare} w-full flex-1`} type="number" inputMode="decimal" min={mode === 'MIN' ? 0 : 0.001} step="any" required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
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

function StockInHand({ overview, branchId, root, onSaved, nav }) {
  const vendors = useQuery({ queryKey: ['cafe-stock', 'vendors'], queryFn: stockApi.vendors }).data || [];
  const [lowOnly, setLowOnly] = useState(false);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const shown = overview.materials.filter((material) => (!lowOnly || material.status !== 'OK') && material.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className={`space-y-2 ${fill}`}>
      <TopRow nav={nav}>
        <input aria-label="Search materials" className={`${field} sm:!w-44`} placeholder="Search materials" value={search} onChange={(event) => setSearch(event.target.value)} />
        <button type="button" aria-pressed={lowOnly} className={lowOnly ? primary : secondary} style={lowOnly ? accent : undefined} onClick={() => setLowOnly(!lowOnly)}><AlertTriangle className="h-3.5 w-3.5" />Low ({overview.lowCount})</button>
        <button type="button" className={primary} style={accent} onClick={() => setAdding(!adding)}><Plus className="h-3.5 w-3.5" />New material</button>
        <p className="whitespace-nowrap text-xs text-slate-500">Value <strong className="text-base text-emerald-700">{rupees(overview.totalValue)}</strong></p>
      </TopRow>
      {(adding || !overview.materials.length) && <AddMaterial branchId={branchId} root={root} vendors={vendors} onSaved={onSaved} onClose={() => setAdding(false)} />}
      {shown.length > 0 && (
        <>
          <div aria-hidden="true" className={`${heading} lg:grid ${stockCols}`}><span>Material</span><span>In hand</span><span>Alert below</span><span>Worth</span><span className="text-right">Actions</span></div>
          <ul className={list}>{shown.map((material) => <MaterialRow key={material.id} material={material} branchId={branchId} vendors={vendors} root={root} onSaved={onSaved} />)}</ul>
        </>
      )}
      {!shown.length && overview.materials.length > 0 && <Empty>Nothing matches.</Empty>}
    </div>
  );
}

function CountHistory({ businessId, branchId, nav }) {
  const query = useQuery({ queryKey: ['cafe-stock', 'counts', businessId, branchId], queryFn: () => stockApi.counts(branchId) });
  const state = query.isError ? safeErrorMessage(query.error, 'Could not load count history.') : !query.data ? 'Loading history…' : !query.data.length ? 'No counts saved yet.' : null;
  if (state) return <><TopRow nav={nav} /><Empty>{state}</Empty></>;
  return (
    <div className={`space-y-2 ${fill}`}>
      <TopRow nav={nav}><p className="text-xs text-slate-500"><strong className="text-base text-slate-900">{query.data.length}</strong> saved count{query.data.length === 1 ? '' : 's'}</p></TopRow>
      <div aria-hidden="true" className={`${heading} sm:grid ${historyCols}`}><span>Counted on</span><span>Counted by</span><span className="text-right">Result</span></div>
      <ul className={list}>
        {query.data.map((count) => {
          const different = count.lines.filter((line) => line.variance !== 0);
          return (
            <li key={count.id} className={`${rowCard} ${different.length ? '!border-amber-300' : ''}`}>
              <details className="group">
                <summary className={`grid cursor-pointer list-none items-center gap-1 px-4 py-2.5 text-sm sm:gap-3 ${historyCols}`}>
                  <span className="font-bold">{new Date(count.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                  <span className="truncate text-slate-600">{count.countedBy}</span>
                  <span className={`inline-flex items-center gap-2 font-bold sm:justify-end ${different.length ? 'text-amber-800' : 'text-emerald-700'}`}>{different.length ? `${different.length} difference${different.length > 1 ? 's' : ''}` : 'All matched'}<ChevronDown aria-hidden="true" className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" /></span>
                </summary>
                <div className="overflow-x-auto border-t border-slate-100 px-4 pb-2">
                  <table className="w-full min-w-[30rem] text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="py-2">Material</th><th>System</th><th>Found</th><th>Difference</th><th>Reason</th></tr></thead>
                    <tbody>{count.lines.map((line) => <tr key={line.materialId} className="border-t border-slate-100"><td className="py-1.5 font-semibold">{line.name}</td><td>{formatQty(line.system, line.unit)}</td><td>{formatQty(line.counted, line.unit)}</td><td className={line.variance < 0 ? 'font-semibold text-rose-700' : line.variance > 0 ? 'font-semibold text-emerald-700' : ''}>{line.variance > 0 ? '+' : ''}{formatQty(line.variance, line.unit)}</td><td className="text-slate-500">{line.reason}</td></tr>)}</tbody>
                  </table>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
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

  const links = TABS.map(({ id, ...link }) => ({ ...link, to: `${root}/${id}`, badge: id === 'items' ? overview?.lowCount : 0 }));
  const nav = <PosSwitch links={links} current={`${root}/${active}`} />;

  return (
    <div className={`owner-page-container space-y-2 text-slate-900 max-lg:pb-6 lg:pt-1 ${fill}`}>
      {!overview && active !== 'vendors' && <TopRow nav={nav} />}
      {query.isError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{safeErrorMessage(query.error, 'Could not load stock.')} <button type="button" className="font-semibold underline" onClick={() => query.refetch()}>Try again</button></div>}
      {!overview && !query.isError && <Empty>Loading stock…</Empty>}
      {overview && active === 'count' && <CountSheet materials={overview.materials} branchId={overview.branchId} onSaved={refresh} nav={nav} />}
      {overview && active === 'items' && <StockInHand overview={overview} branchId={overview.branchId} root={root} onSaved={refresh} nav={nav} />}
      {overview && active === 'recipes' && <RecipesTab materials={overview.materials} businessId={businessId} branchId={overview.branchId} nav={nav} />}
      {active === 'vendors' && <VendorsTab businessId={businessId} nav={nav} />}
      {overview && active === 'history' && <CountHistory businessId={businessId} branchId={overview.branchId} nav={nav} />}
    </div>
  );
}
