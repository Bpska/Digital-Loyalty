import React, { useEffect, useState } from 'react';
import { hotelApi } from '../api/hotelApi';

export default function HotelQuickActionDrawer({ isOpen, onClose, booking, initialTab = 'grc', onSuccess }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [grc, setGrc] = useState(null);
  const [folio, setFolio] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState('');
  const [claimAmount, setClaimAmount] = useState('');
  const [claimDesc, setClaimDesc] = useState('');

  useEffect(() => { setActiveTab(initialTab); }, [initialTab]);
  useEffect(() => {
    if (!isOpen || !booking?.id) return;
    let current = true;
    setError('');
    setGrc(null);
    setFolio(null);
    Promise.allSettled([hotelApi.getDigitalGrc(booking.id), hotelApi.getFolio(booking.id)])
      .then(([grcResult, folioResult]) => {
        if (!current) return;
        if (grcResult.status === 'fulfilled') setGrc(grcResult.value?.data ?? grcResult.value);
        if (folioResult.status === 'fulfilled') setFolio(folioResult.value?.data ?? folioResult.value);
      });
    return () => { current = false; };
  }, [isOpen, booking?.id]);

  if (!isOpen || !booking) return null;

  const submit = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
      onSuccess?.();
      onClose();
    } catch (requestError) {
      setError(requestError?.message || 'Could not save this action');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{booking.guestName || 'Guest booking'}</h2>
          <button type="button" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <p className="mt-1 text-sm text-slate-600">Booking {booking.bookingNumber || booking.id}</p>
        <nav className="mt-6 flex flex-wrap gap-2">
          {['grc', 'folio', 'chat', 'noshow', 'claim'].map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)}
              className={activeTab === tab ? 'rounded bg-teal-700 px-3 py-2 text-white' : 'rounded bg-slate-100 px-3 py-2'}>
              {({ grc: 'Guest card', folio: 'Folio', chat: 'Chat', noshow: 'No-show', claim: 'Damage claim' })[tab]}
            </button>
          ))}
        </nav>
        {error && <p role="alert" className="mt-4 rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
        {activeTab === 'grc' && <section className="mt-6">
          <h3 className="font-semibold">Digital guest card</h3>
          {grc ? <dl className="mt-3 space-y-2 text-sm">
            <div><dt className="font-medium">Guest</dt><dd>{grc.guestName || booking.guestName || 'Unavailable'}</dd></div>
            <div><dt className="font-medium">Identity status</dt><dd>{grc.identityStatus || 'Unavailable'}</dd></div>
          </dl> : <p className="mt-2 text-slate-600">No guest card available for this booking.</p>}
        </section>}
        {activeTab === 'folio' && <section className="mt-6">
          <h3 className="font-semibold">Folio</h3>
          {folio ? <p className="mt-2">Balance: ₹{folio.balance ?? 'Unavailable'}</p> : <p className="mt-2 text-slate-600">No folio available for this booking.</p>}
        </section>}
        {activeTab === 'chat' && <p className="mt-6 text-slate-600">Guest chat is available in the hotel inbox after a live thread is created.</p>}
        {activeTab === 'noshow' && <section className="mt-6 space-y-3">
          <h3 className="font-semibold">Mark booking as no-show</h3>
          <textarea className="w-full rounded border p-2" placeholder="Reason" value={notes} onChange={(event) => setNotes(event.target.value)} />
          <button disabled={busy} onClick={() => submit(() => hotelApi.markNoShow(booking.id, notes, booking.propertyId))}
            className="rounded bg-rose-700 px-4 py-2 text-white disabled:opacity-50">Confirm no-show</button>
        </section>}
        {activeTab === 'claim' && <section className="mt-6 space-y-3">
          <h3 className="font-semibold">Damage claim</h3>
          <input className="w-full rounded border p-2" type="number" min="0.01" placeholder="Amount" value={claimAmount} onChange={(event) => setClaimAmount(event.target.value)} />
          <textarea className="w-full rounded border p-2" placeholder="Description" value={claimDesc} onChange={(event) => setClaimDesc(event.target.value)} />
          <button disabled={busy || !Number(claimAmount) || !claimDesc.trim()}
            onClick={() => submit(() => hotelApi.createDamageClaim({ bookingId: booking.id, amount: Number(claimAmount), description: claimDesc.trim(), postToFolio: false }, booking.propertyId))}
            className="rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50">Submit claim</button>
        </section>}
      </div>
    </div>
  );
}
