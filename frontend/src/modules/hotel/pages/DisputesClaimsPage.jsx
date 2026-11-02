import React, { useEffect, useState } from 'react';
import { hotelApi } from '../api/hotelApi';

export default function DisputesClaimsPage() {
  const [disputes, setDisputes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    hotelApi.getDisputes()
      .then((result) => setDisputes(Array.isArray(result) ? result : []))
      .catch((requestError) => setError(requestError?.message || 'Could not load disputes'));
  }, []);

  return (
    <main className="max-w-5xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Disputes and damage claims</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {disputes.length === 0 && <p>No disputes recorded.</p>}
      <ul className="space-y-2">{disputes.map((entry) => (
        <li key={entry.id} className="rounded border bg-white p-4">
          <div className="font-semibold">{entry.type} · {entry.status}</div>
          <div className="text-sm text-slate-600">Booking: {entry.bookingId || 'Unavailable'}</div>
          <div>{entry.description}</div>
          {entry.amount != null && <div>Amount: ₹{entry.amount}</div>}
        </li>
      ))}</ul>
      <p className="text-slate-600">Create claims from a saved booking. Cancellation policy editing is unavailable until it is connected to the property policy API.</p>
    </main>
  );
}
