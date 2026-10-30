import React from 'react';
import { X, Loader2 } from 'lucide-react';

export function RecordSupplierPaymentModal({
  isOpen,
  onClose,
  selectedSupplier,
  onSubmit,
  submitting,
  paymentAmount,
  setPaymentAmount,
  paymentMethod,
  setPaymentMethod,
  paymentReference,
  setPaymentReference,
}) {
  if (!isOpen || !selectedSupplier) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Record Vendor Payment</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <div className="text-xs text-slate-600">
          Supplier: <strong className="text-slate-900">{selectedSupplier.name}</strong>
          <div className="mt-1 text-slate-500">
            Outstanding Balance: <strong className="text-teal-800 font-mono">₹{Number(selectedSupplier.outstandingBalance || 0).toFixed(2)}</strong>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 uppercase">
            Payment Amount (₹) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
            placeholder="Enter amount to pay"
            className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono font-bold focus:outline-none focus:ring-1 focus:ring-teal-600"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 uppercase">Payment Method</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
          >
            <option value="UPI">UPI / Net Banking</option>
            <option value="CARD">Debit / Credit Card</option>
            <option value="CASH">Cash</option>
            <option value="OTHER">Bank Transfer / Cheque</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 uppercase">Reference / Transaction ID</label>
          <input
            type="text"
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="UTR / Cheque No / NEFT ref"
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center gap-1.5 disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Post Payment</span>
          </button>
        </div>
      </form>
    </div>
  );
}

