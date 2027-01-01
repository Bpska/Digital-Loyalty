import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState, useEffect } from 'react';
import {
  ReceiptIndianRupee as Receipt, Plus, Filter, Download, IndianRupee as DollarSign,
  TrendingUp, Calendar, CheckCircle2, FileText, Image as ImageIcon
} from 'lucide-react';
import { hotelApi } from '../api/hotelApi';
import { safeErrorMessage, extractFieldErrors } from '@/core/api/apiError';

const CATEGORIES = [
  { id: 'LINEN', label: 'Linen & Laundry', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'AMENITIES', label: 'Toiletries & Amenities', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'BREAKFAST', label: 'Breakfast & F&B Supplies', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'REPAIRS', label: 'Maintenance & Repairs', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'UTILITIES', label: 'Utilities (Diesel/Electricity/Water)', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'STAFF_TEA', label: 'Staff Tea & Welfare', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { id: 'MUNICIPAL', label: 'Municipal Taxes & Licenses', color: 'bg-slate-50 text-slate-700 border-slate-200' },
  { id: 'OTHER', label: 'Other Operational', color: 'bg-teal-50 text-teal-700 border-teal-200' },
];

export default function HotelExpensesPage() {
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New expense form
  const [formData, setFormData] = useState({
    title: '',
    category: 'LINEN',
    amount: '',
    paymentMethod: 'UPI',
    vendorName: '',
    expenseDate: new Date().toISOString().split('T')[0],
    receiptUrl: '',
  });

  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const [modalError, setModalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const props = await hotelApi.getProperties();
        if (!active) return;
        setProperties(Array.isArray(props) ? props : []);
        const cached = localStorage.getItem('klyro_selected_hotel_property_id');
        const propId = props?.some((p) => p.id === cached) ? cached : props?.[0]?.id || '';
        setSelectedPropertyId(propId);
        if (propId) localStorage.setItem('klyro_selected_hotel_property_id', propId);
        await loadExpenses(propId);
      } catch (err) {
        if (active) setNotification({ type: 'error', message: safeErrorMessage(err, 'Failed to load property expenses.') });
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const loadExpenses = async (propId = selectedPropertyId) => {
    try {
      const data = await hotelApi.getExpenses(propId);
      setExpenses(data || []);
    } catch (err) {
      setNotification({ type: 'error', message: safeErrorMessage(err, 'Failed to load expenses.') });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (saving) return;
    setModalError('');
    setFieldErrors({});
    const errs = {};
    if (!formData.title?.trim()) errs.title = 'Expense title is required.';
    if (!Number.isFinite(Number(formData.amount)) || Number(formData.amount) <= 0) errs.amount = 'Enter a valid amount greater than zero.';
    if (!formData.expenseDate) errs.expenseDate = 'Expense date is required.';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setModalError(Object.values(errs)[0]);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: formData.title.trim(),
        category: formData.category,
        amount: Number(formData.amount),
        paymentMethod: formData.paymentMethod,
        expenseDate: formData.expenseDate,
        ...(formData.vendorName?.trim() ? { vendorName: formData.vendorName.trim() } : {}),
        ...(formData.receiptUrl?.trim() ? { receiptUrl: formData.receiptUrl.trim() } : {}),
      };
      await hotelApi.createExpense(payload, selectedPropertyId);
      await loadExpenses(selectedPropertyId);
      setShowAddModal(false);
      setFormData({
        title: '',
        category: 'LINEN',
        amount: '',
        paymentMethod: 'UPI',
        vendorName: '',
        expenseDate: new Date().toISOString().split('T')[0],
        receiptUrl: '',
      });
      setNotification({ type: 'success', message: 'Operational expense voucher saved successfully!' });
      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      setFieldErrors(extractFieldErrors(err, ['title', 'category', 'amount', 'paymentMethod', 'vendorName', 'expenseDate', 'receiptUrl']));
      setModalError(safeErrorMessage(err, 'Could not save the expense. Your entries are still available to retry.'));
    } finally {
      setSaving(false);
    }
  };

  const filteredExpenses =
    selectedCategory === 'ALL'
      ? expenses
      : expenses.filter((ex) => ex.category === selectedCategory);

  const totalExpense = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <div className="owner-page-container p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Hotel Operational Expenses</h1>
            <p className="text-sm text-slate-500">
              Track linen, repairs, supplies, and utilities feeding Net Operating Profit (NOP)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {properties.length > 1 && (
            <select
              aria-label="Hotel property"
              value={selectedPropertyId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedPropertyId(nextId);
                localStorage.setItem('klyro_selected_hotel_property_id', nextId);
                loadExpenses(nextId);
              }}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold bg-white"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name} {p.city ? `· ${p.city}` : ''}</option>
              ))}
            </select>
          )}
          <button
            onClick={() => { setModalError(''); setFieldErrors({}); setShowAddModal(true); }}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Record New Expense
          </button>
        </div>
      </div>

      {notification && (
        <div
          role={notification.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl flex items-center gap-2 border ${
            notification.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-teal-50 border-teal-200 text-teal-800'
          }`}
        >
          <CheckCircle2 className={`w-5 h-5 ${notification.type === 'error' ? 'text-rose-600' : 'text-teal-600'}`} />
          <span className="text-sm font-medium">{notification.message || notification}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-2xl">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Total Operational Outflow
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-2 font-mono">
            ₹{totalExpense.toLocaleString()}
          </div>
          <p className="text-xs text-slate-400 mt-1">Across all logged operational vouchers</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-2xl">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Total Expense Vouchers
          </span>
          <div className="text-2xl font-bold text-teal-700 mt-2">
            {expenses.length} Records
          </div>
          <p className="text-xs text-slate-400 mt-1">With vendor bills and payment receipts</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-2xl">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            P&L Net Profit Impact
          </span>
          <div className="text-2xl font-bold text-rose-600 mt-2 font-mono">
            -₹{totalExpense.toLocaleString()}
          </div>
          <p className="text-xs text-slate-400 mt-1">Deducted from gross room revenue</p>
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setSelectedCategory('ALL')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
            selectedCategory === 'ALL'
              ? 'bg-teal-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Categories {countSuffix(expenses.length)}
        </button>
        {CATEGORIES.map((cat) => {
          const count = expenses.filter((e) => e.category === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label} {countSuffix(count)}
            </button>
          );
        })}
      </div>

      {/* Expense Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500 font-semibold">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Expense Description</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Vendor</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5 text-right">Amount</th>
                <th className="p-3.5 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No expenses recorded under this category.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((ex) => {
                  const cat = CATEGORIES.find((c) => c.id === ex.category) || {
                    label: ex.category,
                    color: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {String(ex.expenseDate || '').slice(0, 10) || '—'}
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-900 block">{ex.title}</span>
                        <span className="text-xs text-slate-400">Recorded by {ex.recordedBy}</span>
                      </td>
                      <td className="p-3.5">
                        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${cat.color}`}>
                          {cat.label}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-700 text-xs font-medium">
                        {ex.vendorName || '—'}
                      </td>
                      <td className="p-3.5 text-xs font-semibold text-slate-600 uppercase">
                        {ex.paymentMethod}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                        ₹{Number(ex.amount).toLocaleString()}
                      </td>
                      <td className="p-3.5 text-center">
                        {ex.receiptUrl ? (
                          <a
                            href={ex.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-teal-600 hover:underline font-medium"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> View Bill
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">No Image</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Record New Expense */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-scaleUp">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Record Operational Expense</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4 text-sm">
              {modalError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  {modalError}
                </div>
              )}
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Expense Title / Item *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Linen laundry batch #42, AC gas refill"
                  className={`w-full mt-1 px-3.5 py-2 border rounded-xl focus:ring-2 focus:ring-teal-500 ${fieldErrors.title ? 'border-rose-400' : 'border-slate-200'}`}
                  required
                />
                {fieldErrors.title && <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.title}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Amount (₹) *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="e.g., 2500"
                    className={`w-full mt-1 px-3 py-2 border rounded-xl font-mono focus:ring-2 focus:ring-teal-500 ${fieldErrors.amount ? 'border-rose-400' : 'border-slate-200'}`}
                    required
                  />
                  {fieldErrors.amount && <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.amount}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Payment Mode *</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="UPI">UPI / QR Code</option>
                    <option value="CASH">Cash Drawer</option>
                    <option value="BANK_TRANSFER">Bank IMPS/NEFT</option>
                    <option value="CARD">Credit/Debit Card</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Expense Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.expenseDate}
                    onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                    className={`w-full mt-1 px-3 py-2 border rounded-xl focus:ring-2 focus:ring-teal-500 ${fieldErrors.expenseDate ? 'border-rose-400' : 'border-slate-200'}`}
                  />
                  {fieldErrors.expenseDate && <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.expenseDate}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Vendor / Store Name</label>
                <input
                  type="text"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  placeholder="e.g., Puri Coastal Dry Cleaners, Indian Oil"
                  className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Receipt Bill Image URL / Upload</label>
                <input
                  type="url"
                  value={formData.receiptUrl}
                  onChange={(e) => setFormData({ ...formData, receiptUrl: e.target.value })}
                  placeholder="https://... (or link to photographed bill voucher)"
                  className="w-full mt-1 px-3.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 shadow-sm"
                >
                  {saving ? 'Recording...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

