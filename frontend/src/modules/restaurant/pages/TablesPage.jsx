import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';

export default function TablesPage() {
  const businessId = useAuthStore(s => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore(s => s.getActiveBranch()?.id);
  return <ScopedTablesPage key={`${businessId}:${branchId}`} />;
}

function ScopedTablesPage() {
  const branch = useMockSessionStore(s => s.getActiveBranch());
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [qr, setQr] = useState(null);
  const empty = { name: '', code: '', capacity: 4, area: '' };
  const [form, setForm] = useState(empty);
  const load = async () => {
    if (!branch?.id) return;
    const response = await restaurantApi.getTables({ branchId: branch.id });
    setTables(response.data ?? response);
  };
  useEffect(() => {
    let active = true;
    setTables([]); setQr(null); setEditing(null); setForm(empty);
    const refresh = async () => {
      try {
        if (!branch?.id) return;
        const response = await restaurantApi.getTables({ branchId: branch.id });
        if (active) { setTables(response.data ?? response); setError(''); }
      } catch (e) { if (active) { setTables([]); setError(e.message || 'Could not load tables'); } }
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [branch?.id]);
  const run = async (action) => {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); await load(); }
    catch (e) { setError(e.message || 'Changes could not be saved'); }
    finally { setBusy(false); }
  };
  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const data = { ...form, capacity: Number(form.capacity), ...(form.code ? {} : { code: undefined }) };
      if (editing) await restaurantApi.updateTable(editing, data);
      else await restaurantApi.createTable({ ...data, branchId: branch.id });
      setEditing(null); setForm(empty);
    });
  };
  const showQr = table => run(async () => {
    const response = await restaurantApi.getTableQr(table.id);
    const data = response.data ?? response;
    setQr({ ...data, image: await QRCode.toDataURL(data.qrPayload) });
  });
  return <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
    <h1 className="text-2xl font-bold">Café & Restaurant Tables</h1>
    <p>{branch?.name || 'Select an active branch to manage tables.'}</p>
    <nav className="my-4 flex gap-4"><Link to="/restaurant/live-orders">Live orders</Link><Link to="/restaurant/kds">Kitchen display</Link><Link to="/inventory/items">Menu items</Link></nav>
    {error && <p role="alert" className="my-4 rounded bg-red-100 p-3">{error}</p>}
    <form onSubmit={save} className="my-5 flex flex-wrap gap-3 rounded bg-white p-4">
      <input aria-label="Table name" required value={form.name} placeholder="Table name" onChange={e => setForm({ ...form, name: e.target.value })} />
      <input aria-label="Table code" value={form.code} placeholder="Code" onChange={e => setForm({ ...form, code: e.target.value })} />
      <input aria-label="Seats" required type="number" min="1" max="100" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} />
      <input aria-label="Area" value={form.area} placeholder="Floor / area" onChange={e => setForm({ ...form, area: e.target.value })} />
      <button disabled={busy || !branch?.id} className="rounded bg-teal-700 px-4 py-2 text-white">{editing ? 'Save table' : 'Create table'}</button>
      {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }}>Cancel edit</button>}
    </form>
    {tables.length === 0 && <p>No saved tables.</p>}
    <div className="grid gap-4 md:grid-cols-3">{tables.map(table => <article key={table.id} className="rounded border bg-white p-5">
      <h2 className="text-lg font-bold">{table.name} ({table.code})</h2><p>{table.area} · {table.capacity} seats</p>
      <select aria-label={`Status for ${table.name}`} disabled={busy || !!table.activeSession} value={table.status} onChange={e => run(() => restaurantApi.updateTableStatus(table.id, e.target.value))}>
        {['AVAILABLE', 'OCCUPIED', 'RESERVED', 'OUT_OF_SERVICE'].map(s => <option key={s}>{s}</option>)}
      </select>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link to={`/restaurant/tables/${table.id}/order`}>Take order</Link>
        <button disabled={busy} onClick={() => showQr(table)}>Table QR</button>
        <button disabled={busy} onClick={() => { setEditing(table.id); setForm({ name: table.name, code: table.code, capacity: table.capacity, area: table.area || '' }); }}>Edit</button>
        <button disabled={busy || !!table.activeSession} onClick={() => run(() => restaurantApi.deleteTable(table.id))}>Deactivate</button>
        {table.activeSession && <button disabled={busy} onClick={() => run(() => restaurantApi.closeSession(table.activeSession.id))}>Close settled session</button>}
      </div>
    </article>)}</div>
    {qr && <dialog open className="fixed top-1/4 z-50 rounded border p-6 shadow-xl"><h2>{qr.tableName}</h2><img src={qr.image} alt={`Order QR for ${qr.tableName}`} /><p className="max-w-sm break-all text-xs">{qr.qrPayload}</p><a download={`table-${qr.tableCode}.png`} href={qr.image}>Download QR</a><button className="ml-5" onClick={() => setQr(null)}>Close</button></dialog>}
  </main>;
}
