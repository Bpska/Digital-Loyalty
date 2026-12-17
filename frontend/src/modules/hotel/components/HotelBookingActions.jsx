import { useState } from 'react';
import { safeErrorMessage } from '@/core/api/apiError';
import { hotelApi } from '../api/hotelApi';

const actionStyle = 'rounded-lg border border-[#3D1C00] bg-[#1A1A1A] px-2 py-1 text-xs font-semibold text-[#F59820] disabled:opacity-50';
const inputStyle = 'rounded-lg border border-[#3D1C00] bg-[#0D0D0D] px-2 py-1.5 text-white';

export default function HotelBookingActions({ booking, onSaved }) {
  const [edit, setEdit] = useState(null);
  const [confirmCancellation, setConfirmCancellation] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(operation, message) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await operation();
      setEdit(null);
      setConfirmCancellation(false);
      onSaved(message);
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not update this booking.'));
    } finally {
      setPending(false);
    }
  }

  if (edit) return (
    <form className="basis-full space-y-2 rounded-lg border border-[#3D1C00] bg-[#1A1A1A] p-2 text-left text-xs text-white" onSubmit={event => {
      event.preventDefault();
      submit(() => hotelApi.updateBookingGuest(booking.id, {
        guestName: edit.name.trim(), guestPhone: edit.phone.trim(), guestEmail: edit.email.trim() || null,
      }), 'Guest details saved.');
    }}>
      <label className="grid gap-1">Name <input className={inputStyle} required minLength={2} maxLength={160} disabled={pending} value={edit.name} onChange={event => setEdit({ ...edit, name: event.target.value })} /></label>
      <label className="grid gap-1">Phone <input className={inputStyle} required type="tel" disabled={pending} value={edit.phone} onChange={event => setEdit({ ...edit, phone: event.target.value })} /></label>
      <label className="grid gap-1">Email <input className={inputStyle} type="email" maxLength={254} disabled={pending} value={edit.email} onChange={event => setEdit({ ...edit, email: event.target.value })} /></label>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-1.5">
        <button type="submit" className={actionStyle} disabled={pending}>{pending ? 'Saving…' : 'Save guest'}</button>
        <button type="button" className={actionStyle} disabled={pending} onClick={() => { setEdit(null); setError(''); }}>Discard changes</button>
      </div>
    </form>
  );

  if (confirmCancellation) return (
    <div className="basis-full space-y-2 rounded-lg border border-[#3D1C00] bg-[#1A1A1A] p-2 text-left text-xs text-white">
      <p>Cancel reservation {booking.bookingNumber || booking.id.slice(0, 8)}?</p>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={actionStyle} disabled={pending} onClick={() => submit(() => hotelApi.updateBookingStatus(booking.id, { status: 'CANCELLED', reason: 'Cancelled at front desk' }), 'Reservation cancelled.')}>{pending ? 'Cancelling…' : 'Confirm cancellation'}</button>
        <button type="button" className={actionStyle} disabled={pending} onClick={() => { setConfirmCancellation(false); setError(''); }}>Keep booking</button>
      </div>
    </div>
  );

  return (
    <>
      <button type="button" className={actionStyle} onClick={() => setEdit({ name: booking.guestName || '', phone: booking.guestPhone || '', email: booking.guestEmail || '' })}>Edit guest</button>
      {['CONFIRMED', 'PENDING_PAYMENT'].includes(booking.status) && <button type="button" className={actionStyle} onClick={() => setConfirmCancellation(true)}>Cancel booking</button>}
    </>
  );
}
