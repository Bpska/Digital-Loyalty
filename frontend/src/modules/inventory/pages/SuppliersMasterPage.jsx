import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Store,
  Wallet,
  AlertCircle,
  Clock,
  Search,
  PlusCircle,
  Download,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  Receipt,
  FileSpreadsheet,
  X,
  Star,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Loader2,
  RefreshCw,
  Trash2,
  Pencil
} from 'lucide-react';
import { billingApi } from '@/modules/inventory/api/inventoryApi';

const SUPPLIER_CATEGORIES = [
  'Kirana / Grocery', 'Pharmacy', 'Pharmacy / Medicines', 'F&B / Dairy', 'Fruits & Vegetables',
  'Bakery', 'Meat / Seafood', 'Hotel Supplies', 'Restaurant Supplies',
  'Packaging Materials', 'Cleaning / Housekeeping', 'Electrical / Hardware',
  'Stationery', 'General', 'General / Retail', 'Other',
];

const getApiErrorMessage = (error, fallback) => {
  const apiError = error?.error || error?.response?.data?.error;
  if (Array.isArray(apiError?.details) && apiError.details.length > 0) {
    return apiError.details.join(' ');
  }
  return apiError?.message || error?.response?.data?.message || error?.message || fallback;
};

export default function SuppliersMasterPage() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Payments / Ledger history for selected supplier
  const [supplierPayments, setSupplierPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showNewSupplierModal, setShowNewSupplierModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentReference, setPaymentReference] = useState('');

  // New Supplier Form
  const [newSupName, setNewSupName] = useState('');
  const [newSupCat, setNewSupCat] = useState('Kirana / Grocery');
  const [newSupContact, setNewSupContact] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupEmail, setNewSupEmail] = useState('');
  const [newSupGstin, setNewSupGstin] = useState('');
  const [newSupDrugLic, setNewSupDrugLic] = useState('');
  const [newSupTermsDays, setNewSupTermsDays] = useState(30);
  const [newSupOpeningAmount, setNewSupOpeningAmount] = useState('');
  const [newSupPaidAmount, setNewSupPaidAmount] = useState('');
  const [newSupPaymentMethod, setNewSupPaymentMethod] = useState('CASH');

  const openingAmount = Math.max(0, Number(newSupOpeningAmount) || 0);
  const initiallyPaidAmount = Math.min(openingAmount, Math.max(0, Number(newSupPaidAmount) || 0));
  const remainingAmount = Math.max(0, openingAmount - initiallyPaidAmount);

  const loadSuppliers = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const data = await billingApi.getSuppliers();
      const list = Array.isArray(data) ? data : (data?.data || []);
      setSuppliers(list);
      if (list.length > 0) {
        setSelectedSupplierId(prev => (list.some(s => s.id === prev) ? prev : list[0].id));
      } else {
        setSelectedSupplierId('');
      }
    } catch (err) {
      console.error('Failed to load suppliers:', err);
      setErrorMessage(getApiErrorMessage(err, 'Could not load suppliers.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  // When selected supplier changes, load their payments
  useEffect(() => {
    if (!selectedSupplierId) {
      setSupplierPayments([]);
      return;
    }
    async function loadPayments() {
      setLoadingPayments(true);
      try {
        const res = await billingApi.getSupplierPayments(selectedSupplierId);
        setSupplierPayments(Array.isArray(res) ? res : (res?.data || []));
      } catch (err) {
        console.warn('Could not load supplier payments:', err);
      } finally {
        setLoadingPayments(false);
      }
    }
    loadPayments();
  }, [selectedSupplierId]);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name?.toLowerCase().includes(q) ||
          s.gstin?.toLowerCase().includes(q) ||
          s.contactPerson?.toLowerCase().includes(q) ||
          s.code?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [suppliers, categoryFilter, search]);

  const selectedSupplier = useMemo(() => {
    return suppliers.find(s => s.id === selectedSupplierId) || suppliers[0] || null;
  }, [suppliers, selectedSupplierId]);

  // Aggregate stats
  const totalPayables = useMemo(() => {
    return suppliers.reduce((sum, s) => sum + (Number(s.outstandingBalance) || 0), 0);
  }, [suppliers]);

  const overdueVendorsCount = useMemo(() => {
    return suppliers.filter(s => Number(s.overdueAmount) > 0).length;
  }, [suppliers]);

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    if (!newSupName.trim()) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      if (Number(newSupPaidAmount || 0) > openingAmount) {
        setErrorMessage('Paid amount cannot be greater than the opening payable amount.');
        setSubmitting(false);
        return;
      }

      const payload = {
        name: newSupName.trim(),
        contactName: newSupContact.trim() || undefined,
        phone: newSupPhone.trim() || undefined,
        email: newSupEmail.trim() || undefined,
        gstin: newSupGstin.trim().toUpperCase() || undefined,
        drugLicenceNo: newSupDrugLic.trim() || undefined,
        paymentTermsDays: Number(newSupTermsDays) || 30,
        category: newSupCat,
        address: {
          category: newSupCat,
          city: 'Regional Depot',
          openingBalance: openingAmount,
        },
      };

      const created = await billingApi.createSupplier(payload);
      if (initiallyPaidAmount > 0) {
        await billingApi.recordSupplierPayment(created.id, {
          amount: initiallyPaidAmount.toFixed(2),
          method: newSupPaymentMethod,
          reference: 'OPENING-' + Date.now().toString().slice(-8),
          notes: 'Payment recorded while creating supplier',
        });
      }
      setSuccessMessage(`Supplier "${created.name || newSupName}" created successfully!`);
      setTimeout(() => setSuccessMessage(''), 4000);

      // Reset form
      setNewSupName('');
      setNewSupContact('');
      setNewSupPhone('');
      setNewSupEmail('');
      setNewSupGstin('');
      setNewSupDrugLic('');
      setNewSupOpeningAmount('');
      setNewSupPaidAmount('');
      setNewSupPaymentMethod('CASH');
      setShowNewSupplierModal(false);

      await loadSuppliers();
      if (created?.id) setSelectedSupplierId(created.id);
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Failed to create supplier.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0 || !selectedSupplier) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      await billingApi.recordSupplierPayment(selectedSupplier.id, {
        amount: String(amt),
        method: paymentMethod,
        reference: paymentReference.trim() || `TXN-${Date.now().toString().slice(-6)}`,
      });

      setSuccessMessage(`Recorded payment of ₹${amt.toFixed(2)} to ${selectedSupplier.name}!`);
      setTimeout(() => setSuccessMessage(''), 4000);
      setShowPaymentModal(false);
      setPaymentAmount('');
      setPaymentReference('');

      // Refresh data
      await loadSuppliers();
      const res = await billingApi.getSupplierPayments(selectedSupplier.id);
      setSupplierPayments(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Failed to post payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditSupplier = () => {
    if (!selectedSupplier) return;
    setEditingSupplier({
      name: selectedSupplier.name || '',
      category: selectedSupplier.category || 'General',
      contactName: selectedSupplier.contactPerson || '',
      phone: selectedSupplier.phone || '',
      email: selectedSupplier.email || '',
      gstin: selectedSupplier.gstin || '',
      drugLicenceNo: selectedSupplier.drugLicense || '',
      paymentTermsDays: selectedSupplier.creditTermsDays ?? 30,
    });
    setErrorMessage('');
  };

  const handleUpdateSupplier = async (e) => {
    e.preventDefault();
    if (!selectedSupplier || !editingSupplier?.name.trim()) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      await billingApi.updateSupplier(selectedSupplier.id, {
        name: editingSupplier.name.trim(),
        category: editingSupplier.category,
        contactName: editingSupplier.contactName.trim() || undefined,
        phone: editingSupplier.phone.trim() || undefined,
        email: editingSupplier.email.trim() || undefined,
        gstin: editingSupplier.gstin.trim().toUpperCase() || undefined,
        drugLicenceNo: editingSupplier.drugLicenceNo.trim() || undefined,
        paymentTermsDays: Number(editingSupplier.paymentTermsDays) || 0,
      });
      setEditingSupplier(null);
      setSuccessMessage(`Supplier "${editingSupplier.name.trim()}" updated successfully!`);
      setTimeout(() => setSuccessMessage(''), 4000);
      await loadSuppliers();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Failed to update supplier.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSupplier = async () => {
    if (!selectedSupplier) return;
    if (!window.confirm(`Delete supplier "${selectedSupplier.name}"? This supplier will be deactivated and removed from the active vendor list.`)) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      const deletedName = selectedSupplier.name;
      await billingApi.deleteSupplier(selectedSupplier.id);
      setSelectedSupplierId('');
      setSuccessMessage(`Supplier "${deletedName}" deleted successfully.`);
      setTimeout(() => setSuccessMessage(''), 4000);
      await loadSuppliers();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Failed to delete supplier.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-800 p-6 md:p-8 space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">
            <span>Procurement & Supply Chain</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-teal-700">Suppliers Master</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Suppliers & Vendor Directory
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Vendor master ledger, statutory compliance records, procurement logs, and payable accounts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadSuppliers}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs shadow-sm transition-colors"
            title="Refresh Suppliers"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          </button>
          <button
            onClick={() => navigate('/inventory/purchases')}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4 text-slate-500" />
            <span>Purchase Orders</span>
          </button>
          <button
            onClick={() => setShowNewSupplierModal(true)}
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow transition-colors flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ New Supplier</span>
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} className="text-emerald-700 hover:text-emerald-900 font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-rose-700 hover:text-rose-900 font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Suppliers
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {suppliers.length} <span className="text-sm font-normal text-slate-500">Vendors</span>
            </div>
            <span className="text-xs text-teal-700 font-semibold flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Tax Compliant
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 border border-teal-100">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Outstanding Payables
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              ₹{totalPayables.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              Across verified supplier records
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700 border border-amber-100">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-rose-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
              Overdue Accounts
            </span>
            <div className="text-2xl font-bold text-rose-900 mt-1">
              {overdueVendorsCount} <span className="text-sm font-normal text-slate-500">Vendors</span>
            </div>
            <span className="text-xs text-rose-600 mt-1 block">
              Requiring payment settlement
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-rose-700 border border-rose-100">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Procurement Inward
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {suppliers.reduce((sum, s) => sum + (s.purchaseOrderCount || 0), 0)}{' '}
              <span className="text-sm font-normal text-slate-500">Orders</span>
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              Supply chain flow active
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700 border border-indigo-100">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Directory & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Suppliers List (5 of 12) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor name, GSTIN, code..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-teal-600 focus:bg-white"
              />
            </div>
            {/* Category Pills */}
            <div className="flex items-center gap-1 overflow-x-auto text-xs pb-1 sm:pb-0">
              {['ALL', ...SUPPLIER_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap font-medium text-[11px] transition-colors ${
                    categoryFilter === cat
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Supplier Cards List */}
          {loading ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600" />
              <p className="text-xs">Loading supplier records...</p>
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2 border border-dashed border-slate-200 rounded-xl">
              <Building2 className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">No suppliers found</p>
              <p className="text-[11px] text-slate-400">Click below to add your first supplier.</p>
              <button
                onClick={() => setShowNewSupplierModal(true)}
                className="mt-2 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold shadow hover:bg-teal-800"
              >
                + Add Supplier
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[720px] overflow-y-auto pr-1">
              {filteredSuppliers.map((sup) => {
                const isSelected = sup.id === selectedSupplier?.id;
                const hasOverdue = Number(sup.overdueAmount) > 0;

                return (
                  <div
                    key={sup.id}
                    onClick={() => setSelectedSupplierId(sup.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/40 shadow-sm ring-1 ring-teal-600'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {sup.category || 'General'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {sup.code}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm mt-1">
                          {sup.name}
                        </h3>
                        {sup.gstin && (
                          <div className="text-xs text-slate-500 font-mono mt-0.5">
                            GST: {sup.gstin}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-slate-400 font-semibold uppercase">Payable</div>
                        <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                          ₹{Number(sup.outstandingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                        {hasOverdue && (
                          <span className="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded font-semibold block mt-1">
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2.5 mt-2.5 border-t border-slate-100">
                      <span>Terms: <strong className="text-slate-700">{sup.creditTerms}</strong></span>
                      <span>Orders: <strong className="text-slate-700">{sup.purchaseOrderCount || 0}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Selected Supplier Details (7 of 12) */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedSupplier ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center text-slate-400 space-y-3">
              <Building2 className="w-12 h-12 mx-auto text-slate-300" />
              <h3 className="text-base font-bold text-slate-700">No Supplier Selected</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add your first vendor or select a supplier from the directory list on the left to inspect their ledger account.
              </p>
              <button
                onClick={() => setShowNewSupplierModal(true)}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow transition-colors inline-flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Create Supplier</span>
              </button>
            </div>
          ) : (
            <>
              {/* Supplier Profile Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
                        {selectedSupplier.category || 'General'} Supplier
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Active Vendor
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                      {selectedSupplier.name}
                    </h2>
                    <p className="text-xs text-slate-500">{selectedSupplier.hub || 'Authorized Distributor'}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={openEditSupplier}
                      disabled={submitting}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={handleDeleteSupplier}
                      disabled={submitting}
                      className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                    <button
                      onClick={() => setShowPaymentModal(true)}
                      className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow transition-colors"
                    >
                      Record Payment
                    </button>
                    <button
                      onClick={() => navigate('/inventory/purchases')}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      Create PO
                    </button>
                  </div>
                </div>

                {/* Statutory & Contact Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                    <span className="text-slate-400 font-semibold uppercase">Contact Person</span>
                    <div className="font-semibold text-slate-800">{selectedSupplier.contactPerson || '—'}</div>
                    <div className="text-slate-500">{selectedSupplier.phone || '—'}</div>
                    <div className="text-slate-500 truncate">{selectedSupplier.email || '—'}</div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                    <span className="text-slate-400 font-semibold uppercase">Statutory IDs</span>
                    <div>GSTIN: <strong className="font-mono text-slate-800">{selectedSupplier.gstin || '—'}</strong></div>
                    <div>Drug Lic: <strong className="font-mono text-slate-800">{selectedSupplier.drugLicense || '—'}</strong></div>
                    <div>Code: <strong className="text-slate-800">{selectedSupplier.code || '—'}</strong></div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                    <span className="text-slate-400 font-semibold uppercase">Credit & Terms</span>
                    <div>Terms: <strong className="text-slate-800">{selectedSupplier.creditTerms || 'Net 30'}</strong></div>
                    <div>Total Orders: <strong className="font-mono text-slate-800">{selectedSupplier.purchaseOrderCount || 0}</strong></div>
                    <div>Year Spend: <strong className="text-slate-800 font-mono">₹{Number(selectedSupplier.totalSpendYear || 0).toLocaleString('en-IN')}</strong></div>
                  </div>
                </div>
              </div>

              {/* Running Payment History Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Payment & Settlement Register</h3>
                    <p className="text-xs text-slate-500">Payments recorded to this supplier in the ledger.</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-semibold uppercase">Current Payable Balance</span>
                    <div className="text-lg font-bold text-teal-800 font-mono">
                      ₹{Number(selectedSupplier.outstandingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Method</th>
                        <th className="px-3 py-2.5">Reference No</th>
                        <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loadingPayments ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                            <Loader2 className="w-5 h-5 animate-spin mx-auto text-teal-600" />
                          </td>
                        </tr>
                      ) : supplierPayments.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                            No recorded payments yet for this supplier. Click "Record Payment" to post a settlement.
                          </td>
                        </tr>
                      ) : (
                        supplierPayments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-3 py-2.5 text-slate-600">
                              {p.paidAt ? new Date(p.paidAt).toLocaleDateString() : 'Recent'}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                {p.method}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-800">{p.reference || '—'}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                              ₹{Number(p.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Record Payment Modal */}
      {editingSupplier && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleUpdateSupplier} className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Edit Supplier / Vendor</h3>
              <button type="button" onClick={() => setEditingSupplier(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="col-span-2 space-y-1 font-semibold text-slate-700 uppercase">Vendor Name *
                <input required minLength={2} maxLength={180} value={editingSupplier.name} onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 font-medium normal-case" />
              </label>
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Category
                <select value={editingSupplier.category} onChange={(e) => setEditingSupplier({ ...editingSupplier, category: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white normal-case">
                  {SUPPLIER_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Contact Person
                <input value={editingSupplier.contactName} onChange={(e) => setEditingSupplier({ ...editingSupplier, contactName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 normal-case" />
              </label>
              <label className="space-y-1 font-semibold text-slate-700 uppercase">Phone Number
                <input minLength={5} maxLength={20} value={editingSupplier.phone} onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 normal-case" />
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
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Record Vendor Payment</h3>
              <button type="button" onClick={() => setShowPaymentModal(false)}>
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
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Post Payment</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add New Supplier Modal */}
      {showNewSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleAddSupplier} className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Add New Supplier / Vendor</h3>
              <button type="button" onClick={() => setShowNewSupplierModal(false)}>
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
                  value={newSupName}
                  onChange={(e) => setNewSupName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 font-medium"
                  placeholder="e.g. Sharma Kirana Store"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Category</label>
                <select
                  value={newSupCat}
                  onChange={(e) => setNewSupCat(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  {SUPPLIER_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Contact Person</label>
                <input
                  type="text"
                  value={newSupContact}
                  onChange={(e) => setNewSupContact(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  placeholder="Manager name"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Phone Number</label>
                <input
                  type="text"
                  minLength={5}
                  maxLength={20}
                  value={newSupPhone}
                  onChange={(e) => setNewSupPhone(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  placeholder="+91 98765 00000"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">Email Address</label>
                <input
                  type="email"
                  value={newSupEmail}
                  onChange={(e) => setNewSupEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  placeholder="vendor@company.com"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 uppercase">GSTIN <span className="font-normal text-slate-400 normal-case">(Optional)</span></label>
                <input
                  type="text"
                  value={newSupGstin}
                  onChange={(e) => setNewSupGstin(e.target.value.toUpperCase())}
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
                  value={newSupDrugLic}
                  onChange={(e) => setNewSupDrugLic(e.target.value)}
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
                  value={newSupTermsDays}
                  onChange={(e) => setNewSupTermsDays(e.target.value)}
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
                  <label className="space-y-1 font-semibold text-slate-700 uppercase">Total Payable (?)
                    <input type="number" min="0" step="0.01" value={newSupOpeningAmount} onChange={(e) => setNewSupOpeningAmount(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono normal-case" placeholder="0.00" />
                  </label>
                  <label className="space-y-1 font-semibold text-slate-700 uppercase">Paid Now (?)
                    <input type="number" min="0" max={openingAmount || undefined} step="0.01" value={newSupPaidAmount} onChange={(e) => setNewSupPaidAmount(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono normal-case" placeholder="0.00" />
                  </label>
                  <label className="space-y-1 font-semibold text-slate-700 uppercase">Payment Method
                    <select value={newSupPaymentMethod} onChange={(e) => setNewSupPaymentMethod(e.target.value)} disabled={initiallyPaidAmount <= 0} className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white normal-case disabled:bg-slate-100 disabled:text-slate-400">
                      <option value="CASH">Cash</option><option value="UPI">UPI</option>
                    </select>
                  </label>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg bg-white border border-teal-100 px-3 py-2">
                  <span className="font-semibold text-slate-600 uppercase">Remaining Amount</span>
                  <strong className="text-base text-teal-800 font-mono">?{remainingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewSupplierModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Supplier Record</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
