import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { safeErrorMessage } from '@/core/api/httpClient';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { printCreditNote } from '../utils/printCreditNote';

const REASONS = ['Customer cancelled', 'Wrong order', 'Item not available', 'Billed by mistake'];

export default function RefundBillDialog({ bill, onClose, onRefunded }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await restaurantApi.refundBill(bill.id, reason.trim());
      setDone(response?.data ?? response);
      onRefunded();
    } catch (failure) {
      setError(safeErrorMessage(failure, 'Could not refund this bill.'));
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={`Cancel and refund ${bill.invoiceNo}`}>
      <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold"><RotateCcw className="h-4 w-4" />Cancel and refund</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        {done ? (
          <>
            <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
              Hand back <strong>₹{Number(done.amount).toFixed(2)}</strong> ({done.method}). {done.stockReturned ? 'Unused stock has been returned.' : 'Food was already being made, so stock was not returned.'} Credit note <strong>{done.refundNo}</strong>.
            </p>
            {done.creditNote && <button type="button" onClick={() => printCreditNote(done.creditNote, bill)} className="min-h-12 w-full rounded-xl border border-slate-300 text-sm font-bold text-slate-800">Print credit note</button>}
            <button type="button" onClick={onClose} className="min-h-12 w-full rounded-xl bg-slate-900 text-sm font-bold text-white">Close</button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-sm">{bill.invoiceNo} · <strong>₹{Number(bill.grandTotal).toFixed(2)}</strong> · {bill.paymentMode}. The bill stays in history marked as refunded. This cannot be undone.</p>
            <div className="flex flex-wrap gap-1.5">
              {REASONS.map((entry) => (
                <button key={entry} type="button" aria-pressed={reason === entry} onClick={() => setReason(entry)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${reason === entry ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>{entry}</button>
              ))}
            </div>
            <label className="block text-xs font-semibold text-slate-600">Reason
              <input className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={busy || reason.trim().length < 3} className="min-h-12 w-full rounded-xl bg-rose-600 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Refunding…' : `Refund ₹${Number(bill.grandTotal).toFixed(2)}`}</button>
          </form>
        )}
      </div>
    </div>
  );
}
