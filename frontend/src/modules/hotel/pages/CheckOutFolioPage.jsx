import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

export default function CheckOutFolioPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [folio, setFolio] = useState(null);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let current = true;
    Promise.all([hotelApi.getBookingDetail(id), hotelApi.getFolio(id)])
      .then(([bookingResult, folioResult]) => {
        if (current) {
          setBooking(bookingResult);
          setFolio(folioResult);
        }
      })
      .catch((requestError) => {
        if (current) setError(requestError?.message || 'Could not load booking folio');
      });
    return () => { current = false; };
  }, [id]);

  const checkout = async () => {
    setBusy(true);
    setError('');
    try {
      await hotelApi.checkOutFolio(id);
      setComplete(true);
    } catch (requestError) {
      setError(requestError?.message || 'Could not check out booking');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Booking folio and check-out</h1>
      {error && <p role="alert" className="rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {!booking && !error && <p>Loading booking…</p>}
      {booking && <>
        <p>Guest: {booking.guestName || 'Unavailable'}</p>
        <p>Booking number: {booking.bookingNumber || booking.id}</p>
        <p>Folio balance: {folio?.balance ?? 'Unavailable'}</p>
        {complete ? <p className="rounded bg-emerald-50 p-3 text-emerald-800">Booking checked out.</p> :
          <button type="button" disabled={busy || !folio || Number(folio.balance) > 0}
            onClick={checkout} className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50">Check out</button>}
        {folio && Number(folio.balance) > 0 && <p>Settle the balance through the hotel payments flow before check-out.</p>}
      </>}
    </main>
  );
}
