import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, LoaderCircle, X } from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import '../../settings/components/staffPanelDialog.css';
import './hotelBookings.css';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(value || 0));
const nextDate = (date, days) => new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86400000).toISOString().slice(0, 10);

export default function ExtendStayDialog({ booking, onClose, onSaved }) {
  const oldDate = String(booking.checkOut).slice(0, 10);
  const [checkOut, setCheckOut] = useState(nextDate(oldDate, 1));
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saved = useRef(false);
  const { panelRef, close } = useRightSlideExit(() => { onClose(); if (saved.current) onSaved(); });
  useEffect(() => {
    const dialog = panelRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; trigger?.focus?.(); };
  }, [panelRef]);

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      if (!quote) {
        setQuote(await hotelApi.getExtensionQuote(booking.id, { checkOut }));
      } else {
        await hotelApi.extendStay(booking.id, { checkOut, expectedCheckOut: quote.expectedCheckOut, quoteId: quote.quoteId, signature: quote.signature });
        saved.current = true;
        close();
      }
    } catch (err) { setError(safeErrorMessage(err, 'Unable to extend this stay. Please try again.')); setQuote(null); }
    finally { setBusy(false); }
  };

  return <dialog ref={panelRef} className="staff-panel-dialog hotel-extend-dialog" aria-labelledby="extend-stay-title" onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <form onSubmit={submit} className="flex min-h-0 flex-col">
      <header className="staff-panel-header">
        <div><h2 id="extend-stay-title" className="flex items-center gap-2"><CalendarDays size={20} />Extend stay</h2><p>{booking.guestName} · {booking.bookingNumber}</p></div>
        <button type="button" className="staff-panel-close" aria-label="Close extend stay" disabled={busy} onClick={close}><X size={20} /></button>
      </header>
      <div className="staff-panel-body space-y-4">
        <div className="hotel-extension-dates"><span>Current checkout<strong>{oldDate}</strong></span><span>Booking total<strong>{money(booking.grandTotal)}</strong></span></div>
        <label className="staff-panel-label">New checkout date<input type="date" required min={nextDate(oldDate, 1)} max={nextDate(oldDate, 30)} value={checkOut} disabled={busy} className="staff-panel-input" onChange={event => { setCheckOut(event.target.value); setQuote(null); setError(''); }} /></label>
        <p className="staff-panel-hint">Extend all rooms in this booking. We check room availability and calculate the extra nights using current rates and business GST settings.</p>
        {quote && <div className="hotel-extension-quote" aria-live="polite">
          <h3 className="flex items-center gap-2 font-semibold"><Check size={16} />{quote.additionalNights} additional night{quote.additionalNights === 1 ? '' : 's'}</h3>
          <dl><div><dt>Extra room charges</dt><dd>{money(Number(quote.subtotal) - Number(quote.discountTotal))}</dd></div><div><dt>Taxes</dt><dd>{money(quote.taxTotal)}</dd></div>{Number(quote.feeTotal) > 0 && <div><dt>Fees</dt><dd>{money(quote.feeTotal)}</dd></div>}<div className="font-semibold"><dt>Additional amount</dt><dd>{money(quote.grandTotal)}</dd></div><div className="hotel-extension-total"><dt>Updated booking total</dt><dd>{money(quote.newGrandTotal)}</dd></div></dl>
          <p className="staff-panel-hint">Existing payments are retained. The additional amount is added to the guest's bill.</p>
        </div>}
        {error && <p role="alert" className="staff-panel-error">{error}</p>}
      </div>
      <footer className="staff-panel-actions flex justify-end gap-2"><button type="button" disabled={busy} onClick={close}>Cancel</button><button className="staff-panel-submit" disabled={busy} type="submit">{busy && <LoaderCircle size={16} className="animate-spin" />}{busy ? 'Please wait…' : quote ? 'Confirm extension' : 'Check availability & price'}</button></footer>
    </form>
  </dialog>;
}
