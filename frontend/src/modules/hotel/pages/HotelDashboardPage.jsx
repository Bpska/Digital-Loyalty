import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function HotelDashboardPage() {
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    hotelApi.getProperties()
      .then((list) => {
        const records = Array.isArray(list) ? list : [];
        setProperties(records);
        setPropertyId(records[0]?.id || '');
      })
      .catch((requestError) => setError(requestError?.message || 'Could not load hotel properties'));
  }, []);

  useEffect(() => {
    if (!propertyId) return;
    setDashboard(null);
    hotelApi.getOperationsDashboard(propertyId)
      .then(setDashboard)
      .catch((requestError) => setError(requestError?.message || 'Could not load hotel operations'));
  }, [propertyId]);

  const rooms = dashboard?.rooms || [];
  const occupied = rooms.filter((room) => room.assignments?.some((assignment) => assignment.status === 'ACTIVE')).length;
  return (
    <main className="max-w-6xl space-y-5 p-6">
      <h1 className="text-2xl font-bold">Hotel dashboard</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {properties.length === 0 && <p>No hotel property configured.</p>}
      {properties.length > 0 && <select value={propertyId} onChange={(event) => setPropertyId(event.target.value)}
        className="rounded border bg-white p-2">
        {properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
      </select>}
      {dashboard && <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded border bg-white p-4">Rooms: {rooms.length}</div>
        <div className="rounded border bg-white p-4">Occupied: {occupied}</div>
        <div className="rounded border bg-white p-4">Arrivals: {dashboard.arrivals?.length || 0}</div>
        <div className="rounded border bg-white p-4">Departures: {dashboard.departures?.length || 0}</div>
      </div>}
      <nav className="flex flex-wrap gap-3">
        <Link to="/hotel/bookings" className="rounded bg-teal-700 px-4 py-2 text-white">Bookings</Link>
        <Link to="/hotel/front-desk" className="rounded bg-teal-700 px-4 py-2 text-white">Front desk</Link>
        <Link to="/hotel/rates-availability" className="rounded bg-teal-700 px-4 py-2 text-white">Rates</Link>
      </nav>
      <p className="text-slate-600">Revenue and loyalty metrics are unavailable until reporting endpoints are connected.</p>
    </main>
  );
}
