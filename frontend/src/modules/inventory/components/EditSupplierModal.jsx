import React from 'react';
import { X, Loader2 } from 'lucide-react';
import { sanitizePersonNameInput, sanitizeBasicPhoneInput } from '@/shared/utils/validation';

export function EditSupplierModal({
  editingSupplier,
  setEditingSupplier,
  onSubmit,
  submitting,
  categories,
}) {
  if (!editingSupplier) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Edit Supplier / Vendor</h3>
          <button type="button" onClick={() => setEditingSupplier(null)}>
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="col-span-2 space-y-1 font-semibold text-slate-700 uppercase">Vendor Name *
            <input required minLength={2} maxLength={180} value={editingSupplier.name} onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-medium normal-case" />
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">Category
            <select value={editingSupplier.category} onChange={(e) => setEditingSupplier({ ...editingSupplier, category: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white normal-case">
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">Contact Person
            <input maxLength={80} value={editingSupplier.contactName} onChange={(e) => setEditingSupplier({ ...editingSupplier, contactName: sanitizePersonNameInput(e.target.value, 80) })} className="w-full h-9 px-3 rounded-lg border border-slate-200 normal-case" />
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">Phone Number
            <input type="tel" inputMode="numeric" minLength={10} maxLength={11} value={editingSupplier.phone} onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: sanitizeBasicPhoneInput(e.target.value, 11) })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono normal-case" />
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">Email Address
            <input type="email" value={editingSupplier.email} onChange={(e) => setEditingSupplier({ ...editingSupplier, email: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 normal-case" />
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">GSTIN <span className="font-normal text-slate-400 normal-case">(Optional)</span>
            <input minLength={15} maxLength={15} pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]" value={editingSupplier.gstin} onChange={(e) => setEditingSupplier({ ...editingSupplier, gstin: e.target.value.toUpperCase() })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono normal-case" />
          </label>
          <label className="space-y-1 font-semibold text-slate-700 uppercase">Drug Lic / FSSAI No <span className="font-normal text-slate-400 normal-case">(Optional)</span>
            <input value={editingSupplier.drugLicenceNo} onChange={(e) => setEditingSupplier({ ...editingSupplier, drugLicenceNo: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono normal-case" />
          </label>
          <label className="col-span-2 space-y-1 font-semibold text-slate-700 uppercase">Payment Terms (Days)
            <input type="number" min="0" max="365" value={editingSupplier.paymentTermsDays} onChange={(e) => setEditingSupplier({ ...editingSupplier, paymentTermsDays: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono normal-case" />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setEditingSupplier(null)} className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center gap-1.5 disabled:opacity-50">
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}

