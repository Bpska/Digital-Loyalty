import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, Save, AlertTriangle } from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

const today = () => new Date().toLocaleDateString('en-CA');
const unwrap = (value) => value?.success === true && 'data' in value ? value.data : value;

export default function RestrictionsStopSellPage({ initialTab = 'stop-sell' }) {
  const [activeTab, setActiveTab] = useState(initialTab === 'rules' ? 'matrix' : 'stop-sell');
  const [propertyId, setPropertyId] = useState('');
  const [roomTypes, setRoomTypes] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [matrixForm, setMatrixForm] = useState({
    roomTypeId: 'ALL',
    startDate: today(),
    endDate: today(),
    minStay: 1,
    maxStay: 30,
    closedToArrival: false,
    closedToDeparture: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const properties = unwrap(await hotelApi.getProperties());
      const property = Array.isArray(properties) ? properties[0] : null;
      if (!property) {
        setPropertyId('');
        setRoomTypes([]);
        setInventory([]);
        setRules([]);
        return;
      }
      const detail = unwrap(await hotelApi.getProperty(property.id));
      const types = (detail?.roomTypes || []).filter((type) => type.isActive);
      const from = today();
      const to = new Date(Date.now() + 29 * 86400000).toLocaleDateString('en-CA');
      const calendar = unwrap(await hotelApi.getAriCalendar(property.id, { from, to }));
      setPropertyId(property.id);
      setRoomTypes(types);
      setInventory(calendar?.inventory || []);
      setRules(calendar?.restrictions || []);
    } catch (err) {
      setError(err?.message || 'Hotel availability could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async (payload) => {
    if (!propertyId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await hotelApi.bulkUpdateAri(propertyId, payload);
      await load();
      hotelRealtimeBus.emit(HOTEL_EVENTS.RESTRICTION_CHANGED, payload);
      setNotice('Availability rule saved.');
    } catch (err) {
      setError(err?.message || 'The rule could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStopSell = (roomTypeIds, isStopped) => {
    const date = today();
    void save({
      from: date,
      to: date,
      roomTypeIds,
      inventoryStopSell: !isStopped,
      restrictionStopSell: !isStopped,
    });
  };

  const applyMatrix = (event) => {
    event.preventDefault();
    const roomTypeIds = matrixForm.roomTypeId === 'ALL'
      ? roomTypes.map((type) => type.id)
      : [matrixForm.roomTypeId];
    if (!roomTypeIds.length || matrixForm.endDate < matrixForm.startDate ||
        matrixForm.maxStay < matrixForm.minStay) {
      setError('Select valid room types, dates, and stay limits.');
      return;
    }
    void save({
      from: matrixForm.startDate,
      to: matrixForm.endDate,
      roomTypeIds,
      minStay: matrixForm.minStay,
      maxStay: matrixForm.maxStay,
      closedToArrival: matrixForm.closedToArrival,
      closedToDeparture: matrixForm.closedToDeparture,
    });
  };

  const isStoppedToday = (roomTypeId) =>
    inventory.find((row) => row.roomTypeId === roomTypeId &&
      String(row.date).slice(0, 10) === today())?.stopSell === true;
  const allStopped = roomTypes.length > 0 && roomTypes.every((type) => isStoppedToday(type.id));

  return (
    <div className="min-h-screen bg-slate-50">
      <HotelNavHeader />
      <main className="max-w-7xl mx-auto p-4 md:p-6 space-y-5">
        <div className="bg-white rounded-2xl border p-5">
          <h1 className="text-2xl font-bold">Restrictions & Stop Sell</h1>
          <p className="text-sm text-slate-600 mt-1">Changes are saved to the availability used by customer quotes.</p>
        </div>
        {error && <div role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800"><AlertTriangle size={18} />{error}</div>}
        {notice && <div role="status" className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800"><CheckCircle2 size={18} />{notice}</div>}
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('stop-sell')} className="rounded-lg border bg-white px-4 py-2">Stop Sell</button>
          <button onClick={() => setActiveTab('matrix')} className="rounded-lg border bg-white px-4 py-2">Stay Rules</button>
        </div>
        {loading ? <p>Loading hotel availability...</p> : !propertyId ?
          <p>No hotel property is available for this account.</p> : activeTab === 'stop-sell' ? (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border bg-white p-5">
              <Ban className="text-rose-600" />
              <h2 className="font-bold mt-2">Whole property today</h2>
              <button disabled={saving || !roomTypes.length} onClick={() => toggleStopSell(roomTypes.map((type) => type.id), allStopped)}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                {allStopped ? 'Open all rooms' : 'Stop selling all rooms'}
              </button>
            </div>
            {roomTypes.map((type) => (
              <div key={type.id} className="rounded-2xl border bg-white p-5">
                <h2 className="font-bold">{type.name}</h2>
                <p className="text-sm text-slate-600">{isStoppedToday(type.id) ? 'Closed today' : 'Open today'}</p>
                <button disabled={saving} onClick={() => toggleStopSell([type.id], isStoppedToday(type.id))}
                  className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                  {isStoppedToday(type.id) ? 'Open for booking' : 'Stop selling'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-3">
            <form onSubmit={applyMatrix} className="rounded-2xl border bg-white p-5 space-y-3">
              <h2 className="font-bold">Set stay rules</h2>
              <label className="block text-sm">Room type
                <select value={matrixForm.roomTypeId} onChange={(e) => setMatrixForm({ ...matrixForm, roomTypeId: e.target.value })} className="block w-full border rounded-lg p-2">
                  <option value="ALL">All room types</option>
                  {roomTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              </label>
              {[['startDate', 'From', 'date'], ['endDate', 'To', 'date'], ['minStay', 'Minimum nights', 'number'], ['maxStay', 'Maximum nights', 'number']].map(([key, label, type]) =>
                <label key={key} className="block text-sm">{label}<input required type={type} min={type === 'number' ? 1 : undefined} value={matrixForm[key]}
                  onChange={(e) => setMatrixForm({ ...matrixForm, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
                  className="block w-full border rounded-lg p-2" /></label>)}
              <label className="block text-sm"><input type="checkbox" checked={matrixForm.closedToArrival} onChange={(e) => setMatrixForm({ ...matrixForm, closedToArrival: e.target.checked })} /> Closed to arrival</label>
              <label className="block text-sm"><input type="checkbox" checked={matrixForm.closedToDeparture} onChange={(e) => setMatrixForm({ ...matrixForm, closedToDeparture: e.target.checked })} /> Closed to departure</label>
              <button disabled={saving || !roomTypes.length} className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50"><Save size={16} />{saving ? 'Saving...' : 'Save rules'}</button>
            </form>
            <div className="lg:col-span-2 rounded-2xl border bg-white p-5">
              <h2 className="font-bold mb-3">Current rules</h2>
              {rules.length ? <div className="max-h-96 overflow-auto space-y-2">{rules.map((rule) =>
                <div key={rule.id} className="border-b pb-2 text-sm">
                  {roomTypes.find((type) => type.id === rule.roomTypeId)?.name || 'Room'} ? {String(rule.date).slice(0, 10)}
                  {' ? '}Min {rule.minStay} / Max {rule.maxStay ?? '?'}
                  {rule.stopSell && ' ? Stop Sell'}{rule.closedToArrival && ' ? Closed to arrival'}{rule.closedToDeparture && ' ? Closed to departure'}
                </div>)}</div> : <p className="text-sm text-slate-500">No rules found for the next 30 days.</p>}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
