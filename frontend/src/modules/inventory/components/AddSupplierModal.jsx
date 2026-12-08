import React from 'react';
import { X, Loader2 } from 'lucide-react';
import { sanitizePersonNameInput, sanitizeBasicPhoneInput } from '@/shared/utils/validation';

export function AddSupplierModal({
  isOpen,
  onClose,
  onSubmit,
  submitting,
  categories,
  name,
  setName,
  category,
  setCategory,
  contact,
  setContact,
  phone,
  setPhone,
  email,
  setEmail,
  gstin,
  setGstin,
  drugLic,
  setDrugLic,
  termsDays,
  setTermsDays,
  openingAmount,
  setOpeningAmount,
  paidAmount,
  setPaidAmount,
  paymentMethod,
  setPaymentMethod,
}) {
  if (!isOpen) return null;

  const numOpening = Math.max(0, Number(openingAmount) || 0);
  const numPaid = Math.min(numOpening, Math.max(0, Number(paidAmount) || 0));
  const remainingAmount = Math.max(0, numOpening - numPaid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Add New Supplier / Vendor</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="col-span-2 space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Supplier / Vendor Shop Name *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={180}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-medium"
              placeholder="e.g. Sharma Kirana Store"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Contact Person</label>
            <input
              type="text"
              maxLength={80}
              value={contact}
              onChange={(e) => setContact(sanitizePersonNameInput(e.target.value, 80))}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
              placeholder="Manager name (letters only)"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Phone Number</label>
            <input
              type="tel"
              inputMode="numeric"
              minLength={10}
              maxLength={11}
              value={phone}
              onChange={(e) => setPhone(sanitizeBasicPhoneInput(e.target.value, 11))}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              placeholder="10 or 11 digits"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
              placeholder="vendor@company.com"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">GSTIN <span className="font-normal text-slate-400 normal-case">(Optional)</span></label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              minLength={15}
              maxLength={15}
              pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]"
              title="Enter a valid 15-character GSTIN, for example 21ABCDE1234F1Z5"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              placeholder="21ABCDE1234F1Z5"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Drug Lic / FSSAI No <span className="font-normal text-slate-400 normal-case">(Optional)</span></label>
            <input
              type="text"
              value={drugLic}
              onChange={(e) => setDrugLic(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              placeholder="DL-20B-12345"
            />
          </div>

          <div className="col-span-2 space-y-1">
            <label className="font-semibold text-slate-700 uppercase">Payment Terms (Days)</label>
            <input
              type="number"
              min="0"
              max="365"
              value={termsDays}
              onChange={(e) => setTermsDays(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
              placeholder="30"
            />
          </div>

          <div className="col-span-2 mt-1 rounded-xl border border-teal-100 bg-teal-50/60 p-3">
            <div className="mb-3">
              <div className="font-bold text-teal-900 uppercase">Opening Payment</div>
              <div className="mt-0.5 text-[11px] text-teal-700 normal-case">Add any previous payable and payment for this vendor. Leave amounts blank if there is no opening balance.</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Total Payable (₹)
                <input type="number" min="0" step="0.01" value={openingAmount} onChange={(e) => setOpeningAmount(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono normal-case" placeholder="0.00" />
              </label>
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Paid Now (₹)
                <input type="number" min="0" max={numOpening || undefined} step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono normal-case" placeholder="0.00" />
              </label>
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Payment Method
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} disabled={numPaid <= 0} className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white normal-case disabled:bg-slate-100 disabled:text-slate-400">
                  <option value="CASH">Cash</option><option value="UPI">UPI</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-white border border-teal-100 px-3 py-2">
              <span className="font-semibold text-slate-600 uppercase">Remaining Amount</span>
              <strong className="text-base text-teal-800 font-mono">₹{remainingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>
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
            <span>Create Supplier Record</span>
          </button>
        </div>
      </form>
    </div>
  );
}
