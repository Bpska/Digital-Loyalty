import { useRef, useState } from 'react';
import { Ban, Pencil } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import { safeErrorMessage } from '@/core/api/apiError';
import { hotelApi } from '../api/hotelApi';

const buttonStyle = 'inline-flex min-h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const neutralStyle = buttonStyle + ' border-border bg-background text-foreground hover:bg-muted';
const cancelStyle = buttonStyle + ' border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100';
const inputStyle = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function HotelBookingActions({ booking, onSaved }) {
  const [action, setAction] = useState(null);
  const [edit, setEdit] = useState(null);
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const actionTrigger = useRef(null);
  const keepButton = useRef(null);
  const canCancel = ['CONFIRMED', 'PENDING_PAYMENT'].includes(booking.status);
  const cancelling = action === 'cancel';
  const reference = booking.bookingNumber || booking.id.slice(0, 8);

  function close() {
    setAction(null);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (pending || (cancelling && !canCancel)) return;
    setPending(true);
    setError('');
    try {
      const result = cancelling
        ? await hotelApi.updateBookingStatus(booking.id, { status: 'CANCELLED', reason: reason.trim() || 'Cancelled at front desk' })
        : await hotelApi.updateBookingGuest(booking.id, {
          guestName: edit.name.trim(), guestPhone: edit.phone.trim(), guestEmail: edit.email.trim() || null,
        });
      close();
      onSaved(cancelling ? 'Reservation cancelled.' : 'Guest details saved.', result?.data ?? result);
    } catch (failure) {
      setError(safeErrorMessage(failure, cancelling ? 'Could not cancel this reservation.' : 'Could not update the guest details.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open && !pending) close(); }}>
      <button type="button" aria-haspopup="dialog" className={neutralStyle} onClick={event => {
        actionTrigger.current = event.currentTarget;
        setEdit({ name: booking.guestName || '', phone: booking.guestPhone || '', email: booking.guestEmail || '' });
        setAction('edit');
      }}>
        <Pencil className="size-3.5" aria-hidden="true" /> Edit guest
      </button>
      {canCancel && (
        <button type="button" aria-haspopup="dialog" className={cancelStyle} onClick={event => {
          actionTrigger.current = event.currentTarget;
          setReason('');
          setAction('cancel');
        }}>
          <Ban className="size-3.5" aria-hidden="true" /> Cancel booking
        </button>
      )}
      {action && (
        <DialogContent className="max-w-md" onCloseAutoFocus={event => {
          event.preventDefault();
          actionTrigger.current?.focus();
        }} onOpenAutoFocus={event => {
          if (!cancelling) return;
          event.preventDefault();
          keepButton.current?.focus();
        }}>
          <div className="space-y-1.5 pr-8">
            <DialogTitle>{cancelling ? 'Cancel reservation?' : 'Edit guest details'}</DialogTitle>
            <DialogDescription>{booking.guestName} · #{reference}</DialogDescription>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            {cancelling ? (
              <>
                <p className="text-sm text-muted-foreground">Cancelling releases the reserved room and keeps the booking in your history.</p>
                {Number(booking.paidAmount) > 0 && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This reservation has recorded payments. Process the applicable refund or settlement before cancelling.</p>
                )}
                <label className="grid gap-1.5 text-sm font-medium">
                  Reason (optional)
                  <textarea className={inputStyle} rows={2} minLength={2} maxLength={500} disabled={pending} value={reason} onChange={event => setReason(event.target.value)} />
                </label>
              </>
            ) : (
              <div className="space-y-3 text-sm font-medium">
                <label className="grid gap-1.5">Name <input className={inputStyle} required minLength={2} maxLength={160} disabled={pending} value={edit.name} onChange={event => setEdit({ ...edit, name: event.target.value })} /></label>
                <label className="grid gap-1.5">Phone <input className={inputStyle} required type="tel" disabled={pending} value={edit.phone} onChange={event => setEdit({ ...edit, phone: event.target.value })} /></label>
                <label className="grid gap-1.5">Email <input className={inputStyle} type="email" maxLength={254} disabled={pending} value={edit.email} onChange={event => setEdit({ ...edit, email: event.target.value })} /></label>
              </div>
            )}
            {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <button ref={keepButton} type="button" className={neutralStyle} disabled={pending} onClick={close}>{cancelling ? 'Keep booking' : 'Discard changes'}</button>
              <button type="submit" className={buttonStyle + (cancelling ? ' border-rose-700 bg-rose-700 text-white hover:bg-rose-800' : ' border-primary bg-primary text-primary-foreground hover:bg-primary/90')} disabled={pending || (cancelling && !canCancel)}>
                {cancelling ? (pending ? 'Cancelling…' : 'Confirm cancellation') : (pending ? 'Saving…' : 'Save guest')}
              </button>
            </div>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
