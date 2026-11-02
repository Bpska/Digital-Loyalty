import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { hotelApi } from '../api/hotelApi';

export default function DigitalGrcPage() {
  const { id } = useParams();
  const [grc, setGrc] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    hotelApi.getDigitalGrc(id)
      .then((result) => setGrc(result?.data ?? result))
      .catch((requestError) => setError(requestError?.message || 'Could not load guest card'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Digital guest registration card</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {loading && <p>Loading guest card…</p>}
      {!loading && !grc && <p>No guest card exists for this booking.</p>}
      {grc && <dl className="space-y-3 rounded border bg-white p-5">
        {[['Guest', grc.guestName], ['Phone', grc.guestPhone], ['Room', grc.roomNumber], ['Arrival', grc.checkIn], ['Departure', grc.checkOut], ['Identity status', grc.identityStatus]].map(([label, value]) => (
          <div key={label}><dt className="text-sm font-medium text-slate-500">{label}</dt><dd>{value || 'Unavailable'}</dd></div>
        ))}
      </dl>}
      <p className="text-sm text-slate-600">Digital signing is unavailable until signature capture is connected to the GRC API.</p>
    </main>
  );
}
