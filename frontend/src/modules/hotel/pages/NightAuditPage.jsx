import { useEffect, useState } from 'react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';
import { localDay } from '../utils/roomAllocation';
import { safeErrorMessage } from '@/core/api/apiError';

const dateLabel = value => String(value || '').slice(0, 10);
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export default function NightAuditPage() {
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState('');
  const [businessDate, setBusinessDate] = useState(localDay);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    hotelApi.getProperties().then(result => {
      if (!active) return;
      const options = Array.isArray(result) ? result : result?.data || [];
      setProperties(options);
      setPropertyId(options[0]?.id || '');
      if (!options.length) setLoading(false);
    }).catch(error => {
      if (active) { setError(safeErrorMessage(error, 'Hotels could not be loaded.')); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!propertyId) return;
    let active = true;
    setLoading(true);
    setLogs([]);
    setError('');
    hotelApi.getNightAudit(propertyId).then(response => {
      if (active) setLogs(Array.isArray(response.data) ? response.data : []);
    }).catch(error => {
      if (active) setError(safeErrorMessage(error, 'Night audit history could not be loaded.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [propertyId]);

  async function runAudit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data: log } = await hotelApi.executeNightAudit({ businessDate }, propertyId);
      setLogs(previous => [log, ...previous.filter(item => item.id !== log.id)].sort((a, b) => dateLabel(b.businessDate).localeCompare(dateLabel(a.businessDate))));
    } catch (error) {
      setError(safeErrorMessage(error, 'Night audit could not be completed.'));
    } finally {
      setSaving(false);
    }
  }

  return <div className="space-y-5 p-4">
    <HotelNavHeader title="Night Audit" subtitle="Review daily folio collections and hourly room charges." />
    <form className="flex flex-wrap items-end gap-3" onSubmit={runAudit}>
      <label className="grid gap-1 text-sm">Property<select className="rounded-lg border bg-background p-2" value={propertyId} disabled={saving || !properties.length} onChange={event => setPropertyId(event.target.value)}>{properties.length ? properties.map(property => <option value={property.id} key={property.id}>{property.name}</option>) : <option value="">No hotel available</option>}</select></label>
      <label className="grid gap-1 text-sm">Business date<input className="rounded-lg border bg-background p-2" type="date" required value={businessDate} onChange={event => setBusinessDate(event.target.value)} /></label>
      <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={!propertyId || !businessDate || saving || loading}>{saving ? 'Saving…' : 'Run night audit'}</button>
    </form>
    {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    {loading ? <p role="status">Loading audit history…</p> : logs.length ? <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead className="bg-muted"><tr>{['Date', 'Payments collected', 'Room charges', 'Hourly bookings', 'Hourly room charges'].map(label => <th className="p-3" key={label}>{label}</th>)}</tr></thead>
        <tbody>{logs.map(log => <tr key={log.id} className="border-t"><td className="p-3">{dateLabel(log.businessDate)}</td><td className="p-3">{money.format(log.totalRevenue)}</td><td className="p-3">{money.format(log.roomRevenue)}</td><td className="p-3">{log.summaryJson?.hourlyBookings ?? '—'}</td><td className="p-3">{log.summaryJson?.hourlyRoomRevenue == null ? '—' : money.format(log.summaryJson.hourlyRoomRevenue)}</td></tr>)}</tbody>
      </table>
    </div> : !error && <p className="text-sm text-muted-foreground">No night audits have been run for this property.</p>}
  </div>;
}
