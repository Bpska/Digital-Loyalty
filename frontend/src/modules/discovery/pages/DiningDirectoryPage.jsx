import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

export function DiningBusinessPage() {
  const { businessId } = useParams();
  const [query] = useSearchParams();
  const branchId = query.get('branchId');
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setMenu(null); setError('');
    apiClient.get(`/customer/dining/businesses/${businessId}/menu`, { params: branchId ? { branchId } : {} })
      .then(r => active && setMenu(r.data ?? r))
      .catch(e => active && setError(safeErrorMessage(e, 'Could not load storefront details')));
    return () => { active = false; };
  }, [businessId, branchId]);
  return <main className="p-6 text-slate-900"><Link to="/lane-map">Back to Lane Map</Link>
    {error && <p role="alert">{error}</p>}
    {!menu && !error && <p>Loading business…</p>}
    {menu && <><h1 className="my-4 text-2xl font-bold">{menu.businessName}</h1><p>{menu.branchName} · {menu.address}</p><p>{menu.phone}</p>
      <p className="my-4">Scan this business's table QR in the HeyLane app to order. Prices include applicable tax.</p>
      {menu.items.length === 0 && <p>No menu items published yet.</p>}
      <ul className="grid gap-3 md:grid-cols-3">{menu.items.map(i => <li key={i.id} className="rounded border p-4"><h2 className="font-bold">{i.name}</h2><p>{i.category}</p><p>₹{Number(i.price).toFixed(2)} {i.isAvailable ? '' : '· Unavailable'}</p></li>)}</ul></>}
  </main>;
}

export default function DiningDirectoryPage({ view = false }) {
  const branch = useMockSessionStore(s => s.getActiveBranch());
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [pin, setPin] = useState({ latitude: '', longitude: '' });
  const [saving, setSaving] = useState(false);
  const load = async () => {
    const response = await apiClient.get('/customer/nearby-branches');
    const items = (response.data?.items ?? response.items ?? []).map(b => ({
      id: b.id,
      branchId: b.branchId || b.id,
      businessId: b.businessId || b.id,
      name: b.businessName || b.name,
      branchName: b.branchName || b.name,
      businessType: (b.businessType || 'RETAIL').toUpperCase(),
      address: b.address || '',
      city: b.city || '',
      lane: b.lane || b.city || '',
      latitude: typeof b.latitude === 'number' ? b.latitude : null,
      longitude: typeof b.longitude === 'number' ? b.longitude : null,
      phone: b.phone || '',
    }));
    setRows(items);
  };
  useEffect(() => { load().catch(e => setError(e.message || 'Could not load businesses')).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    const own = rows.find(b => b.branchId === branch?.id);
    setPin({ latitude: own?.latitude ?? '', longitude: own?.longitude ?? '' });
  }, [rows, branch?.id]);
  const save = async e => {
    e.preventDefault(); setSaving(true); setError('');
    try { await apiClient.patch(`/branches/${branch.id}`, { latitude: Number(pin.latitude), longitude: Number(pin.longitude) }); await load(); }
    catch (e) { setError(e.message || 'Could not save branch location'); }
    finally { setSaving(false); }
  };
  const filtered = rows.filter(b => (category === 'ALL' || category === b.businessType) && `${b.name} ${b.address}`.toLowerCase().includes(search.toLowerCase()));
  filtered.sort((a, b) => `${a.lane ?? a.city}`.localeCompare(`${b.lane ?? b.city}`));
  const located = filtered.filter(b => b.latitude !== null && b.longitude !== null);
  const profile = b => `/discovery/business/${b.businessId}?branchId=${b.branchId}`;
  return <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
    <h1 className="text-2xl font-bold">{view ? 'Lane View' : 'Lane Map'}</h1><p>Published cafés and restaurants, using their saved branch locations and locality.</p>
    <nav className="my-4 flex gap-4"><Link to="/lane-map">Lane Map</Link><Link to="/lane-view">Lane View</Link></nav>
    <div className="my-4 flex gap-3"><input aria-label="Search businesses" placeholder="Search business or locality" value={search} onChange={e => setSearch(e.target.value)} /><select aria-label="Business category" value={category} onChange={e => setCategory(e.target.value)}><option value="ALL">All Businesses</option><option value="CAFE">Cafés</option><option value="RESTAURANT">Restaurants</option><option value="HOTEL">Hotels</option><option value="CLINIC">Clinics</option><option value="RETAIL">Retail / Kirana</option></select><button onClick={() => load().catch(e => setError(e.message))}>Refresh</button></div>
    {error && <p role="alert" className="rounded bg-red-100 p-3">{error}</p>}{loading && <p>Loading businesses…</p>}
    {!view && located.length > 0 && <MapContainer key={located[0].id} center={[located[0].latitude, located[0].longitude]} zoom={13} style={{ height: 400 }}>
      <TileLayer attribution="© OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {located.map(b => <Marker key={b.id} position={[b.latitude, b.longitude]}><Popup><strong>{b.name}</strong><p>{b.address}</p><Link to={profile(b)}>Open profile & menu</Link></Popup></Marker>)}
    </MapContainer>}
    {!loading && filtered.length === 0 && <p>No eligible businesses found.</p>}
    <ul className="my-5 grid gap-4 md:grid-cols-3">{filtered.map(b => <li key={b.id} className="rounded border bg-white p-4"><h2 className="font-bold">{b.name}</h2><p>{b.businessType} · {b.branchName}</p><p>{b.lane || 'Locality not set'} · {b.city}</p><p>{b.address}</p>{(b.latitude === null || b.longitude === null) && <p>Map location unavailable</p>}<Link to={profile(b)} className="mt-3 block text-teal-700">Open profile & menu</Link></li>)}</ul>
    {branch?.id && <form onSubmit={save} className="my-6 rounded border bg-white p-4"><h2 className="font-bold">Location for {branch.name}</h2><p>Set the coordinates used by Lane Map and the customer app.</p><input aria-label="Latitude" required type="number" step="any" min="-90" max="90" value={pin.latitude} onChange={e => setPin({ ...pin, latitude: e.target.value })} /><input aria-label="Longitude" required type="number" step="any" min="-180" max="180" value={pin.longitude} onChange={e => setPin({ ...pin, longitude: e.target.value })} /><button disabled={saving}>{saving ? 'Saving…' : 'Save branch location'}</button></form>}
  </main>;
}
